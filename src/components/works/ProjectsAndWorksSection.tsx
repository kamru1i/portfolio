"use client";

import { useState, useEffect, useMemo } from "react";
import { m, AnimatePresence } from "motion/react";
import { Play } from "lucide-react";
import { HairlineRule } from "@/components/common/HairlineRule";
import { SectionBadge } from "@/components/common/SectionBadge";
import { WORKS_HEADER } from "@/lib/home-sections-data";
import type { PortfolioProject } from "@/lib/portfolio-data";
import { compareProjectsByPriorityAndRecency } from "@/lib/project-sort";
import { VideoSelectedWorks } from "./VideoSelectedWorks";
import { WebCaseStudies } from "./WebCaseStudies";
import { VideoPlayerModal } from "./VideoPlayerModal";
import { ProjectPreviewModal } from "./ProjectPreviewModal";

interface ProjectsAndWorksSectionProps {
  initialProjects?: PortfolioProject[];
}

export function ProjectsAndWorksSection({ initialProjects }: ProjectsAndWorksSectionProps = {}) {
  const [activeTab, setActiveTab] = useState<"video" | "web">("video");
  const [activeVideoProject, setActiveVideoProject] = useState<PortfolioProject | null>(null);
  const [activeWebProject, setActiveWebProject] = useState<PortfolioProject | null>(null);

  const [projects, setProjects] = useState<PortfolioProject[]>(initialProjects ?? []);

  // Only fetch client-side if initialProjects was not supplied by a Server Component
  useEffect(() => {
    if (initialProjects !== undefined) return;
    let isMounted = true;
    fetch("/api/projects")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (isMounted && Array.isArray(data?.projects) && data.projects.length > 0) {
          setProjects(data.projects);
        }
      })
      .catch(() => {
        // Safe fallback remains active
      });

    return () => {
      isMounted = false;
    };
  }, [initialProjects]);

  // Filter dynamically by type, sort by priority/recency, and enforce strict homepage overview limits (max 5 videos, max 8 web)
  const videoProjects = useMemo(
    () =>
      projects
        .filter((p) => p.type === "video")
        .sort(compareProjectsByPriorityAndRecency)
        .slice(0, 5),
    [projects]
  );

  const webProjects = useMemo(
    () =>
      projects
        .filter((p) => p.type === "web")
        .sort(compareProjectsByPriorityAndRecency)
        .slice(0, 8),
    [projects]
  );

  return (
    <section
      id="projects"
      className="relative w-full pt-20 md:pt-28 pb-20 select-none scroll-mt-24"
    >
      {/* Anchor alias to support legacy #works links */}
      <div id="works" className="absolute -top-24 pointer-events-none" />

      {/* Hairline Divider Rule */}
      <HairlineRule className="mb-10 md:mb-14" />

      {/* Section Header: Title (Left) + Subtitle (Right) — SHARED for both Video & Web */}
      <div className="w-full grid grid-cols-1 md:grid-cols-12 gap-8 items-start mb-8 sm:mb-10">
        {/* Left: Section Badge + Headline */}
        <m.div
          initial={{ opacity: 0, x: 60 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, margin: "-10% 0px" }}
          transition={{ duration: 0.85, ease: [0.25, 0.1, 0.25, 1] }}
          className="md:col-span-6 flex flex-col"
        >
          <SectionBadge label="PROJECTS" />
          <h2 className="font-gambarino text-4xl sm:text-5xl md:text-6xl text-white tracking-tight leading-[1.08] font-normal uppercase">
            {WORKS_HEADER.title}
          </h2>
        </m.div>

        {/* Right: Editorial Narrative Statement */}
        <m.div
          initial={{ opacity: 0, x: 60 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, margin: "-10% 0px" }}
          transition={{ duration: 0.85, delay: 0.15, ease: [0.25, 0.1, 0.25, 1] }}
          className="md:col-span-6 md:pt-14"
        >
          <p
            className="font-mono-custom text-[15px] sm:text-[16px] leading-[1.6] text-[#a1a1a1] [&_strong]:text-white [&_strong]:font-medium"
            dangerouslySetInnerHTML={{
              __html: WORKS_HEADER.statementHtml,
            }}
          />
        </m.div>
      </div>

      {/* Category Tabs: Video | Web + Featured Showreel Quick-Play */}
      <div className="w-full flex flex-wrap items-center justify-between gap-4 mt-4 mb-14 sm:mb-18 md:mb-20">
        <div
          role="tablist"
          aria-label="Filter projects by category"
          className="inline-flex items-center p-1 rounded-full bg-white/4 border border-white/10 backdrop-blur-sm shadow-[0_2px_12px_rgba(0,0,0,0.3)]"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "video"}
            onClick={() => setActiveTab("video")}
            className={`relative px-5 sm:px-6 py-1.5 rounded-full font-mono-custom text-xs uppercase tracking-wider transition-colors z-10 ${
              activeTab === "video" ? "text-white font-medium" : "text-white/50 hover:text-white/80"
            }`}
          >
            {activeTab === "video" && (
              <m.div
                layoutId="activeWorksTab"
                transition={{ type: "spring", stiffness: 380, damping: 30 }}
                className="absolute inset-0 bg-white/15 border border-white/20 rounded-full z-[-1] shadow-sm"
              />
            )}
            Video
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "web"}
            onClick={() => setActiveTab("web")}
            className={`relative px-5 sm:px-6 py-1.5 rounded-full font-mono-custom text-xs uppercase tracking-wider transition-colors z-10 ${
              activeTab === "web" ? "text-white font-medium" : "text-white/50 hover:text-white/80"
            }`}
          >
            {activeTab === "web" && (
              <m.div
                layoutId="activeWorksTab"
                transition={{ type: "spring", stiffness: 380, damping: 30 }}
                className="absolute inset-0 bg-white/15 border border-white/20 rounded-full z-[-1] shadow-sm"
              />
            )}
            Web
          </button>
        </div>

        {videoProjects[0] && (
          <button
            type="button"
            onClick={() => {
              const showreel =
                videoProjects.find((v) => v.format === "16:9" && v.videoUrl) ||
                videoProjects[0];
              setActiveVideoProject(showreel);
            }}
            className="group inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 hover:bg-white/12 border border-white/12 hover:border-white/25 font-mono-custom text-[11px] uppercase tracking-wider text-white/85 hover:text-white transition-all cursor-pointer"
          >
            <Play className="h-3 w-3 text-emerald-400 fill-current" aria-hidden="true" />
            <span>Quick-Play Featured Reel</span>
          </button>
        )}
      </div>

      {/* Tab Content: Video (Selected Works) vs Web (Web Case Studies) */}
      <AnimatePresence mode="wait">
        {activeTab === "video" ? (
          <m.div
            key="video-tab-content"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.35, ease: [0.25, 0.1, 0.25, 1] }}
            className="w-full"
          >
            {/* 5-Card Selected Works Grid */}
            <VideoSelectedWorks
              projects={videoProjects}
              onPlayVideo={(p) => setActiveVideoProject(p)}
            />
          </m.div>
        ) : (
          <m.div
            key="web-tab-content"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.35, ease: [0.25, 0.1, 0.25, 1] }}
            className="w-full"
          >
            {/* Web Case Studies Cards Grid */}
            <WebCaseStudies
              projects={webProjects}
              onPreviewWeb={(p) => setActiveWebProject(p)}
            />
          </m.div>
        )}
      </AnimatePresence>

      {/* In-Site Video Player Modal */}
      <VideoPlayerModal
        project={activeVideoProject}
        onClose={() => setActiveVideoProject(null)}
      />

      {/* In-Site Web Live Preview Modal with Graceful Fallback */}
      <ProjectPreviewModal
        project={activeWebProject}
        onClose={() => setActiveWebProject(null)}
      />
    </section>
  );
}
