import { getProjectBySlugOrId } from "@/lib/projects-service";
import { OG_IMAGE_SIZE, renderProjectOgCard } from "@/lib/project-og-card";

export const alt = "Kamrul Islam — Video Production Case Study";
export const size = OG_IMAGE_SIZE;
export const contentType = "image/png";

export default async function Image({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const project = await getProjectBySlugOrId(slug);
  return renderProjectOgCard(project?.type === "video" ? project : null, "video");
}
