"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { SlidersHorizontal, Volume2, VolumeX, Sparkles, MoveHorizontal } from "lucide-react";

interface PostProductionProofProps {
  serviceSlug: "video-editing" | "ai-assisted-content";
  imageSrc: string;
}

const VISUALIZER_BARS = [
  34, 52, 68, 44, 78, 90, 62, 48, 84, 72, 58, 94,
  66, 42, 76, 86, 54, 64, 80, 48, 60, 74, 46, 38,
];

const RAW_NOISE_OFFSETS = [
  16, 12, 18, 22, 10, 8, 19, 24, 11, 14, 21, 9,
  15, 25, 13, 10, 20, 17, 12, 23, 18, 14, 21, 19,
];

export function PostProductionProof({
  serviceSlug,
  imageSrc,
}: PostProductionProofProps) {
  const [splitPercent, setSplitPercent] = useState<number>(52);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const sliderRef = useRef<HTMLDivElement>(null);

  // Web Audio API zero-payload A/B audio mastering preview
  const [audioMode, setAudioMode] = useState<"raw" | "cleaned">("cleaned");
  const [isPlayingAudio, setIsPlayingAudio] = useState<boolean>(false);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rawGainRef = useRef<GainNode | null>(null);
  const cleanGainRef = useRef<GainNode | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);

  const isAiService = serviceSlug === "ai-assisted-content";

  const updateSplitFromClientX = (clientX: number) => {
    const el = sliderRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return;
    const ratio = ((clientX - rect.left) / rect.width) * 100;
    setSplitPercent(Math.max(5, Math.min(95, Math.round(ratio))));
  };

  useEffect(() => {
    if (!isDragging) return;
    const handlePointerMove = (e: PointerEvent) => {
      updateSplitFromClientX(e.clientX);
    };
    const handlePointerUp = () => setIsDragging(false);

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);
    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
    };
  }, [isDragging]);

  // Smooth crossfade between Raw vs Cleaned audio chains when playing
  useEffect(() => {
    const ctx = audioCtxRef.current;
    if (!ctx || !rawGainRef.current || !cleanGainRef.current) return;
    const now = ctx.currentTime;
    rawGainRef.current.gain.setTargetAtTime(audioMode === "raw" ? 0.85 : 0.0, now, 0.04);
    cleanGainRef.current.gain.setTargetAtTime(audioMode === "cleaned" ? 0.9 : 0.0, now, 0.04);
  }, [audioMode]);

  // Cleanup audio on unmount
  useEffect(() => {
    return () => {
      const ctx = audioCtxRef.current;
      if (ctx) {
        ctx.close().catch(() => {});
        audioCtxRef.current = null;
      }
    };
  }, []);

  const stopAudioPreview = () => {
    const ctx = audioCtxRef.current;
    if (ctx) {
      if (masterGainRef.current) {
        try {
          masterGainRef.current.gain.setTargetAtTime(0, ctx.currentTime, 0.03);
        } catch {}
      }
      setTimeout(() => {
        ctx.close().catch(() => {});
      }, 90);
    }
    audioCtxRef.current = null;
    rawGainRef.current = null;
    cleanGainRef.current = null;
    masterGainRef.current = null;
    setIsPlayingAudio(false);
  };

  const toggleAudioPreview = () => {
    if (isPlayingAudio) {
      stopAudioPreview();
      return;
    }

    if (typeof window === "undefined") return;
    const AudioContextCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextCtor) return;

    try {
      const ctx = new AudioContextCtor();
      audioCtxRef.current = ctx;

      const master = ctx.createGain();
      master.gain.setValueAtTime(0.001, ctx.currentTime);
      master.gain.exponentialRampToValueAtTime(0.24, ctx.currentTime + 0.12);
      master.connect(ctx.destination);
      masterGainRef.current = master;

      const rawGain = ctx.createGain();
      rawGain.gain.value = audioMode === "raw" ? 0.85 : 0.0;
      rawGain.connect(master);
      rawGainRef.current = rawGain;

      const cleanGain = ctx.createGain();
      cleanGain.gain.value = audioMode === "cleaned" ? 0.9 : 0.0;
      cleanGain.connect(master);
      cleanGainRef.current = cleanGain;

      // Shared warm voice/pad chord tone (A2 + E3 + C#4 subtle pulse)
      const frequencies = [110, 164.81, 220];
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.value = 1.4;
      lfoGain.gain.value = 0.08;
      lfo.connect(lfoGain);
      lfo.start();

      // Clean broadcast chain: warm EQ + crisp presence, zero room hiss
      const cleanFilter = ctx.createBiquadFilter();
      cleanFilter.type = "peaking";
      cleanFilter.frequency.value = 2800;
      cleanFilter.gain.value = 3.5;
      cleanFilter.connect(cleanGain);

      // Raw mic chain: boxy mid-bandpass + 60Hz AC hum + room noise floor hiss
      const rawBoxFilter = ctx.createBiquadFilter();
      rawBoxFilter.type = "bandpass";
      rawBoxFilter.frequency.value = 850;
      rawBoxFilter.Q.value = 1.4;
      rawBoxFilter.connect(rawGain);

      frequencies.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const oscGain = ctx.createGain();
        osc.type = idx === 0 ? "triangle" : "sine";
        osc.frequency.value = freq;
        oscGain.gain.value = idx === 0 ? 0.28 : 0.14;
        lfoGain.connect(oscGain.gain);
        osc.connect(oscGain);
        oscGain.connect(cleanFilter);
        oscGain.connect(rawBoxFilter);
        osc.start();
      });

      // 60Hz electrical room hum (Raw path only)
      const humOsc = ctx.createOscillator();
      const humGain = ctx.createGain();
      humOsc.type = "sawtooth";
      humOsc.frequency.value = 60;
      humGain.gain.value = 0.12;
      humOsc.connect(humGain);
      humGain.connect(rawGain);
      humOsc.start();

      // White noise room hiss buffer (Raw path only)
      const bufferSize = ctx.sampleRate * 2;
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        output[i] = Math.random() * 2 - 1;
      }
      const whiteNoise = ctx.createBufferSource();
      whiteNoise.buffer = noiseBuffer;
      whiteNoise.loop = true;

      const hissFilter = ctx.createBiquadFilter();
      hissFilter.type = "highpass";
      hissFilter.frequency.value = 1200;

      const hissGain = ctx.createGain();
      hissGain.gain.value = 0.18;

      whiteNoise.connect(hissFilter);
      hissFilter.connect(hissGain);
      hissGain.connect(rawGain);
      whiteNoise.start();

      setIsPlayingAudio(true);
    } catch {
      setIsPlayingAudio(false);
    }
  };

  return (
    <section
      aria-label="Interactive post-production proof"
      className="w-full mb-20 md:mb-28"
    >
      <div className="mb-10 md:mb-12 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white/8 border border-white/10 text-white/80 text-xs font-mono uppercase tracking-wider mb-4">
            <SlidersHorizontal className="h-3.5 w-3.5 text-emerald-400" />
            <span>INTERACTIVE POST-PRODUCTION PROOF</span>
          </span>
          <h2 className="font-gambarino text-3xl sm:text-4xl md:text-5xl text-white tracking-tight">
            {isAiService
              ? "Raw Generation vs. Finished Pipeline"
              : "RAW LOG Footage vs. Final Color & Mix"}
          </h2>
        </div>

        <p className="font-mono-custom text-xs sm:text-sm text-[#888] max-w-md md:text-right leading-relaxed">
          Drag the split frame to inspect color finishing, or toggle the A/B audio monitor below to hear noise floor &amp; loudness mastering.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* LEFT (7 cols): Interactive Before / After Color Grading Slider */}
        <div className="lg:col-span-7 rounded-[20px] border border-white/12 bg-[#0d0d0d] overflow-hidden flex flex-col">
          <div className="px-5 py-3.5 border-b border-white/10 bg-[#141414] flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-mono-custom text-[11px] uppercase tracking-wider text-white/80">
              <Sparkles className="h-3.5 w-3.5 text-emerald-400" />
              <span>
                {isAiService
                  ? "Base AI Frame vs. Color-Matched Composite"
                  : "DaVinci Resolve Color Grade Compare"}
              </span>
            </div>
            <span className="font-mono-custom text-[11px] text-[#888]">
              Split: <strong className="text-white">{splitPercent}%</strong> · Rec.709
            </span>
          </div>

          <div
            ref={sliderRef}
            onPointerDown={(e) => {
              setIsDragging(true);
              updateSplitFromClientX(e.clientX);
            }}
            className="relative w-full aspect-16/10 bg-black overflow-hidden select-none cursor-ew-resize touch-none"
          >
            {/* AFTER LAYER: Full Graded Frame */}
            <Image
              src={imageSrc}
              alt="Final color graded frame"
              fill
              sizes="(max-width: 1024px) 100vw, 840px"
              className="object-cover pointer-events-none"
            />

            {/* BEFORE LAYER: Flat RAW LOG / Ungraded Frame Clipped to splitPercent */}
            <div
              style={{ clipPath: `inset(0 ${100 - splitPercent}% 0 0)` }}
              className="absolute inset-0 pointer-events-none"
            >
              <Image
                src={imageSrc}
                alt="Ungraded flat LOG footage"
                fill
                sizes="(max-width: 1024px) 100vw, 840px"
                className="object-cover"
                style={{
                  filter: isAiService
                    ? "saturate(0.42) contrast(0.8) brightness(1.08) hue-rotate(-8deg)"
                    : "saturate(0.26) contrast(0.74) brightness(1.14) sepia(0.08)",
                }}
              />
            </div>

            {/* Subtle top badges */}
            <span className="absolute top-3.5 left-3.5 z-10 px-2.5 py-1 rounded-full bg-black/75 backdrop-blur-md border border-white/15 font-mono-custom text-[10px] uppercase tracking-wider text-white/80 pointer-events-none">
              {isAiService ? "Before · Raw AI Output" : "Before · Flat S-Log3"}
            </span>
            <span className="absolute top-3.5 right-3.5 z-10 px-2.5 py-1 rounded-full bg-emerald-500/20 backdrop-blur-md border border-emerald-400/40 font-mono-custom text-[10px] uppercase tracking-wider text-emerald-300 pointer-events-none">
              {isAiService ? "After · Graded Master" : "After · Final Grade"}
            </span>

            {/* Vertical Hairline & Drag Handle */}
            <div
              style={{ left: `${splitPercent}%` }}
              className="absolute top-0 bottom-0 -translate-x-1/2 z-20 pointer-events-none flex items-center justify-center"
            >
              <div className="w-px h-full bg-white/85 shadow-[0_0_12px_rgba(0,0,0,0.9)]" />
              <div className="absolute w-9 h-9 rounded-full bg-black/85 border border-white/40 shadow-[0_6px_20px_rgba(0,0,0,0.85)] flex items-center justify-center text-white backdrop-blur-md">
                <MoveHorizontal className="h-4 w-4" />
              </div>
            </div>

            {/* Accessible Keyboard Range Input Overlay */}
            <input
              type="range"
              min={5}
              max={95}
              value={splitPercent}
              onChange={(e) => setSplitPercent(Number(e.target.value))}
              aria-label="Color grading comparison split percentage"
              className="sr-only focus:not-sr-only focus:absolute focus:bottom-3 focus:left-1/2 focus:-translate-x-1/2 focus:z-30 focus:w-56 accent-emerald-400"
            />
          </div>

          <div className="px-5 py-3 bg-[#111] border-t border-white/8 flex flex-wrap items-center justify-between gap-2 font-mono-custom text-[11px] text-[#888]">
            <span>Pipeline: Primary Balance → Skin Tone Isolation → Halation &amp; Grain</span>
            <button
              type="button"
              onClick={() => setSplitPercent(50)}
              className="text-white/70 hover:text-white underline underline-offset-4 cursor-pointer"
            >
              Reset 50/50
            </button>
          </div>
        </div>

        {/* RIGHT (5 cols): Interactive Audio Mastering A/B Monitor */}
        <div className="lg:col-span-5 rounded-[20px] border border-white/12 bg-[#0d0d0d] p-6 sm:p-7 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <span className="font-mono-custom text-[11px] uppercase tracking-wider text-emerald-400">
                AUDIO POST-PRODUCTION A/B
              </span>
              <span
                className={`font-mono-custom text-[10px] uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${
                  audioMode === "cleaned"
                    ? "bg-emerald-500/15 border-emerald-400/35 text-emerald-300"
                    : "bg-white/6 border-white/15 text-[#aaa]"
                }`}
              >
                {audioMode === "cleaned" ? "Mastered · -14 LUFS" : "Raw Mic · Unprocessed"}
              </span>
            </div>

            <div>
              <h3 className="font-gambarino text-2xl sm:text-3xl text-white leading-tight mb-2">
                Noise Removal &amp; Broadcast Mastering
              </h3>
              <p className="font-mono-custom text-xs text-[#999] leading-relaxed">
                Toggle between an unprocessed room recording (60Hz hum + ambient hiss) and a cleaned Adobe Podcast + DaVinci Fairlight voice master.
              </p>
            </div>

            {/* A/B Segmented Switch */}
            <div
              role="radiogroup"
              aria-label="Audio mastering comparison mode"
              className="grid grid-cols-2 p-1 rounded-xl bg-white/4 border border-white/10 gap-1"
            >
              <button
                type="button"
                role="radio"
                aria-checked={audioMode === "raw"}
                onClick={() => setAudioMode("raw")}
                className={`py-2.5 px-3 rounded-lg font-mono-custom text-xs uppercase tracking-wider transition-all cursor-pointer ${
                  audioMode === "raw"
                    ? "bg-white text-black font-semibold"
                    : "text-white/60 hover:text-white"
                }`}
              >
                A · Raw Audio
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={audioMode === "cleaned"}
                onClick={() => setAudioMode("cleaned")}
                className={`py-2.5 px-3 rounded-lg font-mono-custom text-xs uppercase tracking-wider transition-all cursor-pointer ${
                  audioMode === "cleaned"
                    ? "bg-emerald-400 text-black font-semibold"
                    : "text-white/60 hover:text-white"
                }`}
              >
                B · Cleaned Mix
              </button>
            </div>
          </div>

          {/* Live Spectrum / Noise Floor Visualizer */}
          <div className="rounded-xl bg-black/70 border border-white/10 p-4 space-y-3">
            <div className="flex items-end justify-between gap-1 h-20 px-1" aria-hidden="true">
              {VISUALIZER_BARS.map((height, idx) => {
                const isRaw = audioMode === "raw";
                const noiseFloor = isRaw ? RAW_NOISE_OFFSETS[idx] : 0;
                const barHeight = isPlayingAudio
                  ? Math.min(100, Math.max(12, isRaw ? height * 0.72 + noiseFloor : height))
                  : Math.max(14, Math.round(height * (isRaw ? 0.52 : 0.42)));

                return (
                  <div
                    key={idx}
                    className="flex-1 flex flex-col justify-end h-full"
                  >
                    <div
                      style={{ height: `${barHeight}%` }}
                      className={`w-full rounded-full transition-all duration-300 ${
                        isRaw
                          ? "bg-white/35"
                          : "bg-emerald-400/85 shadow-[0_0_8px_rgba(52,211,153,0.35)]"
                      } ${isPlayingAudio ? "animate-pulse" : ""}`}
                    />
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-white/10 font-mono-custom text-[10px]">
              <div>
                <span className="text-[#666] block uppercase">Noise Floor</span>
                <span className={audioMode === "cleaned" ? "text-emerald-400" : "text-white/70"}>
                  {audioMode === "cleaned" ? "-78 dB" : "-38 dB"}
                </span>
              </div>
              <div>
                <span className="text-[#666] block uppercase">Loudness</span>
                <span className={audioMode === "cleaned" ? "text-emerald-400" : "text-white/70"}>
                  {audioMode === "cleaned" ? "-14 LUFS" : "-23 LUFS"}
                </span>
              </div>
              <div>
                <span className="text-[#666] block uppercase">Hum / Hiss</span>
                <span className={audioMode === "cleaned" ? "text-emerald-400" : "text-white/70"}>
                  {audioMode === "cleaned" ? "Removed" : "60Hz + Room"}
                </span>
              </div>
            </div>
          </div>

          {/* Listen / Stop Control */}
          <button
            type="button"
            onClick={toggleAudioPreview}
            className={`w-full py-3 px-4 rounded-xl font-mono-custom text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all cursor-pointer border ${
              isPlayingAudio
                ? "bg-white text-black border-white font-semibold"
                : "bg-white/8 hover:bg-white/15 text-white border-white/15"
            }`}
          >
            {isPlayingAudio ? (
              <>
                <VolumeX className="h-4 w-4" />
                <span>Stop Live A/B Monitor</span>
              </>
            ) : (
              <>
                <Volume2 className="h-4 w-4 text-emerald-400" />
                <span>Listen to Live A/B Monitor</span>
              </>
            )}
          </button>
        </div>
      </div>
    </section>
  );
}
