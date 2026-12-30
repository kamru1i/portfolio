"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, m } from "motion/react";
import {
  ArrowUpRight,
  Check,
  Compass,
  Copy,
  FileText,
  Film,
  Globe,
  Layers,
  Mail,
  MessageCircle,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { GitHubBrandIcon } from "@/components/common/BrandIcons";
import { BRAND_CONFIG } from "@/lib/brand-config";
import { HOME_SERVICES_SUMMARY } from "@/lib/home-sections-data";
import { PORTFOLIO_DATA, type PortfolioProject } from "@/lib/portfolio-data";
import { getSubtypeDefinition, matchesProjectSearch } from "@/lib/project-taxonomy";

export const COMMAND_PALETTE_EVENT = "open-command-palette";

interface PaletteItem {
  id: string;
  group: "Quick Actions" | "Navigation" | "Services" | "Projects";
  label: string;
  subtitle?: string;
  badge?: string;
  keywords: string;
  kind: "route" | "external" | "copy-email";
  href?: string;
  icon:
    | "copy"
    | "whatsapp"
    | "cv"
    | "github"
    | "contact"
    | "nav"
    | "service"
    | "video"
    | "web";
}

function renderItemIcon(icon: PaletteItem["icon"], active: boolean) {
  const cls = `h-4 w-4 shrink-0 ${active ? "text-emerald-400" : "text-white/55"}`;
  switch (icon) {
    case "copy":
      return <Copy className={cls} />;
    case "whatsapp":
      return <MessageCircle className={cls} />;
    case "cv":
      return <FileText className={cls} />;
    case "github":
      return <GitHubBrandIcon className={cls} />;
    case "contact":
      return <Mail className={cls} />;
    case "service":
      return <Sparkles className={cls} />;
    case "video":
      return <Film className={cls} />;
    case "web":
      return <Globe className={cls} />;
    default:
      return <Compass className={cls} />;
  }
}

export function CommandPalette() {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [query, setQuery] = useState<string>("");
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [copiedEmail, setCopiedEmail] = useState<boolean>(false);
  const [projects, setProjects] = useState<PortfolioProject[]>(
    PORTFOLIO_DATA.showcaseProjects
  );
  const hasFetchedProjectsRef = useRef<boolean>(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const openPalette = useCallback(() => {
    setIsOpen(true);
    setQuery("");
    setActiveIndex(0);
  }, []);

  const closePalette = useCallback(() => {
    setIsOpen(false);
    setQuery("");
    setActiveIndex(0);
  }, []);

  // Global Cmd/Ctrl + K listener + custom open trigger from Navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setIsOpen((prev) => {
          const next = !prev;
          if (next) {
            setQuery("");
            setActiveIndex(0);
          }
          return next;
        });
      }
    };

    const handleCustomOpen = () => openPalette();

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener(COMMAND_PALETTE_EVENT, handleCustomOpen);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener(COMMAND_PALETTE_EVENT, handleCustomOpen);
    };
  }, [openPalette]);

  // Lazy-fetch full live project catalog on first open only (zero initial bundle/network cost)
  useEffect(() => {
    if (!isOpen || hasFetchedProjectsRef.current) return;
    hasFetchedProjectsRef.current = true;

    let active = true;
    fetch("/api/projects")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && Array.isArray(data?.projects) && data.projects.length > 0) {
          setProjects(data.projects);
        }
      })
      .catch(() => {
        // Fallback showcase projects remain active
      });

    return () => {
      active = false;
    };
  }, [isOpen]);

  // Lock body & Lenis scroll and auto-focus search input while open
  useEffect(() => {
    if (!isOpen) return;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const lenis = (
      window as unknown as { lenis?: { stop?: () => void; start?: () => void } }
    ).lenis;
    lenis?.stop?.();

    const focusTimer = setTimeout(() => {
      inputRef.current?.focus();
    }, 30);

    return () => {
      clearTimeout(focusTimer);
      document.body.style.overflow = originalOverflow;
      lenis?.start?.();
    };
  }, [isOpen]);

  const staticItems = useMemo<PaletteItem[]>(() => {
    const githubUrl =
      BRAND_CONFIG.socials.find((s) => s.name === "GitHub")?.url ||
      "https://github.com/kamru1i";

    const actions: PaletteItem[] = [
      {
        id: "action-copy-email",
        group: "Quick Actions",
        label: `Copy Email (${BRAND_CONFIG.email})`,
        subtitle: "Copy direct email address to clipboard",
        badge: "CLIPBOARD",
        keywords: `copy email mail contact ${BRAND_CONFIG.email}`,
        kind: "copy-email",
        icon: "copy",
      },
      {
        id: "action-cv",
        group: "Quick Actions",
        label: "View & Download CV / Resume",
        subtitle: "Official Curriculum Vitae PDF",
        badge: "PDF",
        keywords: "cv resume curriculum vitae pdf download",
        kind: "route",
        href: "/cv",
        icon: "cv",
      },
      {
        id: "action-whatsapp",
        group: "Quick Actions",
        label: "Message on WhatsApp",
        subtitle: BRAND_CONFIG.whatsapp,
        badge: "EXTERNAL",
        keywords: "whatsapp chat message call phone inquiry",
        kind: "external",
        href: BRAND_CONFIG.whatsappUrl,
        icon: "whatsapp",
      },
      {
        id: "action-github",
        group: "Quick Actions",
        label: "Open GitHub Profile",
        subtitle: "github.com/kamru1i",
        badge: "EXTERNAL",
        keywords: "github code repositories open source kamru1i",
        kind: "external",
        href: githubUrl,
        icon: "github",
      },
      {
        id: "action-contact",
        group: "Quick Actions",
        label: "Start a Project Inquiry",
        subtitle: "Open contact form",
        badge: "FORM",
        keywords: "contact hire inquiry quote brief email",
        kind: "route",
        href: "/contact-us",
        icon: "contact",
      },
    ];

    const nav: PaletteItem[] = [
      {
        id: "nav-home",
        group: "Navigation",
        label: "Home",
        subtitle: "Hero, Selected Works, Manifesto & Milestones",
        keywords: "home index landing hero portfolio",
        kind: "route",
        href: "/",
        icon: "nav",
      },
      {
        id: "nav-projects",
        group: "Navigation",
        label: "All Projects & Works",
        subtitle: "Browse full searchable Video & Web archive",
        keywords: "projects works archive gallery portfolio",
        kind: "route",
        href: "/projects",
        icon: "nav",
      },
      {
        id: "nav-video",
        group: "Navigation",
        label: "Video Editing Archive",
        subtitle: "Commercials, Reels, AI Video & Motion",
        keywords: "video editing reels showreel commercials",
        kind: "route",
        href: "/projects?type=video",
        icon: "video",
      },
      {
        id: "nav-web",
        group: "Navigation",
        label: "Web & Tech Archive",
        subtitle: "Full-Stack Apps, Desktop Tools & Extensions",
        keywords: "web apps full stack react nextjs desktop extensions",
        kind: "route",
        href: "/projects?type=web",
        icon: "web",
      },
      {
        id: "nav-education",
        group: "Navigation",
        label: "Academic Qualifications",
        subtitle: "BSc in CSE & Academic Timeline",
        keywords: "education university degree bsc cse qualifications",
        kind: "route",
        href: "/milestones/education",
        icon: "nav",
      },
    ];

    const services: PaletteItem[] = HOME_SERVICES_SUMMARY.map((svc) => ({
      id: `service-${svc.slug}`,
      group: "Services",
      label: svc.title,
      subtitle: svc.category,
      badge: svc.index,
      keywords: `${svc.title} ${svc.category} service`,
      kind: "route",
      href: svc.href,
      icon: "service",
    }));

    return [...actions, ...nav, ...services];
  }, []);

  const filteredItems = useMemo<PaletteItem[]>(() => {
    const trimmed = query.trim().toLowerCase();
    const tokens = trimmed.split(/\s+/).filter(Boolean);

    const matchingStatic =
      tokens.length === 0
        ? staticItems
        : staticItems.filter((item) => {
            const haystack = `${item.label} ${item.subtitle || ""} ${item.keywords}`.toLowerCase();
            return tokens.every((t) => haystack.includes(t));
          });

    const matchingProjects = projects
      .filter((p) => (tokens.length === 0 ? true : matchesProjectSearch(p, query)))
      .slice(0, tokens.length === 0 ? 8 : 16)
      .map<PaletteItem>((project) => {
        const subtype = getSubtypeDefinition(project);
        const slug = project.slug || project.id;
        return {
          id: `project-${project.type}-${slug}`,
          group: "Projects",
          label: project.title,
          subtitle: `${project.client || project.category}${project.year ? ` · ${project.year}` : ""}`,
          badge: subtype.shortLabel,
          keywords: `${project.title} ${project.category}`,
          kind: "route",
          href: `/projects/${project.type}/${slug}`,
          icon: project.type === "video" ? "video" : "web",
        };
      });

    return [...matchingStatic, ...matchingProjects];
  }, [query, staticItems, projects]);

  const clampedActiveIndex =
    filteredItems.length === 0
      ? 0
      : Math.min(activeIndex, filteredItems.length - 1);

  const executeItem = useCallback(
    async (item: PaletteItem) => {
      if (item.kind === "copy-email") {
        try {
          await navigator.clipboard.writeText(BRAND_CONFIG.email);
        } catch {
          // Fallback textarea copy
          const el = document.createElement("textarea");
          el.value = BRAND_CONFIG.email;
          document.body.appendChild(el);
          el.select();
          document.execCommand("copy");
          document.body.removeChild(el);
        }
        setCopiedEmail(true);
        setTimeout(() => {
          setCopiedEmail(false);
          closePalette();
        }, 900);
        return;
      }

      if (item.kind === "external" && item.href) {
        window.open(item.href, "_blank", "noopener,noreferrer");
        closePalette();
        return;
      }

      if (item.kind === "route" && item.href) {
        closePalette();
        router.push(item.href);
      }
    },
    [closePalette, router]
  );

  // Keyboard navigation while palette is open
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        closePalette();
        return;
      }
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setActiveIndex((prev) =>
          filteredItems.length === 0 ? 0 : (prev + 1) % filteredItems.length
        );
        return;
      }
      if (e.key === "ArrowUp") {
        e.preventDefault();
        setActiveIndex((prev) =>
          filteredItems.length === 0
            ? 0
            : (prev - 1 + filteredItems.length) % filteredItems.length
        );
        return;
      }
      if (e.key === "Enter" && filteredItems[clampedActiveIndex]) {
        e.preventDefault();
        void executeItem(filteredItems[clampedActiveIndex]);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, filteredItems, clampedActiveIndex, executeItem, closePalette]);

  // Keep active row scrolled into view
  useEffect(() => {
    if (!isOpen || !listRef.current) return;
    const activeEl = listRef.current.querySelector<HTMLElement>(
      `[data-palette-idx="${clampedActiveIndex}"]`
    );
    activeEl?.scrollIntoView({ block: "nearest" });
  }, [clampedActiveIndex, isOpen]);

  // Group items preserving order
  const grouped = useMemo(() => {
    const groups: Array<{
      name: PaletteItem["group"];
      items: Array<{ item: PaletteItem; flatIndex: number }>;
    }> = [];
    const map = new Map<
      PaletteItem["group"],
      Array<{ item: PaletteItem; flatIndex: number }>
    >();

    filteredItems.forEach((item, flatIndex) => {
      let bucket = map.get(item.group);
      if (!bucket) {
        bucket = [];
        map.set(item.group, bucket);
        groups.push({ name: item.group, items: bucket });
      }
      bucket.push({ item, flatIndex });
    });

    return groups;
  }, [filteredItems]);

  return (
    <AnimatePresence>
      {isOpen && (
        <m.div
          key="command-palette-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={closePalette}
          className="fixed inset-0 z-120 bg-black/80 backdrop-blur-md flex items-start justify-center px-4 pt-[10vh] sm:pt-[14vh]"
        >
          <m.div
            key="command-palette-dialog"
            role="dialog"
            aria-modal="true"
            aria-label="Global Command Palette"
            initial={{ opacity: 0, scale: 0.97, y: -12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: -12 }}
            transition={{ duration: 0.18, ease: [0.25, 0.1, 0.25, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl rounded-2xl bg-[#0e0e0f]/95 border border-white/15 shadow-[0_30px_90px_rgba(0,0,0,0.95)] overflow-hidden flex flex-col"
          >
            {/* Search Input Header */}
            <div className="flex items-center gap-3 px-4 sm:px-5 py-3.5 border-b border-white/10 bg-[#141416]">
              <Search className="h-4 w-4 text-emerald-400 shrink-0" aria-hidden="true" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActiveIndex(0);
                }}
                placeholder="Jump to project, service, CV, GitHub, or copy email..."
                aria-label="Search commands and projects"
                className="flex-1 bg-transparent text-sm font-mono-custom text-white placeholder:text-white/35 focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    setActiveIndex(0);
                    inputRef.current?.focus();
                  }}
                  aria-label="Clear search query"
                  className="text-white/40 hover:text-white p-1 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={closePalette}
                aria-label="Close command palette"
                className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-md bg-white/6 border border-white/12 font-mono-custom text-[10px] text-white/55 hover:text-white cursor-pointer"
              >
                ESC
              </button>
            </div>

            {/* Scrollable Grouped Results */}
            <div
              ref={listRef}
              className="max-h-[56vh] overflow-y-auto py-2 px-2 space-y-3"
            >
              {grouped.length === 0 ? (
                <div className="py-12 px-4 text-center flex flex-col items-center gap-2">
                  <Layers className="h-6 w-6 text-white/25" />
                  <p className="font-mono-custom text-xs text-white/70">
                    No matching commands or projects for &ldquo;{query}&rdquo;
                  </p>
                  <p className="font-mono-custom text-[11px] text-[#666]">
                    Try &ldquo;CV&rdquo;, &ldquo;Video&rdquo;, &ldquo;React&rdquo;, or &ldquo;Email&rdquo;.
                  </p>
                </div>
              ) : (
                grouped.map((group) => (
                  <div key={group.name}>
                    <div className="px-3 py-1.5 font-mono-custom text-[10px] uppercase tracking-widest text-[#777]">
                      {group.name}
                    </div>
                    <div className="space-y-0.5">
                      {group.items.map(({ item, flatIndex }) => {
                        const isActive = flatIndex === clampedActiveIndex;
                        const isEmailCopiedRow =
                          item.kind === "copy-email" && copiedEmail;

                        return (
                          <button
                            key={item.id}
                            type="button"
                            data-palette-idx={flatIndex}
                            onMouseEnter={() => setActiveIndex(flatIndex)}
                            onClick={() => void executeItem(item)}
                            className={`w-full text-left px-3 py-2.5 rounded-xl flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                              isActive
                                ? "bg-white/10 text-white"
                                : "text-white/80 hover:bg-white/5"
                            }`}
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <div
                                className={`w-8 h-8 rounded-lg flex items-center justify-center border shrink-0 ${
                                  isActive
                                    ? "bg-emerald-500/12 border-emerald-400/35"
                                    : "bg-white/4 border-white/8"
                                }`}
                              >
                                {isEmailCopiedRow ? (
                                  <Check className="h-4 w-4 text-emerald-400" />
                                ) : (
                                  renderItemIcon(item.icon, isActive)
                                )}
                              </div>

                              <div className="min-w-0">
                                <div className="font-sans text-sm text-white truncate">
                                  {isEmailCopiedRow ? "Email Copied to Clipboard!" : item.label}
                                </div>
                                {item.subtitle && (
                                  <div className="font-mono-custom text-[11px] text-[#888] truncate">
                                    {item.subtitle}
                                  </div>
                                )}
                              </div>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              {item.badge && (
                                <span className="font-mono-custom text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-white/6 border border-white/10 text-white/65">
                                  {item.badge}
                                </span>
                              )}
                              {item.kind === "external" && (
                                <ArrowUpRight className="h-3.5 w-3.5 text-white/45" />
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Footer Hints */}
            <div className="px-4 py-2.5 border-t border-white/10 bg-[#121214] flex flex-wrap items-center justify-between gap-2 font-mono-custom text-[10px] text-[#777]">
              <div className="flex items-center gap-3">
                <span>
                  <kbd className="px-1.5 py-0.5 rounded bg-white/8 text-white/70 border border-white/10 mr-1">
                    ↑↓
                  </kbd>
                  Navigate
                </span>
                <span>
                  <kbd className="px-1.5 py-0.5 rounded bg-white/8 text-white/70 border border-white/10 mr-1">
                    ↵
                  </kbd>
                  Open
                </span>
              </div>
              <span className="text-white/45">
                KAMRUL ISLAM · Quick Command
              </span>
            </div>
          </m.div>
        </m.div>
      )}
    </AnimatePresence>
  );
}
