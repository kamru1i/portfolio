import { Database, ProjectType, VideoProvider, AspectRatio, WebPreviewMode } from "./database";
import { PORTFOLIO_DATA, PortfolioProject } from "@/lib/portfolio-data";

export type { ProjectType, VideoProvider, AspectRatio, WebPreviewMode };

export type ProjectRecord = Database["public"]["Tables"]["projects"]["Row"];
export type ProjectInsert = Database["public"]["Tables"]["projects"]["Insert"];
export type ProjectUpdate = Database["public"]["Tables"]["projects"]["Update"];

export type VideoMetaStatus = "available" | "pending" | "unavailable" | "error";

export interface ResolvedVideoMeta {
  provider: VideoProvider;
  videoId: string | null;
  thumbnailUrl: string | null;
  aspectRatio: AspectRatio;
  title?: string | null;
  embedUrl: string | null;
  status: VideoMetaStatus;
  errorDetails?: string | null;
}

const CASE_STUDY_META_REGEX = /\n*\s*<!--CASE_STUDY_META:([\s\S]*?)-->\s*$/;

export interface ExtractedCaseStudyFields {
  description: string;
  role: string | null;
  overview: string | null;
  deliverables: string[];
  project_subtype: string | null;
  highlights: string[];
  challenge: string | null;
  solution: string | null;
  impact: string | null;
  gallery_images: string[];
}

export interface CaseStudyMetaInput {
  role?: string | null;
  overview?: string | null;
  deliverables?: string[] | null;
  project_subtype?: string | null;
  highlights?: string[] | null;
  challenge?: string | null;
  solution?: string | null;
  impact?: string | null;
  gallery_images?: string[] | null;
}

function cleanStringList(input: unknown): string[] {
  if (!Array.isArray(input)) return [];
  return input
    .filter((item): item is string => typeof item === "string")
    .map((item) => item.trim())
    .filter(Boolean);
}

/**
 * Extracts Case Study fields from a ProjectRecord, supporting both native PostgreSQL columns
 * and transparent metadata encoding if the remote database migration has not been applied yet.
 */
export function extractCaseStudyFromRecord(record: {
  description?: string | null;
  role?: string | null;
  overview?: string | null;
  deliverables?: string[] | null;
  project_subtype?: string | null;
  highlights?: string[] | null;
  challenge?: string | null;
  solution?: string | null;
  impact?: string | null;
  gallery_images?: string[] | null;
}): ExtractedCaseStudyFields {
  const rawDesc = record.description || "";
  const match = rawDesc.match(CASE_STUDY_META_REGEX);

  let parsedRole: string | null = null;
  let parsedOverview: string | null = null;
  let parsedDeliverables: string[] = [];
  let parsedSubtype: string | null = null;
  let parsedHighlights: string[] = [];
  let parsedChallenge: string | null = null;
  let parsedSolution: string | null = null;
  let parsedImpact: string | null = null;
  let parsedGalleryImages: string[] = [];
  let cleanDescription = rawDesc;

  if (match && match[1]) {
    cleanDescription = rawDesc.replace(CASE_STUDY_META_REGEX, "").trim();
    try {
      const parsed = JSON.parse(match[1]);
      if (parsed && typeof parsed === "object") {
        if (typeof parsed.role === "string" && parsed.role.trim()) {
          parsedRole = parsed.role.trim();
        }
        if (typeof parsed.overview === "string" && parsed.overview.trim()) {
          parsedOverview = parsed.overview.trim();
        }
        parsedDeliverables = cleanStringList(parsed.deliverables);
        if (typeof parsed.project_subtype === "string" && parsed.project_subtype.trim()) {
          parsedSubtype = parsed.project_subtype.trim();
        }
        parsedHighlights = cleanStringList(parsed.highlights);
        if (typeof parsed.challenge === "string" && parsed.challenge.trim()) {
          parsedChallenge = parsed.challenge.trim();
        }
        if (typeof parsed.solution === "string" && parsed.solution.trim()) {
          parsedSolution = parsed.solution.trim();
        }
        if (typeof parsed.impact === "string" && parsed.impact.trim()) {
          parsedImpact = parsed.impact.trim();
        }
        parsedGalleryImages = cleanStringList(parsed.gallery_images);
      }
    } catch {
      // Ignore malformed metadata comment
    }
  }

  const nativeDeliverables = cleanStringList(record.deliverables);
  const nativeHighlights = cleanStringList(record.highlights);
  const nativeGallery = cleanStringList(record.gallery_images);

  return {
    description: cleanDescription,
    role: record.role?.trim() || parsedRole || null,
    overview: record.overview?.trim() || parsedOverview || null,
    deliverables: nativeDeliverables.length > 0 ? nativeDeliverables : parsedDeliverables,
    project_subtype: record.project_subtype?.trim() || parsedSubtype || null,
    highlights: nativeHighlights.length > 0 ? nativeHighlights : parsedHighlights,
    challenge: record.challenge?.trim() || parsedChallenge || null,
    solution: record.solution?.trim() || parsedSolution || null,
    impact: record.impact?.trim() || parsedImpact || null,
    gallery_images: nativeGallery.length > 0 ? nativeGallery : parsedGalleryImages,
  };
}

/**
 * Encodes Case Study fields into description as a fallback when the remote DB schema
 * has not yet added the dedicated case study / gallery / subtype columns.
 */
export function encodeCaseStudyIntoDescription(
  description: string,
  roleOrMeta?: string | CaseStudyMetaInput | null,
  overview?: string | null,
  deliverables?: string[] | null
): string {
  const cleanDesc = (description || "").replace(CASE_STUDY_META_REGEX, "").trim();
  const meta: CaseStudyMetaInput =
    roleOrMeta && typeof roleOrMeta === "object"
      ? roleOrMeta
      : { role: roleOrMeta, overview, deliverables };

  const payload: Record<string, unknown> = {};
  if (meta.role?.trim()) payload.role = meta.role.trim();
  if (meta.overview?.trim()) payload.overview = meta.overview.trim();
  const deliv = cleanStringList(meta.deliverables);
  if (deliv.length > 0) payload.deliverables = deliv;
  if (meta.project_subtype?.trim()) payload.project_subtype = meta.project_subtype.trim();
  const highlights = cleanStringList(meta.highlights);
  if (highlights.length > 0) payload.highlights = highlights;
  if (meta.challenge?.trim()) payload.challenge = meta.challenge.trim();
  if (meta.solution?.trim()) payload.solution = meta.solution.trim();
  if (meta.impact?.trim()) payload.impact = meta.impact.trim();
  const gallery = cleanStringList(meta.gallery_images);
  if (gallery.length > 0) payload.gallery_images = gallery;

  if (Object.keys(payload).length === 0) {
    return cleanDesc;
  }

  return `${cleanDesc}\n\n<!--CASE_STUDY_META:${JSON.stringify(payload)}-->`;
}

const LEGACY_ASSET_REWRITES: Record<string, string> = {
  "/images/Kamrul-I.png": "/images/Kamrul-I.webp",
  "/images/work-1-biqolpo.png": "/images/work-1-biqolpo.webp",
  "/images/web-projects/web-project-1.png": "/images/web-projects/web-project-1.webp",
  "/images/web-projects/web-project-2.png": "/images/web-projects/web-project-2.webp",
  "/images/web-projects/web-project-3.png": "/images/web-projects/web-project-3.webp",
  "/images/web-projects/web-project-4.png": "/images/web-projects/web-project-4.webp",
  "/images/web-projects/web-project-5.png": "/images/web-projects/web-project-5.webp",
  "/images/web-projects/web-project-6.png": "/images/web-projects/web-project-6.webp",
};

export function normalizeLegacyLocalAssetUrl(url?: string | null): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  return LEGACY_ASSET_REWRITES[trimmed] || trimmed;
}

/**
 * Adapter function that maps a database ProjectRecord to the UI PortfolioProject model,
 * ensuring 100% backward and visual compatibility with Video & Web project card components.
 */
export function mapProjectRecordToPortfolio(record: ProjectRecord): PortfolioProject {
  const isEmbed = record.preview_mode ? record.preview_mode === "iframe" : record.can_embed;
  const fallbackMatch = PORTFOLIO_DATA.showcaseProjects.find(
    (p) =>
      (record.slug && p.slug === record.slug) ||
      (record.live_url && p.liveUrl === record.live_url)
  );
  const defaultThumb =
    fallbackMatch?.thumbnail ||
    (record.type === "video" ? "/images/work-1-biqolpo.webp" : "/images/web-projects/web-project-1.webp");

  const extracted = extractCaseStudyFromRecord(record);
  const resolvedTags = record.tags || [];
  const normalizedPreviewImage = normalizeLegacyLocalAssetUrl(record.preview_image_url);

  return {
    id: record.id,
    slug: record.slug || undefined,
    type: record.type,
    title: record.title,
    client: record.client_name || undefined,
    year: record.year || "",
    description: extracted.description,
    role: extracted.role || fallbackMatch?.role || undefined,
    overview: extracted.overview || fallbackMatch?.overview || undefined,
    deliverables:
      extracted.deliverables.length > 0
        ? extracted.deliverables
        : fallbackMatch?.deliverables || undefined,
    projectSubtype: extracted.project_subtype || fallbackMatch?.projectSubtype || undefined,
    highlights:
      extracted.highlights.length > 0
        ? extracted.highlights
        : fallbackMatch?.highlights || undefined,
    challenge: extracted.challenge || fallbackMatch?.challenge || undefined,
    solution: extracted.solution || fallbackMatch?.solution || undefined,
    impact: extracted.impact || fallbackMatch?.impact || undefined,
    galleryImages:
      extracted.gallery_images.length > 0
        ? extracted.gallery_images.map((img) => normalizeLegacyLocalAssetUrl(img) || img)
        : fallbackMatch?.galleryImages || undefined,
    tools:
      resolvedTags.length > 0
        ? resolvedTags
        : fallbackMatch?.tools || undefined,
    thumbnail: normalizedPreviewImage || defaultThumb,
    previewImageUrl: normalizedPreviewImage || undefined,
    videoUrl: record.video_url || undefined,
    videoType: record.video_provider || "other",
    format: record.aspect_ratio,
    aspect: record.aspect_ratio === "9:16" ? "small" : "large",
    githubUrl: record.github_url || undefined,
    liveUrl: record.live_url || undefined,
    canEmbed: isEmbed,
    previewMode: (record.preview_mode as "iframe" | "fallback") || (isEmbed ? "iframe" : "fallback"),
    tags: resolvedTags,
    published: record.is_published,
    order: record.sort_order,
    manualPriority: record.manual_priority ?? (record.sort_order > 0 ? record.sort_order : null),
    publishedAt: record.published_at || undefined,
    createdAt: record.created_at || undefined,
  };
}

export { compareProjectsByPriorityAndRecency } from "@/lib/project-sort";

