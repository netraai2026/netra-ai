"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Shield, Lock, KeyRound, ShieldAlert, CheckCircle2 } from "lucide-react";
import { NetraLogo } from "@/components/brand/netra-logo";
import { NetworkIntelligenceBackdrop } from "@/components/visuals/netra-signature-visuals";
import { MagneticButton, PageTransition } from "@/components/ui/motion-primitives";
import { useNetraApp } from "@/components/providers/app-providers";

export default function AdminLoginPage() {
  const router = useRouter();
  const { refreshSession, notify } = useNetraApp();

  const [bootstrapStatus, setBootstrapStatus] = useState<{
    hasSuperAdmin: boolean;
    bootstrapConsumed: boolean;
    bootstrapSecretConfigured: boolean;
  } | null>(null);

  const [mode, setMode] = useState<"login" | "bootstrap">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mfaCode, setMfaCode] = useState("");
  const [needsMfa, setNeedsMfa] = useState(false);

  const [fullName, setFullName] = useState("");
  const [bootstrapSecret, setBootstrapSecret] = useState("");

  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch("/api/auth/bootstrap-admin", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        setBootstrapStatus(d);
        if (!d.hasSuperAdmin && !d.bootstrapConsumed) {
          setMode("bootstrap");
        }
      })
      .catch(() => {});
  }, []);

  async function handleAdminLogin(e: React.FormEvent) {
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
          adminPortal: true,
        }),
      });
      const data = await res.json();
      if (res.status === 202 && data.code === "MFA_REQUIRED") {
        setNeedsMfa(true);
        setLoading(false);
        return;
      }
      if (!res.ok) {
        setError(data.error || "Administrative authentication failed.");
        setLoading(false);
        return;
      }
      await refreshSession();
      notify("Administrative session verified.", "success");
      router.replace("/admin/studio");
    } catch {
      setError("Network error during administrative sign-in.");
    } finally {
      setLoading(false);
    }
  }

  async function handleBootstrap(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/bootstrap-admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bootstrapSecret,
          fullName,
          email,
          password,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Bootstrap provisioning failed.");
        setLoading(false);
        return;
      }
      await refreshSession();
      notify("Initial Super Admin provisioned. Bootstrap secret permanently invalidated.", "success");
      router.replace("/admin/studio");
    } catch {
      setError("Network error during Super Admin bootstrap.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#090909] text-white flex items-center justify-center p-4 relative overflow-hidden">
      <NetworkIntelligenceBackdrop intensity="medium" />
      <PageTransition className="w-full max-w-md relative z-10">
        <div className="netra-glass rounded-2xl p-7 shadow-graphite-lg border border-[#D7193F]/30 space-y-6">
          <div className="flex flex-col items-center text-center space-y-2">
            <NetraLogo size="md" />
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#260D14] border border-[#D7193F]/45 text-[10px] font-mono tracking-[0.18em] uppercase text-[#FF7A93]">
              <Shield className="w-3 h-3" />
              <span>Administrative Control Plane</span>
            </div>
          </div>

          {!bootstrapStatus?.hasSuperAdmin && !bootstrapStatus?.bootstrapConsumed && (
            <div className="flex rounded-xl bg-[#121214] p-1 border border-[#BFC2C7]/15 text-[12px]">
              <button
                type="button"
                onClick={() => setMode("bootstrap")}
                className={`flex-1 py-1.5 rounded-lg font-medium transition-colors ${
                  mode === "bootstrap" ? "bg-[#D7193F] text-white" : "text-[#929292]"
                }`}
              >
                Provision First Super Admin
              </button>
              <button
                type="button"
                onClick={() => setMode("login")}
                className={`flex-1 py-1.5 rounded-lg font-medium transition-colors ${
                  mode === "login" ? "bg-[#1D1D1F] text-white" : "text-[#929292]"
                }`}
              >
                Admin Sign In
              </button>
            </div>
          )}

          {error && (
            <div className="rounded-xl bg-[#260D14] border border-[#D7193F]/50 px-3.5 py-2.5 text-[12px] text-[#FF8A9E] flex items-start gap-2">
              <ShieldAlert className="w-4 h-4 shrink-0 text-[#D7193F] mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {mode === "bootstrap" && !bootstrapStatus?.bootstrapConsumed ? (
            <form onSubmit={handleBootstrap} className="space-y-3.5">
              <div className="rounded-xl bg-[#121215] border border-[#BFC2C7]/15 p-3 text-[11.5px] text-[#BFC2C7] space-y-1">
                <div className="font-mono text-[10px] text-white uppercase">
                  Single-Use Bootstrap Provisioning
                </div>
                <p className="text-[#929292]">
                  Requires server-side{" "}
                  <code className="text-white">NETRA_SUPER_ADMIN_BOOTSTRAP_SECRET</code>.
                  Once the first Super Admin is created, the secret becomes permanently invalid.
                </p>
                {bootstrapStatus && !bootstrapStatus.bootstrapSecretConfigured && (
                  <p className="text-[#FF8A9E] font-mono text-[10.5px] pt-1">
                    Status: NETRA_SUPER_ADMIN_BOOTSTRAP_SECRET is not set in .env.local.
                  </p>
                )}
              </div>

              <div>
                <label className="block text-[10.5px] font-mono uppercase text-[#BFC2C7] mb-1">
                  Server Bootstrap Secret
                </label>
                <input
                  type="password"
                  required
                  value={bootstrapSecret}
                  onChange={(e) => setBootstrapSecret(e.target.value)}
                  placeholder="Enter NETRA_SUPER_ADMIN_BOOTSTRAP_SECRET"
                  className="w-full bg-[#121214] border border-[#D7193F]/35 rounded-xl px-3.5 py-2 text-[13px] font-mono text-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[10.5px] font-mono uppercase text-[#BFC2C7] mb-1">
                  Super Admin Full Name
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Aarav Mehta"
                  className="w-full bg-[#121214] border border-[#BFC2C7]/20 rounded-xl px-3.5 py-2 text-[13px] text-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[10.5px] font-mono uppercase text-[#BFC2C7] mb-1">
                  Admin Email
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="cto@netra-ai.io"
                  className="w-full bg-[#121214] border border-[#BFC2C7]/20 rounded-xl px-3.5 py-2 text-[13px] text-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[10.5px] font-mono uppercase text-[#BFC2C7] mb-1">
                  Password (min 10 chars)
                </label>
                <input
                  type="password"
                  required
                  minLength={10}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Strong unique passphrase"
                  className="w-full bg-[#121214] border border-[#BFC2C7]/20 rounded-xl px-3.5 py-2 text-[13px] text-white focus:outline-none"
                />
              </div>

              <MagneticButton
                type="submit"
                disabled={loading}
                className="w-full py-2.5 rounded-xl bg-[#D7193F] hover:bg-[#B81435] text-white font-display font-semibold text-[13.5px] flex items-center justify-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{loading ? "Provisioning..." : "Create First Super Admin"}</span>
              </MagneticButton>
            </form>
          ) : (
            <form onSubmit={handleAdminLogin} className="space-y-4">
              <div>
                <label className="block text-[11px] font-mono uppercase text-[#BFC2C7] mb-1.5">
                  Administrator Email
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@netra-ai.io"
                  className="w-full bg-[#121214] border border-[#BFC2C7]/20 rounded-xl px-3.5 py-2.5 text-[13.5px] text-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-mono uppercase text-[#BFC2C7] mb-1.5">
                  Password
                </label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full bg-[#121214] border border-[#BFC2C7]/20 rounded-xl px-3.5 py-2.5 text-[13.5px] text-white focus:outline-none"
                />
              </div>

              {needsMfa && (
                <div>
                  <label className="block text-[11px] font-mono uppercase text-[#D7193F] mb-1.5">
                    MFA Code
                  </label>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-[#929292] absolute left-3.5 top-3" />
                    <input
                      type="text"
                      required
                      value={mfaCode}
                      onChange={(e) => setMfaCode(e.target.value)}
                      className="w-full bg-[#121214] border border-[#D7193F]/40 rounded-xl pl-10 pr-3.5 py-2.5 text-[14px] font-mono text-white"
                    />
                  </div>
                </div>
              )}

              <MagneticButton
                type="submit"
                disabled={loading}
                className="w-full py-2.5 rounded-xl bg-[#D7193F] hover:bg-[#B81435] text-white font-display font-semibold text-[13.5px] flex items-center justify-center gap-2"
              >
                <Lock className="w-4 h-4" />
                <span>{loading ? "Verifying..." : "Authenticate to Admin Control"}</span>
              </MagneticButton>
            </form>
          )}

          <div className="flex items-center justify-between text-[12px] pt-2 border-t border-[#BFC2C7]/10 text-[#929292]">
            <Link href="/login" className="hover:text-white">
              ← Employee Login
            </Link>
            <span className="font-mono text-[10px] text-[#5C5F66]">RBAC ENFORCED</span>
          </div>
        </div>
      </PageTransition>
    </div>
  );
}
