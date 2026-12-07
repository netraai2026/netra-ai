"use client";

import React, { useState } from "react";
import Link from "next/link";
import { TrendingUp, Plus, Upload, GitBranch, Sparkles } from "lucide-react";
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
  const [dayNumber, setDayNumber] = useState("");
  const [uploadedFile, setUploadedFile] = useState<{
    fileName: string;
    base64Content: string;
    mimeType: string;
    fileSize: number;
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) {
      setUploadedFile(null);
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      notify("File size must be under 4 MB for direct GitHub sync.", "error");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || "");
      const base64 = result.includes(",") ? result.split(",")[1] : result;
      setUploadedFile({
        fileName: file.name,
        base64Content: base64,
        mimeType: file.type || "application/octet-stream",
        fileSize: file.size,
      });
    };
    reader.readAsDataURL(file);
  }

  async function submitDaily(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "daily_report",
          dayNumber: dayNumber ? Number(dayNumber) : undefined,
          accomplishments,
          plannedNext,
          blockers: blockers || "None",
          confidence,
          uploadedFile: uploadedFile || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        notify(json.error || "Unable to log daily report.", "error");
        return;
      }
      setAccomplishments("");
      setPlannedNext("");
      setBlockers("");
      setDayNumber("");
      setUploadedFile(null);
      if (json.githubSync?.committed) {
        notify(`Daily log & file committed to GitHub (${json.githubSync.repoFullName}).`, "success");
      } else if (json.githubSync?.note) {
        notify(`Daily report recorded. ${json.githubSync.note}`, "success");
      } else {
        notify("Daily report recorded.", "success");
      }
      await reload();
    } finally {
      setSubmitting(false);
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
                DAILY CADENCE & ACCOUNTABILITY
              </div>
              <h1 className="font-display text-2xl font-bold text-white mt-0.5">
                Daily Progress Logs
              </h1>
            </div>
            <Link
              href="/reports"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#17171C] border border-[#BFC2C7]/25 hover:border-white text-white font-display font-semibold text-[12.5px]"
            >
              <Sparkles className="w-4 h-4 text-[#D7193F]" /> AI Corporate Report Generator
            </Link>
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
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <input
                  type="number"
                  min={1}
                  max={999}
                  value={dayNumber}
                  onChange={(e) => setDayNumber(e.target.value)}
                  placeholder="Day # (e.g. 1, 2)"
                  className="bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-[13px] text-white"
                />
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
              <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="flex items-center gap-2 bg-[#121215] border border-dashed border-[#BFC2C7]/30 hover:border-white/50 rounded-xl px-3 py-2 text-[12.5px] text-[#BFC2C7] cursor-pointer">
                  <Upload className="w-4 h-4 text-[#D7193F] shrink-0" />
                  <span className="truncate">
                    {uploadedFile ? `Attached: ${uploadedFile.fileName}` : "Upload Daily Work File (auto-commits to GitHub)"}
                  </span>
                  <input type="file" onChange={handleFileChange} className="hidden" />
                </label>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-xl bg-[#D7193F] hover:bg-[#B81435] text-white font-semibold text-[12.5px] disabled:opacity-60"
                >
                  {submitting ? "Uploading & Saving..." : "Submit Daily Log"}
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
                      {r.dayNumber ? `DAY ${String(r.dayNumber).padStart(2, "0")} · ` : ""}
                      {r.reportDate} · Confidence {r.confidence}/5
                    </span>
                  </div>
                  <p className="text-[13px] text-[#BFC2C7]">{r.accomplishments}</p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-[12px] text-[#929292] pt-1">
                    <div>Next: <span className="text-white">{r.plannedNext || "—"}</span></div>
                    <div>Blockers: <span className="text-white">{r.blockers || "None"}</span></div>
                  </div>
                  {(r.attachmentName || r.githubReference) && (
                    <div className="flex flex-wrap items-center gap-3 text-[11.5px] font-mono text-[#BFC2C7] pt-1 border-t border-[#BFC2C7]/10">
                      {r.attachmentName && <span>File: {r.attachmentName}</span>}
                      {r.githubReference && (
                        <a
                          href={r.githubReference}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-emerald-400 hover:underline"
                        >
                          <GitBranch className="w-3.5 h-3.5" /> View in GitHub
                        </a>
                      )}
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
