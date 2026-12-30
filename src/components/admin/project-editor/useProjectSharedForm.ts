"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { AspectRatio, ProjectRecord, ProjectType, VideoProvider } from "@/types/project";

const SLUG_PATTERN = /^[A-Za-z0-9-]+$/;

export function toUrlSlug(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

export interface UseProjectSharedFormOptions {
  mode: "create" | "edit";
  discipline: ProjectType;
  initialProject?: ProjectRecord;
}

export interface SpecificSubmissionFields {
  // Video specific
  video_url?: string;
  video_provider?: VideoProvider;
  video_id?: string | null;
  aspect_ratio?: AspectRatio;
  // Web specific
  live_url?: string | null;
  github_url?: string | null;
  can_embed?: boolean;
  preview_mode?: "iframe" | "fallback";
  // Shared media preview
  preview_image_url: string | null;
}

export const ADMIN_RETURN_STATE_KEY = "admin_projects_return_state";

export interface AdminProjectsReturnState {
  tab: string;
  page: number;
  searchQuery: string;
  scrollY: number;
  projectId?: string;
  isAllProjectsMode?: boolean;
  returnUrl: string;
  shouldRestoreScroll?: boolean;
}

export function getSavedAdminReturnUrl(fallbackDiscipline?: ProjectType): string {
  if (typeof window === "undefined") return "/admin";
  try {
    const raw = window.sessionStorage.getItem(ADMIN_RETURN_STATE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AdminProjectsReturnState>;
      if (parsed.returnUrl && parsed.returnUrl.startsWith("/admin")) {
        return parsed.returnUrl;
      }
    }
  } catch {
    // Ignore storage read errors
  }
  return fallbackDiscipline ? `/admin?tab=${fallbackDiscipline}` : "/admin";
}

export function markAdminReturnScrollRestore(projectId?: string) {
  if (typeof window === "undefined") return;
  try {
    const raw = window.sessionStorage.getItem(ADMIN_RETURN_STATE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AdminProjectsReturnState;
      window.sessionStorage.setItem(
        ADMIN_RETURN_STATE_KEY,
        JSON.stringify({
          ...parsed,
          projectId: projectId ?? parsed.projectId,
          shouldRestoreScroll: true,
        })
      );
    }
  } catch {
    // Ignore storage write errors
  }
}

export function useProjectSharedForm({
  mode,
  discipline,
  initialProject,
}: UseProjectSharedFormOptions) {
  const router = useRouter();
  const isEdit = mode === "edit" && Boolean(initialProject);
  // Deterministic SSR-safe default href; actual saved returnUrl is resolved on click/submit
  const returnUrl = `/admin?tab=${discipline}`;

  const [title, setTitle] = useState(initialProject?.title ?? "");
  const [slug, setSlug] = useState(initialProject?.slug ?? "");
  const [clientName, setClientName] = useState(initialProject?.client_name ?? "");
  const [year, setYear] = useState(
    initialProject ? initialProject.year ?? "" : new Date().getFullYear().toString()
  );
  const [description, setDescription] = useState(initialProject?.description ?? "");
  const [role, setRole] = useState(initialProject?.role ?? "");
  const [overview, setOverview] = useState(initialProject?.overview ?? "");
  const [deliverablesInput, setDeliverablesInput] = useState(
    (initialProject?.deliverables ?? []).join(", ")
  );
  const [projectSubtype, setProjectSubtype] = useState(
    initialProject?.project_subtype ?? ""
  );
  const [highlightsInput, setHighlightsInput] = useState(
    (initialProject?.highlights ?? []).join("\n")
  );
  const [challenge, setChallenge] = useState(initialProject?.challenge ?? "");
  const [solution, setSolution] = useState(initialProject?.solution ?? "");
  const [impact, setImpact] = useState(initialProject?.impact ?? "");
  const [galleryImages, setGalleryImages] = useState<string[]>(
    initialProject?.gallery_images ?? []
  );
  const [tagsInput, setTagsInput] = useState((initialProject?.tags ?? []).join(", "));
  const [manualPriority, setManualPriority] = useState<string>(() => {
    if (!initialProject) return "";
    if (initialProject.manual_priority) return initialProject.manual_priority.toString();
    if (initialProject.sort_order && initialProject.sort_order > 0) {
      return initialProject.sort_order.toString();
    }
    return "";
  });
  const [isPublished, setIsPublished] = useState(
    initialProject?.is_published ?? false
  );

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleTitleChange = (nextTitle: string) => {
    const prevAutoSlug = toUrlSlug(title);
    setTitle(nextTitle);
    if (!isEdit && (!slug || slug === prevAutoSlug)) {
      setSlug(toUrlSlug(nextTitle));
    }
  };

  /**
   * Prevents pressing the Enter key inside <input> fields from accidentally
   * submitting/saving the project form. Only clicking the explicit submit button
   * (or pressing Enter inside a <textarea> for newlines) is allowed.
   */
  const handleFormKeyDown = (e: React.KeyboardEvent<HTMLFormElement>) => {
    if (e.key !== "Enter") return;
    const target = e.target as HTMLElement;
    if (
      target.tagName === "TEXTAREA" ||
      (target.tagName === "BUTTON" &&
        (target as HTMLButtonElement).type === "submit")
    ) {
      return;
    }
    e.preventDefault();
  };

  const submitProject = async (specificFields: SpecificSubmissionFields) => {
    setSubmitting(true);
    setErrorMessage(null);

    try {
      if (!title.trim()) throw new Error("Project title is required.");
      const trimmedSlug = slug.trim();
      if (trimmedSlug && !SLUG_PATTERN.test(trimmedSlug)) {
        throw new Error(
          "URL slug may only contain letters, numbers, and hyphens (no spaces or slashes)."
        );
      }

      const parsedPriority = manualPriority.trim()
        ? parseInt(manualPriority.trim(), 10)
        : null;
      if (
        parsedPriority !== null &&
        (isNaN(parsedPriority) || parsedPriority <= 0)
      ) {
        throw new Error(
          "Display priority must be a positive integer (e.g. 1, 2, 3...) or left blank."
        );
      }

      const tags = tagsInput
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);

      const deliverables = deliverablesInput
        .split(",")
        .map((d) => d.trim())
        .filter(Boolean);

      const highlights = highlightsInput
        .split(/\r?\n/)
        .map((line) => line.replace(/^[\-\•\*]\s*/, "").trim())
        .filter(Boolean)
        .slice(0, 12);

      const payload = {
        ...(isEdit ? {} : { type: discipline }),
        title: title.trim(),
        slug: trimmedSlug || undefined,
        client_name: clientName.trim() || null,
        year: year.trim() || null,
        description: description.trim(),
        role: role.trim() || null,
        overview: overview.trim() || null,
        deliverables,
        project_subtype: projectSubtype.trim() || null,
        highlights,
        challenge: challenge.trim() || null,
        solution: solution.trim() || null,
        impact: impact.trim() || null,
        gallery_images: galleryImages.slice(0, 10),
        tags,
        manual_priority: parsedPriority,
        is_published: isPublished,
        ...specificFields,
      };

      const endpoint =
        isEdit && initialProject
          ? `/api/admin/projects/${initialProject.id}`
          : "/api/admin/projects";

      const res = await fetch(endpoint, {
        method: isEdit ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const resData = await res.json();
      if (!res.ok) {
        throw new Error(
          resData.error ||
            (isEdit ? "Failed to update project" : "Failed to create project")
        );
      }

      const savedProjectId = resData.project?.id || initialProject?.id;
      const destinationTab = isPublished ? discipline : "drafts";
      const targetUrl = `/admin?tab=${destinationTab}`;
      toast.success(
        isEdit
          ? `"${title.trim()}" updated${isPublished ? "" : " (draft)"}.`
          : isPublished
          ? `"${title.trim()}" published.`
          : `"${title.trim()}" saved as draft.`
      );
      try {
        window.sessionStorage.setItem(
          ADMIN_RETURN_STATE_KEY,
          JSON.stringify({
            tab: destinationTab,
            page: 1,
            searchQuery: "",
            scrollY: 0,
            projectId: savedProjectId,
            isAllProjectsMode: true,
            returnUrl: targetUrl,
            shouldRestoreScroll: true,
          })
        );
      } catch {
        // Ignore storage write errors
      }
      router.push(targetUrl);
      router.refresh();
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "An unexpected error occurred";
      setErrorMessage(message);
      toast.error(message);
      setSubmitting(false);
    }
  };

  return {
    isEdit,
    returnUrl,
    title,
    slug,
    setSlug,
    clientName,
    setClientName,
    year,
    setYear,
    description,
    setDescription,
    role,
    setRole,
    overview,
    setOverview,
    deliverablesInput,
    setDeliverablesInput,
    projectSubtype,
    setProjectSubtype,
    highlightsInput,
    setHighlightsInput,
    challenge,
    setChallenge,
    solution,
    setSolution,
    impact,
    setImpact,
    galleryImages,
    setGalleryImages,
    tagsInput,
    setTagsInput,
    manualPriority,
    setManualPriority,
    isPublished,
    setIsPublished,
    submitting,
    errorMessage,
    setErrorMessage,
    handleTitleChange,
    handleFormKeyDown,
    submitProject,
  };
}

export type SharedProjectFormController = ReturnType<typeof useProjectSharedForm>;
