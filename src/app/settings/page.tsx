"use client";

import React, { useState } from "react";
import { KeyRound, ShieldCheck } from "lucide-react";
import { PortalShell } from "@/components/shell/portal-shell";
import { PageTransition, SpotlightCard, StatusBadge } from "@/components/ui/motion-primitives";
import { useNetraApp } from "@/components/providers/app-providers";

export default function SettingsPage() {
  const { user, refreshSession, notify } = useNetraApp();
  const [mfaSecret, setMfaSecret] = useState<string | null>(null);
  const [sampleCode, setSampleCode] = useState<string | null>(null);
  const [verifyCode, setVerifyCode] = useState("");

  async function initMfaSetup() {
    const res = await fetch("/api/auth/mfa", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "setup" }),
    });
    const data = await res.json();
    if (res.ok) {
      setMfaSecret(data.secret);
      setSampleCode(data.sampleCodeForVerification || null);
    }
  }

  async function enableMfa(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/auth/mfa", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "enable", code: verifyCode }),
    });
    const data = await res.json();
    if (!res.ok) {
      notify(data.error || "Invalid TOTP code.", "error");
      return;
    }
    setMfaSecret(null);
    setVerifyCode("");
    await refreshSession();
    notify("MFA enabled on your account.", "success");
  }

  async function disableMfa() {
    const res = await fetch("/api/auth/mfa", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "disable" }),
    });
    if (res.ok) {
      await refreshSession();
      notify("MFA disabled.", "info");
    }
  }

  return (
    <PortalShell>
      <PageTransition className="space-y-5">
        <div>
          <div className="text-[10px] font-mono tracking-[0.18em] uppercase text-[#929292]">
            SECURITY & PREFERENCES
          </div>
          <h1 className="font-display text-2xl font-bold text-white mt-0.5">
            Account Security & MFA
          </h1>
        </div>

        <SpotlightCard className="p-6 space-y-4 max-w-2xl">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="w-5 h-5 text-[#D7193F]" />
              <div>
                <h2 className="font-display font-semibold text-white">
                  Two-Factor Authentication (RFC 6238 TOTP)
                </h2>
                <p className="text-[12.5px] text-[#929292]">
                  Protect employee and administrative sessions with time-based one-time passcodes.
                </p>
              </div>
            </div>
            <StatusBadge
              label={user?.mfaEnabled ? "ACTIVE" : "DISABLED"}
              tone={user?.mfaEnabled ? "success" : "warning"}
            />
          </div>

          {user?.mfaEnabled ? (
            <button
              type="button"
              onClick={disableMfa}
              className="px-4 py-2 rounded-xl bg-[#260D14] border border-[#D7193F]/45 text-[#FF8A9E] text-[12.5px]"
            >
              Disable MFA
            </button>
          ) : mfaSecret ? (
            <form onSubmit={enableMfa} className="space-y-3 rounded-xl bg-[#121215] p-4 border border-[#BFC2C7]/15">
              <div className="text-[12px] text-[#BFC2C7]">
                Base32 Secret Key: <code className="font-mono text-white">{mfaSecret}</code>
              </div>
              {sampleCode && (
                <div className="text-[11.5px] font-mono text-emerald-400">
                  Dev Preview TOTP Code: {sampleCode}
                </div>
              )}
              <div className="flex gap-2">
                <input
                  required
                  value={verifyCode}
                  onChange={(e) => setVerifyCode(e.target.value)}
                  placeholder="Enter 6-digit code"
                  className="bg-[#171717] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-[13px] font-mono text-white"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-white text-[#090909] font-semibold text-[12.5px]"
                >
                  Verify & Activate
                </button>
              </div>
            </form>
          ) : (
            <button
              type="button"
              onClick={initMfaSetup}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white text-[#090909] font-display font-semibold text-[12.5px]"
            >
              <KeyRound className="w-4 h-4" /> Set Up Authenticator MFA
            </button>
          )}
        </SpotlightCard>
      </PageTransition>
    </PortalShell>
  );
}
