"use client";

import { m } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";

interface IntroCurtainProps {
  brandName?: string;
  onReveal?: () => void;
  onComplete?: () => void;
}

export function IntroCurtain({
  brandName = "KAMRUL ISLAM",
  onReveal,
  onComplete,
}: IntroCurtainProps) {
  const [stage, setStage] = useState<"enter" | "exit" | "done">("enter");
  const [wasSkipped, setWasSkipped] = useState<boolean>(false);
  const onRevealRef = useRef(onReveal);
  const onCompleteRef = useRef(onComplete);
  const hasRevealedRef = useRef<boolean>(false);
  const hasCompletedRef = useRef<boolean>(false);
  const timersRef = useRef<Array<ReturnType<typeof setTimeout>>>([]);

  useEffect(() => {
    onRevealRef.current = onReveal;
    onCompleteRef.current = onComplete;
  });

  const clearScheduledTimers = useCallback(() => {
    timersRef.current.forEach((id) => clearTimeout(id));
    timersRef.current = [];
  }, []);

  const triggerReveal = useCallback(() => {
    if (hasRevealedRef.current) return;
    hasRevealedRef.current = true;
    onRevealRef.current?.();
  }, []);

  const triggerComplete = useCallback(() => {
    if (hasCompletedRef.current) return;
    hasCompletedRef.current = true;
    setStage("done");
    onCompleteRef.current?.();
  }, []);

  const handleSkip = useCallback(() => {
    if (hasCompletedRef.current) return;
    clearScheduledTimers();
    setWasSkipped(true);
    setStage("exit");
    triggerReveal();
    const doneTimer = setTimeout(() => {
      triggerComplete();
    }, 300);
    timersRef.current.push(doneTimer);
  }, [clearScheduledTimers, triggerComplete, triggerReveal]);

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    let hasSeenIntro = false;
    try {
      hasSeenIntro = sessionStorage.getItem("ki_intro_seen") === "1";
    } catch {}

    if (prefersReducedMotion || hasSeenIntro) {
      const immediateTimer = setTimeout(() => {
        triggerReveal();
        triggerComplete();
      }, 0);
      timersRef.current.push(immediateTimer);
      return () => clearScheduledTimers();
    }

    try {
      sessionStorage.setItem("ki_intro_seen", "1");
    } catch {}

    // Stage 1: Tightened brand text reveal — holds until 450ms for snappier first-visit LCP
    const timerExit = setTimeout(() => {
      setStage("exit");
      triggerReveal();
    }, 450);

    // Stage 2: Curtain finishes lifting completely at 950ms
    const timerDone = setTimeout(() => {
      triggerComplete();
    }, 950);

    timersRef.current.push(timerExit, timerDone);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === " " || e.key === "Enter") {
        handleSkip();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      clearScheduledTimers();
    };
  }, [clearScheduledTimers, handleSkip, triggerComplete, triggerReveal]);

  if (stage === "done") return null;

  const characters = brandName.split("");

  return (
    <m.div
      key="intro-curtain"
      onClick={handleSkip}
      role="presentation"
      className={`fixed inset-0 z-999 flex flex-col items-center justify-center bg-black overflow-hidden select-none ${
        stage === "exit"
          ? "pointer-events-none"
          : "pointer-events-auto cursor-pointer"
      }`}
      initial={{ y: 0 }}
      animate={
        stage === "exit"
          ? {
              y: "-100%",
              transition: {
                duration: wasSkipped ? 0.3 : 0.5,
                ease: [0.76, 0, 0.24, 1],
              },
            }
          : { y: 0 }
      }
    >
      <div
        className="flex flex-wrap items-center justify-center px-4 max-w-full"
        aria-hidden="true"
      >
        <div className="font-gambarino text-4xl sm:text-6xl md:text-8xl lg:text-[100px] tracking-[-0.01em] uppercase text-white flex flex-wrap justify-center leading-[0.95em]">
          {characters.map((char, index) => (
            <m.span
              key={index}
              className="inline-block"
              style={{ whiteSpace: char === " " ? "pre" : "normal" }}
              initial={{
                opacity: 0,
                scale: 1.06,
                y: 12,
              }}
              animate={{
                opacity: 1,
                scale: 1,
                y: 0,
              }}
              transition={{
                duration: 0.35,
                delay: 0.04 + index * 0.02,
                ease: [0.645, 0.045, 0.355, 1],
              }}
            >
              {char === " " ? "\u00A0" : char}
            </m.span>
          ))}
        </div>
      </div>

      {/* Subtle tap/click-to-skip cue */}
      <m.span
        initial={{ opacity: 0 }}
        animate={{ opacity: stage === "exit" ? 0 : 0.4 }}
        transition={{ duration: 0.25, delay: 0.15 }}
        className="absolute bottom-8 font-mono-custom text-[11px] uppercase tracking-widest text-white/60 pointer-events-none"
      >
        Click or press Esc to skip
      </m.span>
    </m.div>
  );
}
