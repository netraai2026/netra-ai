"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ExternalLink, FlaskConical, Plus, Search, ShieldCheck, Sparkles, Upload } from "lucide-react";
import { PortalShell } from "@/components/shell/portal-shell";
import { PageTransition, SkeletonBlock, SpotlightCard, StatusBadge } from "@/components/ui/motion-primitives";
import { useWorkspace } from "@/lib/use-workspace";
import { useNetraApp } from "@/components/providers/app-providers";

export default function ResearchWorkspacePage() {
  const { data, loading, reload } = useWorkspace();
  const { notify } = useNetraApp();

  const [title, setTitle] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [objective, setObjective] = useState("");
  const [researchType, setResearchType] = useState<"cybersecurity" | "ai_ml" | "market" | "competitor" | "technical">("cybersecurity");
  const [findingTitle, setFindingTitle] = useState<Record<string, string>>({});
  const [findingSummary, setFindingSummary] = useState<Record<string, string>>({});
  const [findingFiles, setFindingFiles] = useState<Record<string, { fileName: string; base64Content: string } | undefined>>({});
  const [savingFindingId, setSavingFindingId] = useState<string | null>(null);

  function handleResearchFile(projectId: string, e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      notify("File size must be under 4 MB for direct GitHub sync.", "error");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || "");
      const base64 = result.includes(",") ? result.split(",")[1] : result;
      setFindingFiles((prev) => ({
        ...prev,
        [projectId]: { fileName: file.name, base64Content: base64 },
      }));
    };
    reader.readAsDataURL(file);
  }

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
    setSavingFindingId(projectId);
    try {
      const res = await fetch("/api/collaboration", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          domain: "research_finding",
          projectId,
          title: t,
          summary: s,
          uploadedFile: findingFiles[projectId],
        }),
      });
      const json = await res.json();
      if (res.ok) {
        setFindingTitle((p) => ({ ...p, [projectId]: "" }));
        setFindingSummary((p) => ({ ...p, [projectId]: "" }));
        setFindingFiles((p) => ({ ...p, [projectId]: undefined }));
        if (json.githubSync?.committed) {
          notify(`Finding saved & file committed to GitHub (${json.githubSync.repoFullName}).`, "success");
        } else if (json.githubSync?.note) {
          notify(`Finding saved. ${json.githubSync.note}`, "success");
        } else {
          notify("Research finding recorded.", "success");
        }
        await reload();
      }
    } finally {
      setSavingFindingId(null);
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
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href="/reports"
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#D7193F] text-white font-semibold text-[12px]"
              >
                <Sparkles className="w-3.5 h-3.5" /> Open AI Report Studio
              </Link>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#141A17] border border-emerald-500/35 text-[11px] font-mono text-emerald-300">
                <ShieldCheck className="w-3.5 h-3.5" /> Defensive & Responsible Disclosure Scope
              </span>
            </div>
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

          <div className="relative max-w-md">
            <Search className="w-4 h-4 text-[#929292] absolute left-3.5 top-2.5" />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search research projects & findings..."
              className="w-full bg-[#121215] border border-[#BFC2C7]/20 rounded-xl pl-10 pr-4 py-2 text-[13px] text-white"
            />
          </div>

          <div className="space-y-4">
            {data.researchProjects
              .filter((rp) => {
                const q = searchQuery.trim().toLowerCase();
                if (!q) return true;
                return (
                  rp.title.toLowerCase().includes(q) ||
                  rp.objective.toLowerCase().includes(q) ||
                  rp.findings.some(
                    (f) => f.title.toLowerCase().includes(q) || f.summary.toLowerCase().includes(q)
                  )
                );
              })
              .map((rp) => (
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
                      <div key={f.id} className="rounded-xl bg-[#121215] border border-[#BFC2C7]/10 p-3 space-y-1">
                        <div className="text-[13px] font-medium text-white">{f.title}</div>
                        <p className="text-[12px] text-[#929292] mt-0.5">{f.summary}</p>
                        {f.fileName && (
                          <div className="text-[11px] font-mono text-[#BFC2C7] flex items-center gap-2 pt-1">
                            <span>File: {f.fileName}</span>
                            {f.fileUrl && (
                              <a href={f.fileUrl} target="_blank" rel="noreferrer" className="text-emerald-400 inline-flex items-center gap-1 hover:underline">
                                View in GitHub <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                  <div className="space-y-2">
                    <div className="text-[11px] font-mono uppercase text-[#929292]">Log New Finding & Upload Report</div>
                    <input value={findingTitle[rp.id] || ""} onChange={(e) => setFindingTitle((p) => ({ ...p, [rp.id]: e.target.value }))} placeholder="Finding title" className="w-full bg-[#121215] border border-[#BFC2C7]/15 rounded-lg px-3 py-1.5 text-[12px] text-white" />
                    <textarea rows={2} value={findingSummary[rp.id] || ""} onChange={(e) => setFindingSummary((p) => ({ ...p, [rp.id]: e.target.value }))} placeholder="Evidence & impact summary..." className="w-full bg-[#121215] border border-[#BFC2C7]/15 rounded-lg p-2.5 text-[12px] text-white" />
                    <label className="flex items-center gap-2 bg-[#121215] border border-dashed border-[#BFC2C7]/25 hover:border-white/50 rounded-lg px-3 py-1.5 text-[11.5px] text-[#BFC2C7] cursor-pointer">
                      <Upload className="w-3.5 h-3.5 text-[#D7193F] shrink-0" />
                      <span className="truncate">
                        {findingFiles[rp.id]?.fileName ? `Attached: ${findingFiles[rp.id]?.fileName}` : "Attach Research File / PDF (auto-commits to GitHub)"}
                      </span>
                      <input type="file" onChange={(e) => handleResearchFile(rp.id, e)} className="hidden" />
                    </label>
                    <button type="button" disabled={savingFindingId === rp.id} onClick={() => addFinding(rp.id)} className="px-3 py-1.5 rounded-lg bg-white text-[#090909] font-semibold text-[12px] disabled:opacity-60">
                      {savingFindingId === rp.id ? "Uploading & Saving..." : "Save Finding"}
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
