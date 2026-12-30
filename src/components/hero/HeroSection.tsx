"use client";

import { m } from "motion/react";
import { Play } from "lucide-react";
import { HERO_CONFIG } from "@/lib/home-sections-data";
import { HeroTitle } from "./HeroTitle";
import { Rotating3DCylinder } from "./Rotating3DCylinder";
import { ScrambleRevealText } from "@/components/common/ScrambleRevealText";

interface HeroSectionProps {
  isRevealed?: boolean;
  onWatchShowreel?: () => void;
  showreelFormat?: string;
}

export function HeroSection({
  isRevealed = true,
  onWatchShowreel,
  showreelFormat,
}: HeroSectionProps) {
  return (
    <section id="hero" className="relative w-full min-h-svh flex flex-col items-center justify-center pt-28 sm:pt-32 md:pt-36 lg:pt-36 xl:pt-28 2xl:pt-24 pb-8 sm:pb-12 lg:pb-12 xl:pb-6 2xl:pb-4 overflow-hidden">
      {/* Coordinated Editorial Hero Composition: Title -> Subtitle -> 3D Cylinder */}
      <div className="w-full flex flex-col items-center my-auto">
        {/* Massive Editorial Display Wordmark with Typographic Scramble-Resolution Reveal */}
        <div className="w-full text-center select-none">
          <HeroTitle text={HERO_CONFIG.wordmark} isRevealed={isRevealed} />
        </div>

      {/* Subtitle Statement: Coordinated Scramble-Resolution Sequence */}
      <div className="mt-6 sm:mt-7 md:mt-8 max-w-[680px] px-1 sm:px-4 text-center select-none">
        <ScrambleRevealText
          text={HERO_CONFIG.subtitle}
          isRevealed={isRevealed}
          tag="p"
          delay={0.4}
          stagger={0.016}
          initialScrambleTime={0.15}
          tickSpeed={35}
          resolvedColor="#a1a1a1"
          scrambleColor="#ffffff"
          className="font-mono-custom text-[13px] sm:text-[16px] leading-[1.45] text-center select-none"
        />
      </div>

      {/* Dedicated Showreel Quick-Play CTA Pill */}
      {onWatchShowreel && (
        <m.div
          initial={{ opacity: 0, y: 12 }}
          animate={isRevealed ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
          transition={{ duration: 0.6, delay: 0.55, ease: [0.25, 1, 0.5, 1] }}
          className="mt-5 sm:mt-6"
        >
          <button
            type="button"
            onClick={onWatchShowreel}
            className="group inline-flex items-center gap-2.5 pl-2.5 pr-4 py-1.5 rounded-full bg-white/6 hover:bg-white/14 border border-white/15 hover:border-white/30 text-white transition-all duration-200 hover:scale-[1.02] active:scale-[0.98] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
          >
            <span className="w-6 h-6 rounded-full bg-white text-black flex items-center justify-center group-hover:bg-emerald-400 transition-colors">
              <Play className="h-3 w-3 fill-current ml-0.5" aria-hidden="true" />
            </span>
            <span className="font-mono-custom text-[11px] sm:text-xs uppercase tracking-wider">
              Watch Showreel
            </span>
            {showreelFormat && (
              <span className="font-mono-custom text-[10px] text-white/50 px-1.5 py-0.5 rounded-full bg-white/6 border border-white/10">
                {showreelFormat}
              </span>
            )}
          </button>
        </m.div>
      )}

      {/* 3D Rotating Cylinder Carousel: Smooth Rise & Scale into Active Stage */}
      <m.div
        initial={{ opacity: 0, y: 35, scale: 0.96 }}
        animate={
          isRevealed
            ? { opacity: 1, y: 0, scale: 1 }
            : { opacity: 0, y: 35, scale: 0.96 }
        }
        transition={{
          duration: 0.95,
          delay: 0.75,
          ease: [0.25, 1, 0.5, 1],
        }}
        className="w-full mt-9 md:mt-11 flex justify-center"
      >
        <Rotating3DCylinder />
      </m.div>
      </div>
    </section>
  );
}
