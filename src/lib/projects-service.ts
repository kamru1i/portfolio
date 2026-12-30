import { cache } from "react";
import { createClient } from "./supabase/server";
import { createPublicClient } from "./supabase/public";
import { verifyAdminSession } from "./supabase/admin-auth";
import { PORTFOLIO_DATA, PortfolioProject } from "./portfolio-data";
import {
  ProjectInsert,
  ProjectRecord,
  ProjectUpdate,
  mapProjectRecordToPortfolio,
  compareProjectsByPriorityAndRecency,
  extractCaseStudyFromRecord,
  encodeCaseStudyIntoDescription,
} from "@/types/project";
import { resolveVideoMetadata } from "./video-metadata";
import { normalizeProjectSubtype } from "./project-taxonomy";
import { revalidatePath, revalidateTag, unstable_cache } from "next/cache";

export { compareProjectsByPriorityAndRecency };

/**
 * Generates a clean URL slug from a project title.
 */
export function generateSlug(title: string): string {
  return title
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

async function fetchPublishedProjectsUncached(): Promise<PortfolioProject[]> {
  try {
    const supabase = createPublicClient();
    if (!supabase) {
      return [...PORTFOLIO_DATA.showcaseProjects].sort(compareProjectsByPriorityAndRecency);
    }

    // Try query with manual_priority column first
    let { data, error } = await supabase
      .from("projects")
      .select("*")
      .eq("is_published", true)
      .order("manual_priority", { ascending: true, nullsFirst: false })
      .order("published_at", { ascending: false, nullsFirst: false })
      .order("created_at", { ascending: false });

    // Fallback if manual_priority column is not yet present on remote DB
    if (error) {
      const fallback = await supabase
        .from("projects")
        .select("*")
        .eq("is_published", true)
        .order("sort_order", { ascending: true })
        .order("published_at", { ascending: false, nullsFirst: false })
        .order("created_at", { ascending: false });

      data = fallback.data;
      error = fallback.error;
    }

    if (error || !data || data.length === 0) {
      return [...PORTFOLIO_DATA.showcaseProjects].sort(compareProjectsByPriorityAndRecency);
    }

    const projects = (data as ProjectRecord[])
      .map(normalizeProjectRecord)
      .map(mapProjectRecordToPortfolio);
    return projects.sort(compareProjectsByPriorityAndRecency);
  } catch {
    return [...PORTFOLIO_DATA.showcaseProjects].sort(compareProjectsByPriorityAndRecency);
  }
}

const getCachedPublishedProjects = unstable_cache(
  fetchPublishedProjectsUncached,
  ["published-projects"],
  {
    revalidate: 60,
    tags: ["projects"],
  }
);

/**
 * Retrieves all published projects for the public website using cookie-less ISR cache + React.cache().
 * Falls back safely to PORTFOLIO_DATA.showcaseProjects if Supabase is unconfigured or empty.
 */
export const getPublishedProjects = cache(async (): Promise<PortfolioProject[]> => {
  return getCachedPublishedProjects();
});

export interface AdminProjectsQueryOptions {
  page?: number;
  pageSize?: number;
  type?: "all" | "video" | "web";
  status?: "all" | "published" | "draft";
  search?: string;
  sortBy?: "priority" | "newest" | "title";
}

export interface AdminProjectsResult {
  projects: ProjectRecord[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

/**
 * Retrieves projects (published & drafts) for the Admin Dashboard with search, filter, and pagination.
 */
const VALID_ASPECT_RATIOS = ["16:9", "9:16", "1:1", "4:3", "5:4"] as const;

/**
 * Validates and normalizes project URL fields to prevent unsafe URI schemes (e.g. javascript:, data:, vbscript:).
 * Allows http://, https://, site-relative paths (/...), and internal SVG data URIs when explicitly permitted.
 */
function sanitizeProjectUrl(
  url: string | null | undefined,
  fieldName: string,
  allowInternalSvgDataUri = false
): string | null {
  if (url === undefined || url === null) return null;
  const trimmed = String(url).trim();
  if (!trimmed) return null;

  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return trimmed;
  }

  if (allowInternalSvgDataUri && trimmed.startsWith("data:image/svg+xml;utf8,")) {
    let decodedSvg = trimmed;
    try {
      decodedSvg = decodeURIComponent(trimmed.slice("data:image/svg+xml;utf8,".length));
    } catch {
      throw new Error(`Malformed SVG data URI provided for ${fieldName}.`);
    }
    if (
      /<script\b/i.test(decodedSvg) ||
      /javascript:/i.test(decodedSvg) ||
      /<foreignobject\b/i.test(decodedSvg) ||
      /\bon[a-z]+\s*=/i.test(decodedSvg)
    ) {
      throw new Error(`Unsafe SVG content rejected for ${fieldName}.`);
    }
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      throw new Error(`${fieldName} must use http:// or https:// protocol.`);
    }
    return trimmed;
  } catch (err: unknown) {
    if (err instanceof Error && err.message.includes("protocol")) {
      throw err;
    }
    throw new Error(`Invalid URL provided for ${fieldName}.`);
  }
}

export async function getAllProjectsForAdmin(
  options: AdminProjectsQueryOptions = {}
): Promise<AdminProjectsResult> {
  const supabase = await createClient();
  if (!supabase) {
    throw new Error("Supabase is not configured.");
  }

  const {
    page = 1,
    pageSize = 25,
    type = "all",
    status = "all",
    search = "",
    sortBy = "priority",
  } = options;

  const safePage = Math.max(1, Math.floor(Number(page) || 1));
  const safePageSize = Math.min(500, Math.max(1, Math.floor(Number(pageSize) || 25)));
  // Strip PostgREST filter delimiters to prevent filter syntax injection in .or()
  const cleanSearch = search
    ? search.trim().replace(/[(),\\"%_]/g, " ").replace(/\s+/g, " ").trim().slice(0, 100)
    : "";

  let query = supabase.from("projects").select("*", { count: "exact" });

  if (type === "video") {
    query = query.eq("type", "video");
  } else if (type === "web") {
    query = query.eq("type", "web");
  }

  if (status === "published") {
    query = query.eq("is_published", true);
  } else if (status === "draft") {
    query = query.eq("is_published", false);
  }

  if (cleanSearch) {
    const q = `%${cleanSearch}%`;
    query = query.or(`title.ilike.${q},client_name.ilike.${q},description.ilike.${q}`);
  }

  // Apply default sorting
  if (sortBy === "title") {
    query = query.order("title", { ascending: true });
  } else if (sortBy === "newest") {
    query = query.order("created_at", { ascending: false });
  } else {
    // Default to priority ranking
    query = query
      .order("manual_priority", { ascending: true, nullsFirst: false })
      .order("created_at", { ascending: false });
  }

  // Apply pagination range if requested
  const from = (safePage - 1) * safePageSize;
  const to = from + safePageSize - 1;
  query = query.range(from, to);

  let { data, error, count } = await query;

  // Fallback query if manual_priority column query errors
  if (error && error.message.includes("manual_priority")) {
    let fallbackQuery = supabase.from("projects").select("*", { count: "exact" });
    if (type === "video") fallbackQuery = fallbackQuery.eq("type", "video");
    else if (type === "web") fallbackQuery = fallbackQuery.eq("type", "web");
    if (status === "published") fallbackQuery = fallbackQuery.eq("is_published", true);
    else if (status === "draft") fallbackQuery = fallbackQuery.eq("is_published", false);
    if (cleanSearch) {
      const q = `%${cleanSearch}%`;
      fallbackQuery = fallbackQuery.or(`title.ilike.${q},client_name.ilike.${q},description.ilike.${q}`);
    }
    fallbackQuery = fallbackQuery.order("created_at", { ascending: false }).range(from, to);
    const fbRes = await fallbackQuery;
    data = fbRes.data;
    error = fbRes.error;
    count = fbRes.count;
  }

  if (error) {
    throw new Error(`Failed to load projects: ${error.message}`);
  }

  const rawProjects = ((data as ProjectRecord[]) || []).map(normalizeProjectRecord);
  const total = count || rawProjects.length;
  const totalPages = Math.ceil(total / safePageSize) || 1;

  // Deterministically sort in memory as safeguard when sortBy === 'priority'
  const sortedProjects = sortBy === "priority" 
    ? [...rawProjects].sort(compareProjectsByPriorityAndRecency)
    : rawProjects;

  return {
    projects: sortedProjects,
    total,
    page: safePage,
    pageSize: safePageSize,
    totalPages,
  };
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SAFE_SLUG_REGEX = /^[A-Za-z0-9-]+$/;

function revalidateProjectRoutes(slug?: string | null) {
  revalidatePath("/");
  revalidatePath("/projects");
  revalidatePath("/sitemap.xml");
  if (slug && SAFE_SLUG_REGEX.test(slug)) {
    revalidatePath(`/projects/${slug}`);
    revalidatePath(`/projects/video/${slug}`);
    revalidatePath(`/projects/web/${slug}`);
  }
  try {
    revalidateTag("projects", { expire: 0 });
  } catch {
    // tag revalidation fallback
  }
}

function sanitizeTagsArray(rawTags: unknown, maxItemLen = 50, maxItems = 20): string[] {
  if (!Array.isArray(rawTags)) return [];
  return rawTags
    .filter((t): t is string => typeof t === "string")
    .map((t) => t.replace(/[\r\n\0]+/g, " ").trim().slice(0, maxItemLen))
    .filter(Boolean)
    .slice(0, maxItems);
}

function sanitizeGalleryUrls(rawUrls: unknown): string[] {
  if (!Array.isArray(rawUrls)) return [];
  const results: string[] = [];
  for (const item of rawUrls) {
    if (typeof item !== "string") continue;
    const sanitized = sanitizeProjectUrl(item, "Gallery Image URL", false);
    if (sanitized && !results.includes(sanitized)) {
      results.push(sanitized);
    }
    if (results.length >= 10) break;
  }
  return results;
}

function normalizeProjectRecord(record: ProjectRecord): ProjectRecord {
  const extracted = extractCaseStudyFromRecord(record);
  const recordSlug = (record.slug || "").toLowerCase();
  const recordTitle = (record.title || "").toLowerCase();
  const fallbackMatch = PORTFOLIO_DATA.showcaseProjects.find(
    (p) =>
      (p.slug && p.slug.toLowerCase() === recordSlug) ||
      p.title.toLowerCase() === recordTitle ||
      generateSlug(p.title) === recordSlug
  );

  const resolvedPriority =
    record.manual_priority !== null &&
    record.manual_priority !== undefined &&
    Number(record.manual_priority) > 0
      ? Math.floor(Number(record.manual_priority))
      : record.sort_order && Number(record.sort_order) > 0
      ? Math.floor(Number(record.sort_order))
      : null;

  return {
    ...record,
    manual_priority: resolvedPriority,
    sort_order: resolvedPriority ?? 0,
    description: extracted.description,
    role: extracted.role || fallbackMatch?.role || null,
    overview: extracted.overview || fallbackMatch?.overview || null,
    deliverables:
      extracted.deliverables.length > 0
        ? extracted.deliverables
        : fallbackMatch?.deliverables || [],
    project_subtype:
      extracted.project_subtype || fallbackMatch?.projectSubtype || null,
    highlights:
      extracted.highlights.length > 0
        ? extracted.highlights
        : fallbackMatch?.highlights || [],
    challenge: extracted.challenge || fallbackMatch?.challenge || null,
    solution: extracted.solution || fallbackMatch?.solution || null,
    impact: extracted.impact || fallbackMatch?.impact || null,
    gallery_images:
      extracted.gallery_images.length > 0
        ? extracted.gallery_images
        : fallbackMatch?.galleryImages || [],
  };
}

/**
 * Shifts existing projects of the same discipline (`video` or `web`) down by +1
 * whenever a newly created or updated project takes an already-occupied priority slot.
 * For example, if priorities 1..7 exist and a project is assigned priority 5,
 * the previous #5 becomes #6, #6 becomes #7, and #7 becomes #8.
 */
async function shiftCompetingProjectPriorities(
  supabase: NonNullable<Awaited<ReturnType<typeof createClient>>>,
  projectType: "video" | "web",
  targetPriority: number,
  excludeProjectId: string
): Promise<void> {
  if (!Number.isInteger(targetPriority) || targetPriority <= 0) {
    return;
  }

  const { data, error } = await supabase
    .from("projects")
    .select("id, manual_priority, sort_order, updated_at, created_at")
    .eq("type", projectType)
    .neq("id", excludeProjectId);

  if (error || !data || data.length === 0) {
    return;
  }

  type PriorityCandidate = {
    id: string;
    effPriority: number;
    updatedAtMs: number;
    createdAtMs: number;
  };

  const candidates: PriorityCandidate[] = [];
  for (const row of data) {
    const rawPri =
      row.manual_priority !== null &&
      row.manual_priority !== undefined &&
      Number(row.manual_priority) > 0
        ? Math.floor(Number(row.manual_priority))
        : row.sort_order !== null &&
          row.sort_order !== undefined &&
          Number(row.sort_order) > 0
        ? Math.floor(Number(row.sort_order))
        : null;

    if (rawPri !== null && rawPri >= targetPriority) {
      candidates.push({
        id: row.id,
        effPriority: rawPri,
        updatedAtMs: row.updated_at ? new Date(row.updated_at).getTime() : 0,
        createdAtMs: row.created_at ? new Date(row.created_at).getTime() : 0,
      });
    }
  }

  if (candidates.length === 0) {
    return;
  }

  // Sort ascending by current priority; if any duplicates already exist, newer stays ahead of older
  candidates.sort((a, b) => {
    if (a.effPriority !== b.effPriority) {
      return a.effPriority - b.effPriority;
    }
    if (b.updatedAtMs !== a.updatedAtMs) {
      return b.updatedAtMs - a.updatedAtMs;
    }
    if (b.createdAtMs !== a.createdAtMs) {
      return b.createdAtMs - a.createdAtMs;
    }
    return a.id.localeCompare(b.id);
  });

  // Only cascade-shift if targetPriority is actually occupied (collision at targetPriority)
  if (candidates[0].effPriority > targetPriority) {
    return;
  }

  let nextRequiredPriority = targetPriority + 1;
  const shifts: Array<{ id: string; newPriority: number }> = [];

  for (const item of candidates) {
    if (item.effPriority < nextRequiredPriority) {
      shifts.push({
        id: item.id,
        newPriority: nextRequiredPriority,
      });
      nextRequiredPriority += 1;
    } else {
      nextRequiredPriority = item.effPriority + 1;
    }
  }

  if (shifts.length === 0) {
    return;
  }

  await Promise.all(
    shifts.map(({ id, newPriority }) =>
      supabase
        .from("projects")
        .update({
          manual_priority: newPriority,
          sort_order: newPriority,
        })
        .eq("id", id)
    )
  );
}

/**
 * Retrieves a single project by ID.
 */
export async function getProjectById(id: string): Promise<ProjectRecord | null> {
  if (!UUID_REGEX.test(id.trim())) return null;
  const supabase = await createClient();
  if (!supabase) return null;

  const { data, error } = await supabase
    .from("projects")
    .select("*")
    .eq("id", id.trim())
    .single();

  if (error || !data) return null;
  return normalizeProjectRecord(data as ProjectRecord);
}

/**
 * Retrieves a single published project by its slug or UUID using the shared cached published list.
 */
export const getProjectBySlugOrId = cache(async (slugOrId: string): Promise<PortfolioProject | null> => {
  const trimmedKey = slugOrId.trim();
  const normalizedKey = trimmedKey.toLowerCase();
  const isUuid = UUID_REGEX.test(trimmedKey);
  const isSafeSlug = SAFE_SLUG_REGEX.test(trimmedKey);

  if (!isUuid && !isSafeSlug) {
    return null;
  }

  const fallbackProject = PORTFOLIO_DATA.showcaseProjects.find((p) => {
    const pSlug = (p.slug || "").toLowerCase();
    const pId = p.id.toLowerCase();
    const generatedSlug = generateSlug(p.title);
    return pSlug === normalizedKey || pId === normalizedKey || generatedSlug === normalizedKey;
  });

  const publishedProjects = await getPublishedProjects();

  const matchesKey = (p: PortfolioProject, key: string) =>
    p.id.toLowerCase() === key ||
    (p.slug || "").toLowerCase() === key ||
    generateSlug(p.title) === key;

  const directMatch =
    publishedProjects.find((p) => matchesKey(p, normalizedKey)) ||
    (fallbackProject?.slug &&
    SAFE_SLUG_REGEX.test(fallbackProject.slug) &&
    fallbackProject.slug.toLowerCase() !== normalizedKey
      ? publishedProjects.find((p) =>
          matchesKey(p, fallbackProject.slug!.toLowerCase())
        )
      : undefined);

  if (!directMatch) {
    return null;
  }

  if (fallbackProject) {
    return {
      ...fallbackProject,
      ...directMatch,
      role: directMatch.role || fallbackProject.role,
      tools: directMatch.tools && directMatch.tools.length > 0 ? directMatch.tools : fallbackProject.tools,
      deliverables:
        directMatch.deliverables && directMatch.deliverables.length > 0
          ? directMatch.deliverables
          : fallbackProject.deliverables,
      overview: directMatch.overview || fallbackProject.overview,
      projectSubtype: directMatch.projectSubtype || fallbackProject.projectSubtype,
      highlights:
        directMatch.highlights && directMatch.highlights.length > 0
          ? directMatch.highlights
          : fallbackProject.highlights,
      challenge: directMatch.challenge || fallbackProject.challenge,
      solution: directMatch.solution || fallbackProject.solution,
      impact: directMatch.impact || fallbackProject.impact,
      galleryImages:
        directMatch.galleryImages && directMatch.galleryImages.length > 0
          ? directMatch.galleryImages
          : fallbackProject.galleryImages,
    };
  }

  return directMatch;
});

/**
 * Creates a new project in the database and triggers cache revalidation.
 */
export async function createProject(input: ProjectInsert): Promise<ProjectRecord> {
  const supabase = await createClient();
  if (!supabase) {
    throw new Error("Supabase is not configured.");
  }

  if (!input.title || !input.title.trim()) {
    throw new Error("Project title is required.");
  }

  if (!input.type || !["video", "web"].includes(input.type)) {
    throw new Error("Project type must be either 'video' or 'web'.");
  }

  const slug = input.slug?.trim() || generateSlug(input.title) || `project-${Date.now()}`;
  const now = new Date().toISOString();

  const cleanVideoUrl = sanitizeProjectUrl(input.video_url, "Video URL");
  const cleanLiveUrl = sanitizeProjectUrl(input.live_url, "Live URL");
  const cleanGithubUrl = sanitizeProjectUrl(input.github_url, "GitHub URL");
  let previewImageUrl = sanitizeProjectUrl(input.preview_image_url, "Preview Image URL", true);
  let videoProvider = input.video_provider || null;
  let videoId = input.video_id || null;
  let aspectRatio =
    input.aspect_ratio && (VALID_ASPECT_RATIOS as readonly string[]).includes(input.aspect_ratio)
      ? input.aspect_ratio
      : "16:9";

  // If it's a video project, auto-resolve metadata if not already filled
  if (input.type === "video" && cleanVideoUrl) {
    const meta = await resolveVideoMetadata(cleanVideoUrl, input.title);
    videoProvider = meta.provider;
    videoId = meta.videoId;
    aspectRatio =
      input.aspect_ratio && (VALID_ASPECT_RATIOS as readonly string[]).includes(input.aspect_ratio)
        ? input.aspect_ratio
        : meta.aspectRatio;
    if (!previewImageUrl) {
      previewImageUrl = meta.thumbnailUrl;
    }
  }

  // Parse manual priority (positive integer or null)
  const manualPriority =
    input.manual_priority && Number(input.manual_priority) > 0
      ? Math.floor(Number(input.manual_priority))
      : null;

  // Normalize preview mode & embeddability for web projects
  const previewMode = input.preview_mode === "fallback" || input.can_embed === false ? "fallback" : "iframe";
  const canEmbed = input.type === "web" ? previewMode === "iframe" : (input.can_embed ?? false);

  const cleanDescription = (input.description || "").trim().slice(0, 5000);
  const cleanRole = input.role ? String(input.role).replace(/[\r\n\0]+/g, " ").trim().slice(0, 150) : null;
  const cleanOverview = input.overview ? String(input.overview).replace(/\0/g, "").trim().slice(0, 8000) : null;
  const cleanDeliverables = sanitizeTagsArray(input.deliverables, 120, 20);
  const cleanSubtype = normalizeProjectSubtype(input.project_subtype);
  const cleanHighlights = sanitizeTagsArray(input.highlights, 300, 12);
  const cleanChallenge = input.challenge ? String(input.challenge).replace(/\0/g, "").trim().slice(0, 3000) : null;
  const cleanSolution = input.solution ? String(input.solution).replace(/\0/g, "").trim().slice(0, 3000) : null;
  const cleanImpact = input.impact ? String(input.impact).replace(/\0/g, "").trim().slice(0, 1500) : null;
  const cleanGalleryImages = sanitizeGalleryUrls(input.gallery_images);

  // Explicitly whitelist allowed columns & bound string lengths to prevent mass-assignment
  const insertData: ProjectInsert = {
    type: input.type,
    title: input.title.trim().slice(0, 200),
    slug: slug.slice(0, 200),
    description: cleanDescription,
    client_name: input.client_name ? String(input.client_name).trim().slice(0, 120) : null,
    year: input.year ? String(input.year).trim().slice(0, 20) : null,
    role: cleanRole,
    overview: cleanOverview,
    deliverables: cleanDeliverables,
    project_subtype: cleanSubtype,
    highlights: cleanHighlights,
    challenge: cleanChallenge,
    solution: cleanSolution,
    impact: cleanImpact,
    gallery_images: cleanGalleryImages,
    video_url: cleanVideoUrl,
    live_url: cleanLiveUrl,
    github_url: cleanGithubUrl,
    preview_image_url: previewImageUrl,
    video_provider: videoProvider,
    video_id: videoId ? String(videoId).trim().slice(0, 100) : null,
    aspect_ratio: aspectRatio,
    tags: sanitizeTagsArray(input.tags),
    manual_priority: manualPriority,
    preview_mode: input.type === "web" ? previewMode : null,
    can_embed: canEmbed,
    is_published: Boolean(input.is_published),
    sort_order: manualPriority ?? (Number(input.sort_order) || 0),
    published_at: input.is_published ? (input.published_at || now) : null,
  };

  let { data, error } = await supabase
    .from("projects")
    .insert(insertData)
    .select()
    .single();

  // Gracefully retry if case-study, gallery, subtype, or preview_mode columns are not yet present on remote DB
  if (
    error &&
    error.message &&
    /(role|overview|deliverables|preview_mode|project_subtype|highlights|challenge|solution|impact|gallery_images)/i.test(
      error.message
    )
  ) {
    const {
      role: _r,
      overview: _o,
      deliverables: _d,
      preview_mode: _p,
      project_subtype: _ps,
      highlights: _h,
      challenge: _ch,
      solution: _so,
      impact: _im,
      gallery_images: _gi,
      ...fallbackInsert
    } = insertData;
    fallbackInsert.description = encodeCaseStudyIntoDescription(cleanDescription, {
      role: cleanRole,
      overview: cleanOverview,
      deliverables: cleanDeliverables,
      project_subtype: cleanSubtype,
      highlights: cleanHighlights,
      challenge: cleanChallenge,
      solution: cleanSolution,
      impact: cleanImpact,
      gallery_images: cleanGalleryImages,
    });
    const retry = await supabase
      .from("projects")
      .insert(fallbackInsert)
      .select()
      .single();
    data = retry.data;
    error = retry.error;
  }

  if (error) {
    throw new Error(`Failed to create project: ${error.message}`);
  }

  const normalizedCreated = normalizeProjectRecord(data as ProjectRecord);
  if (manualPriority !== null && manualPriority > 0) {
    await shiftCompetingProjectPriorities(
      supabase,
      normalizedCreated.type,
      manualPriority,
      normalizedCreated.id
    );
  }
  revalidateProjectRoutes(normalizedCreated.slug);
  return normalizedCreated;
}

/**
 * Updates an existing project and triggers cache revalidation.
 */
export async function updateProject(id: string, updates: ProjectUpdate): Promise<ProjectRecord> {
  if (!UUID_REGEX.test(id.trim())) {
    throw new Error("Invalid project ID format.");
  }
  const supabase = await createClient();
  if (!supabase) {
    throw new Error("Supabase is not configured.");
  }

  // Explicitly whitelist allowed update fields to prevent mass-assignment of id or created_at
  const updatePayload: ProjectUpdate = {};

  if (updates.type !== undefined) {
    if (!["video", "web"].includes(updates.type)) {
      throw new Error("Project type must be either 'video' or 'web'.");
    }
    updatePayload.type = updates.type;
  }
  if (updates.title !== undefined) {
    const cleanTitle = String(updates.title).trim().slice(0, 200);
    if (!cleanTitle) throw new Error("Project title cannot be empty.");
    updatePayload.title = cleanTitle;
  }
  if (updates.slug !== undefined) {
    const cleanSlug = generateSlug(String(updates.slug));
    if (cleanSlug) updatePayload.slug = cleanSlug.slice(0, 200);
  }
  if (updates.description !== undefined) {
    updatePayload.description = String(updates.description).trim().slice(0, 5000);
  }
  if (updates.client_name !== undefined) {
    updatePayload.client_name = updates.client_name
      ? String(updates.client_name).trim().slice(0, 120)
      : null;
  }
  if (updates.year !== undefined) {
    updatePayload.year = updates.year ? String(updates.year).trim().slice(0, 20) : null;
  }
  if (updates.role !== undefined) {
    updatePayload.role = updates.role
      ? String(updates.role).replace(/[\r\n\0]+/g, " ").trim().slice(0, 150)
      : null;
  }
  if (updates.overview !== undefined) {
    updatePayload.overview = updates.overview
      ? String(updates.overview).replace(/\0/g, "").trim().slice(0, 8000)
      : null;
  }
  if (updates.deliverables !== undefined) {
    updatePayload.deliverables = sanitizeTagsArray(updates.deliverables, 120, 20);
  }
  if (updates.project_subtype !== undefined) {
    updatePayload.project_subtype = normalizeProjectSubtype(updates.project_subtype);
  }
  if (updates.highlights !== undefined) {
    updatePayload.highlights = sanitizeTagsArray(updates.highlights, 300, 12);
  }
  if (updates.challenge !== undefined) {
    updatePayload.challenge = updates.challenge
      ? String(updates.challenge).replace(/\0/g, "").trim().slice(0, 3000)
      : null;
  }
  if (updates.solution !== undefined) {
    updatePayload.solution = updates.solution
      ? String(updates.solution).replace(/\0/g, "").trim().slice(0, 3000)
      : null;
  }
  if (updates.impact !== undefined) {
    updatePayload.impact = updates.impact
      ? String(updates.impact).replace(/\0/g, "").trim().slice(0, 1500)
      : null;
  }
  if (updates.gallery_images !== undefined) {
    updatePayload.gallery_images = sanitizeGalleryUrls(updates.gallery_images);
  }
  if (updates.tags !== undefined) {
    updatePayload.tags = sanitizeTagsArray(updates.tags);
  }
  if (updates.is_published !== undefined) {
    updatePayload.is_published = Boolean(updates.is_published);
  }
  if (updates.published_at !== undefined) {
    updatePayload.published_at = updates.published_at;
  }
  if (updates.sort_order !== undefined) {
    updatePayload.sort_order = Number(updates.sort_order) || 0;
  }
  if (updates.video_provider !== undefined) {
    updatePayload.video_provider = updates.video_provider;
  }
  if (updates.video_id !== undefined) {
    updatePayload.video_id = updates.video_id ? String(updates.video_id).trim().slice(0, 100) : null;
  }
  if (updates.aspect_ratio !== undefined) {
    if (!(VALID_ASPECT_RATIOS as readonly string[]).includes(updates.aspect_ratio)) {
      throw new Error("Invalid aspect ratio format.");
    }
    updatePayload.aspect_ratio = updates.aspect_ratio;
  }

  if (updates.video_url !== undefined) {
    updatePayload.video_url = sanitizeProjectUrl(updates.video_url, "Video URL");
  }
  if (updates.live_url !== undefined) {
    updatePayload.live_url = sanitizeProjectUrl(updates.live_url, "Live URL");
  }
  if (updates.github_url !== undefined) {
    updatePayload.github_url = sanitizeProjectUrl(updates.github_url, "GitHub URL");
  }
  if (updates.preview_image_url !== undefined) {
    updatePayload.preview_image_url = sanitizeProjectUrl(
      updates.preview_image_url,
      "Preview Image URL",
      true
    );
  }

  const needsExistingCheck =
    (updates.is_published === true && !updates.published_at) ||
    Boolean(updatePayload.video_url) ||
    updates.manual_priority !== undefined;
  const existingRecord = needsExistingCheck ? await getProjectById(id) : null;

  if (updates.is_published === true && !updates.published_at && existingRecord && !existingRecord.published_at) {
    updatePayload.published_at = new Date().toISOString();
  }

  // If manual priority is specified, normalize and mirror to sort_order
  let updatedManualPriority: number | null | undefined = undefined;
  if (updates.manual_priority !== undefined) {
    const manualPriority =
      updates.manual_priority && Number(updates.manual_priority) > 0
        ? Math.floor(Number(updates.manual_priority))
        : null;
    updatedManualPriority = manualPriority;
    updatePayload.manual_priority = manualPriority;
    updatePayload.sort_order = manualPriority ?? 0;
  }

  // Synchronize preview_mode and can_embed
  if (updates.preview_mode !== undefined) {
    const mode = updates.preview_mode === "fallback" ? "fallback" : "iframe";
    updatePayload.preview_mode = mode;
    updatePayload.can_embed = mode === "iframe";
  } else if (updates.can_embed !== undefined) {
    updatePayload.preview_mode = updates.can_embed ? "iframe" : "fallback";
  }

  // Re-resolve video metadata automatically if URL changed or metadata/thumbnail is missing
  const effectiveType = updates.type ?? existingRecord?.type;
  if (effectiveType === "video" && updatePayload.video_url) {
    const urlChanged =
      !existingRecord || existingRecord.video_url !== updatePayload.video_url;
    const missingMeta =
      !updatePayload.video_id ||
      !updatePayload.video_provider ||
      updatePayload.video_provider === "other" ||
      !updatePayload.preview_image_url;

    if (urlChanged || missingMeta) {
      const meta = await resolveVideoMetadata(
        updatePayload.video_url,
        updates.title || existingRecord?.title || ""
      );
      if (urlChanged || !updatePayload.video_provider || updatePayload.video_provider === "other") {
        updatePayload.video_provider = meta.provider;
      }
      if (urlChanged || !updatePayload.video_id) {
        updatePayload.video_id = meta.videoId;
      }
      if (!updatePayload.preview_image_url) {
        updatePayload.preview_image_url = meta.thumbnailUrl;
      }
    }
  }

  let { data, error } = await supabase
    .from("projects")
    .update(updatePayload)
    .eq("id", id)
    .select()
    .single();

  // Gracefully retry if case-study, gallery, subtype, or preview_mode columns are not yet present on remote DB
  if (
    error &&
    error.message &&
    /(role|overview|deliverables|preview_mode|project_subtype|highlights|challenge|solution|impact|gallery_images)/i.test(
      error.message
    )
  ) {
    const {
      role: _r,
      overview: _o,
      deliverables: _d,
      preview_mode: _p,
      project_subtype: _ps,
      highlights: _h,
      challenge: _ch,
      solution: _so,
      impact: _im,
      gallery_images: _gi,
      ...fallbackPayload
    } = updatePayload;
    if (
      updatePayload.description !== undefined ||
      updatePayload.role !== undefined ||
      updatePayload.overview !== undefined ||
      updatePayload.deliverables !== undefined ||
      updatePayload.project_subtype !== undefined ||
      updatePayload.highlights !== undefined ||
      updatePayload.challenge !== undefined ||
      updatePayload.solution !== undefined ||
      updatePayload.impact !== undefined ||
      updatePayload.gallery_images !== undefined
    ) {
      const existing = await getProjectById(id);
      const baseDesc =
        updatePayload.description !== undefined
          ? updatePayload.description
          : existing?.description || "";
      fallbackPayload.description = encodeCaseStudyIntoDescription(baseDesc, {
        role:
          updatePayload.role !== undefined ? updatePayload.role : existing?.role || null,
        overview:
          updatePayload.overview !== undefined
            ? updatePayload.overview
            : existing?.overview || null,
        deliverables:
          updatePayload.deliverables !== undefined
            ? updatePayload.deliverables
            : existing?.deliverables || [],
        project_subtype:
          updatePayload.project_subtype !== undefined
            ? updatePayload.project_subtype
            : existing?.project_subtype || null,
        highlights:
          updatePayload.highlights !== undefined
            ? updatePayload.highlights
            : existing?.highlights || [],
        challenge:
          updatePayload.challenge !== undefined
            ? updatePayload.challenge
            : existing?.challenge || null,
        solution:
          updatePayload.solution !== undefined
            ? updatePayload.solution
            : existing?.solution || null,
        impact:
          updatePayload.impact !== undefined
            ? updatePayload.impact
            : existing?.impact || null,
        gallery_images:
          updatePayload.gallery_images !== undefined
            ? updatePayload.gallery_images
            : existing?.gallery_images || [],
      });
    }
    const retry = await supabase
      .from("projects")
      .update(fallbackPayload)
      .eq("id", id)
      .select()
      .single();
    data = retry.data;
    error = retry.error;
  }

  if (error) {
    throw new Error(`Failed to update project: ${error.message}`);
  }

  const normalizedUpdated = normalizeProjectRecord(data as ProjectRecord);
  const priorityOrTypeChanged =
    !existingRecord ||
    existingRecord.manual_priority !== updatedManualPriority ||
    existingRecord.type !== normalizedUpdated.type;
  if (
    updatedManualPriority !== undefined &&
    updatedManualPriority !== null &&
    updatedManualPriority > 0 &&
    priorityOrTypeChanged
  ) {
    await shiftCompetingProjectPriorities(
      supabase,
      normalizedUpdated.type,
      updatedManualPriority,
      normalizedUpdated.id
    );
  }
  revalidateProjectRoutes(normalizedUpdated.slug);
  return normalizedUpdated;
}

/**
 * Deletes a project.
 */
export async function deleteProject(id: string): Promise<boolean> {
  if (!UUID_REGEX.test(id.trim())) {
    throw new Error("Invalid project ID format.");
  }
  const supabase = await createClient();
  if (!supabase) {
    throw new Error("Supabase is not configured.");
  }

  const existing = await getProjectById(id.trim());
  const { error } = await supabase.from("projects").delete().eq("id", id.trim());
  if (error) {
    throw new Error(`Failed to delete project: ${error.message}`);
  }

  revalidateProjectRoutes(existing?.slug);
  return true;
}

/**
 * Toggles a project's published state.
 */
export async function togglePublishProject(id: string, currentState: boolean): Promise<ProjectRecord> {
  const newState = !currentState;
  return updateProject(id, {
    is_published: newState,
    published_at: newState ? new Date().toISOString() : null,
  });
}

/**
 * Admin-only draft/live preview lookup by slug or UUID (ignores `is_published` filter).
 * Strictly verifies admin session first so unpublished drafts are never leaked publicly.
 */
export async function getProjectBySlugOrIdForAdminPreview(
  slugOrId: string
): Promise<{ project: PortfolioProject; isDraft: boolean; recordId: string } | null> {
  const trimmedKey = slugOrId.trim();
  const isUuid = UUID_REGEX.test(trimmedKey);
  const isSafeSlug = SAFE_SLUG_REGEX.test(trimmedKey);
  if (!isUuid && !isSafeSlug) {
    return null;
  }

  const { user, isAdmin } = await verifyAdminSession();
  if (!user || !isAdmin) {
    return null;
  }

  const supabase = await createClient();
  if (!supabase) {
    return null;
  }

  const { data, error } = isUuid
    ? await supabase.from("projects").select("*").eq("id", trimmedKey).maybeSingle()
    : await supabase.from("projects").select("*").eq("slug", trimmedKey).maybeSingle();

  if (error || !data) {
    return null;
  }

  const normalized = normalizeProjectRecord(data as ProjectRecord);
  return {
    project: mapProjectRecordToPortfolio(normalized),
    isDraft: !normalized.is_published,
    recordId: normalized.id,
  };
}

/**
 * Persists a drag-and-drop priority order for a single discipline (`video` or `web`).
 * Clears `manual_priority` on the batch first, then assigns sequential 1..N priorities
 * in order so the PostgreSQL priority-shift trigger never collides with stale ranks.
 */
export async function reorderProjectPriorities(
  discipline: "video" | "web",
  orderedIds: string[]
): Promise<{ updatedCount: number }> {
  const supabase = await createClient();
  if (!supabase) {
    throw new Error("Supabase is not configured.");
  }

  const uniqueValidIds = Array.from(
    new Set(
      orderedIds
        .map((id) => id.trim())
        .filter((id) => UUID_REGEX.test(id))
    )
  ).slice(0, 100);

  if (uniqueValidIds.length === 0) {
    throw new Error("At least one valid project ID is required for reordering.");
  }

  // Step 1: Clear priorities on the reordered group (NULL does not fire trg_shift_project_priorities)
  const { error: clearError } = await supabase
    .from("projects")
    .update({ manual_priority: null, sort_order: 0 })
    .eq("type", discipline)
    .in("id", uniqueValidIds);

  if (clearError) {
    throw new Error(`Failed to reset priorities before reordering: ${clearError.message}`);
  }

  // Step 2: Assign 1..N sequentially so every rank lands deterministically
  for (let i = 0; i < uniqueValidIds.length; i += 1) {
    const rank = i + 1;
    const { error: stepError } = await supabase
      .from("projects")
      .update({ manual_priority: rank, sort_order: rank })
      .eq("id", uniqueValidIds[i])
      .eq("type", discipline);

    if (stepError) {
      throw new Error(`Failed to save priority #${rank}: ${stepError.message}`);
    }
  }

  revalidateProjectRoutes();
  return { updatedCount: uniqueValidIds.length };
}

