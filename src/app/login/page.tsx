"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Lock, ArrowRight, ShieldAlert, KeyRound } from "lucide-react";
import { NetraLogo } from "@/components/brand/netra-logo";
import { NetworkIntelligenceBackdrop } from "@/components/visuals/netra-signature-visuals";
import { MagneticButton, PageTransition } from "@/components/ui/motion-primitives";
import { useNetraApp } from "@/components/providers/app-providers";

export default function EmployeeLoginPage() {
  const router = useRouter();
  const { refreshSession, notify } = useNetraApp();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mfaCode, setMfaCode] = useState("");
  const [needsMfa, setNeedsMfa] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          password,
          mfaCode: needsMfa ? mfaCode : undefined,
          adminPortal: false,
        }),
      });
      const data = await res.json();
      if (res.status === 202 && data.code === "MFA_REQUIRED") {
        setNeedsMfa(true);
        setLoading(false);
        return;
      }
      if (!res.ok) {
        setError(data.error || "Sign in failed.");
        setLoading(false);
        return;
      }
      await refreshSession();
      notify(`Welcome back, ${data.user.fullName}`, "success");
      router.replace("/my-netra");
    } catch {
      setError("Network error while signing in.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#090909] text-white flex items-center justify-center p-4 relative overflow-hidden">
      <NetworkIntelligenceBackdrop intensity="medium" />
      <PageTransition className="w-full max-w-md relative z-10">
        <div className="netra-glass rounded-2xl p-7 shadow-graphite-lg space-y-6">
          <div className="flex flex-col items-center text-center space-y-2">
            <NetraLogo size="md" animated />
            <div className="text-[11px] font-mono tracking-[0.2em] uppercase text-[#929292]">
              Employee Digital Headquarters
            </div>
          </div>

          {error && (
            <div className="rounded-xl bg-[#260D14] border border-[#D7193F]/45 px-3.5 py-2.5 text-[12.5px] text-[#FF8A9E] flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 shrink-0 text-[#D7193F]" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-[11px] font-mono uppercase tracking-wider text-[#BFC2C7] mb-1.5">
                Work Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@netra-ai.io"
                className="w-full bg-[#121214] border border-[#BFC2C7]/20 rounded-xl px-3.5 py-2.5 text-[13.5px] text-white placeholder-[#5C5F66] focus:outline-none focus:border-[#BFC2C7]/50"
              />
            </div>

            <div>
              <label className="block text-[11px] font-mono uppercase tracking-wider text-[#BFC2C7] mb-1.5">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full bg-[#121214] border border-[#BFC2C7]/20 rounded-xl px-3.5 py-2.5 text-[13.5px] text-white placeholder-[#5C5F66] focus:outline-none focus:border-[#BFC2C7]/50"
              />
            </div>

            {needsMfa && (
              <div>
                <label className="block text-[11px] font-mono uppercase tracking-wider text-[#D7193F] mb-1.5">
                  6-Digit Authenticator Code
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-[#929292] absolute left-3.5 top-3" />
                  <input
                    type="text"
                    required
                    value={mfaCode}
                    onChange={(e) => setMfaCode(e.target.value)}
                    placeholder="000000"
                    className="w-full bg-[#121214] border border-[#D7193F]/40 rounded-xl pl-10 pr-3.5 py-2.5 text-[14px] font-mono text-white focus:outline-none"
                  />
                </div>
              </div>
            )}

            <MagneticButton
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-white text-[#090909] font-display font-semibold text-[13.5px] hover:bg-[#BFC2C7] transition-colors disabled:opacity-50"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>{loading ? "Authenticating..." : "Sign In to NETRA-AI"}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </MagneticButton>
          </form>

          {process.env.NODE_ENV !== "production" && (
            <div className="rounded-xl bg-[#121214] border border-[#BFC2C7]/12 p-3 text-[11.5px] space-y-1.5">
              <div className="font-mono text-[10px] uppercase tracking-wider text-[#929292]">
                Local Workspace Demo Accounts (Password: NetraWork!2026)
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {[
                  { label: "Alex Morgan (Mgr)", email: "alex.morgan@netra-ai.io" },
                  { label: "Elena Rostova (Fin)", email: "elena.rostova@netra-ai.io" },
                  { label: "Dr. Priya Nair (Res)", email: "priya.nair@netra-ai.io" },
                  { label: "Marcus Chen (Eng)", email: "marcus.chen@netra-ai.io" },
                ].map((acc) => (
                  <button
                    key={acc.email}
                    type="button"
                    onClick={() => {
                      setEmail(acc.email);
                      setPassword("NetraWork!2026");
                    }}
                    className="text-left px-2 py-1 rounded bg-[#171717] hover:bg-[#1D1D1F] border border-[#BFC2C7]/10 text-[11px] text-[#BFC2C7] truncate"
                  >
                    {acc.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="flex items-center justify-between text-[12px] pt-2 border-t border-[#BFC2C7]/10 text-[#929292]">
            <Link href="/reset-password" className="hover:text-white">
              Forgot password?
            </Link>
            <Link href="/admin/login" className="text-[#BFC2C7] hover:text-white font-mono text-[11px]">
              Admin Portal →
            </Link>
          </div>
        </div>
      </PageTransition>
    </div>
  );
}
