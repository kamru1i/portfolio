import { notFound } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { Metadata } from "next";
import { ArrowLeft, ArrowRight, ArrowUpRight, Check, Film } from "lucide-react";
import {
  getProjectBySlugOrId,
  getProjectBySlugOrIdForAdminPreview,
  getPublishedProjects,
} from "@/lib/projects-service";
import {
  getSubtypeDefinition,
  resolveProjectHighlights,
} from "@/lib/project-taxonomy";
import { resolvePlayableEmbedUrl } from "@/lib/video-metadata";
import {
  isNextImageOptimizedUrl,
  serializeJsonLd,
  toSafeExternalUrl,
  toSafeOgImageUrl,
} from "@/lib/url-utils";
import { Navigation } from "@/components/layout/Navigation";
import { CurtainFooter } from "@/components/layout/CurtainFooter";
import { HairlineRule } from "@/components/common/HairlineRule";
import { AnalyticsViewTracker } from "@/components/common/AnalyticsViewTracker";
import { ProjectGalleryGrid } from "@/components/works/ProjectGalleryGrid";
import { CopyShareLinkButton } from "@/components/works/CopyShareLinkButton";

export const revalidate = 60;

interface VideoProjectPageProps {
  params: Promise<{ slug: string }>;
  searchParams?: Promise<{ preview?: string }>;
}

export async function generateStaticParams() {
  const projects = await getPublishedProjects();
  return projects
    .filter((p) => p.type === "video")
    .map((p) => ({
      slug: p.slug || p.id,
    }));
}

export async function generateMetadata({
  params,
}: VideoProjectPageProps): Promise<Metadata> {
  const { slug } = await params;
  const project = await getProjectBySlugOrId(slug);

  if (!project || project.type !== "video") {
    return {
      title: "Video Project Preview",
      robots: { index: false, follow: false },
    };
  }

  const canonicalSlug = project.slug || project.id;
  const canonicalUrl = `https://kamrulislam.me/projects/video/${canonicalSlug}`;

  return {
    title: `${project.title} — Video Editing & Post-Production Case Study`,
    description: project.description,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      siteName: "Kamrul Islam",
      title: `Kamrul Islam — ${project.title} (Video)`,
      description: project.description,
      url: canonicalUrl,
      type: "video.other",
    },
    twitter: {
      card: "summary_large_image",
      title: `Kamrul Islam — ${project.title} (Video)`,
      description: project.description,
    },
  };
}

function getVideoPlayerContainerClasses(format: string): string {
  switch (format) {
    case "9:16":
      return "w-full max-w-[420px] aspect-9/16";
    case "1:1":
      return "w-full max-w-[680px] aspect-square";
    case "4:3":
      return "w-full max-w-4xl aspect-4/3";
    case "5:4":
      return "w-full max-w-4xl aspect-5/4";
    default:
      return "w-full max-w-5xl aspect-video";
  }
}

export default async function VideoProjectDetailPage({
  params,
  searchParams,
}: VideoProjectPageProps) {
  const { slug } = await params;
  const resolvedSearch = searchParams ? await searchParams : undefined;
  const wantsDraftPreview = resolvedSearch?.preview === "draft";

  let project = await getProjectBySlugOrId(slug);
  let isDraftPreview = false;
  let draftRecordId: string | null = null;

  if ((!project || project.type !== "video") && wantsDraftPreview) {
    const adminPreview = await getProjectBySlugOrIdForAdminPreview(slug);
    if (adminPreview && adminPreview.project.type === "video") {
      project = adminPreview.project;
      isDraftPreview = adminPreview.isDraft;
      draftRecordId = adminPreview.recordId;
    }
  }

  if (!project || project.type !== "video") {
    notFound();
  }

  const allProjects = await getPublishedProjects();
  const videoProjects = allProjects.filter((p) => p.type === "video");
  const currentIndex = videoProjects.findIndex(
    (p) => (p.slug || p.id) === (project.slug || project.id)
  );
  const safeCurrentIndex = currentIndex >= 0 ? currentIndex : 0;
  const prevProject =
    videoProjects.length > 1
      ? videoProjects[(safeCurrentIndex - 1 + videoProjects.length) % videoProjects.length]
      : null;
  const nextProject =
    videoProjects.length > 1
      ? videoProjects[(safeCurrentIndex + 1) % videoProjects.length]
      : null;

  const safeVideoUrl =
    toSafeExternalUrl(project.videoUrl) ||
    (project.videoUrl &&
    project.videoUrl.startsWith("/") &&
    !project.videoUrl.startsWith("//")
      ? project.videoUrl
      : undefined);

  const embedUrl = resolvePlayableEmbedUrl(safeVideoUrl || project.videoUrl, {
    autoplay: false,
    privacyEnhanced: true,
  });
  const isDirectVideo = Boolean(
    safeVideoUrl &&
      (/\.(mp4|webm|ogg|mov)(\?.*)?$/i.test(safeVideoUrl) ||
        project.videoType === "local")
  );
  const format = project.format || "16:9";
  const subtype = getSubtypeDefinition(project);
  const projectHighlights = resolveProjectHighlights(project);
  const galleryImages = (project.galleryImages || []).filter(Boolean);
  const hasCaseStudyNarrative = Boolean(
    project.challenge || project.solution || project.impact
  );
  const playerContainerClasses = getVideoPlayerContainerClasses(format);
  const canonicalSlug = project.slug || project.id;
  const canonicalUrl = `https://kamrulislam.me/projects/video/${canonicalSlug}`;
  const absoluteThumbnailUrl = toSafeOgImageUrl(
    project.previewImageUrl || project.thumbnail
  );

  const videoPageJsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "VideoObject",
        "@id": `${canonicalUrl}#video`,
        name: project.title,
        description: project.description || project.overview || `${project.title} — Video editing and post-production by Kamrul Islam.`,
        thumbnailUrl: [absoluteThumbnailUrl],
        uploadDate: project.publishedAt || "2025-01-01T00:00:00Z",
        ...(embedUrl ? { embedUrl } : {}),
        contentUrl: safeVideoUrl || canonicalUrl,
        creator: {
          "@id": "https://kamrulislam.me/#person",
        },
        author: {
          "@id": "https://kamrulislam.me/#person",
        },
        inLanguage: "en-US",
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${canonicalUrl}#breadcrumb`,
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "Home",
            item: "https://kamrulislam.me",
          },
          {
            "@type": "ListItem",
            position: 2,
            name: "Projects & Works",
            item: "https://kamrulislam.me/projects",
          },
          {
            "@type": "ListItem",
            position: 3,
            name: project.title,
            item: canonicalUrl,
          },
        ],
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(videoPageJsonLd) }}
      />
      {/* Global Fixed Navigation */}
      <Navigation isRevealed={true} />

      {/* Privacy-Friendly Project View Counter (skipped during admin draft preview) */}
      {!isDraftPreview && (
        <AnalyticsViewTracker
          eventType="project_view"
          targetKey={canonicalSlug}
          targetLabel={project.title}
          targetType="video"
        />
      )}

      {/* Main Detail Canvas */}
      <main className="relative z-10 w-full bg-black min-h-screen text-white pt-32 sm:pt-36 md:pt-40 pb-24 mb-[520px] sm:mb-[580px] md:mb-[640px] lg:mb-[700px] shadow-[0_40px_80px_rgba(0,0,0,0.95)] overflow-x-clip">
        <div className="mx-auto w-full max-w-[1440px] px-5 sm:px-8 md:px-12 lg:px-16">
          {/* Admin Unpublished Draft Preview Banner */}
          {isDraftPreview && (
            <div className="mb-8 px-4 sm:px-5 py-3.5 rounded-2xl bg-amber-500/12 border border-amber-400/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 font-mono-custom text-xs text-amber-200">
                <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse shrink-0" />
                <span>
                  <strong className="text-amber-300 uppercase">Draft Preview Mode</strong> — This unpublished video project is only visible to signed-in admins.
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {draftRecordId && (
                  <Link
                    href={`/admin/projects/${draftRecordId}/edit`}
                    className="px-3.5 py-1.5 rounded-full bg-amber-400 text-black font-mono-custom text-[11px] font-semibold uppercase tracking-wider hover:bg-amber-300 transition-colors"
                  >
                    Edit Draft
                  </Link>
                )}
                <Link
                  href="/admin?tab=drafts"
                  className="px-3.5 py-1.5 rounded-full bg-white/10 text-white font-mono-custom text-[11px] uppercase tracking-wider hover:bg-white/20 transition-colors"
                >
                  Back to Admin
                </Link>
              </div>
            </div>
          )}
          {/* Breadcrumb / Back Navigation */}
          <div className="mb-8 sm:mb-12">
            <Link
              href="/projects?type=video"
              className="group inline-flex items-center gap-2 font-mono-custom text-xs sm:text-sm text-[#888] hover:text-white uppercase tracking-wider transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5 group-hover:-translate-x-1 transition-transform" />
              <span>Back to Video Projects</span>
            </Link>
          </div>

          {/* ============================================================ */}
          {/* HERO SECTION: Category Pill, Giant Title & Meta Badges       */}
          {/* ============================================================ */}
          <section className="w-full mb-14 md:mb-20">
            <div className="flex flex-wrap items-center gap-3 mb-6">
              {/* Category Pill Badge */}
              <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white/8 border border-white/10 text-white/80 text-xs font-mono uppercase tracking-wider">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                <span>{`${subtype.label} // ${format}`}</span>
              </div>

              {/* Client Attribution Badge */}
              <div className="px-3 py-1 rounded-full bg-white/5 border border-white/10 text-[#aaa] text-xs font-mono uppercase tracking-wider">
                {project.client || "Personal Project"}
              </div>

              {/* Year */}
              {project.year && (
                <div className="px-3 py-1 rounded-full bg-white/5 border border-white/10 text-[#777] text-xs font-mono">
                  @{project.year}
                </div>
              )}
            </div>

            {/* Giant Editorial Title */}
            <h1 className="font-gambarino text-4xl sm:text-5xl md:text-6xl lg:text-7xl text-white tracking-tight leading-[1.08] max-w-5xl mb-6">
              {project.title}
            </h1>

            {/* Summary / Category Subtitle */}
            <p className="font-mono-custom text-base sm:text-lg text-[#a1a1a1] max-w-3xl leading-relaxed mb-7">
              {project.category || "Commercial Video Editing & Post-Production"}
            </p>

            {/* Primary Action Links: Watch Original & Share */}
            <div className="flex flex-wrap items-center gap-3">
              {safeVideoUrl && (
                <a
                  href={safeVideoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-6 py-2.5 rounded-full bg-white text-black font-sans font-medium text-xs sm:text-sm hover:bg-neutral-200 transition-colors inline-flex items-center gap-2 shadow-sm"
                >
                  <span>Watch Original</span>
                  <ArrowUpRight className="h-4 w-4" />
                </a>
              )}
              <CopyShareLinkButton url={canonicalUrl} />
            </div>
          </section>

          {/* ============================================================ */}
          {/* MEDIA SECTION: Aspect-Ratio Responsive Video Player Viewport */}
          {/* ============================================================ */}
          <section className="w-full mb-20 md:mb-28">
            <div
              className={`relative mx-auto rounded-2xl overflow-hidden border border-white/15 bg-[#0a0a0a] shadow-[0_30px_70px_rgba(0,0,0,0.85)] ${playerContainerClasses}`}
            >
              {embedUrl ? (
                /* YouTube / Vimeo Embedded Player */
                <iframe
                  src={embedUrl}
                  title={project.title}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  className="w-full h-full block border-0"
                />
              ) : isDirectVideo && safeVideoUrl ? (
                /* Direct HTML5 Video Player */
                <video
                  src={safeVideoUrl}
                  poster={project.thumbnail}
                  controls
                  playsInline
                  className="w-full h-full block object-contain"
                />
              ) : safeVideoUrl ? (
                /* External Video Link Stage (TikTok / Facebook / Drive) */
                <div className="relative w-full h-full flex flex-col items-center justify-center p-6 text-center">
                  <Image
                    src={project.thumbnail}
                    alt={project.title}
                    fill
                    unoptimized={!isNextImageOptimizedUrl(project.thumbnail)}
                    sizes="(max-width: 1024px) 100vw, 1024px"
                    className="object-cover opacity-30 blur-sm"
                  />
                  <div className="relative z-10 max-w-md p-6 rounded-2xl bg-black/80 backdrop-blur-md border border-white/15 flex flex-col items-center">
                    <div className="w-14 h-14 rounded-2xl bg-white/8 border border-white/15 flex items-center justify-center text-white/80 mb-3">
                      <Film className="h-6 w-6" />
                    </div>
                    <h3 className="font-gambarino text-xl text-white mb-2">
                      External Platform Video
                    </h3>
                    <p className="font-mono-custom text-xs text-[#aaa] leading-relaxed mb-5">
                      This production is hosted on an external social network platform. Open directly to stream in original fidelity.
                    </p>
                    <a
                      href={safeVideoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-6 py-2.5 rounded-xl bg-white text-black font-sans font-medium text-xs hover:bg-neutral-200 transition-colors flex items-center gap-2 shadow-sm"
                    >
                      <span>Watch Original Video</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </div>
              ) : (
                /* Static Image Showcase */
                <Image
                  src={project.thumbnail}
                  alt={project.title}
                  fill
                  unoptimized={!isNextImageOptimizedUrl(project.thumbnail)}
                  sizes="(max-width: 1024px) 100vw, 1024px"
                  className="object-cover"
                />
              )}
            </div>
          </section>

          {/* ============================================================ */}
          {/* SECTION 1: Strategic Overview & Narrative Context            */}
          {/* ============================================================ */}
          <section className="w-full mb-20 md:mb-28">
            <HairlineRule className="mb-12 md:mb-16" />

            <div className="grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-12 items-start">
              <div className="md:col-span-4">
                <span className="inline-block px-3.5 py-1 rounded-full bg-white/8 border border-white/10 text-white/80 text-xs font-mono uppercase tracking-wider mb-4">
                  OVERVIEW
                </span>
                <h2 className="font-gambarino text-3xl sm:text-4xl text-white tracking-tight">
                  Project Narrative &amp; Objective
                </h2>
              </div>

              <div className="md:col-span-8 flex flex-col space-y-6">
                <p className="font-sans text-xl sm:text-2xl text-white/90 font-light leading-relaxed">
                  {project.description}
                </p>
                {project.overview && (
                  <p className="font-mono-custom text-sm sm:text-base text-[#a1a1a1] leading-relaxed">
                    {project.overview}
                  </p>
                )}

                {hasCaseStudyNarrative && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4">
                    {project.challenge && (
                      <div className="p-5 rounded-xl bg-white/3 border border-white/10 space-y-2">
                        <span className="font-mono-custom text-[11px] uppercase tracking-wider text-[#888] block">
                          01 // Brief &amp; Challenge
                        </span>
                        <p className="font-mono-custom text-xs text-[#bbb] leading-relaxed">
                          {project.challenge}
                        </p>
                      </div>
                    )}
                    {project.solution && (
                      <div className="p-5 rounded-xl bg-white/3 border border-white/10 space-y-2">
                        <span className="font-mono-custom text-[11px] uppercase tracking-wider text-[#888] block">
                          02 // Creative Approach
                        </span>
                        <p className="font-mono-custom text-xs text-[#bbb] leading-relaxed">
                          {project.solution}
                        </p>
                      </div>
                    )}
                    {project.impact && (
                      <div className="p-5 rounded-xl bg-emerald-500/6 border border-emerald-400/25 space-y-2">
                        <span className="font-mono-custom text-[11px] uppercase tracking-wider text-emerald-400 block">
                          03 // Outcome
                        </span>
                        <p className="font-mono-custom text-xs text-white/90 leading-relaxed">
                          {project.impact}
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* ============================================================ */}
          {/* SECTION 2: Role & Post-Production Highlights                 */}
          {/* ============================================================ */}
          <section className="w-full mb-20 md:mb-28">
            <HairlineRule className="mb-12 md:mb-16" />

            <div className="grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-12 items-start">
              <div className="md:col-span-4">
                <span className="inline-block px-3.5 py-1 rounded-full bg-white/8 border border-white/10 text-white/80 text-xs font-mono uppercase tracking-wider mb-4">
                  HIGHLIGHTS &amp; SCOPE
                </span>
                <h2 className="font-gambarino text-3xl sm:text-4xl text-white tracking-tight">
                  Creative &amp; Technical Execution
                </h2>
                <p className="font-mono-custom text-xs text-emerald-400 mt-2">
                  Role: {project.role || "Video Editor & Post-Production Specialist"}
                </p>
              </div>

              <div className="md:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
                {projectHighlights.map((duty, idx) => (
                  <div
                    key={idx}
                    className="p-5 rounded-xl bg-white/2 border border-white/10 flex items-start gap-3"
                  >
                    <span className="font-mono-custom text-xs text-emerald-400 font-bold shrink-0 mt-0.5">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    <p className="font-mono-custom text-xs sm:text-sm text-[#aaa] leading-relaxed">
                      {duty}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* ============================================================ */}
          {/* OPTIONAL SECTION: Storyboard & Still Frames Gallery          */}
          {/* ============================================================ */}
          {galleryImages.length > 0 && (
            <section className="w-full mb-20 md:mb-28">
              <HairlineRule className="mb-12 md:mb-16" />

              <div className="grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-12 items-start">
                <div className="md:col-span-4">
                  <span className="inline-block px-3.5 py-1 rounded-full bg-white/8 border border-white/10 text-white/80 text-xs font-mono uppercase tracking-wider mb-4">
                    STILLS &amp; FRAMES
                  </span>
                  <h2 className="font-gambarino text-3xl sm:text-4xl text-white tracking-tight">
                    Visual Frames Gallery
                  </h2>
                  <p className="font-mono-custom text-xs text-[#888] mt-2 leading-relaxed">
                    Click any frame to inspect full-resolution color grade and composition.
                  </p>
                </div>

                <div className="md:col-span-8">
                  <ProjectGalleryGrid
                    projectTitle={project.title}
                    images={galleryImages}
                  />
                </div>
              </div>
            </section>
          )}

          {/* ============================================================ */}
          {/* SECTION 3: Tools & Production Stack                          */}
          {/* ============================================================ */}
          <section className="w-full mb-20 md:mb-28">
            <HairlineRule className="mb-12 md:mb-16" />

            <div className="grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-12 items-start">
              <div className="md:col-span-4">
                <span className="inline-block px-3.5 py-1 rounded-full bg-white/8 border border-white/10 text-white/80 text-xs font-mono uppercase tracking-wider mb-4">
                  TOOLS &amp; TECH
                </span>
                <h2 className="font-gambarino text-3xl sm:text-4xl text-white tracking-tight">
                  Software &amp; Toolchain
                </h2>
              </div>

              <div className="md:col-span-8 flex flex-wrap gap-2.5 sm:gap-3">
                {(project.tools && project.tools.length > 0
                  ? project.tools
                  : ["Adobe Premiere Pro", "DaVinci Resolve", "CapCut", "After Effects", "Adobe Podcast"]
                ).map((tool) => (
                  <span
                    key={tool}
                    className="px-4 py-2 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 text-white text-xs sm:text-sm font-mono-custom tracking-wide transition-colors"
                  >
                    {tool}
                  </span>
                ))}
              </div>
            </div>
          </section>

          {/* ============================================================ */}
          {/* SECTION 4: Deliverables & Tags                               */}
          {/* ============================================================ */}
          <section className="w-full mb-20 md:mb-28">
            <HairlineRule className="mb-12 md:mb-16" />

            <div className="grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-12 items-start">
              <div className="md:col-span-4">
                <span className="inline-block px-3.5 py-1 rounded-full bg-white/8 border border-white/10 text-white/80 text-xs font-mono uppercase tracking-wider mb-4">
                  DELIVERABLES
                </span>
                <h2 className="font-gambarino text-3xl sm:text-4xl text-white tracking-tight">
                  Production Assets
                </h2>
              </div>

              <div className="md:col-span-8 flex flex-col space-y-4">
                <div className="flex flex-wrap gap-2">
                  {(project.deliverables && project.deliverables.length > 0
                    ? project.deliverables
                    : [`${format} Master Render`, "Audio Mix Master", "Platform Optimized Cuts"]
                  ).map((deliv) => (
                    <span
                      key={deliv}
                      className="px-4 py-2 rounded-xl bg-white/3 border border-white/10 font-mono-custom text-xs text-white/90 inline-flex items-center gap-1.5"
                    >
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                      <span>{deliv}</span>
                    </span>
                  ))}
                </div>

                <div className="pt-4 flex flex-wrap gap-2">
                  {(project.tags || []).map((tag) => (
                    <span
                      key={tag}
                      className="font-mono-custom text-[11px] text-[#777] bg-white/4 px-2.5 py-1 rounded border border-white/6"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* ============================================================ */}
          {/* FOOTER NAVIGATION: Previous & Next Video Project             */}
          {/* ============================================================ */}
          {(prevProject || nextProject) && (
            <section className="w-full pt-12 border-t border-white/10">
              <div className="grid grid-cols-1 md:grid-cols-3 items-center gap-8">
                {/* Previous Project */}
                <div className="text-left">
                  {prevProject && (
                    <>
                      <span className="font-mono-custom text-xs text-[#777] uppercase tracking-wider block mb-1.5">
                        Previous Project
                      </span>
                      <Link
                        href={`/projects/video/${prevProject.slug || prevProject.id}`}
                        className="group inline-flex items-center gap-2.5 font-gambarino text-2xl sm:text-3xl text-white hover:text-emerald-400 transition-colors"
                      >
                        <ArrowLeft className="h-5 w-5 shrink-0 group-hover:-translate-x-1 transition-transform" />
                        <span className="line-clamp-1">{prevProject.title}</span>
                      </Link>
                    </>
                  )}
                </div>

                {/* Center Archive Link */}
                <div className="flex md:justify-center">
                  <Link
                    href="/projects?type=video"
                    className="px-6 py-2.5 rounded-full bg-white/10 hover:bg-white text-white hover:text-black font-mono-custom text-xs uppercase tracking-wider transition-all"
                  >
                    All Video Projects
                  </Link>
                </div>

                {/* Next Project */}
                <div className="text-left md:text-right">
                  {nextProject && (
                    <>
                      <span className="font-mono-custom text-xs text-[#777] uppercase tracking-wider block mb-1.5">
                        Next Project
                      </span>
                      <Link
                        href={`/projects/video/${nextProject.slug || nextProject.id}`}
                        className="group inline-flex items-center gap-2.5 font-gambarino text-2xl sm:text-3xl text-white hover:text-emerald-400 transition-colors"
                      >
                        <span className="line-clamp-1">{nextProject.title}</span>
                        <ArrowRight className="h-5 w-5 shrink-0 group-hover:translate-x-1 transition-transform" />
                      </Link>
                    </>
                  )}
                </div>
              </div>
            </section>
          )}
        </div>
      </main>

      {/* Fixed Theatrical Curtain Footer */}
      <CurtainFooter />
    </>
  );
}
