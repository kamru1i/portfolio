"use client";

import { useEffect } from "react";
import type { AnalyticsEventType } from "@/types/database";

interface AnalyticsViewTrackerProps {
  eventType: AnalyticsEventType;
  targetKey: string;
  targetLabel?: string;
  targetType?: string;
}

/**
 * Privacy-friendly, cookie-free event beacon.
 * Deduplicates once per browser session per event+target to keep counts clean.
 */
export function sendPortfolioAnalyticsBeacon({
  eventType,
  targetKey,
  targetLabel,
  targetType,
}: AnalyticsViewTrackerProps): void {
  if (typeof window === "undefined" || !targetKey) return;

  const dedupeKey = `ki_metric_${eventType}_${targetKey}`;
  try {
    if (window.sessionStorage.getItem(dedupeKey) === "1") {
      return;
    }
    window.sessionStorage.setItem(dedupeKey, "1");
  } catch {
    // Continue gracefully if sessionStorage is restricted
  }

  const payload = JSON.stringify({
    eventType,
    targetKey,
    targetLabel,
    targetType,
  });

  try {
    if (typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
      const blob = new Blob([payload], { type: "application/json" });
      if (navigator.sendBeacon("/api/analytics/track", blob)) {
        return;
      }
    }
  } catch {
    // Fall back to keepalive fetch
  }

  void fetch("/api/analytics/track", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: payload,
    keepalive: true,
  }).catch(() => {});
}

export function AnalyticsViewTracker({
  eventType,
  targetKey,
  targetLabel,
  targetType,
}: AnalyticsViewTrackerProps) {
  useEffect(() => {
    sendPortfolioAnalyticsBeacon({
      eventType,
      targetKey,
      targetLabel,
      targetType,
    });
  }, [eventType, targetKey, targetLabel, targetType]);

  return null;
}
