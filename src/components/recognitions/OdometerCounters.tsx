"use client";

import { useRef } from "react";
import { m, useInView, useReducedMotion } from "motion/react";
import type { StatItem } from "@/lib/home-sections-data";

export function OdometerCounters({ stats }: { stats: StatItem[] }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const isInView = useInView(containerRef, { once: true, margin: "0px 0px -50px 0px" });

  return (
    <div
      ref={containerRef}
      className="w-full grid grid-cols-1 md:grid-cols-3 gap-10 sm:gap-12 md:gap-8 items-center md:items-start select-none"
    >
      {stats.map((stat, i) => (
        <CounterColumn key={i} stat={stat} index={i} triggered={isInView} />
      ))}
    </div>
  );
}

function CounterColumn({
  stat,
  index,
  triggered,
}: {
  stat: StatItem;
  index: number;
  triggered: boolean;
}) {
  const digits = String(stat.target).split("");

  return (
    <div className="flex flex-col items-center text-center md:items-start md:text-left">
      {/* Rolling Digits Display in Gambarino 120px */}
      <div className="font-gambarino text-7xl sm:text-8xl md:text-[100px] lg:text-[120px] text-white leading-[1.15] tracking-[-0.02em] flex items-center justify-center md:justify-start select-none overflow-hidden h-[1.15em]">
        <div className="inline-flex items-center">
          {digits.map((digit, dIdx) => (
            <DigitReel
              key={dIdx}
              targetDigit={parseInt(digit, 10)}
              triggered={triggered}
              delay={index * 0.15 + dIdx * 0.1}
            />
          ))}
          {stat.suffix && (
            <span className="inline-block text-white ml-0.5">{stat.suffix}</span>
          )}
        </div>
      </div>

      {/* Label in Roboto Mono 16px */}
      <span className="font-mono-custom text-[15px] sm:text-[16px] text-[#a1a1a1] mt-3 sm:mt-4 tracking-wide">
        {stat.label}
      </span>
    </div>
  );
}

function DigitReel({
  targetDigit,
  triggered,
  delay = 0,
}: {
  targetDigit: number;
  triggered: boolean;
  delay?: number;
}) {
  const shouldReduceMotion = useReducedMotion();
  const numbers = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

  const slotHeightEm = 1.15;

  return (
    <div className="relative inline-block overflow-hidden h-[1.15em] leading-[1.15em]">
      <m.div
        className="flex flex-col will-change-transform"
        initial={{ y: shouldReduceMotion ? `-${targetDigit * slotHeightEm}em` : "0em" }}
        animate={{ y: triggered || shouldReduceMotion ? `-${targetDigit * slotHeightEm}em` : "0em" }}
        transition={
          shouldReduceMotion
            ? { duration: 0 }
            : {
                duration: 1.8,
                delay,
                ease: [0.16, 1, 0.3, 1], // Expo-out rolling curve
              }
        }
      >
        {numbers.map((n) => (
          <span
            key={n}
            className="h-[1.15em] leading-[1.15em] flex items-center justify-center min-w-[0.6em]"
          >
            {n}
          </span>
        ))}
      </m.div>
    </div>
  );
}
