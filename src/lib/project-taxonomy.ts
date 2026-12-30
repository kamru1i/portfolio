import type { PortfolioProject } from "./portfolio-data";

export type WebProjectSubtype =
  | "full-stack"
  | "web-app"
  | "desktop-app"
  | "extension"
  | "wordpress"
  | "ai-tool"
  | "it-system";

export type VideoProjectSubtype =
  | "commercial"
  | "social-reel"
  | "ai-video"
  | "documentary"
  | "motion-graphics"
  | "tech-review";

export type ProjectSubtype = WebProjectSubtype | VideoProjectSubtype;

export type WebArchiveCategoryId =
  | "all"
  | "full-stack"
  | "desktop-extensions"
  | "wordpress"
  | "ai-tools"
  | "it-systems";

export interface SubtypeDefinition {
  id: ProjectSubtype;
  label: string;
  shortLabel: string;
  discipline: "web" | "video";
  archiveCategory?: Exclude<WebArchiveCategoryId, "all">;
}

export const WEB_SUBTYPE_OPTIONS: readonly SubtypeDefinition[] = [
  {
    id: "full-stack",
    label: "Full-Stack Platform",
    shortLabel: "Full-Stack",
    discipline: "web",
    archiveCategory: "full-stack",
  },
  {
    id: "web-app",
    label: "Web Application",
    shortLabel: "Web App",
    discipline: "web",
    archiveCategory: "full-stack",
  },
  {
    id: "desktop-app",
    label: "Desktop & Cross-Platform App",
    shortLabel: "Desktop App",
    discipline: "web",
    archiveCategory: "desktop-extensions",
  },
  {
    id: "extension",
    label: "Extension & Plugin",
    shortLabel: "Extension",
    discipline: "web",
    archiveCategory: "desktop-extensions",
  },
  {
    id: "wordpress",
    label: "WordPress / CMS",
    shortLabel: "WordPress",
    discipline: "web",
    archiveCategory: "wordpress",
  },
  {
    id: "ai-tool",
    label: "AI & Creative Tool",
    shortLabel: "AI / Tool",
    discipline: "web",
    archiveCategory: "ai-tools",
  },
  {
    id: "it-system",
    label: "IT & Infrastructure",
    shortLabel: "IT System",
    discipline: "web",
    archiveCategory: "it-systems",
  },
] as const;

export const VIDEO_SUBTYPE_OPTIONS: readonly SubtypeDefinition[] = [
  {
    id: "commercial",
    label: "Commercial & Brand Film",
    shortLabel: "Brand Film",
    discipline: "video",
  },
  {
    id: "social-reel",
    label: "Social Reel & Short-Form",
    shortLabel: "Social Reel",
    discipline: "video",
  },
  {
    id: "ai-video",
    label: "AI-Assisted Video",
    shortLabel: "AI Video",
    discipline: "video",
  },
  {
    id: "documentary",
    label: "Documentary & Visual Essay",
    shortLabel: "Documentary",
    discipline: "video",
  },
  {
    id: "motion-graphics",
    label: "Motion & Kinetic Edit",
    shortLabel: "Motion / 3D",
    discipline: "video",
  },
  {
    id: "tech-review",
    label: "Tech & Creator Breakdown",
    shortLabel: "Breakdown",
    discipline: "video",
  },
] as const;

export const ALL_SUBTYPE_OPTIONS: readonly SubtypeDefinition[] = [
  ...WEB_SUBTYPE_OPTIONS,
  ...VIDEO_SUBTYPE_OPTIONS,
];

export const VALID_PROJECT_SUBTYPES = new Set<string>(
  ALL_SUBTYPE_OPTIONS.map((item) => item.id)
);

export const WEB_ARCHIVE_CATEGORIES: readonly {
  id: WebArchiveCategoryId;
  label: string;
}[] = [
  { id: "all", label: "All Web" },
  { id: "full-stack", label: "Full-Stack" },
  { id: "desktop-extensions", label: "Desktop & Extensions" },
  { id: "wordpress", label: "WordPress" },
  { id: "ai-tools", label: "AI & Tools" },
  { id: "it-systems", label: "IT & Systems" },
] as const;

export function normalizeProjectSubtype(
  value?: string | null
): ProjectSubtype | null {
  if (!value) return null;
  const trimmed = value.trim().toLowerCase();
  if (VALID_PROJECT_SUBTYPES.has(trimmed)) {
    return trimmed as ProjectSubtype;
  }
  return null;
}

/**
 * Resolves a project's multi-discipline subtype using its explicit `projectSubtype`
 * when configured, or smart keyword/tag inference for existing records.
 */
export function resolveProjectSubtype(
  project: Pick<
    PortfolioProject,
    "type" | "title" | "category" | "description" | "tags" | "tools" | "format" | "projectSubtype"
  >
): ProjectSubtype {
  const explicit = normalizeProjectSubtype(project.projectSubtype);
  if (explicit) return explicit;

  const haystack = [
    project.title,
    project.category,
    project.description,
    ...(project.tags || []),
    ...(project.tools || []),
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  if (project.type === "web") {
    if (
      /\b(cep|extension|manifest v3|chrome extension|plugin|premiere pro)\b/.test(
        haystack
      )
    ) {
      return "extension";
    }
    if (/\b(tauri|rust|electron|capacitor|desktop app|desktop)\b/.test(haystack)) {
      return "desktop-app";
    }
    if (/\b(wordpress|elementor|woocommerce)\b/.test(haystack)) {
      return "wordpress";
    }
    if (
      /\b(cpanel|dns|ssl|vpn|cctv|it infrastructure|sysops)\b/.test(haystack)
    ) {
      return "it-system";
    }
    if (
      /\b(gemini|openai|llm|ai |canvas|generator|photocard|studio|rtmp)\b/.test(
        haystack
      )
    ) {
      return "ai-tool";
    }
    if (
      /\b(next\.?js|supabase|postgresql|prisma|mongodb|express|hono|firebase|full[- ]?stack)\b/.test(
        haystack
      )
    ) {
      return "full-stack";
    }
    return "web-app";
  }

  // Video discipline inference
  if (/\b(veo|sora|kling|higgsfield|ai[- ]?assisted|generative|biqolpo)\b/.test(haystack)) {
    return "ai-video";
  }
  if (/\b(3d|kinetic|motion graphics|vfx|compositing|after effects)\b/.test(haystack)) {
    return "motion-graphics";
  }
  if (/\b(documentary|visual essay|awareness|investigative)\b/.test(haystack)) {
    return "documentary";
  }
  if (/\b(review|analysis|benchmark|breakdown|worthy|capcut)\b/.test(haystack)) {
    return "tech-review";
  }
  if (
    project.format === "9:16" ||
    /\b(reel|shorts|promo|automotive|social media|vertical)\b/.test(haystack)
  ) {
    return "social-reel";
  }
  return "commercial";
}

export function getSubtypeDefinition(
  project: Pick<
    PortfolioProject,
    "type" | "title" | "category" | "description" | "tags" | "tools" | "format" | "projectSubtype"
  >
): SubtypeDefinition {
  const id = resolveProjectSubtype(project);
  return (
    ALL_SUBTYPE_OPTIONS.find((item) => item.id === id) ||
    (project.type === "video" ? VIDEO_SUBTYPE_OPTIONS[0] : WEB_SUBTYPE_OPTIONS[0])
  );
}

export function getWebArchiveCategory(
  project: Pick<
    PortfolioProject,
    "type" | "title" | "category" | "description" | "tags" | "tools" | "format" | "projectSubtype"
  >
): Exclude<WebArchiveCategoryId, "all"> {
  const def = getSubtypeDefinition(project);
  return def.archiveCategory || "full-stack";
}

const DEFAULT_HIGHLIGHTS_BY_SUBTYPE: Record<ProjectSubtype, string[]> = {
  "full-stack": [
    "Engineered end-to-end full-stack architecture with typed APIs, relational data modeling, and responsive UI states.",
    "Implemented secure authentication, server-side validation, and resilient database synchronization.",
    "Translated editorial design tokens into accessible, modular React/Next.js component hierarchies.",
    "Optimized Core Web Vitals, caching headers, SEO structured metadata, and production deployment pipelines.",
  ],
  "web-app": [
    "Designed clean, responsive multi-device interfaces across desktop, tablet, and mobile viewports.",
    "Structured modular component architecture with strict TypeScript types and predictable state management.",
    "Integrated interactive client workflows, form validation, and resilient error handling.",
    "Verified cross-browser compatibility, asset loading performance, and semantic accessibility.",
  ],
  "desktop-app": [
    "Architected an offline-first desktop and web workflow with resilient background sync and role-based access.",
    "Integrated native OS capabilities (system tray, desktop notifications, and auto-updates) using Tauri v2 & Rust.",
    "Engineered real-time operational tracking dashboards built for daily corporate reliability.",
    "Hardened local state persistence, compliance validation rules, and zero-downtime release packaging.",
  ],
  extension: [
    "Engineered a native host-integrated extension architecture with strict Content Security Policy compliance.",
    "Built fast, non-blocking UI controls directly inside the target host environment for real daily workflows.",
    "Implemented zero-cloud local storage, structured JSON import/export backup, and deterministic automation.",
    "Optimized performance-critical paths and graceful edge-case handling across host version updates.",
  ],
  wordpress: [
    "Built and customized modular WordPress & Elementor Pro layouts tailored to business conversion goals.",
    "Configured domain DNS, SSL certificates, caching layers, and cPanel hosting reliability.",
    "Hardened CMS security with scheduled backups, plugin compatibility QA, and malware prevention.",
    "Delivered editor-friendly content workflows and technical SEO metadata optimization.",
  ],
  "ai-tool": [
    "Designed a fast, interactive creative-tech workspace connecting visual canvas or AI pipelines to clean UX.",
    "Engineered client-side rendering, export pipelines, or structured generative AI workflows with low latency.",
    "Added intuitive controls, presets, and deterministic validation to keep creative output consistent.",
    "Optimized browser memory usage, high-DPI output fidelity, and smooth responsive interactions.",
  ],
  "it-system": [
    "Administered multi-domain web hosting, DNS routing, SSL lifecycles, and cPanel/Outlook mail infrastructure.",
    "Implemented proactive website uptime monitoring, malware cleanup, and security hardening routines.",
    "Configured reliable employee VPN access, office LAN/Wi-Fi networking, and workstation diagnostics.",
    "Maintained structured operational documentation, renewal tracking, and preventative maintenance logs.",
  ],
  commercial: [
    "Shaped raw commercial footage into a tightly paced narrative aligned with brand voice and visual rhythm.",
    "Executed balanced color correction and cinematic color grading for cohesive exposure and tone.",
    "Refined dialogue clarity, foley accents, and layered music mixing for broadcast-grade audio depth.",
    "Mastered final renders across widescreen and social ratios with clean motion titles and brand lockups.",
  ],
  "social-reel": [
    "Engineered high-retention vertical pacing with strong opening hooks, beat-matched cuts, and speed ramps.",
    "Built punchy kinetic captions, lower thirds, and visual callouts designed for silent and mobile viewing.",
    "Enhanced voiceover clarity and layered custom SFX to elevate rhythm and viewer watch-time.",
    "Exported platform-tuned masters optimized for Reels, TikTok, and YouTube Shorts compression.",
  ],
  "ai-video": [
    "Developed visual concepts, scene breakdowns, and structured prompt architectures for generative video models.",
    "Synthesized cohesive AI scenes, key visuals, and voiceovers while maintaining character and lighting continuity.",
    "Blended generated footage with traditional NLE timeline assembly, pacing refinement, and motion compositing.",
    "Applied unified color grading and sound design so hybrid AI shots read seamlessly as cinema.",
  ],
  documentary: [
    "Structured investigative narration and archival/B-roll sequences to sustain emotional and intellectual flow.",
    "Restored and mastered voiceover audio with noise reduction, EQ balancing, and atmospheric soundscapes.",
    "Crafted filmic color palettes and visual pacing tailored to long-form viewer immersion.",
    "Integrated clean explanatory graphics, subtle data callouts, and accurate subtitle synchronization.",
  ],
  "motion-graphics": [
    "Designed expressive kinetic typography, 3D motion accents, and custom graphic overlays in After Effects.",
    "Synchronized keyframe velocity curves and visual transitions tightly to soundtrack rhythm and beats.",
    "Composited multi-layered visual effects, masking, and lighting cues for crisp depth and polish.",
    "Delivered crisp high-bitrate masters preserving razor-sharp typography across mobile and 4K screens.",
  ],
  "tech-review": [
    "Structured clear technical comparisons, real-world benchmarks, and visual proof segments for creators.",
    "Designed clean screen-capture callouts, comparison graphics, and chapter pacing for high clarity.",
    "Mastered crisp talking-head voice audio with noise removal and balanced background music ducking.",
    "Produced high-CTR thumbnail framing and platform-ready 16:9 exports for YouTube retention.",
  ],
};

/**
 * Returns per-project custom highlights if configured, or subtype-tailored defaults
 * instead of one-size-fits-all boilerplate.
 */
export function resolveProjectHighlights(project: PortfolioProject): string[] {
  if (Array.isArray(project.highlights) && project.highlights.length > 0) {
    return project.highlights;
  }
  const subtype = resolveProjectSubtype(project);
  return DEFAULT_HIGHLIGHTS_BY_SUBTYPE[subtype];
}

/**
 * Case-insensitive search matcher across title, client, description, category, tags, tools, and subtype label.
 */
export function matchesProjectSearch(
  project: PortfolioProject,
  rawQuery: string
): boolean {
  const query = rawQuery.trim().toLowerCase();
  if (!query) return true;

  const subtypeDef = getSubtypeDefinition(project);
  const searchable = [
    project.title,
    project.client,
    project.category,
    project.description,
    project.role,
    subtypeDef.label,
    subtypeDef.shortLabel,
    ...(project.tags || []),
    ...(project.tools || []),
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  return query
    .split(/\s+/)
    .filter(Boolean)
    .every((token) => searchable.includes(token));
}
