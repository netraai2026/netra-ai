"use client";

import React, { useState } from "react";
import { Award, CheckCircle2, Plus } from "lucide-react";
import { PortalShell } from "@/components/shell/portal-shell";
import { PageTransition, SkeletonBlock, SpotlightCard, StatusBadge } from "@/components/ui/motion-primitives";
import { useWorkspace } from "@/lib/use-workspace";
import { useNetraApp } from "@/components/providers/app-providers";

export default function SpotlightPage() {
  const { data, loading, reload } = useWorkspace();
  const { notify } = useNetraApp();

  const [nomineeId, setNomineeId] = useState("");
  const [title, setTitle] = useState("");
  const [narrative, setNarrative] = useState("");
  const [category, setCategory] = useState("innovation_highlight");

  async function nominate(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/collaboration", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        domain: "spotlight_nominate",
        nomineeId: nomineeId || data?.employees[0]?.id,
        category,
        title,
        narrative,
      }),
    });
    if (res.ok) {
      setTitle("");
      setNarrative("");
      notify("Spotlight nomination submitted for approval.", "success");
      await reload();
    }
  }

  async function approve(id: string, status: "approved" | "rejected") {
    const res = await fetch("/api/collaboration", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ domain: "spotlight_approve", id, status }),
    });
    if (res.ok) {
      notify(`Nomination ${status}.`, "success");
      await reload();
    } else {
      notify("Requires spotlight:approve permission.", "error");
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
              RECOGNITION & MILESTONES
            </div>
            <h1 className="font-display text-2xl font-bold text-white mt-0.5">
              NETRA Spotlight
            </h1>
          </div>

          <SpotlightCard className="p-5">
            <form onSubmit={nominate} className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <select value={nomineeId} onChange={(e) => setNomineeId(e.target.value)} className="bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-[13px] text-white">
                <option value="">Select Nominee...</option>
                {data.employees.map((e) => <option key={e.id} value={e.id}>{e.fullName}</option>)}
              </select>
              <select value={category} onChange={(e) => setCategory(e.target.value)} className="bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-[13px] text-white">
                <option value="employee_of_the_week">Employee of the Week</option>
                <option value="best_research">Best Research Contribution</option>
                <option value="best_technical">Best Technical Contribution</option>
                <option value="best_teamwork">Best Teamwork</option>
                <option value="innovation_highlight">Innovation Highlight</option>
                <option value="project_milestone">Project Milestone</option>
              </select>
              <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Recognition Title" className="bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-[13px] text-white" />
              <textarea required value={narrative} onChange={(e) => setNarrative(e.target.value)} placeholder="Why does this teammate/team deserve recognition?" className="md:col-span-3 bg-[#121215] border border-[#BFC2C7]/20 rounded-xl p-3 text-[13px] text-white" />
              <div className="md:col-span-3 flex justify-end">
                <button type="submit" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#D7193F] text-white font-semibold text-[12.5px]">
                  <Plus className="w-4 h-4" /> Submit Nomination
                </button>
              </div>
            </form>
          </SpotlightCard>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {data.recognitions.map((r) => {
              const nominee = data.employees.find((e) => e.id === r.nomineeId);
              return (
                <SpotlightCard key={r.id} accent={r.approvalStatus === "approved" ? "crimson" : "titanium"} className="p-5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Award className="w-4 h-4 text-[#D7193F]" />
                      <StatusBadge label={r.category.replace(/_/g, " ")} tone="titanium" />
                    </div>
                    <StatusBadge
                      label={r.approvalStatus === "approved" ? "PUBLISHED" : r.approvalStatus}
                      tone={r.approvalStatus === "approved" ? "success" : "warning"}
                    />
                  </div>
                  <h2 className="font-display text-lg font-semibold text-white">{r.title}</h2>
                  <div className="text-[12px] text-[#BFC2C7]">Honoree: <strong className="text-white">{nominee?.fullName}</strong></div>
                  <p className="text-[12.5px] text-[#929292]">{r.narrative}</p>
                  {r.approvalStatus === "pending" && (data.user.isSuperAdmin || data.user.permissions.some((p) => p.module === "spotlight" && p.action === "approve")) && (
                    <div className="flex gap-2 pt-2">
                      <button type="button" onClick={() => approve(r.id, "approved")} className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-emerald-600/25 border border-emerald-500/40 text-emerald-300 text-[11.5px]">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Approve & Publish
                      </button>
                      <button type="button" onClick={() => approve(r.id, "rejected")} className="px-3 py-1 rounded-lg bg-[#260D14] border border-[#D7193F]/45 text-[#FF8A9E] text-[11.5px]">
                        Decline
                      </button>
                    </div>
                  )}
                </SpotlightCard>
              );
            })}
          </div>
        </PageTransition>
      )}
    </PortalShell>
  );
}
