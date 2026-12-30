"use client";

import { useEffect, useState, useCallback } from "react";
import Image from "next/image";
import { m, AnimatePresence } from "motion/react";
import { ChevronLeft, ChevronRight, Expand, X } from "lucide-react";
import { isNextImageOptimizedUrl } from "@/lib/url-utils";

interface ProjectGalleryGridProps {
  projectTitle: string;
  images: string[];
}

export function ProjectGalleryGrid({
  projectTitle,
  images,
}: ProjectGalleryGridProps) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const validImages = images.filter(Boolean);

  const closeLightbox = useCallback(() => setActiveIndex(null), []);

  const showPrev = useCallback(() => {
    setActiveIndex((curr) =>
      curr === null ? null : (curr - 1 + validImages.length) % validImages.length
    );
  }, [validImages.length]);

  const showNext = useCallback(() => {
    setActiveIndex((curr) =>
      curr === null ? null : (curr + 1) % validImages.length
    );
  }, [validImages.length]);

  useEffect(() => {
    if (activeIndex === null) return;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const lenis = (
      window as unknown as { lenis?: { stop?: () => void; start?: () => void } }
    ).lenis;
    lenis?.stop?.();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeLightbox();
      else if (e.key === "ArrowLeft" && validImages.length > 1) showPrev();
      else if (e.key === "ArrowRight" && validImages.length > 1) showNext();
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = originalOverflow;
      lenis?.start?.();
    };
  }, [activeIndex, closeLightbox, showNext, showPrev, validImages.length]);

  if (validImages.length === 0) return null;

  return (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
        {validImages.map((src, idx) => (
          <button
            key={`${src}-${idx}`}
            type="button"
            onClick={() => setActiveIndex(idx)}
            aria-label={`Open ${projectTitle} gallery image ${idx + 1} of ${validImages.length}`}
            className="group relative aspect-video w-full rounded-2xl overflow-hidden bg-[#0e0e0e] border border-white/10 hover:border-white/25 transition-all duration-300 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
          >
            <Image
              src={src}
              alt={`${projectTitle} visual frame ${idx + 1}`}
              fill
              unoptimized={!isNextImageOptimizedUrl(src)}
              sizes="(max-width: 640px) 100vw, 50vw"
              className="object-cover object-top group-hover:scale-[1.03] transition-transform duration-500 ease-out"
            />
            <div className="absolute inset-0 bg-linear-to-t from-black/70 via-transparent to-black/20 opacity-60 group-hover:opacity-90 transition-opacity pointer-events-none" />
            <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between pointer-events-none">
              <span className="font-mono-custom text-[11px] uppercase tracking-wider text-white/80 px-2.5 py-0.5 rounded-full bg-black/60 backdrop-blur-md border border-white/15">
                Frame {String(idx + 1).padStart(2, "0")}
              </span>
              <span className="w-8 h-8 rounded-full bg-black/60 backdrop-blur-md border border-white/20 text-white flex items-center justify-center group-hover:bg-white group-hover:text-black transition-colors">
                <Expand className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </div>
          </button>
        ))}
      </div>

      {/* Fullscreen Lightbox Modal */}
      <AnimatePresence>
        {activeIndex !== null && validImages[activeIndex] && (
          <m.div
            key="gallery-lightbox-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={closeLightbox}
            role="dialog"
            aria-modal="true"
            aria-label={`${projectTitle} image gallery lightbox`}
            className="fixed inset-0 z-1000 bg-black/92 backdrop-blur-xl flex flex-col items-center justify-center p-4 sm:p-8"
          >
            {/* Top Bar */}
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-6xl flex items-center justify-between mb-4"
            >
              <div className="flex items-center gap-3 font-mono-custom text-xs text-white/80">
                <span className="px-2.5 py-1 rounded-full bg-white/10 border border-white/15">
                  {String(activeIndex + 1).padStart(2, "0")} /{" "}
                  {String(validImages.length).padStart(2, "0")}
                </span>
                <span className="truncate max-w-[220px] sm:max-w-md text-[#aaa]">
                  {projectTitle}
                </span>
              </div>

              <button
                type="button"
                onClick={closeLightbox}
                aria-label="Close gallery lightbox"
                className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-white flex items-center justify-center cursor-pointer transition-colors"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {/* Image Stage */}
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-6xl h-[70dvh] rounded-2xl overflow-hidden bg-[#0a0a0c] border border-white/15 flex items-center justify-center"
            >
              <Image
                src={validImages[activeIndex]}
                alt={`${projectTitle} gallery preview ${activeIndex + 1}`}
                fill
                unoptimized={!isNextImageOptimizedUrl(validImages[activeIndex])}
                sizes="100vw"
                className="object-contain"
              />

              {validImages.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={showPrev}
                    aria-label="Previous image"
                    className="absolute left-3 sm:left-5 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/70 hover:bg-white text-white hover:text-black border border-white/20 flex items-center justify-center cursor-pointer transition-colors"
                  >
                    <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={showNext}
                    aria-label="Next image"
                    className="absolute right-3 sm:right-5 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/70 hover:bg-white text-white hover:text-black border border-white/20 flex items-center justify-center cursor-pointer transition-colors"
                  >
                    <ChevronRight className="h-5 w-5" aria-hidden="true" />
                  </button>
                </>
              )}
            </div>
          </m.div>
        )}
      </AnimatePresence>
    </>
  );
}
