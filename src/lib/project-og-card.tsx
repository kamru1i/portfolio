import { ImageResponse } from "next/og";
import type { PortfolioProject } from "@/lib/portfolio-data";
import { getSubtypeDefinition } from "@/lib/project-taxonomy";

export const OG_IMAGE_SIZE = {
  width: 1200,
  height: 630,
};

function truncateText(text: string, maxLen: number): string {
  if (text.length <= maxLen) return text;
  return `${text.slice(0, maxLen - 1).trimEnd()}…`;
}

export function renderProjectOgCard(
  project: PortfolioProject | null,
  expectedType: "web" | "video"
) {
  const isVideo = expectedType === "video";
  const subtype = project ? getSubtypeDefinition(project) : null;

  const badgeLabel = project
    ? isVideo
      ? `${(subtype?.label || "Video Production").toUpperCase()} // ${project.format || "16:9"}`
      : `ENGINEERING // ${(subtype?.label || "Web Platform").toUpperCase()}`
    : isVideo
      ? "VIDEO PRODUCTION // CASE STUDY"
      : "WEB ENGINEERING // CASE STUDY";

  const title = truncateText(
    project?.title || (isVideo ? "Video Production Case Study" : "Web Engineering Case Study"),
    64
  );

  const summary = truncateText(
    project?.description ||
      "Selected creative technology, video storytelling, and full-stack engineering work by Kamrul Islam.",
    165
  );

  const clientLabel = project?.client || (isVideo ? "Post-Production" : "Web Engineering");
  const yearLabel = project?.year ? `@${project.year}` : "2026";
  const pills = (project?.tools?.length ? project.tools : project?.tags || []).slice(0, 4);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          background: "#070709",
          color: "#ffffff",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "56px 64px",
          position: "relative",
          fontFamily: "sans-serif",
          border: "1px solid rgba(255,255,255,0.12)",
        }}
      >
        {/* Subtle radial atmospheric highlight */}
        <div
          style={{
            position: "absolute",
            top: "-180px",
            right: "-120px",
            width: "560px",
            height: "560px",
            borderRadius: "9999px",
            background:
              "radial-gradient(circle, rgba(52,211,153,0.16) 0%, rgba(52,211,153,0) 70%)",
            display: "flex",
          }}
        />

        {/* Top Bar: Discipline Pill + Client/Year */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            width: "100%",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "10px",
              padding: "10px 20px",
              borderRadius: "9999px",
              background: "rgba(255,255,255,0.07)",
              border: "1px solid rgba(255,255,255,0.14)",
              fontSize: "17px",
              letterSpacing: "2px",
              color: "#e5e5e5",
            }}
          >
            <span
              style={{
                width: "9px",
                height: "9px",
                borderRadius: "9999px",
                background: "#34d399",
                display: "flex",
              }}
            />
            <span>{badgeLabel}</span>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "12px",
              fontSize: "18px",
              color: "#a1a1aa",
              letterSpacing: "1px",
            }}
          >
            <span>{truncateText(clientLabel, 28)}</span>
            <span style={{ color: "rgba(255,255,255,0.28)" }}>·</span>
            <span>{yearLabel}</span>
          </div>
        </div>

        {/* Center Main Content: Editorial Title + Summary + Stack Pills */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "22px",
            maxWidth: "1040px",
          }}
        >
          <div
            style={{
              fontSize: title.length > 42 ? "54px" : "66px",
              fontWeight: 700,
              lineHeight: 1.08,
              letterSpacing: "-1.5px",
              color: "#ffffff",
              display: "flex",
            }}
          >
            {title}
          </div>

          <div
            style={{
              fontSize: "24px",
              lineHeight: 1.45,
              color: "#a1a1aa",
              display: "flex",
            }}
          >
            {summary}
          </div>

          {pills.length > 0 && (
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: "10px",
                marginTop: "6px",
              }}
            >
              {pills.map((item) => (
                <div
                  key={item}
                  style={{
                    padding: "8px 16px",
                    borderRadius: "9999px",
                    background: "rgba(255,255,255,0.05)",
                    border: "1px solid rgba(255,255,255,0.14)",
                    fontSize: "16px",
                    color: "#d4d4d8",
                    display: "flex",
                  }}
                >
                  {item}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Bottom Hairline Brand Bar */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            paddingTop: "24px",
            borderTop: "1px solid rgba(255,255,255,0.14)",
            width: "100%",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "14px",
            }}
          >
            <span
              style={{
                fontSize: "24px",
                fontWeight: 700,
                letterSpacing: "4px",
                color: "#ffffff",
              }}
            >
              KAMRUL ISLAM
            </span>
            <span
              style={{
                fontSize: "16px",
                color: "#71717a",
                letterSpacing: "1px",
              }}
            >
              VIDEO · AI · WEB · IT
            </span>
          </div>

          <div
            style={{
              fontSize: "20px",
              color: "#34d399",
              letterSpacing: "1px",
              display: "flex",
            }}
          >
            kamrulislam.me
          </div>
        </div>
      </div>
    ),
    {
      ...OG_IMAGE_SIZE,
    }
  );
}
