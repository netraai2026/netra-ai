"use client";

import React, { useState } from "react";
import { Plus, Target } from "lucide-react";
import { PortalShell } from "@/components/shell/portal-shell";
import { PageTransition, SkeletonBlock, SpotlightCard, StatusBadge } from "@/components/ui/motion-primitives";
import { useWorkspace } from "@/lib/use-workspace";
import { useNetraApp } from "@/components/providers/app-providers";

export default function OkrsPage() {
  const { data, loading, reload } = useWorkspace();
  const { notify } = useNetraApp();

  const [title, setTitle] = useState("");
  const [quarter, setQuarter] = useState("Q1 2027");
  const [krTitle, setKrTitle] = useState("");
  const [krTarget, setKrTarget] = useState("100");

  async function createOkr(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/collaboration", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        domain: "okr_create",
        title,
        quarter,
        keyResults: krTitle ? [{ title: krTitle, targetValue: Number(krTarget) || 100, unit: "%" }] : [],
      }),
    });
    if (res.ok) {
      setTitle("");
      setKrTitle("");
      notify("OKR created.", "success");
      await reload();
    }
  }

  return (
    <PortalShell>
      {loading || !data ? (
        <SkeletonBlock className="h-96" />
      ) : (
        <PageTransition className="space-y-5">
          <div>
            <div className="text-[10px] font-mono tracking-[0.18em] uppercase text-[#929292]">
              OUTCOME-BASED ALIGNMENT
            </div>
            <h1 className="font-display text-2xl font-bold text-white mt-0.5">
              Objectives & Key Results (OKRs)
            </h1>
          </div>

          <SpotlightCard className="p-5">
            <form onSubmit={createOkr} className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Objective title..." className="md:col-span-2 bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-[13px] text-white" />
              <input value={quarter} onChange={(e) => setQuarter(e.target.value)} placeholder="Quarter" className="bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-[13px] font-mono text-white" />
              <button type="submit" className="inline-flex items-center justify-center gap-1 rounded-xl bg-[#D7193F] text-white font-semibold text-[12.5px]">
                <Plus className="w-4 h-4" /> Create OKR
              </button>
              <input value={krTitle} onChange={(e) => setKrTitle(e.target.value)} placeholder="Initial Key Result (optional)" className="md:col-span-3 bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-[13px] text-white" />
              <input type="number" value={krTarget} onChange={(e) => setKrTarget(e.target.value)} placeholder="Target" className="bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-[13px] text-white" />
            </form>
          </SpotlightCard>

          <div className="space-y-4">
            {data.okrs.map((okr) => (
              <SpotlightCard key={okr.id} className="p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Target className="w-4 h-4 text-[#D7193F]" />
                    <StatusBadge label={okr.scope} tone="titanium" />
                    <span className="font-mono text-[11px] text-[#929292]">{okr.quarter}</span>
                  </div>
                  <span className="font-mono text-white font-semibold">{okr.progressPct}%</span>
                </div>
                <h2 className="font-display text-lg font-semibold text-white">{okr.title}</h2>
                <div className="space-y-2">
                  {okr.keyResults.map((kr) => (
                    <div key={kr.id} className="rounded-xl bg-[#121215] border border-[#BFC2C7]/10 p-3 flex justify-between text-[12.5px]">
                      <span className="text-[#BFC2C7]">{kr.title}</span>
                      <span className="font-mono text-white">
                        {kr.currentValue} / {kr.targetValue} {kr.unit}
                      </span>
                    </div>
                  ))}
                </div>
              </SpotlightCard>
            ))}
          </div>
        </PageTransition>
      )}
    </PortalShell>
  );
}
