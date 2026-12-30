"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { m } from "motion/react";
import { ArrowLeft, ArrowRight, Film, Globe, Play, Search, X } from "lucide-react";
import type { PortfolioProject } from "@/lib/portfolio-data";
import { isNextImageOptimizedUrl } from "@/lib/url-utils";
import { compareProjectsByPriorityAndRecency } from "@/lib/project-sort";
import {
  WEB_ARCHIVE_CATEGORIES,
  WebArchiveCategoryId,
  getSubtypeDefinition,
  getWebArchiveCategory,
  matchesProjectSearch,
} from "@/lib/project-taxonomy";
import { VideoPlayerModal } from "./VideoPlayerModal";
import { ProjectPreviewModal } from "./ProjectPreviewModal";
import { WebCaseStudyCard } from "./WebCaseStudyCard";
import { HairlineRule } from "@/components/common/HairlineRule";
import { SectionBadge } from "@/components/common/SectionBadge";

const VIDEO_FORMAT_OPTIONS = [
  { id: "all", label: "All Videos" },
  { id: "16:9", label: "16:9" },
  { id: "9:16", label: "9:16" },
  { id: "1:1", label: "1:1" },
  { id: "4:3", label: "4:3" },
  { id: "5:4", label: "5:4" },
] as const;

const VALID_WEB_CATEGORY_IDS = new Set<string>(
  WEB_ARCHIVE_CATEGORIES.map((c) => c.id)
);

interface ProjectsPageContentProps {
  initialProjects?: PortfolioProject[];
}

export function ProjectsPageContent({ initialProjects }: ProjectsPageContentProps) {
  const searchParams = useSearchParams();
  const router = useRouter();

  // Read initial state from URL query params (?type=web&q=...&format=...&category=...&tag=...)
  const urlTab: "video" | "web" = searchParams.get("type") === "web" ? "web" : "video";
  const urlQuery = searchParams.get("q") ?? "";
  const urlFormat = searchParams.get("format") ?? "all";
  const rawUrlCategory = searchParams.get("category") ?? "all";
  const urlCategory: WebArchiveCategoryId = VALID_WEB_CATEGORY_IDS.has(rawUrlCategory)
    ? (rawUrlCategory as WebArchiveCategoryId)
    : "all";
  const urlTag = searchParams.get("tag") ?? "";

  const [tabOverride, setTabOverride] = useState<{
    urlTab: "video" | "web";
    active: "video" | "web";
  } | null>(null);
  const activeTab =
    tabOverride && tabOverride.urlTab === urlTab ? tabOverride.active : urlTab;

  const [searchQuery, setSearchQuery] = useState<string>(urlQuery);
  const [selectedFormat, setSelectedFormat] = useState<string>(urlFormat || "all");
  const [selectedWebCategory, setSelectedWebCategory] =
    useState<WebArchiveCategoryId>(urlCategory);
  const [selectedTechTag, setSelectedTechTag] = useState<string>(urlTag);

  // Modal states
  const [activeVideoModal, setActiveVideoModal] = useState<PortfolioProject | null>(null);
  const [activeWebModal, setActiveWebModal] = useState<PortfolioProject | null>(null);

  // All published projects (server-provided initialProjects is authoritative when defined)
  const [allProjects, setAllProjects] = useState<PortfolioProject[]>(initialProjects ?? []);

  // Only fetch client-side if initialProjects was not supplied by the Server Component
  useEffect(() => {
    if (initialProjects !== undefined) return;
    let isMounted = true;
    fetch("/api/projects")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (isMounted && Array.isArray(data?.projects) && data.projects.length > 0) {
          setAllProjects(data.projects);
        }
      })
      .catch(() => {
        // Fallback remains active
      });

    return () => {
      isMounted = false;
    };
  }, [initialProjects]);

  const syncUrlParams = useCallback(
    (next: {
      tab?: "video" | "web";
      q?: string;
      format?: string;
      category?: WebArchiveCategoryId;
      tag?: string;
    }) => {
      if (typeof window === "undefined") return;
      const params = new URLSearchParams(window.location.search);
      const nextTab = next.tab ?? activeTab;
      const nextQ = next.q !== undefined ? next.q : searchQuery;
      const nextFormat = next.format !== undefined ? next.format : selectedFormat;
      const nextCat = next.category !== undefined ? next.category : selectedWebCategory;
      const nextTag = next.tag !== undefined ? next.tag : selectedTechTag;

      params.set("type", nextTab);

      if (nextQ.trim()) params.set("q", nextQ.trim());
      else params.delete("q");

      if (nextTab === "video") {
        params.delete("category");
        params.delete("tag");
        if (nextFormat && nextFormat !== "all") params.set("format", nextFormat);
        else params.delete("format");
      } else {
        params.delete("format");
        if (nextCat && nextCat !== "all") params.set("category", nextCat);
        else params.delete("category");
        if (nextTag) params.set("tag", nextTag);
        else params.delete("tag");
      }

      router.replace(`/projects?${params.toString()}`, { scroll: false });
    },
    [activeTab, router, searchQuery, selectedFormat, selectedTechTag, selectedWebCategory]
  );

  const handleTabChange = (tab: "video" | "web") => {
    setTabOverride({ urlTab, active: tab });
    syncUrlParams({ tab });
  };

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    syncUrlParams({ q: value });
  };

  const handleFormatChange = (format: string) => {
    setSelectedFormat(format);
    syncUrlParams({ format });
  };

  const handleWebCategoryChange = (category: WebArchiveCategoryId) => {
    setSelectedWebCategory(category);
    syncUrlParams({ category });
  };

  const handleTechTagToggle = (tag: string) => {
    const nextTag = selectedTechTag === tag ? "" : tag;
    setSelectedTechTag(nextTag);
    syncUrlParams({ tag: nextTag });
  };

  const handleResetFilters = () => {
    setSearchQuery("");
    if (activeTab === "video") {
      setSelectedFormat("all");
      syncUrlParams({ q: "", format: "all" });
    } else {
      setSelectedWebCategory("all");
      setSelectedTechTag("");
      syncUrlParams({ q: "", category: "all", tag: "" });
    }
  };

  // Video projects sorted independently
  const allVideoProjects = useMemo(() => {
    return allProjects
      .filter((p) => p.type === "video")
      .sort(compareProjectsByPriorityAndRecency);
  }, [allProjects]);

  // Web projects sorted independently
  const allWebProjects = useMemo(() => {
    return allProjects
      .filter((p) => p.type === "web")
      .sort(compareProjectsByPriorityAndRecency);
  }, [allProjects]);

  // Compute counts per aspect ratio format
  const formatCounts = useMemo(() => {
    const counts: Record<string, number> = { all: allVideoProjects.length };
    for (const opt of VIDEO_FORMAT_OPTIONS) {
      if (opt.id !== "all") {
        counts[opt.id] = allVideoProjects.filter(
          (p) => (p.format || "16:9") === opt.id
        ).length;
      }
    }
    return counts;
  }, [allVideoProjects]);

  const effectiveSelectedFormat =
    selectedFormat !== "all" && (formatCounts[selectedFormat] ?? 0) === 0
      ? "all"
      : selectedFormat;

  // Filter video projects by format + keyword search
  const filteredVideos = useMemo(() => {
    return allVideoProjects.filter((p) => {
      if (effectiveSelectedFormat !== "all" && (p.format || "16:9") !== effectiveSelectedFormat) {
        return false;
      }
      return matchesProjectSearch(p, searchQuery);
    });
  }, [allVideoProjects, effectiveSelectedFormat, searchQuery]);

  // Only show aspect ratio filter buttons that have at least 1 published video
  const visibleFormatOptions = useMemo(() => {
    return VIDEO_FORMAT_OPTIONS.filter(
      (opt) => opt.id === "all" || (formatCounts[opt.id] ?? 0) > 0
    );
  }, [formatCounts]);

  // Compute counts per Web sub-category
  const webCategoryCounts = useMemo(() => {
    const counts: Record<string, number> = { all: allWebProjects.length };
    for (const cat of WEB_ARCHIVE_CATEGORIES) {
      if (cat.id !== "all") {
        counts[cat.id] = allWebProjects.filter(
          (p) => getWebArchiveCategory(p) === cat.id
        ).length;
      }
    }
    return counts;
  }, [allWebProjects]);

  const effectiveWebCategory: WebArchiveCategoryId =
    selectedWebCategory !== "all" && (webCategoryCounts[selectedWebCategory] ?? 0) === 0
      ? "all"
      : selectedWebCategory;

  const visibleWebCategories = useMemo(() => {
    return WEB_ARCHIVE_CATEGORIES.filter(
      (cat) => cat.id === "all" || (webCategoryCounts[cat.id] ?? 0) > 0
    );
  }, [webCategoryCounts]);

  // Top tech tags across published Web projects (sorted by frequency, max 10 chips)
  const topWebTechTags = useMemo(() => {
    const freq = new Map<string, number>();
    for (const p of allWebProjects) {
      const seen = new Set<string>();
      for (const rawTag of [...(p.tags || []), ...(p.tools || [])]) {
        const clean = rawTag.trim();
        if (!clean || seen.has(clean.toLowerCase())) continue;
        seen.add(clean.toLowerCase());
        freq.set(clean, (freq.get(clean) || 0) + 1);
      }
    }
    return [...freq.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 10)
      .map(([tag, count]) => ({ tag, count }));
  }, [allWebProjects]);

  // Filter web projects by sub-category + tech tag + keyword search
  const filteredWebProjects = useMemo(() => {
    return allWebProjects.filter((p) => {
      if (effectiveWebCategory !== "all" && getWebArchiveCategory(p) !== effectiveWebCategory) {
        return false;
      }
      if (selectedTechTag) {
        const target = selectedTechTag.toLowerCase();
        const combined = [...(p.tags || []), ...(p.tools || [])].map((t) =>
          t.trim().toLowerCase()
        );
        if (!combined.includes(target)) return false;
      }
      return matchesProjectSearch(p, searchQuery);
    });
  }, [allWebProjects, effectiveWebCategory, searchQuery, selectedTechTag]);

  const hasActiveFilters =
    Boolean(searchQuery.trim()) ||
    (activeTab === "video"
      ? effectiveSelectedFormat !== "all"
      : effectiveWebCategory !== "all" || Boolean(selectedTechTag));

  return (
    <div className="mx-auto w-full max-w-[1536px] px-4 sm:px-6 md:px-10 lg:px-12 pt-28 sm:pt-32 md:pt-36 pb-24">
      {/* Breadcrumb Navigation Back to Overview */}
      <div className="mb-8 sm:mb-12">
        <Link
          href="/#projects"
          className="group inline-flex items-center gap-2 font-mono-custom text-xs sm:text-sm text-[#888] hover:text-white uppercase tracking-wider transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5 group-hover:-translate-x-1 transition-transform" />
          <span>Back to Overview</span>
        </Link>
      </div>

      {/* Page Hero Header */}
      <div className="w-full flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12 sm:mb-16">
        <div>
          <SectionBadge label="ARCHIVE" />
          <h1 className="font-gambarino text-4xl sm:text-5xl md:text-6xl lg:text-7xl text-white tracking-tight leading-[1.08] font-normal uppercase">
            All Projects &amp; Works
          </h1>
        </div>

        <div className="max-w-md lg:max-w-lg md:text-right">
          <p className="font-mono-custom text-xs sm:text-sm text-[#a1a1a1] leading-relaxed">
            The complete public archive of commercial video post-production, AI-assisted content creation, full-stack web apps, desktop tools, and creative extensions.
          </p>
        </div>
      </div>

      <HairlineRule className="mb-10 sm:mb-14" />

      {/* Main Top-Level Category Navigation: Video vs Web + Instant Search Bar */}
      <div className="w-full flex flex-col lg:flex-row lg:items-center justify-between gap-5 mb-8 sm:mb-10">
        {/* Category Tabs: Video | Web */}
        <div
          role="tablist"
          aria-label="Filter archive projects by discipline"
          className="inline-flex items-center p-1.5 rounded-full bg-white/4 border border-white/10 backdrop-blur-sm shadow-[0_2px_12px_rgba(0,0,0,0.3)] w-full sm:w-fit"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "video"}
            onClick={() => handleTabChange("video")}
            className={`relative flex-1 sm:flex-initial justify-center px-3.5 sm:px-8 py-2 rounded-full font-mono-custom text-xs sm:text-sm uppercase tracking-wider transition-colors z-10 flex items-center gap-2 whitespace-nowrap cursor-pointer ${
              activeTab === "video" ? "text-white font-medium" : "text-white/50 hover:text-white/80"
            }`}
          >
            {activeTab === "video" && (
              <m.div
                layoutId="activeArchiveTab"
                transition={{ type: "spring", stiffness: 380, damping: 30 }}
                className="absolute inset-0 bg-white/15 border border-white/20 rounded-full z-[-1] shadow-sm"
              />
            )}
            <span>Video Projects</span>
            <span className="text-[11px] px-2 py-0.2 rounded-full bg-white/10 text-white/80">
              {allVideoProjects.length}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "web"}
            onClick={() => handleTabChange("web")}
            className={`relative flex-1 sm:flex-initial justify-center px-3.5 sm:px-8 py-2 rounded-full font-mono-custom text-xs sm:text-sm uppercase tracking-wider transition-colors z-10 flex items-center gap-2 whitespace-nowrap cursor-pointer ${
              activeTab === "web" ? "text-white font-medium" : "text-white/50 hover:text-white/80"
            }`}
          >
            {activeTab === "web" && (
              <m.div
                layoutId="activeArchiveTab"
                transition={{ type: "spring", stiffness: 380, damping: 30 }}
                className="absolute inset-0 bg-white/15 border border-white/20 rounded-full z-[-1] shadow-sm"
              />
            )}
            <span>Web &amp; Tech</span>
            <span className="text-[11px] px-2 py-0.2 rounded-full bg-white/10 text-white/80">
              {allWebProjects.length}
            </span>
          </button>
        </div>

        {/* Search Input + Live Count */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 w-full lg:w-auto">
          <div className="relative w-full sm:w-72 md:w-80">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#777]"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
              aria-label={`Search ${activeTab === "video" ? "video" : "web and tech"} projects`}
              placeholder={
                activeTab === "video"
                  ? "Search videos, clients, tools..."
                  : "Search apps, stack, tags..."
              }
              className="w-full h-10 pl-9 pr-9 rounded-full bg-white/4 border border-white/10 hover:border-white/20 focus:border-white/35 focus:outline-none focus:ring-2 focus:ring-white/15 font-mono-custom text-xs text-white placeholder:text-[#666] transition-all"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => handleSearchChange("")}
                aria-label="Clear search query"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full bg-white/10 hover:bg-white/20 text-white/80 flex items-center justify-center cursor-pointer transition-colors"
              >
                <X className="h-3 w-3" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="font-mono-custom text-xs text-[#888] flex items-center gap-2 shrink-0">
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            <span>
              {activeTab === "video"
                ? `Showing ${filteredVideos.length} of ${allVideoProjects.length}`
                : `Showing ${filteredWebProjects.length} of ${allWebProjects.length}`}
            </span>
          </div>
        </div>
      </div>

      {/* ============================================================ */}
      {/* VIDEO TAB CONTENT: Aspect Ratio Subcategories & Video Grid   */}
      {/* ============================================================ */}
      {activeTab === "video" && (
        <div className="w-full">
          {/* Aspect Ratio Sub-Filter Pills */}
          <div className="w-full flex flex-wrap items-center justify-between gap-3 mb-10 sm:mb-12">
            <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
              <span className="font-mono-custom text-xs text-[#777] uppercase tracking-wider mr-1 hidden sm:inline">
                Format:
              </span>
              {visibleFormatOptions.map((opt) => {
                const isSelected = effectiveSelectedFormat === opt.id;
                const count = formatCounts[opt.id] ?? 0;

                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleFormatChange(opt.id)}
                    className={`px-3.5 sm:px-4 py-1.5 rounded-full font-mono-custom text-xs tracking-wide transition-all border flex items-center gap-2 cursor-pointer ${
                      isSelected
                        ? "bg-white text-black border-white font-medium shadow-md"
                        : "bg-white/3 text-white/70 border-white/10 hover:border-white/25 hover:text-white"
                    }`}
                  >
                    <span>{opt.label}</span>
                    <span
                      className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                        isSelected ? "bg-black/15 text-black" : "bg-white/10 text-white/60"
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="font-mono-custom text-xs text-[#999] hover:text-white underline underline-offset-4 cursor-pointer transition-colors"
              >
                Reset filters
              </button>
            )}
          </div>

          {/* Video Projects Grid */}
          {filteredVideos.length > 0 ? (
            <div className="w-full grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8 items-stretch">
              {filteredVideos.map((project, idx) => {
                const projectSlug = project.slug || project.id;
                const formatLabel = project.format || "16:9";
                const isPortrait = formatLabel === "9:16";
                const subtype = getSubtypeDefinition(project);

                return (
                  <m.div
                    key={project.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4, delay: (idx % 6) * 0.06 }}
                    className="group relative rounded-2xl bg-[#0f0f0f] border border-white/10 hover:border-white/25 overflow-hidden flex flex-col justify-between transition-all duration-300 shadow-[0_12px_40px_rgba(0,0,0,0.5)]"
                  >
                    {/* Media Thumbnail Container with Format + Subtype Badges & Play Action */}
                    <div
                      role="button"
                      tabIndex={0}
                      aria-label={`Play ${project.title}`}
                      className={`relative w-full overflow-hidden bg-black/60 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 ${
                        isPortrait ? "h-[360px] sm:h-[400px]" : "h-[220px] sm:h-[240px]"
                      }`}
                      onClick={() => setActiveVideoModal(project)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          setActiveVideoModal(project);
                        }
                      }}
                    >
                      <Image
                        src={project.thumbnail}
                        alt={project.title}
                        fill
                        unoptimized={!isNextImageOptimizedUrl(project.thumbnail)}
                        sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                        className="object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
                      />
                      <div className="absolute inset-0 bg-linear-to-t from-black/80 via-transparent to-black/30 pointer-events-none" />

                      {/* Top Badges: Attribution + Subtype + Format */}
                      <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2 pointer-events-none">
                        <span className="font-mono-custom text-[10px] uppercase px-2.5 py-1 rounded-full bg-black/70 backdrop-blur-md text-white/90 border border-white/15 truncate max-w-[155px]">
                          {project.client || "Client Project"}
                        </span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="font-mono-custom text-[10px] uppercase px-2 py-0.5 rounded-full bg-black/70 backdrop-blur-md text-white/80 border border-white/15">
                            {subtype.shortLabel}
                          </span>
                          <span className="font-mono-custom text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                            {formatLabel}
                          </span>
                        </div>
                      </div>

                      {/* Center Play Button Overlay */}
                      <div className="absolute inset-0 flex items-center justify-center">
                        <div className="w-12 h-12 rounded-full bg-white/20 backdrop-blur-md border border-white/30 flex items-center justify-center text-white group-hover:scale-110 group-hover:bg-white group-hover:text-black transition-all duration-300 shadow-lg">
                          <Play className="h-4 w-4 fill-current ml-0.5" />
                        </div>
                      </div>

                      {/* Bottom Category / Year */}
                      <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between font-mono-custom text-[11px] text-white/80 pointer-events-none">
                        <span className="truncate max-w-[200px]">{project.category || subtype.label}</span>
                        {project.year && <span>@{project.year}</span>}
                      </div>
                    </div>

                    {/* Information Body */}
                    <div className="p-5 sm:p-6 flex flex-col flex-1 justify-between gap-4">
                      <div>
                        <h3 className="font-gambarino text-xl sm:text-2xl text-white leading-snug mb-2 group-hover:text-white transition-colors">
                          <Link href={`/projects/video/${projectSlug}`} className="hover-underline-link">
                            {project.title}
                          </Link>
                        </h3>

                        <p className="font-mono-custom text-xs text-[#999] leading-relaxed line-clamp-3 mb-4">
                          {project.description}
                        </p>

                        {/* Tags */}
                        <div className="flex flex-wrap gap-1.5 mb-2">
                          {(project.tags || []).slice(0, 3).map((tag) => (
                            <span
                              key={tag}
                              className="font-mono-custom text-[10px] text-[#888] bg-white/4 px-2 py-0.5 rounded border border-white/6"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      </div>

                      {/* Card Action Buttons: Play Modal + Dedicated Details Page */}
                      <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => setActiveVideoModal(project)}
                          className="px-3.5 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white font-mono-custom text-xs transition-colors flex items-center gap-1.5 cursor-pointer"
                          aria-label={`Play ${project.title}`}
                        >
                          <span>Play</span>
                          <Play className="h-3 w-3 fill-current" />
                        </button>

                        <Link
                          href={`/projects/video/${projectSlug}`}
                          className="px-4 py-1.5 rounded-full bg-white/5 hover:bg-white hover:text-black text-white/90 font-mono-custom text-xs border border-white/10 transition-all flex items-center gap-1.5"
                          aria-label={`View full details for ${project.title}`}
                        >
                          <span>Details</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    </div>
                  </m.div>
                );
              })}
            </div>
          ) : (
            <div className="w-full py-20 px-6 rounded-2xl bg-white/2 border border-white/10 text-center flex flex-col items-center justify-center">
              <div className="w-14 h-14 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center text-white/70 mb-4">
                <Film className="h-6 w-6" />
              </div>
              <h3 className="font-gambarino text-2xl text-white mb-2">
                No Matching Video Projects
              </h3>
              <p className="font-mono-custom text-xs sm:text-sm text-[#888] max-w-md mx-auto mb-6 leading-relaxed">
                No published video productions match your current search or format filter. Reset filters to view all published video works.
              </p>
              <button
                type="button"
                onClick={handleResetFilters}
                className="px-6 py-2 rounded-full bg-white text-black font-mono-custom text-xs uppercase tracking-wider hover:bg-neutral-200 transition-colors cursor-pointer"
              >
                View All Videos ({allVideoProjects.length})
              </button>
            </div>
          )}
        </div>
      )}

      {/* ============================================================ */}
      {/* WEB & TECH TAB CONTENT: Category + Tech Stack Filters + Grid */}
      {/* ============================================================ */}
      {activeTab === "web" && (
        <div className="w-full">
          {/* Category Pills + Tech Stack Chips */}
          <div className="w-full space-y-4 mb-10 sm:mb-12">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
                <span className="font-mono-custom text-xs text-[#777] uppercase tracking-wider mr-1 hidden sm:inline">
                  Discipline:
                </span>
                {visibleWebCategories.map((cat) => {
                  const isSelected = effectiveWebCategory === cat.id;
                  const count = webCategoryCounts[cat.id] ?? 0;

                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => handleWebCategoryChange(cat.id)}
                      className={`px-3.5 sm:px-4 py-1.5 rounded-full font-mono-custom text-xs tracking-wide transition-all border flex items-center gap-2 cursor-pointer ${
                        isSelected
                          ? "bg-white text-black border-white font-medium shadow-md"
                          : "bg-white/3 text-white/70 border-white/10 hover:border-white/25 hover:text-white"
                      }`}
                    >
                      <span>{cat.label}</span>
                      <span
                        className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                          isSelected ? "bg-black/15 text-black" : "bg-white/10 text-white/60"
                        }`}
                      >
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="font-mono-custom text-xs text-[#999] hover:text-white underline underline-offset-4 cursor-pointer transition-colors"
                >
                  Reset filters
                </button>
              )}
            </div>

            {/* Tech Stack Tag Chips */}
            {topWebTechTags.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                <span className="font-mono-custom text-[11px] text-[#666] uppercase tracking-wider mr-1 hidden sm:inline">
                  Stack:
                </span>
                {topWebTechTags.map(({ tag }) => {
                  const isSelected = selectedTechTag.toLowerCase() === tag.toLowerCase();
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => handleTechTagToggle(tag)}
                      className={`px-2.5 py-1 rounded-lg font-mono-custom text-[11px] transition-all border cursor-pointer ${
                        isSelected
                          ? "bg-emerald-500/20 text-emerald-300 border-emerald-400/40"
                          : "bg-white/2 text-[#888] border-white/8 hover:border-white/20 hover:text-white"
                      }`}
                    >
                      #{tag}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {filteredWebProjects.length > 0 ? (
            <div className="w-full grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6 items-stretch">
              {filteredWebProjects.map((project, idx) => {
                const projectSlug = project.slug || project.id;

                return (
                  <m.div
                    key={project.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4, delay: (idx % 8) * 0.05 }}
                    className="w-full flex flex-col"
                  >
                    {/* Web Case Study Card with Interactive Preview + Subtype Pill */}
                    <WebCaseStudyCard
                      project={project}
                      onPreviewWeb={(p) => setActiveWebModal(p)}
                    />

                    {/* Dedicated Detail Page Link below card */}
                    <div className="mt-3 px-2 flex items-center justify-between font-mono-custom text-xs">
                      <span className="text-[#666] truncate max-w-[160px]">
                        {project.client || "Client Project"}
                      </span>
                      <Link
                        href={`/projects/web/${projectSlug}`}
                        className="text-[#aaa] hover:text-white transition-colors flex items-center gap-1 group"
                        aria-label={`View full case study for ${project.title}`}
                      >
                        <span className="group-hover:underline">View Case Study</span>
                        <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" />
                      </Link>
                    </div>
                  </m.div>
                );
              })}
            </div>
          ) : (
            <div className="w-full py-20 px-6 rounded-2xl bg-white/2 border border-white/10 text-center flex flex-col items-center justify-center">
              <div className="w-14 h-14 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center text-white/70 mb-4">
                <Globe className="h-6 w-6" />
              </div>
              <h3 className="font-gambarino text-2xl text-white mb-2">
                No Matching Web &amp; Tech Projects
              </h3>
              <p className="font-mono-custom text-xs sm:text-sm text-[#888] max-w-md mx-auto mb-6 leading-relaxed">
                No published projects match your current search, discipline, or tech-stack filter. Reset filters to explore all builds.
              </p>
              <button
                type="button"
                onClick={handleResetFilters}
                className="px-6 py-2 rounded-full bg-white text-black font-mono-custom text-xs uppercase tracking-wider hover:bg-neutral-200 transition-colors cursor-pointer"
              >
                View All Web &amp; Tech ({allWebProjects.length})
              </button>
            </div>
          )}
        </div>
      )}

      {/* Video Player Modal */}
      <VideoPlayerModal
        project={activeVideoModal}
        onClose={() => setActiveVideoModal(null)}
      />

      {/* Web Live Preview Modal */}
      <ProjectPreviewModal
        project={activeWebModal}
        onClose={() => setActiveWebModal(null)}
      />
    </div>
  );
}
