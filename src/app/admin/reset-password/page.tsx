"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  KeyRound,
  Loader2,
  ShieldAlert,
} from "lucide-react";
import { KamrulBrandWordmark } from "@/components/layout/KamrulBrandWordmark";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface RecoveryTokens {
  code?: string;
  accessToken?: string;
  refreshToken?: string;
}

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryCode = searchParams.get("code") || undefined;
  const queryError =
    searchParams.get("error_description") || searchParams.get("error") || null;

  const [tokens, setTokens] = useState<RecoveryTokens>(() => ({
    code: queryCode,
  }));
  const [hashChecked, setHashChecked] = useState<boolean>(false);
  const [newPassword, setNewPassword] = useState<string>("");
  const [confirmPassword, setConfirmPassword] = useState<string>("");
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(queryError);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Extract Supabase implicit recovery tokens (#access_token=...&refresh_token=...&type=recovery) if present
  useEffect(() => {
    if (typeof window === "undefined") return;
    let isMounted = true;
    const rawHash = window.location.hash.replace(/^#/, "");
    if (rawHash) {
      // Clean sensitive tokens out of browser URL bar immediately after reading
      window.history.replaceState(
        null,
        "",
        window.location.pathname + window.location.search
      );
    }

    Promise.resolve().then(() => {
      if (!isMounted) return;
      if (rawHash) {
        const hashParams = new URLSearchParams(rawHash);
        const accessToken = hashParams.get("access_token") || undefined;
        const refreshToken = hashParams.get("refresh_token") || undefined;
        const hashError =
          hashParams.get("error_description") || hashParams.get("error") || null;

        if (hashError) {
          setErrorMessage(hashError);
        } else if (accessToken && refreshToken) {
          setTokens((prev) => ({
            ...prev,
            accessToken,
            refreshToken,
          }));
        }
      }
      setHashChecked(true);
    });

    return () => {
      isMounted = false;
    };
  }, []);

  const hasRecoveryCredentials = Boolean(
    tokens.code || (tokens.accessToken && tokens.refreshToken)
  );

  const checks = useMemo(
    () => ({
      minLen: newPassword.length >= 10,
      hasLetterAndNumber: /[A-Za-z]/.test(newPassword) && /\d/.test(newPassword),
      matches: newPassword.length > 0 && newPassword === confirmPassword,
    }),
    [newPassword, confirmPassword]
  );

  const isPasswordValid =
    checks.minLen && checks.hasLetterAndNumber && checks.matches;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isPasswordValid) return;

    setSubmitting(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      const res = await fetch("/api/admin/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          code: tokens.code,
          accessToken: tokens.accessToken,
          refreshToken: tokens.refreshToken,
          newPassword,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMessage(
          typeof data.error === "string" && data.error
            ? data.error
            : "This reset link may have expired. Please request a new link."
        );
        setSubmitting(false);
        return;
      }

      setSuccessMessage("Password updated! Redirecting to your admin dashboard...");
      setTimeout(() => {
        router.push("/admin");
        router.refresh();
      }, 900);
    } catch {
      setErrorMessage("Unable to update password. Please check your connection and try again.");
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#09090b] text-white flex flex-col items-center justify-center p-6 select-none">
      <div className="w-full max-w-[440px]">
        <div className="flex flex-col items-center text-center mb-8">
          <Link href="/" className="mb-4 hover:opacity-80 transition-opacity">
            <KamrulBrandWordmark className="h-8 w-auto text-white" />
          </Link>
          <Badge variant="default" className="px-3 py-1">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span>Admin Recovery</span>
          </Badge>
        </div>

        <Card className="p-6 sm:p-8 shadow-[0_24px_60px_rgba(0,0,0,0.75)]">
          <div className="flex items-center gap-2.5 mb-1">
            <KeyRound className="h-4 w-4 text-emerald-400 shrink-0" aria-hidden="true" />
            <h1 className="font-sans text-xl font-medium text-white">
              Set New Admin Password
            </h1>
          </div>
          <p className="font-mono-custom text-xs text-[#888] mb-6">
            Choose a strong password to complete your Supabase recovery session.
          </p>

          {successMessage && (
            <div className="mb-5 p-3.5 rounded-xl bg-emerald-950/40 border border-emerald-700/40 text-emerald-200 text-xs font-mono-custom leading-relaxed flex items-start gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{successMessage}</span>
            </div>
          )}

          {errorMessage && (
            <div className="mb-5 p-3.5 rounded-xl bg-red-950/40 border border-red-800/40 text-red-200 text-xs font-mono-custom leading-relaxed flex items-start gap-2.5">
              <ShieldAlert className="h-4 w-4 text-red-400 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{errorMessage}</span>
            </div>
          )}

          {hashChecked && !hasRecoveryCredentials && !successMessage ? (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-amber-950/30 border border-amber-700/40 text-amber-200 text-xs font-mono-custom leading-relaxed">
                No active password recovery token was detected in this URL. Recovery links expire after one use or timeout.
              </div>
              <Link
                href="/admin/login?mode=forgot"
                className={buttonVariants({
                  variant: "default",
                  size: "lg",
                  className: "w-full justify-center",
                })}
              >
                Request New Password Reset Link
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="new-password" className="mb-1.5">
                  New Password
                </Label>
                <Input
                  id="new-password"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                  minLength={10}
                  autoComplete="new-password"
                  placeholder="Minimum 10 characters"
                />
              </div>

              <div>
                <Label htmlFor="confirm-password" className="mb-1.5">
                  Confirm New Password
                </Label>
                <Input
                  id="confirm-password"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  minLength={10}
                  autoComplete="new-password"
                  placeholder="Re-enter new password"
                />
              </div>

              <div className="p-3 rounded-xl bg-white/3 border border-white/8 space-y-1.5 font-mono-custom text-[11px]">
                <div className={checks.minLen ? "text-emerald-400" : "text-[#777]"}>
                  <Check className="h-3 w-3 inline mr-1.5" />
                  At least 10 characters
                </div>
                <div className={checks.hasLetterAndNumber ? "text-emerald-400" : "text-[#777]"}>
                  <Check className="h-3 w-3 inline mr-1.5" />
                  Contains both letters and numbers
                </div>
                <div className={checks.matches ? "text-emerald-400" : "text-[#777]"}>
                  <Check className="h-3 w-3 inline mr-1.5" />
                  Both password fields match
                </div>
              </div>

              <Button
                type="submit"
                size="lg"
                disabled={submitting || !isPasswordValid}
                className="w-full mt-2 font-medium text-sm"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Updating Password...</span>
                  </>
                ) : (
                  <span>Update Password &amp; Sign In</span>
                )}
              </Button>
            </form>
          )}
        </Card>

        <div className="mt-6 text-center">
          <Link
            href="/admin/login"
            className="inline-flex items-center gap-1.5 font-mono-custom text-xs text-[#777] hover:text-white transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to Admin Sign In</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function AdminResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen w-full bg-[#09090b] text-white flex items-center justify-center font-mono-custom text-xs text-[#888]">
          Verifying recovery link...
        </div>
      }
    >
      <ResetPasswordForm />
    </Suspense>
  );
}
