"use client";

import { useMemo, useState } from "react";
import { IntroCurtain } from "@/components/common/IntroCurtain";
import { DynamicSectionTitle } from "@/components/common/DynamicSectionTitle";
import { Navigation } from "@/components/layout/Navigation";
import { HeroSection } from "@/components/hero/HeroSection";
import { ProjectsAndWorksSection } from "@/components/works/ProjectsAndWorksSection";
import { VideoPlayerModal } from "@/components/works/VideoPlayerModal";
import { ManifestoSection } from "@/components/about/ManifestoSection";
import { ServicesSection } from "@/components/expertise/ServicesSection";
import { AwardsSection } from "@/components/recognitions/AwardsSection";
import { FaqSection } from "@/components/faq/FaqSection";
import { CurtainFooter } from "@/components/layout/CurtainFooter";
import { BRAND_CONFIG } from "@/lib/brand-config";
import { compareProjectsByPriorityAndRecency } from "@/lib/project-sort";
import type { PortfolioProject } from "@/lib/portfolio-data";

interface HomePageClientProps {
  initialProjects: PortfolioProject[];
}

export function HomePageClient({ initialProjects }: HomePageClientProps) {
  const [isRevealed, setIsRevealed] = useState<boolean>(false);
  const [isCurtainComplete, setIsCurtainComplete] = useState<boolean>(false);
  const [isShowreelOpen, setIsShowreelOpen] = useState<boolean>(false);

  const featuredShowreel = useMemo(() => {
    const videos = initialProjects
      .filter((p) => p.type === "video" && Boolean(p.videoUrl))
      .sort(compareProjectsByPriorityAndRecency);
    return (
      videos.find((v) => v.format === "16:9") ||
      videos[0] ||
      null
    );
  }, [initialProjects]);

  return (
    <>
      {/* Dynamic Section Window Title Manager */}
      <DynamicSectionTitle />

      {/* Intro Curtain Loader */}
      {!isCurtainComplete && (
        <IntroCurtain
          brandName={BRAND_CONFIG.curtainName}
          onReveal={() => setIsRevealed(true)}
          onComplete={() => setIsCurtainComplete(true)}
        />
      )}

      {/* Fixed Global Navigation */}
      <Navigation isRevealed={isRevealed} />

      {/* Main Page Scroll Canvas */}
      <main className="relative z-10 w-full bg-black min-h-screen overflow-x-clip mb-[520px] sm:mb-[580px] md:mb-[640px] lg:mb-[700px] shadow-[0_40px_80px_rgba(0,0,0,0.95)]">
        <div className="mx-auto w-full max-w-[1648px] px-4 sm:px-6 md:px-8">
          {/* Section 1: Hero */}
          <HeroSection
            isRevealed={isRevealed}
            onWatchShowreel={featuredShowreel ? () => setIsShowreelOpen(true) : undefined}
            showreelFormat={featuredShowreel?.format}
          />

          {/* Section 2: Projects & Works (Video & Web Tabs) */}
          <ProjectsAndWorksSection initialProjects={initialProjects} />

          {/* Section 3: Manifesto & About */}
          <ManifestoSection />

          {/* Section 4: Expertise & Services */}
          <ServicesSection />

          {/* Section 5: Milestones, Recognitions & Counters */}
          <AwardsSection publishedWorksCount={initialProjects.length} />

          {/* Section 6: Frequently Asked Questions */}
          <FaqSection />
        </div>
      </main>

      {/* Fixed Theatrical Curtain Footer */}
      <CurtainFooter />

      {/* Dedicated Hero Showreel Quick-Play Modal */}
      <VideoPlayerModal
        project={isShowreelOpen ? featuredShowreel : null}
        onClose={() => setIsShowreelOpen(false)}
      />
    </>
  );
}
