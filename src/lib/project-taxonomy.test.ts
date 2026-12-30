import { describe, expect, it } from "vitest";
import type { PortfolioProject } from "./portfolio-data";
import {
  getSubtypeDefinition,
  getWebArchiveCategory,
  matchesProjectSearch,
  normalizeProjectSubtype,
  resolveProjectHighlights,
  resolveProjectSubtype,
} from "./project-taxonomy";
import {
  encodeCaseStudyIntoDescription,
  extractCaseStudyFromRecord,
} from "@/types/project";

function makeProject(overrides: Partial<PortfolioProject>): PortfolioProject {
  return {
    id: "p-1",
    type: "web",
    title: "Test Project",
    year: "2026",
    description: "Test description",
    thumbnail: "/images/web-projects/web-project-1.webp",
    tags: [],
    published: true,
    order: 1,
    ...overrides,
  };
}

describe("project-taxonomy", () => {
  it("normalizes valid subtypes and rejects unknown values", () => {
    expect(normalizeProjectSubtype("desktop-app")).toBe("desktop-app");
    expect(normalizeProjectSubtype("  AI-VIDEO ")).toBe("ai-video");
    expect(normalizeProjectSubtype("unknown-type")).toBeNull();
    expect(normalizeProjectSubtype("")).toBeNull();
  });

  it("infers multi-discipline subtypes accurately when explicit projectSubtype is absent", () => {
    expect(
      resolveProjectSubtype(
        makeProject({
          type: "web",
          title: "KahamaticPRO",
          description: "Adobe Premiere Pro CEP Extension with Swift 6",
          tags: ["Svelte 5", "Premiere Pro"],
        })
      )
    ).toBe("extension");

    expect(
      resolveProjectSubtype(
        makeProject({
          type: "web",
          title: "QC Manager",
          tags: ["Next.js", "Tauri v2", "Rust", "Supabase"],
        })
      )
    ).toBe("desktop-app");

    expect(
      resolveProjectSubtype(
        makeProject({
          type: "web",
          title: "JobMatchingBD",
          tags: ["WordPress", "Elementor Pro"],
        })
      )
    ).toBe("wordpress");

    expect(
      resolveProjectSubtype(
        makeProject({
          type: "video",
          title: "Rich Club Biqolpo 4K 3D Motion Reel",
          tags: ["After Effects", "3D", "Biqolpo"],
          format: "9:16",
        })
      )
    ).toBe("ai-video");
  });

  it("maps web subtypes cleanly into archive filter categories", () => {
    expect(
      getWebArchiveCategory(makeProject({ projectSubtype: "desktop-app" }))
    ).toBe("desktop-extensions");
    expect(
      getWebArchiveCategory(makeProject({ projectSubtype: "extension" }))
    ).toBe("desktop-extensions");
    expect(
      getWebArchiveCategory(makeProject({ projectSubtype: "wordpress" }))
    ).toBe("wordpress");
    expect(
      getWebArchiveCategory(makeProject({ projectSubtype: "ai-tool" }))
    ).toBe("ai-tools");
  });

  it("returns custom highlights when present and subtype-tailored defaults otherwise", () => {
    const custom = makeProject({
      projectSubtype: "extension",
      highlights: ["Custom highlight 1", "Custom highlight 2"],
    });
    expect(resolveProjectHighlights(custom)).toEqual([
      "Custom highlight 1",
      "Custom highlight 2",
    ]);

    const desktopDefault = resolveProjectHighlights(
      makeProject({ projectSubtype: "desktop-app" })
    );
    expect(desktopDefault.length).toBeGreaterThanOrEqual(4);
    expect(desktopDefault.join(" ")).toContain("Tauri v2");
  });

  it("matches multi-token search across title, tags, client, and resolved subtype label", () => {
    const project = makeProject({
      title: "QC Manager",
      client: "B&F Corporate",
      tags: ["Next.js", "Tauri v2", "Rust"],
    });
    expect(getSubtypeDefinition(project).shortLabel).toBe("Desktop App");
    expect(matchesProjectSearch(project, "rust corporate")).toBe(true);
    expect(matchesProjectSearch(project, "desktop app")).toBe(true);
    expect(matchesProjectSearch(project, "wordpress")).toBe(false);
  });

  it("round-trips extended case study metadata through description fallback encoding", () => {
    const encoded = encodeCaseStudyIntoDescription("Base summary.", {
      role: "Lead Engineer",
      overview: "Detailed overview.",
      deliverables: ["Web App", "API"],
      project_subtype: "desktop-app",
      highlights: ["Built offline sync", "Added native tray"],
      challenge: "Unstable internet",
      solution: "Offline queue",
      impact: "Zero data loss",
      gallery_images: ["/images/web-projects/web-project-1.webp"],
    });

    const decoded = extractCaseStudyFromRecord({ description: encoded });
    expect(decoded.description).toBe("Base summary.");
    expect(decoded.project_subtype).toBe("desktop-app");
    expect(decoded.highlights).toEqual(["Built offline sync", "Added native tray"]);
    expect(decoded.challenge).toBe("Unstable internet");
    expect(decoded.solution).toBe("Offline queue");
    expect(decoded.impact).toBe("Zero data loss");
    expect(decoded.gallery_images).toEqual(["/images/web-projects/web-project-1.webp"]);
  });
});
