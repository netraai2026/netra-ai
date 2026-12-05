"use client";

import React, { useState } from "react";
import Link from "next/link";
import { NetraLogo } from "@/components/brand/netra-logo";
import { NetworkIntelligenceBackdrop } from "@/components/visuals/netra-signature-visuals";

export default function ResetPasswordPage() {
  const [step, setStep] = useState<"request" | "complete">("request");
  const [email, setEmail] = useState("");
  const [token, setToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function requestReset(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const res = await fetch("/api/auth/reset-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "request", email }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Request failed.");
      return;
    }
    setMessage(data.message);
    if (data.devResetToken) setToken(data.devResetToken);
    setStep("complete");
  }

  async function completeReset(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const res = await fetch("/api/auth/reset-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "complete", token, newPassword }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Reset failed.");
      return;
    }
    setMessage("Password updated successfully. You may now sign in.");
  }

  return (
    <div className="min-h-screen bg-[#090909] text-white flex items-center justify-center p-4 relative">
      <NetworkIntelligenceBackdrop />
      <div className="w-full max-w-md netra-glass rounded-2xl p-7 relative z-10 space-y-5">
        <div className="flex flex-col items-center">
          <NetraLogo size="md" />
          <p className="text-[11px] font-mono uppercase tracking-widest text-[#929292] mt-2">
            Password Recovery
          </p>
        </div>
        {error && (
          <div className="rounded-xl bg-[#260D14] border border-[#D7193F]/45 p-3 text-[12px] text-[#FF8A9E]">
            {error}
          </div>
        )}
        {message && (
          <div className="rounded-xl bg-[#141A17] border border-emerald-500/35 p-3 text-[12px] text-emerald-300">
            {message}
          </div>
        )}

        {step === "request" ? (
          <form onSubmit={requestReset} className="space-y-4">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Work email address"
              className="w-full bg-[#121214] border border-[#BFC2C7]/20 rounded-xl px-3.5 py-2.5 text-[13px] text-white"
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-white text-[#090909] font-display font-semibold text-[13px]"
            >
              Issue Recovery Token
            </button>
          </form>
        ) : (
          <form onSubmit={completeReset} className="space-y-4">
            <input
              type="text"
              required
              value={token}
              onChange={(e) => setToken(e.target.value)}
              placeholder="Recovery token"
              className="w-full bg-[#121214] border border-[#BFC2C7]/20 rounded-xl px-3.5 py-2.5 text-[13px] font-mono text-white"
            />
            <input
              type="password"
              required
              minLength={10}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="New password (min 10 chars)"
              className="w-full bg-[#121214] border border-[#BFC2C7]/20 rounded-xl px-3.5 py-2.5 text-[13px] text-white"
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-white text-[#090909] font-display font-semibold text-[13px]"
            >
              Update Password
            </button>
          </form>
        )}
        <div className="text-center text-[12px] text-[#929292]">
          <Link href="/login" className="hover:text-white">
            ← Back to Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}
