"use client";

import { useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  ShieldAlert,
} from "lucide-react";
import { KamrulBrandWordmark } from "@/components/layout/KamrulBrandWordmark";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const errorParam = searchParams.get("error");
  const modeParam = searchParams.get("mode");
  const resetParam = searchParams.get("reset");

  const [mode, setMode] = useState<"login" | "forgot">(
    modeParam === "forgot" ? "forgot" : "login"
  );
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [resetSentMessage, setResetSentMessage] = useState<string | null>(
    resetParam === "success"
      ? "Your password has been updated. Sign in with your new password."
      : null
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(
    errorParam === "unauthorized"
      ? "Your account does not have administrator privileges."
      : errorParam === "missing_config"
      ? "Authentication service is temporarily unavailable."
      : null
  );

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMessage(null);
    setResetSentMessage(null);

    try {
      const res = await fetch("/api/admin/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          email: email.trim(),
          password,
        }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setErrorMessage(
          typeof data.error === "string" && data.error
            ? data.error
            : "Invalid email or password."
        );
        setLoading(false);
        return;
      }

      router.push("/admin");
      router.refresh();
    } catch {
      setErrorMessage(
        "Unable to reach authentication server. Please check your connection and try again."
      );
      setLoading(false);
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMessage(null);
    setResetSentMessage(null);

    try {
      const res = await fetch("/api/admin/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          email: email.trim(),
        }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setErrorMessage(
          typeof data.error === "string" && data.error
            ? data.error
            : "Unable to send password reset email right now."
        );
        setLoading(false);
        return;
      }

      setResetSentMessage(
        typeof data.message === "string" && data.message
          ? data.message
          : "If an administrator account matches that email, a password reset link has been sent."
      );
      setLoading(false);
    } catch {
      setErrorMessage(
        "Unable to reach authentication server. Please check your connection and try again."
      );
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#09090b] text-white flex flex-col items-center justify-center p-6 select-none">
      <div className="w-full max-w-[420px]">
        {/* Top Wordmark Header */}
        <div className="flex flex-col items-center text-center mb-8">
          <Link href="/" className="mb-4 hover:opacity-80 transition-opacity">
            <KamrulBrandWordmark className="h-8 w-auto text-white" />
          </Link>
          <Badge variant="default" className="px-3 py-1">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span>
              {mode === "forgot" ? "Password Recovery" : "Admin Authentication"}
            </span>
          </Badge>
        </div>

        {/* Auth Card */}
        <Card className="p-6 sm:p-8 shadow-[0_24px_60px_rgba(0,0,0,0.75)]">
          <div className="flex items-center gap-2.5 mb-1">
            {mode === "forgot" ? (
              <KeyRound className="h-4 w-4 text-emerald-400 shrink-0" aria-hidden="true" />
            ) : (
              <Lock className="h-4 w-4 text-emerald-400 shrink-0" aria-hidden="true" />
            )}
            <h1 className="font-sans text-xl font-medium text-white">
              {mode === "forgot" ? "Reset Admin Password" : "Sign in to CMS"}
            </h1>
          </div>
          <p className="font-mono-custom text-xs text-[#888] mb-6">
            {mode === "forgot"
              ? "Enter your administrator email to receive a secure recovery link."
              : "Authorized administrator access for portfolio projects & metadata."}
          </p>

          {resetSentMessage && (
            <div className="mb-5 p-3.5 rounded-xl bg-emerald-950/40 border border-emerald-700/40 text-emerald-200 text-xs font-mono-custom leading-relaxed flex items-start gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{resetSentMessage}</span>
            </div>
          )}

          {errorMessage && (
            <div className="mb-5 p-3.5 rounded-xl bg-red-950/40 border border-red-800/40 text-red-200 text-xs font-mono-custom leading-relaxed flex items-start gap-2.5">
              <ShieldAlert className="h-4 w-4 text-red-400 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{errorMessage}</span>
            </div>
          )}

          {mode === "login" ? (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div>
                <Label htmlFor="admin-email" className="mb-1.5">
                  Admin Email
                </Label>
                <Input
                  id="admin-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoComplete="email"
                  placeholder="admin@kamrulislam.me"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <Label htmlFor="admin-password" className="mb-0">
                    Password
                  </Label>
                  <button
                    type="button"
                    onClick={() => {
                      setMode("forgot");
                      setErrorMessage(null);
                      setResetSentMessage(null);
                    }}
                    className="font-mono-custom text-[11px] text-emerald-400/90 hover:text-emerald-300 transition-colors cursor-pointer"
                  >
                    Forgot password?
                  </button>
                </div>
                <Input
                  id="admin-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                  placeholder="••••••••••••"
                />
              </div>

              <Button
                type="submit"
                size="lg"
                disabled={loading}
                className="w-full mt-2 font-medium text-sm"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Authenticating...</span>
                  </>
                ) : (
                  <span>Sign In to Dashboard</span>
                )}
              </Button>
            </form>
          ) : (
            <form onSubmit={handleForgotSubmit} className="space-y-4">
              <div>
                <Label htmlFor="reset-email" className="mb-1.5">
                  Admin Email
                </Label>
                <Input
                  id="reset-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoComplete="email"
                  placeholder="admin@kamrulislam.me"
                />
              </div>

              <Button
                type="submit"
                size="lg"
                disabled={loading}
                className="w-full mt-2 font-medium text-sm"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Sending Reset Link...</span>
                  </>
                ) : (
                  <>
                    <Mail className="h-4 w-4" aria-hidden="true" />
                    <span>Send Password Reset Link</span>
                  </>
                )}
              </Button>

              <button
                type="button"
                onClick={() => {
                  setMode("login");
                  setErrorMessage(null);
                  setResetSentMessage(null);
                }}
                className="w-full py-2 font-mono-custom text-xs text-[#888] hover:text-white transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Back to Sign In</span>
              </button>
            </form>
          )}
        </Card>

        <div className="mt-6 text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 font-mono-custom text-xs text-[#777] hover:text-white transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Return to Live Website</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen w-full bg-[#09090b] text-white flex items-center justify-center font-mono-custom text-xs text-[#888]">
          Loading authentication...
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
