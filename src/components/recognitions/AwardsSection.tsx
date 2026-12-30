"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { m } from "motion/react";
import { ArrowRight } from "lucide-react";
import { HairlineRule } from "@/components/common/HairlineRule";
import { HOME_MILESTONES_SUMMARY, HOME_COUNTERS, type StatItem } from "@/lib/home-sections-data";
import { EditorialListCard } from "@/components/common/EditorialListCard";
import { SectionBadge } from "@/components/common/SectionBadge";
import { OdometerCounters } from "./OdometerCounters";

interface AwardsSectionProps {
  publishedWorksCount?: number;
}

export function AwardsSection({ publishedWorksCount }: AwardsSectionProps = {}) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const milestones = HOME_MILESTONES_SUMMARY;
  const counters = useMemo<StatItem[]>(() => {
    if (!publishedWorksCount || publishedWorksCount <= 0) {
      return HOME_COUNTERS;
    }
    return HOME_COUNTERS.map((stat, idx) =>
      idx === 0 ? { ...stat, target: publishedWorksCount } : stat
    );
  }, [publishedWorksCount]);

  return (
    <section id="recognitions" className="w-full pt-20 md:pt-28 pb-32 md:pb-48 select-none">
      <HairlineRule className="mb-14 md:mb-20" />

      {/* Header: Editorial Title (Left) + Supporting Subtitle (Right) */}
      <div className="w-full flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12 md:mb-16">
        {/* Left: Editorial Title */}
        <m.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-10% 0px" }}
          transition={{ duration: 0.8, ease: [0.25, 0.1, 0.25, 1] }}
          className="flex flex-col"
        >
          <SectionBadge label="MILESTONES" />
          <h2 className="font-gambarino text-4xl sm:text-5xl md:text-6xl lg:text-[64px] text-white tracking-tight leading-[1.08] font-normal uppercase">
            Milestones &amp; Recognitions
          </h2>
        </m.div>

        {/* Right: Supporting Subtitle */}
        <m.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-10% 0px" }}
          transition={{ duration: 0.8, delay: 0.1, ease: [0.25, 0.1, 0.25, 1] }}
          className="max-w-md lg:max-w-lg md:text-right"
        >
          <p className="font-mono-custom text-sm sm:text-base text-[#a1a1a1] leading-relaxed">
            Career progression, academic milestones, and operational achievements across enterprise IT, web systems, and digital production.
          </p>
        </m.div>
      </div>

      {/* Stacked Milestone Cards */}
      <div
        className="w-full flex flex-col gap-3.5 sm:gap-4"
        onMouseLeave={() => setHoveredIdx(null)}
      >
        {milestones.map((item, idx) => {
          const isHovered = hoveredIdx === idx;
          const isAnyHovered = hoveredIdx !== null;
          const detailHref =
            item.type === "education"
              ? `/milestones/education#${item.slug}`
              : `/milestones/experience/${item.slug}`;

          return (
            <Link
              key={item.slug || idx}
              href={detailHref}
              className="block group focus:outline-none"
              aria-label={`View full details for ${item.role} at ${item.organization}`}
            >
              <EditorialListCard
                isHovered={isHovered}
                isDimmed={isAnyHovered && !isHovered}
                onMouseEnter={() => {
                  if (typeof window !== "undefined" && window.matchMedia("(hover: hover)").matches) {
                    setHoveredIdx(idx);
                  }
                }}
                className="py-5 sm:py-7 md:py-8 px-5 sm:px-8 cursor-pointer"
              >
                <div className="w-full flex flex-col md:flex-row md:items-center justify-between gap-3 sm:gap-4 md:gap-8">
                  {/* Top Row on Mobile / Left Column on Desktop: Year & Period + Mobile Index */}
                  <div className="w-full md:w-[180px] md:shrink-0 flex items-center justify-between md:justify-start gap-3">
                    <div className="flex items-center gap-3">
                      <span className="font-mono-custom text-sm sm:text-base text-white/90 font-medium tracking-wider">
                        {item.year}
                      </span>
                      <span className="h-px w-6 bg-white/20 hidden sm:inline-block" />
                    </div>
                    <span className="md:hidden font-mono-custom text-xs sm:text-sm text-[#666] group-hover:text-white transition-colors">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                  </div>

                  {/* Center / Main Column: Organization & Role Hierarchy */}
                  <div className="flex-1 min-w-0 flex flex-col justify-center">
                    <div className="flex flex-wrap items-center gap-2 mb-1.5">
                      <span className="font-mono-custom text-xs uppercase tracking-widest text-[#888] group-hover:text-emerald-400/90 transition-colors">
                        {item.organization}
                      </span>
                      <span className="font-mono-custom text-[10px] px-2 py-0.5 rounded-full bg-white/5 border border-white/10 text-white/50 group-hover:text-white/80 transition-colors shrink-0">
                        {item.type === "education"
                          ? "Education"
                          : item.year === "Current"
                          ? "Current Client Work"
                          : "Previous Employment"}
                      </span>
                    </div>
                    <h3 className="font-sans text-xl sm:text-2xl md:text-3xl text-white font-normal tracking-tight transition-colors group-hover:text-white flex items-center gap-2">
                      <span>{item.role}</span>
                      <ArrowRight className="h-5 w-5 opacity-0 group-hover:opacity-100 group-hover:translate-x-1 transition-all text-emerald-400 hidden sm:inline" />
                    </h3>
                    <p className="font-mono-custom text-xs sm:text-sm text-[#777] mt-1.5 leading-relaxed group-hover:text-[#aaa] transition-colors">
                      {item.highlight}
                    </p>
                  </div>

                  {/* Right Column: Index Numbering (Desktop) */}
                  <div className="hidden md:block w-[60px] text-right shrink-0 font-mono-custom text-base text-[#666] group-hover:text-white transition-colors">
                    {String(idx + 1).padStart(2, "0")}
                  </div>
                </div>
              </EditorialListCard>
            </Link>
          );
        })}
      </div>

      {/* Hairline Divider Before 3 Large Counters */}
      <HairlineRule className="mt-20 md:mt-28 mb-16 md:mb-20" />

      {/* 3 Large Milestone Digit Counters Below */}
      <OdometerCounters stats={counters} />
    </section>
  );
}
