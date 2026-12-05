"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { NetraLogo } from "@/components/brand/netra-logo";
import { NetworkIntelligenceBackdrop } from "@/components/visuals/netra-signature-visuals";
import { useNetraApp } from "@/components/providers/app-providers";

export default function AcceptInvitePage() {
  const params = useParams<{ token: string }>();
  const router = useRouter();
  const { refreshSession, notify } = useNetraApp();

  const [invite, setInvite] = useState<{ email: string; fullName: string } | null>(null);
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/auth/invite?token=${encodeURIComponent(params.token)}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.invitation) {
          setInvite(d.invitation);
          setFullName(d.invitation.fullName);
        } else {
          setError(d.error || "Invalid invitation.");
        }
      })
      .catch(() => setError("Unable to validate invitation."));
  }, [params.token]);

  async function handleAccept(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const res = await fetch("/api/auth/invite", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token: params.token, password, fullName }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Failed to activate account.");
      return;
    }
    await refreshSession();
    notify("Account activated. Welcome to NETRA-AI!", "success");
    router.replace("/my-netra");
  }

  return (
    <div className="min-h-screen bg-[#090909] text-white flex items-center justify-center p-4 relative">
      <NetworkIntelligenceBackdrop />
      <div className="w-full max-w-md netra-glass rounded-2xl p-7 relative z-10 space-y-5">
        <div className="flex flex-col items-center">
          <NetraLogo size="md" />
          <p className="text-[11px] font-mono uppercase tracking-widest text-[#929292] mt-2">
            Activate Employee Account
          </p>
        </div>
        {error && (
          <div className="rounded-xl bg-[#260D14] border border-[#D7193F]/45 p-3 text-[12px] text-[#FF8A9E]">
            {error}
          </div>
        )}
        {invite && (
          <form onSubmit={handleAccept} className="space-y-4">
            <div className="text-[12.5px] text-[#BFC2C7]">
              Invited email: <span className="text-white font-mono">{invite.email}</span>
            </div>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Full name"
              className="w-full bg-[#121214] border border-[#BFC2C7]/20 rounded-xl px-3.5 py-2.5 text-[13px] text-white"
            />
            <input
              type="password"
              required
              minLength={10}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Create password (min 10 chars)"
              className="w-full bg-[#121214] border border-[#BFC2C7]/20 rounded-xl px-3.5 py-2.5 text-[13px] text-white"
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-white text-[#090909] font-display font-semibold text-[13px]"
            >
              Activate & Enter Workspace
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
