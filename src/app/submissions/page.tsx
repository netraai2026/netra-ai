"use client";

import React, { useState } from "react";
import Link from "next/link";
import { FileText, Plus, GitBranch, CheckCircle2, Upload, Trash2, Sparkles } from "lucide-react";
import { PortalShell } from "@/components/shell/portal-shell";
import {
  PageTransition,
  SkeletonBlock,
  SpotlightCard,
  StatusBadge,
} from "@/components/ui/motion-primitives";
import { useWorkspace } from "@/lib/use-workspace";
import { useNetraApp } from "@/components/providers/app-providers";
import { SubmissionReviewStatus, SubmissionType } from "@/lib/types";

const TYPES: { value: SubmissionType; label: string }[] = [
  { value: "daily_report", label: "Daily Work Report" },
  { value: "research_finding", label: "Research Finding" },
  { value: "development_progress", label: "Development Progress" },
  { value: "documentation", label: "Documentation" },
  { value: "presentation", label: "Presentation" },
  { value: "testing_result", label: "Testing Result" },
  { value: "meeting_summary", label: "Meeting Summary" },
  { value: "project_update", label: "Project Update" },
];

export default function SubmissionsPage() {
  const { data, loading, reload } = useWorkspace();
  const { notify } = useNetraApp();

  const [showNew, setShowNew] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [submissionType, setSubmissionType] = useState<SubmissionType>("development_progress");
  const [dayNumber, setDayNumber] = useState("");
  const [projectId, setProjectId] = useState("");
  const [githubReference, setGithubReference] = useState("");
  const [attachmentName, setAttachmentName] = useState("");
  const [uploadedFile, setUploadedFile] = useState<{
    fileName: string;
    base64Content: string;
    mimeType: string;
    fileSize: number;
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [reviewComment, setReviewComment] = useState<Record<string, string>>({});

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
      setAttachmentName(file.name);
    };
    reader.readAsDataURL(file);
  }

  async function submitWork(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          description,
          submissionType,
          dayNumber: dayNumber ? Number(dayNumber) : undefined,
          projectId: projectId || null,
          githubReference: githubReference || undefined,
          attachmentNames: attachmentName && !uploadedFile ? [attachmentName] : [],
          uploadedFile: uploadedFile || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        notify(json.error || "Unable to submit work.", "error");
        return;
      }
      setTitle("");
      setDescription("");
      setDayNumber("");
      setGithubReference("");
      setAttachmentName("");
      setUploadedFile(null);
      setShowNew(false);
      if (json.githubSync?.committed) {
        notify(`Submitted & committed to GitHub (${json.githubSync.repoFullName}).`, "success");
      } else if (json.githubSync?.note) {
        notify(`Submitted in portal. ${json.githubSync.note}`, "success");
      } else {
        notify("Work submission recorded.", "success");
      }
      await reload();
    } finally {
      setSubmitting(false);
    }
  }

  async function reviewSubmission(id: string, reviewStatus: SubmissionReviewStatus) {
    const res = await fetch("/api/submissions", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id,
        reviewStatus,
        reviewerComments: reviewComment[id] || "",
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      notify(json.error || "Forbidden or review error.", "error");
      return;
    }
    notify(`Submission marked ${reviewStatus.replace("_", " ")}.`, "success");
    await reload();
  }

  async function deleteSubmission(id: string, subTitle: string) {
    if (!window.confirm(`Delete submission "${subTitle}"?`)) return;
    const res = await fetch(`/api/submissions?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    const json = await res.json();
    if (!res.ok) {
      notify(json.error || "Unable to delete submission.", "error");
      return;
    }
    notify("Submission deleted.", "success");
    await reload();
  }

  const canReview = data?.user.permissions.some(
    (p) => p.module === "submissions" && p.action === "approve"
  ) || data?.user.isSuperAdmin;

  return (
    <PortalShell>
      {loading || !data ? (
        <SkeletonBlock className="h-96" />
      ) : (
        <PageTransition className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-[10px] font-mono tracking-[0.18em] uppercase text-[#929292]">
                TRACEABLE DELIVERABLES
              </div>
              <h1 className="font-display text-2xl font-bold text-white mt-0.5">
                Work Submissions & Reviews
              </h1>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href="/reports"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#17171C] border border-[#BFC2C7]/25 hover:border-white text-white font-display font-semibold text-[12.5px]"
              >
                <Sparkles className="w-4 h-4 text-[#D7193F]" /> AI Corporate Report Generator
              </Link>
              <button
                type="button"
                onClick={() => setShowNew((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#D7193F] hover:bg-[#B81435] text-white font-display font-semibold text-[12.5px]"
              >
                <Plus className="w-4 h-4" /> New Submission
              </button>
            </div>
          </div>

          {showNew && (
            <SpotlightCard className="p-5">
              <form onSubmit={submitWork} className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Submission Title"
                  className="md:col-span-2 bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-[13px] text-white"
                />
                <select
                  value={submissionType}
                  onChange={(e) => setSubmissionType(e.target.value as SubmissionType)}
                  className="bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-[13px] text-white"
                >
                  {TYPES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
                <select
                  value={projectId}
                  onChange={(e) => setProjectId(e.target.value)}
                  className="bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-[13px] text-white"
                >
                  <option value="">Select Project (Optional)</option>
                  {data.projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.code} · {p.name}
                    </option>
                  ))}
                </select>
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
                  value={githubReference}
                  onChange={(e) => setGithubReference(e.target.value)}
                  placeholder="GitHub PR / Commit ref (e.g. org/repo#12)"
                  className="bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-[13px] font-mono text-white"
                />
                <label className="flex items-center gap-2 bg-[#121215] border border-dashed border-[#BFC2C7]/30 hover:border-white/50 rounded-xl px-3 py-2 text-[12.5px] text-[#BFC2C7] cursor-pointer">
                  <Upload className="w-4 h-4 text-[#D7193F] shrink-0" />
                  <span className="truncate">
                    {uploadedFile ? `Attached: ${uploadedFile.fileName}` : "Upload File (auto-commits to GitHub)"}
                  </span>
                  <input type="file" onChange={handleFileChange} className="hidden" />
                </label>
                <textarea
                  required
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Detailed summary, metrics, or verification outcomes..."
                  className="md:col-span-3 bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-[13px] text-white"
                />
                <div className="md:col-span-3 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowNew(false)}
                    className="px-3 py-1.5 rounded-lg bg-[#171717] text-[#BFC2C7] text-[12px]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-4 py-1.5 rounded-lg bg-white text-[#090909] font-semibold text-[12.5px] disabled:opacity-60"
                  >
                    {submitting ? "Uploading & Submitting..." : "Submit Work"}
                  </button>
                </div>
              </form>
            </SpotlightCard>
          )}

          <div className="space-y-4">
            {data.submissions.map((sub) => {
              const emp = data.employees.find((e) => e.id === sub.employeeId);
              const proj = data.projects.find((p) => p.id === sub.projectId);
              const tone =
                sub.reviewStatus === "approved"
                  ? "success"
                  : sub.reviewStatus === "rejected"
                  ? "crimson"
                  : sub.reviewStatus === "revision_required"
                  ? "warning"
                  : "titanium";
              return (
                <SpotlightCard key={sub.id} className="p-5 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <FileText className="w-4 h-4 text-[#BFC2C7]" />
                        <span className="font-mono text-[11px] text-[#929292] uppercase">
                          {sub.dayNumber ? `DAY ${String(sub.dayNumber).padStart(2, "0")} · ` : ""}
                          {sub.submissionType.replace("_", " ")} · {sub.submissionDate}
                        </span>
                        <StatusBadge label={sub.reviewStatus.replace("_", " ")} tone={tone} />
                      </div>
                      <h2 className="font-display text-lg font-semibold text-white mt-1">
                        {sub.title}
                      </h2>
                      <div className="text-[12px] text-[#929292]">
                        By <span className="text-white">{emp?.fullName || "Employee"}</span>
                        {proj ? ` · Project ${proj.code}` : ""}
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {sub.githubReference &&
                        (sub.githubReference.startsWith("http") ? (
                          <a
                            href={sub.githubReference}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#121215] border border-emerald-500/30 font-mono text-[11px] text-emerald-300 hover:underline"
                          >
                            <GitBranch className="w-3.5 h-3.5" /> View in GitHub
                          </a>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#121215] border border-[#BFC2C7]/15 font-mono text-[11px] text-[#BFC2C7]">
                            <GitBranch className="w-3.5 h-3.5" /> {sub.githubReference}
                          </span>
                        ))}
                      {(canReview || sub.employeeId === data.user.id) && (
                        <button
                          type="button"
                          onClick={() => deleteSubmission(sub.id, sub.title)}
                          title="Delete submission"
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#260D14] border border-[#D7193F]/40 text-[#FF8A9E] hover:bg-[#38121D] text-[11.5px]"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Delete
                        </button>
                      )}
                    </div>
                  </div>

                  <p className="text-[13px] text-[#BFC2C7]">{sub.description}</p>

                  {sub.reviewerComments && (
                    <div className="rounded-xl bg-[#121215] border border-[#BFC2C7]/12 p-3 text-[12px] text-[#BFC2C7]">
                      <span className="font-mono text-[10px] uppercase text-[#929292]">Reviewer Note: </span>
                      {sub.reviewerComments}
                    </div>
                  )}

                  {canReview && (
                    <div className="pt-2 border-t border-[#BFC2C7]/10 flex flex-wrap items-center gap-2">
                      <input
                        value={reviewComment[sub.id] || ""}
                        onChange={(e) => setReviewComment((prev) => ({ ...prev, [sub.id]: e.target.value }))}
                        placeholder="Reviewer comment..."
                        className="flex-1 min-w-[200px] bg-[#121215] border border-[#BFC2C7]/15 rounded-lg px-3 py-1.5 text-[12px] text-white"
                      />
                      <button
                        type="button"
                        onClick={() => reviewSubmission(sub.id, "approved")}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600/25 border border-emerald-500/40 text-emerald-300 text-[12px]"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => reviewSubmission(sub.id, "revision_required")}
                        className="px-3 py-1.5 rounded-lg bg-amber-600/20 border border-amber-500/40 text-amber-300 text-[12px]"
                      >
                        Request Revision
                      </button>
                      <button
                        type="button"
                        onClick={() => reviewSubmission(sub.id, "rejected")}
                        className="px-3 py-1.5 rounded-lg bg-[#260D14] border border-[#D7193F]/45 text-[#FF8A9E] text-[12px]"
                      >
                        Reject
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
