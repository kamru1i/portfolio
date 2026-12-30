"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { m, AnimatePresence } from "motion/react";
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FileText,
  Globe,
  Image as ImageIcon,
  Loader2,
  Monitor,
  Radio,
  Smartphone,
  X,
} from "lucide-react";
import { GitHubBrandIcon } from "@/components/common/BrandIcons";
import type { PortfolioProject } from "@/lib/portfolio-data";
import {
  getDisplayDomain,
  isNextImageOptimizedUrl,
  toSafeExternalUrl,
} from "@/lib/url-utils";
import {
  MODAL_BACKDROP_CLASSES,
  getProjectAttribution,
} from "./modal-tokens";

interface ProjectPreviewModalProps {
  project: PortfolioProject | null;
  onClose: () => void;
}

export function ProjectPreviewModal({ project, onClose }: ProjectPreviewModalProps) {
  return (
    <AnimatePresence>
      {project && (
        <ProjectPreviewModalContent
          key={project.id}
          project={project}
          onClose={onClose}
        />
      )}
    </AnimatePresence>
  );
}

function ProjectPreviewModalContent({
  project,
  onClose,
}: {
  project: PortfolioProject;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const [viewportSize, setViewportSize] = useState({
    width: typeof window !== "undefined" ? window.innerWidth : 1920,
    height: typeof window !== "undefined" ? window.innerHeight : 1080,
  });
  const [imageRatio, setImageRatio] = useState<number>(16 / 9);
  const [frameMode, setFrameMode] = useState<"desktop" | "mobile">("desktop");
  // Zero-lag default: always open in instant screenshot mode; only mount iframe if user explicitly clicks "Live"
  const [previewMode, setPreviewMode] = useState<"screenshot" | "live">("screenshot");
  const [isIframeLoaded, setIsIframeLoaded] = useState<boolean>(false);
  const [activeFrameIndex, setActiveFrameIndex] = useState<number>(0);

  const safeGithubUrl = toSafeExternalUrl(project.githubUrl);
  const safeLiveUrl = toSafeExternalUrl(project.liveUrl);
  const canLoadLive = Boolean(project.canEmbed && safeLiveUrl);

  const frames = useMemo(() => {
    const primary = project.previewImageUrl || project.thumbnail;
    const list = [primary, ...(project.galleryImages || [])].filter(
      (item): item is string => Boolean(item && item.trim())
    );
    return Array.from(new Set(list));
  }, [project.previewImageUrl, project.thumbnail, project.galleryImages]);

  const activeFrame = frames[activeFrameIndex] || frames[0] || "";
  const hasMultipleFrames = frames.length > 1;

  useEffect(() => {
    const handleResize = () => {
      setViewportSize({
        width: window.innerWidth,
        height: window.innerHeight,
      });
    };
    window.addEventListener("resize", handleResize, { passive: true });
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // Focus trap, ESC + Arrow navigation, and Lenis + body scroll lock while active
  useEffect(() => {
    const prevFocus =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    dialogRef.current?.focus();

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const lenis = (
      window as unknown as { lenis?: { stop?: () => void; start?: () => void } }
    ).lenis;
    lenis?.stop?.();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
        return;
      }
      if (previewMode === "screenshot" && frames.length > 1) {
        if (e.key === "ArrowRight") {
          setActiveFrameIndex((prev) => (prev + 1) % frames.length);
          return;
        }
        if (e.key === "ArrowLeft") {
          setActiveFrameIndex((prev) => (prev - 1 + frames.length) % frames.length);
          return;
        }
      }
      if (e.key === "Tab" && dialogRef.current) {
        const focusables = dialogRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])'
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey) {
          if (
            document.activeElement === first ||
            document.activeElement === dialogRef.current
          ) {
            e.preventDefault();
            last.focus();
          }
        } else if (document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = originalOverflow;
      lenis?.start?.();
      prevFocus?.focus();
    };
  }, [onClose, frames.length, previewMode]);

  const displayDomain = getDisplayDomain(project.liveUrl || project.githubUrl);
  const faviconUrl = `https://www.google.com/s2/favicons?domain=${encodeURIComponent(displayDomain)}&sz=64`;

  // Compute exact stage dimensions so desktop screenshots fit without cropping and mobile frame stays balanced
  const paddingX = viewportSize.width < 640 ? 20 : 40;
  const maxModalW = Math.min(1152, Math.max(280, viewportSize.width - paddingX));
  const chromeHeight = previewMode === "live" || hasMultipleFrames ? 92 : 54;
  const maxMediaH = Math.max(
    240,
    Math.min(700, Math.round(viewportSize.height * 0.84) - chromeHeight)
  );
  const effectiveRatio = imageRatio >= 1.2 ? imageRatio : 16 / 9;
  const mediaHeight =
    frameMode === "mobile"
      ? Math.min(maxMediaH, 640)
      : Math.round(Math.min(maxMediaH, maxModalW / effectiveRatio));
  const mediaWidth =
    frameMode === "mobile"
      ? Math.min(maxModalW, 860)
      : Math.round(mediaHeight * effectiveRatio);
  const modalWidth = Math.max(Math.min(maxModalW, 440), mediaWidth);

  const handleToggleLiveMode = () => {
    if (previewMode === "live") {
      setPreviewMode("screenshot");
      setIsIframeLoaded(false);
    } else if (canLoadLive) {
      setIsIframeLoaded(false);
      setPreviewMode("live");
    }
  };

  return (
    <m.div
      key="project-preview-backdrop"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      className={MODAL_BACKDROP_CLASSES}
      onClick={onClose}
    >
      <m.div
        ref={dialogRef}
        tabIndex={-1}
        key="project-preview-dialog"
        initial={{ opacity: 0, scale: 0.96, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 16 }}
        transition={{ duration: 0.25, ease: [0.25, 0.1, 0.25, 1] }}
        style={{
          width: `${modalWidth}px`,
          maxWidth: "calc(100vw - 20px)",
        }}
        className="relative rounded-2xl bg-[#141414] border border-white/15 shadow-[0_25px_60px_rgba(0,0,0,0.9)] overflow-hidden flex flex-col my-auto outline-none transition-[width] duration-300"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={`${project.title} Preview`}
      >
        {/* Header Bar */}
        <div className="flex items-center justify-between px-3.5 sm:px-5 py-3 border-b border-white/10 bg-[#181818]/90 gap-2 sm:gap-3 shrink-0">
          {/* Left: Window Controls + Attribution + Title */}
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <div
              className="items-center gap-1.5 hidden sm:flex shrink-0"
              aria-hidden="true"
            >
              <span className="w-3 h-3 rounded-full bg-[#ff5f56]/80" />
              <span className="w-3 h-3 rounded-full bg-[#ffbd2e]/80" />
              <span className="w-3 h-3 rounded-full bg-[#27c93f]/80" />
            </div>

            <div className="flex items-center gap-2 min-w-0">
              <span
                className="font-mono-custom text-[10px] sm:text-[11px] uppercase px-2 sm:px-2.5 py-0.5 rounded-full bg-white/10 text-white/80 border border-white/10 whitespace-nowrap shrink-0 max-w-[110px] sm:max-w-[130px] truncate"
                title={getProjectAttribution(project)}
              >
                {getProjectAttribution(project)}
              </span>
              <h3
                className="font-sans font-medium text-xs sm:text-sm text-white truncate max-w-[120px] sm:max-w-[180px] md:max-w-[240px]"
                title={project.title}
              >
                {project.title}
              </h3>
            </div>
          </div>

          {/* Center: Desktop/Mobile Viewport Switcher + Address Pill */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Desktop / Mobile Frame Toggle */}
            <div
              role="group"
              aria-label="Preview viewport frame"
              className="inline-flex items-center p-0.5 rounded-full bg-black/50 border border-white/10"
            >
              <button
                type="button"
                onClick={() => setFrameMode("desktop")}
                title="Desktop Viewport"
                aria-label="Switch to desktop frame"
                aria-pressed={frameMode === "desktop"}
                className={`inline-flex items-center gap-1 px-2 sm:px-2.5 py-1 rounded-full font-mono-custom text-[10px] uppercase tracking-wider transition-colors cursor-pointer ${
                  frameMode === "desktop"
                    ? "bg-white text-black font-semibold"
                    : "text-white/60 hover:text-white"
                }`}
              >
                <Monitor className="h-3 w-3" />
                <span className="hidden lg:inline">Desktop</span>
              </button>
              <button
                type="button"
                onClick={() => setFrameMode("mobile")}
                title="Mobile Viewport"
                aria-label="Switch to mobile frame"
                aria-pressed={frameMode === "mobile"}
                className={`inline-flex items-center gap-1 px-2 sm:px-2.5 py-1 rounded-full font-mono-custom text-[10px] uppercase tracking-wider transition-colors cursor-pointer ${
                  frameMode === "mobile"
                    ? "bg-white text-black font-semibold"
                    : "text-white/60 hover:text-white"
                }`}
              >
                <Smartphone className="h-3 w-3" />
                <span className="hidden lg:inline">Mobile</span>
              </button>
            </div>

            {/* Opt-In On-Demand Live Interactive Toggle (Zero iframe fetched until clicked!) */}
            {canLoadLive && (
              <button
                type="button"
                onClick={handleToggleLiveMode}
                title={
                  previewMode === "live"
                    ? "Return to fast screenshot preview"
                    : "Load live interactive website on demand"
                }
                className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-full font-mono-custom text-[10px] uppercase tracking-wider border transition-colors cursor-pointer ${
                  previewMode === "live"
                    ? "bg-emerald-500/20 border-emerald-400/45 text-emerald-300"
                    : "bg-white/6 hover:bg-white/14 border-white/12 text-white/80 hover:text-white"
                }`}
              >
                {previewMode === "live" ? (
                  <>
                    <ImageIcon className="h-3 w-3" />
                    <span className="hidden sm:inline">Screenshot</span>
                  </>
                ) : (
                  <>
                    <Radio className="h-3 w-3 text-emerald-400" />
                    <span className="hidden sm:inline">Live Site</span>
                  </>
                )}
              </button>
            )}

            {/* Domain Pill (Wide Desktop) */}
            {safeLiveUrl && (
              <div className="hidden xl:flex items-center gap-2 px-3 py-1 rounded-full bg-black/50 border border-white/10 max-w-[210px]">
                <Image
                  src={faviconUrl}
                  alt=""
                  width={14}
                  height={14}
                  unoptimized
                  className="w-3.5 h-3.5 rounded-xs object-contain shrink-0"
                  onError={(e) => {
                    e.currentTarget.style.display = "none";
                  }}
                />
                <span className="font-mono-custom text-[11px] text-white/75 truncate">
                  {displayDomain}
                </span>
              </div>
            )}
          </div>

          {/* Right: Icon Actions (Case Study, GitHub, Live Website, Close) */}
          <div className="flex items-center gap-1.5 shrink-0">
            <Link
              href={`/projects/web/${project.slug || project.id}`}
              onClick={onClose}
              title="View Case Study"
              aria-label="View Case Study"
              className="w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-white/80 hover:text-white bg-white/10 hover:bg-white/20 border border-white/10 transition-colors cursor-pointer"
            >
              <FileText className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </Link>

            {safeGithubUrl && (
              <a
                href={safeGithubUrl}
                target="_blank"
                rel="noopener noreferrer"
                title="GitHub Repository"
                aria-label="GitHub Repository"
                className="w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-white/80 hover:text-white bg-white/10 hover:bg-white/20 border border-white/10 transition-colors cursor-pointer"
              >
                <GitHubBrandIcon className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              </a>
            )}

            {safeLiveUrl && (
              <a
                href={safeLiveUrl}
                target="_blank"
                rel="noopener noreferrer"
                title="Visit Live Site"
                aria-label="Visit Live Site"
                className="w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center bg-white text-black hover:bg-neutral-200 transition-colors shadow-sm cursor-pointer"
              >
                <Globe className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              </a>
            )}

            <button
              type="button"
              onClick={onClose}
              title="Close Preview"
              aria-label="Close project preview"
              className="w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-white/70 hover:text-white bg-white/5 hover:bg-white/15 border border-white/10 transition-colors ml-0.5 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Main Preview Stage */}
        <div
          style={{
            height: activeFrame || previewMode === "live" ? `${mediaHeight}px` : undefined,
            minHeight: activeFrame || previewMode === "live" ? undefined : "320px",
          }}
          className="relative w-full bg-[#0a0b0e] flex items-center justify-center overflow-hidden"
        >
          {previewMode === "live" && safeLiveUrl ? (
            /* ON-DEMAND LIVE INTERACTIVE STAGE (Only mounted after explicit click!) */
            <div className="relative w-full h-full flex items-center justify-center p-3 sm:p-4 bg-[#070709]">
              <div
                className={`relative h-full overflow-hidden bg-black transition-all duration-300 ${
                  frameMode === "mobile"
                    ? "w-[375px] max-w-full rounded-[34px] border-[6px] border-[#262626] shadow-[0_20px_50px_rgba(0,0,0,0.85)]"
                    : "w-full rounded-lg border border-white/10"
                }`}
              >
                {!isIframeLoaded && (
                  <div className="absolute inset-0 z-10 bg-[#0b0b0d] flex flex-col items-center justify-center gap-3 p-6 text-center">
                    <Loader2 className="h-6 w-6 text-emerald-400 animate-spin" />
                    <p className="font-mono-custom text-xs text-white/80">
                      Loading live interactive preview...
                    </p>
                    <p className="font-mono-custom text-[11px] text-[#777]">
                      If the external host blocks embedding, switch back to Screenshot or open in a new tab.
                    </p>
                  </div>
                )}
                <iframe
                  src={safeLiveUrl}
                  title={`${project.title} live interactive preview`}
                  loading="lazy"
                  sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
                  referrerPolicy="no-referrer"
                  onLoad={() => setIsIframeLoaded(true)}
                  className="w-full h-full border-0 bg-white"
                />
              </div>
            </div>
          ) : activeFrame ? (
            /* INSTANT SCREENSHOT STAGE (Desktop Widescreen or Mobile Device Frame) */
            frameMode === "mobile" ? (
              <div className="w-full h-full flex items-center justify-center p-4 sm:p-6 bg-radial from-white/5 via-[#09090b] to-[#050507]">
                <div className="relative h-full aspect-9/18 max-w-[330px] rounded-[34px] border-[6px] border-[#262626] bg-[#0e0e11] shadow-[0_25px_60px_rgba(0,0,0,0.9)] overflow-hidden flex flex-col">
                  {/* Subtle phone top notch */}
                  <div className="h-6 bg-black flex items-center justify-center shrink-0 border-b border-white/6">
                    <span className="w-16 h-1.5 rounded-full bg-white/15" />
                  </div>
                  <div className="relative flex-1 bg-black overflow-hidden">
                    <Image
                      src={activeFrame}
                      alt={`${project.title} mobile preview frame`}
                      fill
                      unoptimized={!isNextImageOptimizedUrl(activeFrame)}
                      sizes="360px"
                      className="object-cover object-top"
                    />
                  </div>
                  <div className="px-3 py-2 bg-black/95 border-t border-white/8 flex items-center justify-between font-mono-custom text-[10px] text-[#888]">
                    <span className="truncate">{displayDomain || "Mobile Frame"}</span>
                    <span>375px</span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="relative w-full h-full overflow-hidden flex items-center justify-center">
                <Image
                  src={activeFrame}
                  alt={`${project.title} screenshot preview`}
                  fill
                  unoptimized={!isNextImageOptimizedUrl(activeFrame)}
                  sizes="(max-width: 640px) 100vw, 1152px"
                  onLoad={(e) => {
                    const { naturalWidth, naturalHeight } = e.currentTarget;
                    if (naturalWidth > 0 && naturalHeight > 0) {
                      setImageRatio(naturalWidth / naturalHeight);
                    }
                  }}
                  className="object-contain block"
                />
              </div>
            )
          ) : (
            <div className="p-8 text-center flex flex-col items-center justify-center max-w-md">
              <div className="w-14 h-14 rounded-2xl bg-white/6 border border-white/15 flex items-center justify-center mb-4 text-white/80">
                <Globe className="h-6 w-6" />
              </div>
              <h4 className="font-sans font-medium text-xl text-white mb-2">
                {project.title}
              </h4>
              <p className="font-mono-custom text-xs text-[#999] leading-relaxed">
                {project.description}
              </p>
            </div>
          )}

          {/* Screenshot Carousel Prev/Next Controls when multiple gallery images exist */}
          {previewMode === "screenshot" && hasMultipleFrames && (
            <>
              <button
                type="button"
                onClick={() =>
                  setActiveFrameIndex((prev) => (prev - 1 + frames.length) % frames.length)
                }
                aria-label="Previous screenshot frame"
                className="absolute left-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-black/70 hover:bg-black/90 border border-white/15 text-white flex items-center justify-center backdrop-blur-md transition-colors cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() =>
                  setActiveFrameIndex((prev) => (prev + 1) % frames.length)
                }
                aria-label="Next screenshot frame"
                className="absolute right-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-black/70 hover:bg-black/90 border border-white/15 text-white flex items-center justify-center backdrop-blur-md transition-colors cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </>
          )}
        </div>

        {/* Optional Bottom Status / Frame Bar */}
        {(previewMode === "live" || hasMultipleFrames) && (
          <div className="px-4 py-2.5 border-t border-white/10 bg-[#151515] flex flex-wrap items-center justify-between gap-3 shrink-0 font-mono-custom text-[11px] text-[#888]">
            {previewMode === "live" ? (
              <>
                <span className="inline-flex items-center gap-2 text-white/75">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span>
                    Interactive {frameMode === "mobile" ? "Mobile (375px)" : "Desktop"} Live Embed
                  </span>
                </span>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setPreviewMode("screenshot");
                      setIsIframeLoaded(false);
                    }}
                    className="text-white/70 hover:text-white underline underline-offset-4 cursor-pointer"
                  >
                    Back to Screenshot
                  </button>
                  {safeLiveUrl && (
                    <a
                      href={safeLiveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-emerald-400 hover:text-emerald-300"
                    >
                      <span>Open New Tab</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </>
            ) : (
              <>
                <span>
                  Frame {String(activeFrameIndex + 1).padStart(2, "0")} /{" "}
                  {String(frames.length).padStart(2, "0")} · Use ← / → keys
                </span>
                <div className="flex items-center gap-1.5">
                  {frames.map((_, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setActiveFrameIndex(idx)}
                      aria-label={`View screenshot frame ${idx + 1}`}
                      className={`h-1.5 rounded-full transition-all cursor-pointer ${
                        idx === activeFrameIndex
                          ? "w-5 bg-emerald-400"
                          : "w-1.5 bg-white/25 hover:bg-white/50"
                      }`}
                    />
                  ))}
                </div>
              </>
            )}
          </div>
        )}
      </m.div>
    </m.div>
  );
}
