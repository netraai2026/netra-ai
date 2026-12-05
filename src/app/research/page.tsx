"use client";

import React, { useState } from "react";
import { FlaskConical, Plus, ShieldCheck } from "lucide-react";
import { PortalShell } from "@/components/shell/portal-shell";
import { PageTransition, SkeletonBlock, SpotlightCard, StatusBadge } from "@/components/ui/motion-primitives";
import { useWorkspace } from "@/lib/use-workspace";
import { useNetraApp } from "@/components/providers/app-providers";

export default function ResearchWorkspacePage() {
  const { data, loading, reload } = useWorkspace();
  const { notify } = useNetraApp();

  const [title, setTitle] = useState("");
  const [objective, setObjective] = useState("");
  const [researchType, setResearchType] = useState<"cybersecurity" | "ai_ml" | "market" | "competitor" | "technical">("cybersecurity");
  const [findingTitle, setFindingTitle] = useState<Record<string, string>>({});
  const [findingSummary, setFindingSummary] = useState<Record<string, string>>({});

  async function createResearch(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/collaboration", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ domain: "research_project", title, objective, researchType }),
    });
    if (res.ok) {
      setTitle("");
      setObjective("");
      notify("Research project created.", "success");
      await reload();
    }
  }

  async function addFinding(projectId: string) {
    const t = findingTitle[projectId]?.trim();
    const s = findingSummary[projectId]?.trim();
    if (!t || !s) return;
    const res = await fetch("/api/collaboration", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ domain: "research_finding", projectId, title: t, summary: s }),
    });
    if (res.ok) {
      setFindingTitle((p) => ({ ...p, [projectId]: "" }));
      setFindingSummary((p) => ({ ...p, [projectId]: "" }));
      notify("Research finding recorded.", "success");
      await reload();
    }
  }

  return (
    <PortalShell>
      {loading || !data ? (
        <SkeletonBlock className="h-96" />
      ) : (
        <PageTransition className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-[10px] font-mono tracking-[0.18em] uppercase text-[#929292]">
                AUTHORISED DEFENSIVE RESEARCH & MARKET INTELLIGENCE
              </div>
              <h1 className="font-display text-2xl font-bold text-white mt-0.5">
                NETRA Research Workspace
              </h1>
            </div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#141A17] border border-emerald-500/35 text-[11px] font-mono text-emerald-300">
              <ShieldCheck className="w-3.5 h-3.5" /> Defensive & Responsible Disclosure Scope
            </span>
          </div>

          <SpotlightCard className="p-5">
            <form onSubmit={createResearch} className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Research Initiative Title" className="md:col-span-2 bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-[13px] text-white" />
              <select value={researchType} onChange={(e) => setResearchType(e.target.value as typeof researchType)} className="bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-[13px] text-white">
                <option value="cybersecurity">Defensive Cybersecurity</option>
                <option value="ai_ml">AI/ML Safety & Models</option>
                <option value="market">Market Research</option>
                <option value="competitor">Competitor Analysis</option>
                <option value="technical">Technical Architecture</option>
              </select>
              <textarea required value={objective} onChange={(e) => setObjective(e.target.value)} placeholder="Research objective and authorised scope..." className="md:col-span-3 bg-[#121215] border border-[#BFC2C7]/20 rounded-xl p-3 text-[13px] text-white" />
              <div className="md:col-span-3 flex justify-end">
                <button type="submit" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#D7193F] text-white font-semibold text-[12.5px]">
                  <Plus className="w-4 h-4" /> Create Research Project
                </button>
              </div>
            </form>
          </SpotlightCard>

          <div className="space-y-4">
            {data.researchProjects.map((rp) => (
              <SpotlightCard key={rp.id} className="p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <FlaskConical className="w-4 h-4 text-[#D7193F]" />
                      <span className="font-mono text-[11px] text-[#BFC2C7]">{rp.code}</span>
                      <StatusBadge label={rp.researchType} tone="titanium" />
                      <StatusBadge label={`${rp.progressPct}%`} tone="success" />
                    </div>
                    <h2 className="font-display text-lg font-semibold text-white mt-1">{rp.title}</h2>
                  </div>
                </div>
                <p className="text-[13px] text-[#BFC2C7]">{rp.objective}</p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-[#BFC2C7]/10">
                  <div className="space-y-2">
                    <div className="text-[11px] font-mono uppercase text-[#929292]">Findings ({rp.findings.length})</div>
                    {rp.findings.map((f) => (
                      <div key={f.id} className="rounded-xl bg-[#121215] border border-[#BFC2C7]/10 p-3">
                        <div className="text-[13px] font-medium text-white">{f.title}</div>
                        <p className="text-[12px] text-[#929292] mt-0.5">{f.summary}</p>
                      </div>
                    ))}
                  </div>
                  <div className="space-y-2">
                    <div className="text-[11px] font-mono uppercase text-[#929292]">Log New Finding</div>
                    <input value={findingTitle[rp.id] || ""} onChange={(e) => setFindingTitle((p) => ({ ...p, [rp.id]: e.target.value }))} placeholder="Finding title" className="w-full bg-[#121215] border border-[#BFC2C7]/15 rounded-lg px-3 py-1.5 text-[12px] text-white" />
                    <textarea rows={2} value={findingSummary[rp.id] || ""} onChange={(e) => setFindingSummary((p) => ({ ...p, [rp.id]: e.target.value }))} placeholder="Evidence & impact summary..." className="w-full bg-[#121215] border border-[#BFC2C7]/15 rounded-lg p-2.5 text-[12px] text-white" />
                    <button type="button" onClick={() => addFinding(rp.id)} className="px-3 py-1.5 rounded-lg bg-white text-[#090909] font-semibold text-[12px]">
                      Save Finding
                    </button>
                  </div>
                </div>
              </SpotlightCard>
            ))}
          </div>
        </PageTransition>
      )}
    </PortalShell>
  );
}
