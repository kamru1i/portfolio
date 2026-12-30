"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, m } from "motion/react";
import { Check, Link2 } from "lucide-react";

interface CopyShareLinkButtonProps {
  url: string;
  label?: string;
}

export function CopyShareLinkButton({
  url,
  label = "Copy Link",
}: CopyShareLinkButtonProps) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const handleCopy = async () => {
    const shareUrl =
      typeof window !== "undefined" && window.location.origin.startsWith("http")
        ? window.location.href
        : url;

    try {
      await navigator.clipboard.writeText(shareUrl);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = shareUrl;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
    }

    setCopied(true);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      setCopied(false);
    }, 2200);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleCopy}
        aria-label={copied ? "Project link copied" : "Copy project share link"}
        className={`px-5 py-2.5 rounded-full font-mono-custom text-xs sm:text-sm border transition-all inline-flex items-center gap-2 cursor-pointer ${
          copied
            ? "bg-emerald-500/18 border-emerald-400/45 text-emerald-300"
            : "bg-white/6 hover:bg-white/14 border-white/12 text-white/85 hover:text-white"
        }`}
      >
        {copied ? (
          <>
            <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
            <span>Link Copied</span>
          </>
        ) : (
          <>
            <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{label}</span>
          </>
        )}
      </button>

      {/* Subtle Floating Monochrome Toast */}
      <AnimatePresence>
        {copied && (
          <m.div
            key="share-link-toast"
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.96 }}
            transition={{ duration: 0.2 }}
            className="fixed bottom-6 right-6 z-110 px-4 py-2.5 rounded-full bg-[#121214]/95 border border-emerald-400/35 text-white shadow-[0_14px_40px_rgba(0,0,0,0.85)] backdrop-blur-md flex items-center gap-2.5 font-mono-custom text-xs"
          >
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            <span>Project link copied to clipboard</span>
          </m.div>
        )}
      </AnimatePresence>
    </>
  );
}
