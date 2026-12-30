"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  ArrowLeft,
  Check,
  KeyRound,
  Loader2,
  Mail,
  ShieldCheck,
} from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function AdminSecurityPage() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [saving, setSaving] = useState(false);

  const [recoveryEmail, setRecoveryEmail] = useState("");
  const [sendingRecovery, setSendingRecovery] = useState(false);

  const checks = useMemo(
    () => ({
      minLen: newPassword.length >= 10,
      hasLetterAndNumber: /[A-Za-z]/.test(newPassword) && /\d/.test(newPassword),
      matches: newPassword.length > 0 && newPassword === confirmPassword,
      different: newPassword.length > 0 && newPassword !== currentPassword,
    }),
    [currentPassword, newPassword, confirmPassword]
  );

  const canSubmit =
    currentPassword.length > 0 &&
    checks.minLen &&
    checks.hasLetterAndNumber &&
    checks.matches &&
    checks.different;

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;

    setSaving(true);
    try {
      const res = await fetch("/api/admin/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          currentPassword,
          newPassword,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.error || "Failed to update password.");
        setSaving(false);
        return;
      }

      toast.success("Admin password updated securely.");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch {
      toast.error("Network error while changing password.");
    } finally {
      setSaving(false);
    }
  };

  const handleSendRecoveryEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recoveryEmail.trim()) return;
    setSendingRecovery(true);
    try {
      const res = await fetch("/api/admin/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ email: recoveryEmail.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.error || "Unable to send recovery email.");
      } else {
        toast.success(
          data.message || "Recovery email dispatched if the address matches an admin account."
        );
        setRecoveryEmail("");
      }
    } catch {
      toast.error("Network error while sending recovery email.");
    } finally {
      setSendingRecovery(false);
    }
  };

  return (
    <div className="space-y-8 select-none max-w-3xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-gambarino text-3xl sm:text-4xl text-white font-normal uppercase tracking-tight">
            Account &amp; Security
          </h1>
          <p className="font-mono-custom text-xs text-[#888] mt-1">
            Update your administrator password or test your Supabase email recovery flow.
          </p>
        </div>

        <Link
          href="/admin"
          className={buttonVariants({
            variant: "secondary",
            size: "default",
            className: "self-start sm:self-center",
          })}
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to Overview</span>
        </Link>
      </div>

      {/* In-App Change Password Card */}
      <Card className="p-5 sm:p-7 bg-[#121212]/90 space-y-5">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-emerald-500/12 border border-emerald-500/25 flex items-center justify-center text-emerald-400 shrink-0">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-sans text-base font-semibold text-white">
              Change Admin Password
            </h2>
            <p className="font-mono-custom text-xs text-[#888] mt-0.5">
              Requires your current password for verification before applying the new credential.
            </p>
          </div>
        </div>

        <form onSubmit={handleChangePassword} className="space-y-4">
          <div>
            <Label htmlFor="current-password" className="mb-1.5">
              Current Password
            </Label>
            <Input
              id="current-password"
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              required
              autoComplete="current-password"
              placeholder="Enter current password"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="security-new-password" className="mb-1.5">
                New Password
              </Label>
              <Input
                id="security-new-password"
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
              <Label htmlFor="security-confirm-password" className="mb-1.5">
                Confirm New Password
              </Label>
              <Input
                id="security-confirm-password"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                minLength={10}
                autoComplete="new-password"
                placeholder="Re-enter new password"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 p-3.5 rounded-xl bg-white/3 border border-white/8 font-mono-custom text-[11px]">
            <div className={checks.minLen ? "text-emerald-400" : "text-[#777]"}>
              <Check className="h-3 w-3 inline mr-1.5" />
              Minimum 10 characters
            </div>
            <div className={checks.hasLetterAndNumber ? "text-emerald-400" : "text-[#777]"}>
              <Check className="h-3 w-3 inline mr-1.5" />
              Letters &amp; numbers included
            </div>
            <div className={checks.matches ? "text-emerald-400" : "text-[#777]"}>
              <Check className="h-3 w-3 inline mr-1.5" />
              Confirmation matches
            </div>
            <div className={checks.different ? "text-emerald-400" : "text-[#777]"}>
              <Check className="h-3 w-3 inline mr-1.5" />
              Different from current password
            </div>
          </div>

          <div className="pt-1">
            <Button type="submit" size="default" disabled={saving || !canSubmit}>
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Saving Password...</span>
                </>
              ) : (
                <>
                  <KeyRound className="h-4 w-4" aria-hidden="true" />
                  <span>Update Admin Password</span>
                </>
              )}
            </Button>
          </div>
        </form>
      </Card>

      {/* Email Recovery Link Utility Card */}
      <Card className="p-5 sm:p-7 bg-[#121212]/90 space-y-4">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-sky-500/12 border border-sky-500/25 flex items-center justify-center text-sky-400 shrink-0">
            <Mail className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-sans text-base font-semibold text-white">
              Recovery Link Dispatch
            </h2>
            <p className="font-mono-custom text-xs text-[#888] mt-0.5">
              Send a Supabase password recovery link pointing to{" "}
              <code className="text-white/80">/admin/reset-password</code>. Make sure this URL is added to your Supabase Auth Redirect URLs allowlist in production.
            </p>
          </div>
        </div>

        <form onSubmit={handleSendRecoveryEmail} className="flex flex-col sm:flex-row gap-3">
          <Input
            type="email"
            value={recoveryEmail}
            onChange={(e) => setRecoveryEmail(e.target.value)}
            required
            placeholder="admin@kamrulislam.me"
            aria-label="Admin email for recovery link"
            className="flex-1"
          />
          <Button
            type="submit"
            variant="secondary"
            disabled={sendingRecovery}
            className="shrink-0"
          >
            {sendingRecovery ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                <span>Sending...</span>
              </>
            ) : (
              <span>Send Recovery Email</span>
            )}
          </Button>
        </form>
      </Card>
    </div>
  );
}
