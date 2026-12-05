"use client";

import React, { useState } from "react";
import { TrendingUp, Plus } from "lucide-react";
import { PortalShell } from "@/components/shell/portal-shell";
import { PageTransition, SkeletonBlock, SpotlightCard } from "@/components/ui/motion-primitives";
import { useWorkspace } from "@/lib/use-workspace";
import { useNetraApp } from "@/components/providers/app-providers";

export default function DailyProgressPage() {
  const { data, loading, reload } = useWorkspace();
  const { notify } = useNetraApp();

  const [accomplishments, setAccomplishments] = useState("");
  const [plannedNext, setPlannedNext] = useState("");
  const [blockers, setBlockers] = useState("");
  const [confidence, setConfidence] = useState(5);

  async function submitDaily(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/submissions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "daily_report",
        accomplishments,
        plannedNext,
        blockers: blockers || "None",
        confidence,
      }),
    });
    if (!res.ok) {
      notify("Unable to log daily report.", "error");
      return;
    }
    setAccomplishments("");
    setPlannedNext("");
    setBlockers("");
    notify("Daily report recorded.", "success");
    await reload();
  }

  return (
    <PortalShell>
      {loading || !data ? (
        <SkeletonBlock className="h-96" />
      ) : (
        <PageTransition className="space-y-5">
          <div>
            <div className="text-[10px] font-mono tracking-[0.18em] uppercase text-[#929292]">
              DAILY CADENCE & ACCOUNTABILITY
            </div>
            <h1 className="font-display text-2xl font-bold text-white mt-0.5">
              Daily Progress Logs
            </h1>
          </div>

          <SpotlightCard className="p-5">
            <form onSubmit={submitDaily} className="space-y-3">
              <div className="font-display font-semibold text-white flex items-center gap-2">
                <Plus className="w-4 h-4 text-[#D7193F]" /> Submit Today&apos;s Progress Update
              </div>
              <textarea
                required
                rows={3}
                value={accomplishments}
                onChange={(e) => setAccomplishments(e.target.value)}
                placeholder="Completed work & key deliverables today..."
                className="w-full bg-[#121215] border border-[#BFC2C7]/20 rounded-xl p-3 text-[13px] text-white"
              />
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <input
                  value={plannedNext}
                  onChange={(e) => setPlannedNext(e.target.value)}
                  placeholder="Next planned milestone..."
                  className="bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-[13px] text-white"
                />
                <input
                  value={blockers}
                  onChange={(e) => setBlockers(e.target.value)}
                  placeholder="Blockers (if any)..."
                  className="bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-[13px] text-white"
                />
                <select
                  value={confidence}
                  onChange={(e) => setConfidence(Number(e.target.value))}
                  className="bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-[13px] text-white"
                >
                  <option value={5}>Confidence: 5 / 5 (On Track)</option>
                  <option value={4}>Confidence: 4 / 5 (Steady)</option>
                  <option value={3}>Confidence: 3 / 5 (Needs Sync)</option>
                  <option value={2}>Confidence: 2 / 5 (At Risk)</option>
                  <option value={1}>Confidence: 1 / 5 (Blocked)</option>
                </select>
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#D7193F] hover:bg-[#B81435] text-white font-semibold text-[12.5px]"
                >
                  Submit Daily Log
                </button>
              </div>
            </form>
          </SpotlightCard>

          <div className="space-y-3">
            {data.dailyReports.map((r) => {
              const emp = data.employees.find((e) => e.id === r.employeeId);
              return (
                <SpotlightCard key={r.id} className="p-4 space-y-2">
                  <div className="flex items-center justify-between text-[12px]">
                    <span className="font-display font-semibold text-white flex items-center gap-2">
                      <TrendingUp className="w-4 h-4 text-[#BFC2C7]" />
                      {emp?.fullName || "Employee"}
                    </span>
                    <span className="font-mono text-[#929292]">
                      {r.reportDate} · Confidence {r.confidence}/5
                    </span>
                  </div>
                  <p className="text-[13px] text-[#BFC2C7]">{r.accomplishments}</p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-[12px] text-[#929292] pt-1">
                    <div>Next: <span className="text-white">{r.plannedNext || "—"}</span></div>
                    <div>Blockers: <span className="text-white">{r.blockers || "None"}</span></div>
                  </div>
                </SpotlightCard>
              );
            })}
          </div>
        </PageTransition>
      )}
    </PortalShell>
  );
}
