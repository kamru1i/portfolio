import { createClient } from "./supabase/server";
import { createPublicClient } from "./supabase/public";
import type { AnalyticsEventType } from "@/types/database";

export interface AnalyticsTrackInput {
  eventType: AnalyticsEventType;
  targetKey: string;
  targetLabel?: string | null;
  targetType?: string | null;
}

export interface AnalyticsTopProject {
  key: string;
  label: string;
  targetType: "video" | "web" | "other";
  views: number;
  plays: number;
  total: number;
  lastEventAt: string;
}

export interface AnalyticsSummary {
  totals: {
    projectViews: number;
    videoPlays: number;
    cvDownloads: number;
    totalEvents: number;
  };
  topProjects: AnalyticsTopProject[];
  storageMode: "supabase" | "memory";
}

interface RuntimeMetricEntry {
  event_type: AnalyticsEventType;
  target_key: string;
  target_label: string | null;
  target_type: string | null;
  total_count: number;
  last_event_at: string;
}

const VALID_EVENT_TYPES: readonly AnalyticsEventType[] = [
  "project_view",
  "video_play",
  "cv_download",
];

// Runtime fallback store when the SQL migration hasn't been executed on remote Supabase yet
const runtimeMetrics = new Map<string, RuntimeMetricEntry>();

function isMissingAnalyticsSchemaError(
  error: { code?: string; message?: string } | null
): boolean {
  if (!error) return false;
  const msg = (error.message || "").toLowerCase();
  return (
    error.code === "42P01" ||
    error.code === "42883" ||
    error.code === "PGRST202" ||
    error.code === "PGRST205" ||
    msg.includes("portfolio_analytics") ||
    msg.includes("increment_portfolio_metric") ||
    msg.includes("does not exist") ||
    msg.includes("schema cache")
  );
}

function sanitizeKey(value: string): string {
  return value.replace(/[^a-zA-Z0-9._:/-]/g, "-").trim().slice(0, 160);
}

function recordInMemory(input: {
  eventType: AnalyticsEventType;
  targetKey: string;
  targetLabel: string | null;
  targetType: string | null;
}) {
  const mapKey = `${input.eventType}::${input.targetKey}`;
  const now = new Date().toISOString();
  const existing = runtimeMetrics.get(mapKey);

  if (existing) {
    existing.total_count += 1;
    existing.last_event_at = now;
    if (input.targetLabel) existing.target_label = input.targetLabel;
    if (input.targetType) existing.target_type = input.targetType;
  } else {
    if (runtimeMetrics.size > 500) {
      const oldestKey = runtimeMetrics.keys().next().value;
      if (oldestKey) runtimeMetrics.delete(oldestKey);
    }
    runtimeMetrics.set(mapKey, {
      event_type: input.eventType,
      target_key: input.targetKey,
      target_label: input.targetLabel,
      target_type: input.targetType,
      total_count: 1,
      last_event_at: now,
    });
  }
}

/**
 * Records a privacy-friendly anonymous count increment (zero PII, zero cookies).
 * Uses Supabase SECURITY DEFINER RPC when available, falling back to runtime memory.
 */
export async function recordAnalyticsEvent(
  input: AnalyticsTrackInput
): Promise<{ recorded: boolean; source: "supabase" | "memory" | "ignored" }> {
  if (!VALID_EVENT_TYPES.includes(input.eventType)) {
    return { recorded: false, source: "ignored" };
  }

  const targetKey = sanitizeKey(input.targetKey || "");
  if (!targetKey) {
    return { recorded: false, source: "ignored" };
  }

  const targetLabel = input.targetLabel
    ? String(input.targetLabel).replace(/[\r\n\0]+/g, " ").trim().slice(0, 200)
    : null;
  const targetType = input.targetType
    ? String(input.targetType).replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 40)
    : null;

  try {
    const supabase = createPublicClient();
    if (supabase) {
      const { error } = await supabase.rpc("increment_portfolio_metric", {
        p_event_type: input.eventType,
        p_target_key: targetKey,
        p_target_label: targetLabel,
        p_target_type: targetType,
      });

      if (!error) {
        return { recorded: true, source: "supabase" };
      }

      if (!isMissingAnalyticsSchemaError(error)) {
        console.warn("[Analytics Warning]: Unable to persist metric increment.");
      }
    }
  } catch {
    // Fall back safely to runtime memory
  }

  recordInMemory({
    eventType: input.eventType,
    targetKey,
    targetLabel,
    targetType,
  });
  return { recorded: true, source: "memory" };
}

function summarizeRows(
  rows: RuntimeMetricEntry[],
  storageMode: "supabase" | "memory"
): AnalyticsSummary {
  let projectViews = 0;
  let videoPlays = 0;
  let cvDownloads = 0;

  const projectMap = new Map<string, AnalyticsTopProject>();

  for (const row of rows) {
    const count = Number(row.total_count) || 0;
    if (row.event_type === "project_view") {
      projectViews += count;
    } else if (row.event_type === "video_play") {
      videoPlays += count;
    } else if (row.event_type === "cv_download") {
      cvDownloads += count;
    }

    if (row.event_type === "project_view" || row.event_type === "video_play") {
      const existing = projectMap.get(row.target_key);
      const resolvedType: "video" | "web" | "other" =
        row.target_type === "video" || row.event_type === "video_play"
          ? "video"
          : row.target_type === "web"
          ? "web"
          : "other";

      if (existing) {
        if (row.event_type === "project_view") existing.views += count;
        if (row.event_type === "video_play") existing.plays += count;
        existing.total = existing.views + existing.plays;
        if (row.target_label && existing.label === existing.key) {
          existing.label = row.target_label;
        }
        if (row.last_event_at > existing.lastEventAt) {
          existing.lastEventAt = row.last_event_at;
        }
      } else {
        projectMap.set(row.target_key, {
          key: row.target_key,
          label: row.target_label || row.target_key,
          targetType: resolvedType,
          views: row.event_type === "project_view" ? count : 0,
          plays: row.event_type === "video_play" ? count : 0,
          total: count,
          lastEventAt: row.last_event_at,
        });
      }
    }
  }

  const topProjects = Array.from(projectMap.values())
    .sort((a, b) => b.total - a.total || b.lastEventAt.localeCompare(a.lastEventAt))
    .slice(0, 6);

  return {
    totals: {
      projectViews,
      videoPlays,
      cvDownloads,
      totalEvents: projectViews + videoPlays + cvDownloads,
    },
    topProjects,
    storageMode,
  };
}

/**
 * Retrieves aggregated anonymous engagement metrics for the Admin Executive Overview.
 */
export async function getAnalyticsSummaryForAdmin(): Promise<AnalyticsSummary> {
  try {
    const supabase = await createClient();
    if (supabase) {
      const { data, error } = await supabase
        .from("portfolio_analytics")
        .select("event_type, target_key, target_label, target_type, total_count, last_event_at")
        .order("total_count", { ascending: false })
        .limit(500);

      if (!error && Array.isArray(data)) {
        return summarizeRows(data as RuntimeMetricEntry[], "supabase");
      }

      if (error && !isMissingAnalyticsSchemaError(error)) {
        console.warn("[Analytics Admin Read Warning]:", error.message);
      }
    }
  } catch {
    // Fall back to runtime metrics
  }

  return summarizeRows(Array.from(runtimeMetrics.values()), "memory");
}
