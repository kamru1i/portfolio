"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ImagePlus, Loader2, Trash2, Upload } from "lucide-react";
import { ProjectType } from "@/types/project";
import {
  VIDEO_SUBTYPE_OPTIONS,
  WEB_SUBTYPE_OPTIONS,
} from "@/lib/project-taxonomy";
import { optimizeImageBeforeUpload } from "@/lib/image-optimizer";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  getSavedAdminReturnUrl,
  markAdminReturnScrollRestore,
  SharedProjectFormController,
} from "./useProjectSharedForm";

interface ProjectSharedDetailsSectionProps {
  discipline: ProjectType;
  projectId?: string;
  shared: SharedProjectFormController;
}

export function ProjectSharedDetailsSection({
  discipline,
  projectId,
  shared,
}: ProjectSharedDetailsSectionProps) {
  const router = useRouter();
  const isVideo = discipline === "video";
  const subtypeOptions = isVideo ? VIDEO_SUBTYPE_OPTIONS : WEB_SUBTYPE_OPTIONS;
  const [uploadingGallery, setUploadingGallery] = useState(false);
  const [galleryError, setGalleryError] = useState<string | null>(null);

  const {
    isEdit,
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
    handleTitleChange,
  } = shared;

  const handleGalleryUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploadingGallery(true);
    setGalleryError(null);

    try {
      const remainingSlots = Math.max(0, 10 - galleryImages.length);
      const selectedFiles = Array.from(files).slice(0, remainingSlots);
      const uploadedUrls: string[] = [];

      for (const rawFile of selectedFiles) {
        if (!rawFile.type.startsWith("image/")) {
          throw new Error("Only PNG, JPG, WebP, or AVIF images are supported.");
        }
        const optimized = await optimizeImageBeforeUpload(
          rawFile,
          isVideo ? "video-thumbnail" : "web-screenshot"
        );
        const formData = new FormData();
        formData.append("file", optimized.file);
        formData.append("folder", discipline);

        const res = await fetch("/api/admin/upload-screenshot", {
          method: "POST",
          body: formData,
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "Failed to upload gallery image.");
        }
        if (data.url) {
          uploadedUrls.push(data.url);
        }
      }

      if (uploadedUrls.length > 0) {
        setGalleryImages((prev) => [...prev, ...uploadedUrls].slice(0, 10));
      }
    } catch (err: unknown) {
      setGalleryError(
        err instanceof Error ? err.message : "Failed to upload gallery images."
      );
    } finally {
      setUploadingGallery(false);
    }
  };

  return (
    <>
      <Card className="p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
          <h3 className="font-mono-custom text-xs uppercase tracking-wider text-white/70">
            Project Information &amp; Case Study Details
          </h3>
          <span className="font-mono-custom text-[11px] text-[#666] truncate max-w-full">
            /projects/{discipline}/{slug || projectId || "[slug]"}
          </span>
        </div>

        {/* Line 1: Project Title + URL Slug + Client / Brand Name */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <Label htmlFor="project-title" className="mb-1.5">
              Project Title *
            </Label>
            <Input
              id="project-title"
              type="text"
              value={title}
              onChange={(e) => handleTitleChange(e.target.value)}
              required
              placeholder="e.g. Syston Autos Cinema"
              className="h-10 py-2"
            />
          </div>

          <div>
            <Label htmlFor="project-slug" className="mb-1.5">
              URL Slug *
            </Label>
            <Input
              id="project-slug"
              type="text"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              required
              placeholder="syston-autos-cinema"
              className="h-10 py-2 font-mono-custom"
            />
          </div>

          <div>
            <Label htmlFor="project-client" className="mb-1.5">
              Client / Brand Name
            </Label>
            <Input
              id="project-client"
              type="text"
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
              placeholder="e.g. Independent Client Project"
              className="h-10 py-2"
            />
          </div>
        </div>

        {/* Line 2: Year + Your Role + Deliverables + Priority Rank */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-4 items-end">
          <div className="lg:col-span-2">
            <Label htmlFor="project-year" className="mb-1.5">
              Year
            </Label>
            <Input
              id="project-year"
              type="text"
              value={year}
              onChange={(e) => setYear(e.target.value)}
              placeholder="e.g. 2026"
              className="h-10 py-2 font-mono-custom"
            />
          </div>

          <div className="lg:col-span-4">
            <Label htmlFor="project-role" className="mb-1.5">
              Your Role
            </Label>
            <Input
              id="project-role"
              type="text"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              placeholder={
                isVideo
                  ? "e.g. Video Editor & AI Creator"
                  : "e.g. Web Developer & UI Engineer"
              }
              className="h-10 py-2"
            />
          </div>

          <div className="lg:col-span-4">
            <Label htmlFor="project-deliverables" className="mb-1.5">
              Deliverables (comma separated)
            </Label>
            <Input
              id="project-deliverables"
              type="text"
              value={deliverablesInput}
              onChange={(e) => setDeliverablesInput(e.target.value)}
              placeholder={
                isVideo
                  ? "e.g. Master Cut, Color, Audio"
                  : "e.g. Web App, Admin CMS, API"
              }
              className="h-10 py-2 font-mono-custom"
            />
          </div>

          <div className="lg:col-span-2">
            <div className="flex items-center justify-between mb-1.5">
              <Label htmlFor="project-priority">Priority Rank</Label>
              <span className="font-mono-custom text-[10px] text-amber-400">
                {manualPriority ? `#${manualPriority}` : "Auto"}
              </span>
            </div>
            <Input
              id="project-priority"
              type="number"
              min="1"
              step="1"
              value={manualPriority}
              onChange={(e) => setManualPriority(e.target.value)}
              placeholder="e.g. 1, 2..."
              className="h-10 py-2 font-mono-custom"
            />
          </div>
        </div>

        {/* Line 3: Tags / Technologies + Short Summary / Description on the Same Line */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
          <div>
            <Label htmlFor="project-tags" className="mb-1.5">
              Tags / Technologies (comma separated)
            </Label>
            <Input
              id="project-tags"
              type="text"
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)}
              placeholder={
                isVideo
                  ? "e.g. Premiere Pro, DaVinci Resolve, Sound Design"
                  : "e.g. Next.js, TypeScript, Tailwind CSS, Supabase"
              }
              className="h-10 py-2 font-mono-custom"
            />
          </div>

          <div>
            <Label htmlFor="project-description" className="mb-1.5">
              Short Summary / Description
            </Label>
            <Input
              id="project-description"
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Concise summary displayed on project cards and top of case study..."
              className="h-10 py-2"
            />
          </div>
        </div>

        {/* Line 4: Project Subtype + Detailed Case Study Overview */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
          <div className="md:col-span-4">
            <Label htmlFor="project-subtype" className="mb-1.5">
              Project Subtype / Discipline Badge
            </Label>
            <select
              id="project-subtype"
              value={projectSubtype}
              onChange={(e) => setProjectSubtype(e.target.value)}
              className="w-full h-10 px-3 rounded-xl bg-[#18181b] border border-white/15 text-white font-mono-custom text-xs focus:outline-none focus:ring-2 focus:ring-white/30"
            >
              <option value="">Auto-Detect from Tags &amp; Title</option>
              {subtypeOptions.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
            <p className="font-mono-custom text-[10px] text-[#666] mt-1.5">
              Displayed on archive cards, category filters, and detail page header.
            </p>
          </div>

          <div className="md:col-span-8">
            <Label htmlFor="project-overview" className="mb-1.5">
              Detailed Case Study Overview
            </Label>
            <Textarea
              id="project-overview"
              rows={3}
              value={overview}
              onChange={(e) => setOverview(e.target.value)}
              placeholder="In-depth breakdown of the architecture, editing workflow, challenges solved, and final delivery..."
            />
          </div>
        </div>
      </Card>

      {/* Case Study Story (Challenge / Solution / Impact), Custom Highlights & Multi-Image Gallery */}
      <Card className="p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
          <h3 className="font-mono-custom text-xs uppercase tracking-wider text-white/70">
            Dynamic Case Study Narrative, Highlights &amp; Visual Gallery
          </h3>
          <span className="font-mono-custom text-[11px] text-[#666]">
            Optional — tailored defaults apply if left blank
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <Label htmlFor="project-challenge" className="mb-1.5">
              01 // Challenge / Brief
            </Label>
            <Textarea
              id="project-challenge"
              rows={3}
              value={challenge}
              onChange={(e) => setChallenge(e.target.value)}
              placeholder="What core technical or creative problem did this project solve?"
            />
          </div>

          <div>
            <Label htmlFor="project-solution" className="mb-1.5">
              02 // Solution / Architecture
            </Label>
            <Textarea
              id="project-solution"
              rows={3}
              value={solution}
              onChange={(e) => setSolution(e.target.value)}
              placeholder="How did you architect, edit, or build the solution?"
            />
          </div>

          <div>
            <Label htmlFor="project-impact" className="mb-1.5">
              03 // Impact / Outcome
            </Label>
            <Textarea
              id="project-impact"
              rows={3}
              value={impact}
              onChange={(e) => setImpact(e.target.value)}
              placeholder="Key measurable outcome, speed gain, or client result..."
            />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <div className="lg:col-span-6">
            <Label htmlFor="project-highlights" className="mb-1.5">
              Custom Highlights / Scope Bullets (one per line, max 12)
            </Label>
            <Textarea
              id="project-highlights"
              rows={4}
              value={highlightsInput}
              onChange={(e) => setHighlightsInput(e.target.value)}
              placeholder={"Engineered offline-first sync queue with Supabase\nBuilt native system-tray alerts in Tauri v2 (Rust)"}
              className="font-mono-custom text-xs"
            />
          </div>

          <div className="lg:col-span-6 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <Label>
                Additional Gallery Images ({galleryImages.length} / 10)
              </Label>
              <label className="px-2.5 py-1 rounded-lg bg-white text-black hover:bg-neutral-200 font-sans font-medium text-xs cursor-pointer transition-all inline-flex items-center gap-1.5 shrink-0">
                {uploadingGallery ? (
                  <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                ) : (
                  <Upload className="h-3 w-3" aria-hidden="true" />
                )}
                <span>{uploadingGallery ? "Uploading..." : "Add Frames"}</span>
                <input
                  type="file"
                  multiple
                  accept="image/png,image/jpeg,image/webp,image/avif"
                  disabled={uploadingGallery || galleryImages.length >= 10}
                  onChange={(e) => {
                    void handleGalleryUpload(e.target.files);
                    e.target.value = "";
                  }}
                  className="hidden"
                />
              </label>
            </div>

            {galleryError && (
              <div className="p-2 rounded-lg bg-red-950/40 border border-red-800/40 text-red-200 text-[11px] font-mono-custom">
                {galleryError}
              </div>
            )}

            {galleryImages.length === 0 ? (
              <div className="h-[104px] rounded-xl border border-dashed border-white/15 bg-[#18181b] flex flex-col items-center justify-center text-center px-4 gap-1.5">
                <ImagePlus className="h-4 w-4 text-[#666]" aria-hidden="true" />
                <p className="font-mono-custom text-[11px] text-[#777]">
                  Upload extra desktop/mobile screens or color-grade stills for the lightbox gallery.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                {galleryImages.map((imgUrl, idx) => (
                  <div
                    key={`${imgUrl}-${idx}`}
                    className="group relative aspect-video rounded-lg overflow-hidden bg-black border border-white/15"
                  >
                    <Image
                      src={imgUrl}
                      alt={`Gallery frame ${idx + 1}`}
                      fill
                      unoptimized
                      className="object-cover"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setGalleryImages((prev) =>
                          prev.filter((_, i) => i !== idx)
                        )
                      }
                      aria-label={`Remove gallery image ${idx + 1}`}
                      className="absolute top-1 right-1 w-6 h-6 rounded-md bg-black/80 hover:bg-red-600 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                    >
                      <Trash2 className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </Card>

      {/* Clean Bottom Submit Bar — Publish/Draft Toggle + Cancel + Save/Publish Action */}
      <div className="flex flex-wrap items-center justify-end gap-2.5 sm:gap-4 pt-1">
        {/* Publish / Draft Toggle Switch (No Box, Label on Left, Toggle on Right) */}
        <button
          type="button"
          role="switch"
          aria-checked={isPublished}
          aria-label={isPublished ? "Status: Publish" : "Status: Draft"}
          onClick={() => setIsPublished(!isPublished)}
          className={`group inline-flex items-center gap-2 sm:gap-2.5 h-10 px-1 font-mono-custom text-xs uppercase tracking-wider transition-colors cursor-pointer select-none shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 rounded-lg ${
            isPublished
              ? "text-emerald-400 hover:text-emerald-300"
              : "text-amber-400 hover:text-amber-300"
          }`}
        >
          <span className="min-w-[54px] text-right font-medium">
            {isPublished ? "Publish" : "Draft"}
          </span>
          <span
            aria-hidden="true"
            className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors duration-200 ${
              isPublished
                ? "bg-emerald-500 border-emerald-400"
                : "bg-white/12 border-white/20"
            }`}
          >
            <span
              className={`inline-block h-3.5 w-3.5 rounded-full transition-transform duration-200 ${
                isPublished
                  ? "translate-x-4 bg-black shadow-xs"
                  : "translate-x-0.5 bg-amber-400"
              }`}
            />
          </span>
        </button>

        <Link
          href={shared.returnUrl}
          onClick={(e) => {
            if (isEdit) {
              e.preventDefault();
              markAdminReturnScrollRestore(projectId);
              router.push(getSavedAdminReturnUrl(discipline));
            }
          }}
          className={buttonVariants({
            variant: "secondary",
            size: "default",
            className: "shrink-0 justify-center px-4 sm:px-5 py-2.5 h-10 text-xs",
          })}
        >
          Cancel
        </Link>
        <Button
          type="submit"
          disabled={submitting}
          className="shrink-0 w-[124px] sm:w-[132px] min-w-[124px] sm:min-w-[132px] justify-center px-4 sm:px-5 py-2.5 h-10 text-xs"
        >
          {submitting ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" aria-hidden="true" />
              <span>{isPublished ? "Publishing..." : "Saving..."}</span>
            </>
          ) : (
            <span>{isPublished ? "Publish" : "Save"}</span>
          )}
        </Button>
      </div>
    </>
  );
}
