"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  BookMarked,
  CheckCircle2,
  Download,
  FileCode2,
  FileText,
  GitBranch,
  Printer,
  RefreshCw,
  Save,
  Search,
  Send,
  Sparkles,
  Trash2,
} from "lucide-react";
import { PortalShell } from "@/components/shell/portal-shell";
import {
  PageTransition,
  SkeletonBlock,
  SpotlightCard,
  StatusBadge,
} from "@/components/ui/motion-primitives";
import { useNetraApp } from "@/components/providers/app-providers";
import { CorporateReport, DailyReport, Department, WorkSubmission } from "@/lib/types";

const EXAMPLE_PROMPTS = [
  "Generate a complete corporate report combining all work completed until Day 02.",
  "Combine our USP and router research into one corporate report.",
  "Generate a management report for the founders.",
  "Summarise our research and GitHub development progress.",
  "Generate a report covering Day 01 to Day 05.",
];

export default function CorporateReportsPage() {
  const { notify } = useNetraApp();
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"generator" | "library">("generator");

  const [reports, setReports] = useState<CorporateReport[]>([]);
  const [submissions, setSubmissions] = useState<WorkSubmission[]>([]);
  const [dailyReports, setDailyReports] = useState<DailyReport[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [employees, setEmployees] = useState<{ id: string; fullName: string; email: string }[]>([]);
  const [githubRepo, setGithubRepo] = useState<string | null>(null);

  // Generator controls
  const [prompt, setPrompt] = useState("");
  const [dayFrom, setDayFrom] = useState("");
  const [dayTo, setDayTo] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [contributorId, setContributorId] = useState("");
  const [detailLevel, setDetailLevel] = useState<"executive" | "technical">("executive");
  const [includeGitHub, setIncludeGitHub] = useState(true);
  const [selectedSubIds, setSelectedSubIds] = useState<string[]>([]);
  const [selectedDailyIds, setSelectedDailyIds] = useState<string[]>([]);
  const [generating, setGenerating] = useState(false);

  // Preview / Active Report
  const [activeReport, setActiveReport] = useState<CorporateReport | null>(null);
  const [saving, setSaving] = useState(false);

  // Library & Follow-up
  const [libSearch, setLibSearch] = useState("");
  const [followUpQ, setFollowUpQ] = useState("");
  const [askingFollowUp, setAskingFollowUp] = useState(false);

  const loadReportsData = useCallback(async () => {
    try {
      const res = await fetch("/api/reports", { cache: "no-store" });
      if (res.ok) {
        const d = await res.json();
        setReports(d.reports || []);
        setSubmissions(d.availableSubmissions || []);
        setDailyReports(d.availableDailyReports || []);
        setDepartments(d.departments || []);
        setEmployees(d.employees || []);
        setGithubRepo(d.githubRepo || null);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadReportsData();
  }, [loadReportsData]);

  const availableDays = useMemo(() => {
    const days = new Set<number>();
    submissions.forEach((s) => {
      if (s.dayNumber) days.add(s.dayNumber);
    });
    dailyReports.forEach((d) => {
      if (d.dayNumber) days.add(d.dayNumber);
    });
    return Array.from(days).sort((a, b) => a - b);
  }, [submissions, dailyReports]);

  const filteredLibrary = useMemo(() => {
    const q = libSearch.trim().toLowerCase();
    if (!q) return reports;
    return reports.filter(
      (r) =>
        r.title.toLowerCase().includes(q) ||
        r.reportingPeriod.toLowerCase().includes(q) ||
        r.generatedByName.toLowerCase().includes(q)
    );
  }, [reports, libSearch]);

  async function generateReport(e?: React.FormEvent, overridePrompt?: string) {
    if (e) e.preventDefault();
    const finalPrompt = (overridePrompt ?? prompt).trim();
    if (!finalPrompt) {
      notify("Enter a report request first.", "error");
      return;
    }
    if (overridePrompt) setPrompt(overridePrompt);
    setGenerating(true);
    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "generate",
          prompt: finalPrompt,
          dayFrom: dayFrom ? Number(dayFrom) : undefined,
          dayTo: dayTo ? Number(dayTo) : undefined,
          departmentId: departmentId || undefined,
          contributorId: contributorId || undefined,
          detailLevel,
          includeGitHub,
          includeSubmissionIds: selectedSubIds.length > 0 ? selectedSubIds : undefined,
          includeDailyReportIds: selectedDailyIds.length > 0 ? selectedDailyIds : undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        notify(json.error || "Unable to generate report.", "error");
        return;
      }
      setActiveReport(json.report);
      notify("Corporate report preview generated!", "success");
    } finally {
      setGenerating(false);
    }
  }

  async function saveReport(approve: boolean, saveAsNewVersion = false) {
    if (!activeReport) return;
    setSaving(true);
    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: approve ? "approve" : "save",
          report: activeReport,
          saveAsNewVersion,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        notify(json.error || "Unable to save report.", "error");
        return;
      }
      setActiveReport(json.report);
      notify(
        approve
          ? `Approved & saved v${json.report.version} to Report Library!`
          : `Saved v${json.report.version} to Report Library.`,
        "success"
      );
      await loadReportsData();
    } finally {
      setSaving(false);
    }
  }

  async function deleteSavedReport(reportId: string, title: string) {
    if (!window.confirm(`Delete report "${title}"?`)) return;
    const res = await fetch("/api/reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "delete", reportId }),
    });
    if (res.ok) {
      if (activeReport?.id === reportId) setActiveReport(null);
      notify("Report deleted from library.", "success");
      await loadReportsData();
    }
  }

  async function askFollowUp(e: React.FormEvent) {
    e.preventDefault();
    if (!activeReport || !followUpQ.trim()) return;
    setAskingFollowUp(true);
    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "followup",
          reportId: activeReport.id,
          question: followUpQ.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        notify(json.error || "Save the report to the library first before asking follow-ups.", "error");
        return;
      }
      setActiveReport(json.report);
      setFollowUpQ("");
      await loadReportsData();
    } finally {
      setAskingFollowUp(false);
    }
  }

  function exportMarkdown(report: CorporateReport) {
    const md = [
      `# ${report.title}`,
      `**Reporting Period:** ${report.reportingPeriod}  `,
      `**Version:** v${report.version} (${report.status.toUpperCase()})  `,
      `**Generated By:** ${report.generatedByName} on ${new Date(report.createdAt).toLocaleString()}`,
      "",
      ...report.sections.map((s) => `## ${s.heading}\n\n${s.content}\n`),
    ].join("\n");
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${report.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-v${report.version}.md`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function exportDocx(report: CorporateReport) {
    const html = `
      <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word">
      <head><meta charset="utf-8"><title>${report.title}</title>
      <style>
        body { font-family: Calibri, Arial, sans-serif; color: #111; line-height: 1.5; padding: 28px; }
        .cover { border-bottom: 4px solid #D7193F; padding-bottom: 16px; margin-bottom: 24px; }
        .brand { color: #D7193F; font-weight: bold; letter-spacing: 2px; font-size: 12px; }
        h1 { font-size: 26px; margin: 6px 0; }
        h2 { color: #111; border-bottom: 1px solid #ddd; padding-bottom: 4px; margin-top: 20px; }
        .meta { color: #555; font-size: 12px; }
        pre { white-space: pre-wrap; font-family: Calibri, Arial, sans-serif; }
      </style></head>
      <body>
        <div class="cover">
          <div class="brand">NETRA-AI ENTERPRISE OPERATING SYSTEM</div>
          <h1>${report.title}</h1>
          <div class="meta">Reporting Period: ${report.reportingPeriod} | Version: v${report.version} (${report.status}) | Generated by ${report.generatedByName} on ${new Date(report.createdAt).toLocaleString()}</div>
        </div>
        ${report.sections
          .map(
            (s) =>
              `<h2>${s.heading}</h2><pre>${s.content.replace(/</g, "&lt;").replace(/>/g, "&gt;")}</pre>`
          )
          .join("")}
      </body></html>
    `;
    const blob = new Blob([html], { type: "application/msword" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${report.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-v${report.version}.doc`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <PortalShell>
      {loading ? (
        <SkeletonBlock className="h-96" />
      ) : (
        <PageTransition className="space-y-5">
          {/* Header */}
          <div className="flex flex-wrap items-center justify-between gap-4 no-print">
            <div>
              <div className="text-[10px] font-mono tracking-[0.18em] uppercase text-[#FF7A93]">
                RAG DOCUMENT INTELLIGENCE · GITHUB ACTIVITY · EXECUTIVE REPORTING
              </div>
              <h1 className="font-display text-2xl font-bold text-white mt-0.5">
                AI Corporate Report Generator
              </h1>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge
                label={githubRepo ? `GITHUB: ${githubRepo}` : "GITHUB: PORTAL ONLY"}
                tone={githubRepo ? "success" : "warning"}
              />
              <div className="flex rounded-xl bg-[#121216] p-1 border border-[#BFC2C7]/15">
                <button
                  type="button"
                  onClick={() => setTab("generator")}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] ${
                    tab === "generator" ? "bg-[#D7193F] text-white font-semibold" : "text-[#BFC2C7]"
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" /> Generator & Preview
                </button>
                <button
                  type="button"
                  onClick={() => setTab("library")}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] ${
                    tab === "library" ? "bg-[#D7193F] text-white font-semibold" : "text-[#BFC2C7]"
                  }`}
                >
                  <BookMarked className="w-3.5 h-3.5" /> Report Library ({reports.length})
                </button>
              </div>
            </div>
          </div>

          {tab === "generator" && (
            <div className="space-y-5">
              {/* Conversational Prompt & Filters */}
              <SpotlightCard className="p-5 space-y-4 no-print">
                <form onSubmit={(e) => generateReport(e)} className="space-y-3">
                  <div className="font-display font-semibold text-white flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[#D7193F]" />
                    <span>Request a Corporate Report in Natural Language</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <textarea
                      rows={2}
                      value={prompt}
                      onChange={(e) => setPrompt(e.target.value)}
                      placeholder='e.g. "Generate a complete corporate report combining all work completed until Day 02."'
                      className="flex-1 min-w-[260px] bg-[#121216] border border-[#BFC2C7]/20 rounded-xl p-3 text-[13.5px] text-white"
                    />
                    <button
                      type="submit"
                      disabled={generating}
                      className="px-5 py-2.5 rounded-xl bg-[#D7193F] hover:bg-[#B81435] text-white font-display font-semibold text-[13px] disabled:opacity-60"
                    >
                      {generating ? "Synthesising..." : "Generate Report"}
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {EXAMPLE_PROMPTS.map((ex) => (
                      <button
                        key={ex}
                        type="button"
                        onClick={() => void generateReport(undefined, ex)}
                        className="px-2.5 py-1 rounded-full bg-[#16161C] hover:bg-[#22222A] border border-[#BFC2C7]/15 text-[11.5px] text-[#BFC2C7] hover:text-white"
                      >
                        {ex}
                      </button>
                    ))}
                  </div>

                  {availableDays.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      <span className="text-[10.5px] font-mono uppercase text-[#929292] mr-1">
                        Timeline Days:
                      </span>
                      {availableDays.map((d) => {
                        const isSelected =
                          (dayFrom && Number(dayFrom) <= d && (!dayTo || Number(dayTo) >= d)) ||
                          Number(dayTo) === d;
                        return (
                          <button
                            key={d}
                            type="button"
                            onClick={() => {
                              setDayFrom("1");
                              setDayTo(String(d));
                            }}
                            className={`px-2.5 py-1 rounded-lg font-mono text-[11px] border transition-colors ${
                              isSelected
                                ? "bg-[#D7193F] border-[#D7193F] text-white font-semibold"
                                : "bg-[#121216] border-[#BFC2C7]/20 text-[#BFC2C7] hover:text-white"
                            }`}
                          >
                            Until Day {String(d).padStart(2, "0")}
                          </button>
                        );
                      })}
                      {(dayFrom || dayTo) && (
                        <button
                          type="button"
                          onClick={() => {
                            setDayFrom("");
                            setDayTo("");
                          }}
                          className="px-2 py-1 text-[11px] font-mono text-[#929292] hover:text-white"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                  )}

                  <div className="grid grid-cols-2 md:grid-cols-6 gap-2.5 pt-2 border-t border-[#BFC2C7]/10">
                    <input
                      type="number"
                      min={1}
                      value={dayFrom}
                      onChange={(e) => setDayFrom(e.target.value)}
                      placeholder="From Day #"
                      className="bg-[#121216] border border-[#BFC2C7]/15 rounded-lg px-2.5 py-1.5 text-[12px] text-white"
                    />
                    <input
                      type="number"
                      min={1}
                      value={dayTo}
                      onChange={(e) => setDayTo(e.target.value)}
                      placeholder="To Day #"
                      className="bg-[#121216] border border-[#BFC2C7]/15 rounded-lg px-2.5 py-1.5 text-[12px] text-white"
                    />
                    <select
                      value={departmentId}
                      onChange={(e) => setDepartmentId(e.target.value)}
                      className="bg-[#121216] border border-[#BFC2C7]/15 rounded-lg px-2.5 py-1.5 text-[12px] text-white"
                    >
                      <option value="">All Departments</option>
                      {departments.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.name}
                        </option>
                      ))}
                    </select>
                    <select
                      value={contributorId}
                      onChange={(e) => setContributorId(e.target.value)}
                      className="bg-[#121216] border border-[#BFC2C7]/15 rounded-lg px-2.5 py-1.5 text-[12px] text-white"
                    >
                      <option value="">All Contributors</option>
                      {employees.map((emp) => (
                        <option key={emp.id} value={emp.id}>
                          {emp.fullName}
                        </option>
                      ))}
                    </select>
                    <select
                      value={detailLevel}
                      onChange={(e) => setDetailLevel(e.target.value as "executive" | "technical")}
                      className="bg-[#121216] border border-[#BFC2C7]/15 rounded-lg px-2.5 py-1.5 text-[12px] text-white"
                    >
                      <option value="executive">Executive Detail</option>
                      <option value="technical">Technical Detail</option>
                    </select>
                    <label className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-[#121216] border border-[#BFC2C7]/15 text-[12px] text-[#BFC2C7] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={includeGitHub}
                        onChange={(e) => setIncludeGitHub(e.target.checked)}
                      />
                      <span>Include GitHub</span>
                    </label>
                  </div>

                  {/* Document Inclusion Checkboxes */}
                  {(submissions.length > 0 || dailyReports.length > 0) && (
                    <div className="pt-2 space-y-1.5">
                      <div className="text-[11px] font-mono uppercase text-[#929292]">
                        Source Documents ({submissions.length} submissions · {dailyReports.length} daily logs — leave unchecked to auto-include all matching)
                      </div>
                      <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
                        {submissions.map((s) => {
                          const checked = selectedSubIds.includes(s.id);
                          return (
                            <label
                              key={s.id}
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11.5px] border cursor-pointer ${
                                checked
                                  ? "bg-[#D7193F]/20 border-[#D7193F]/50 text-white"
                                  : "bg-[#121216] border-[#BFC2C7]/15 text-[#BFC2C7]"
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={(e) =>
                                  setSelectedSubIds((p) =>
                                    e.target.checked ? [...p, s.id] : p.filter((x) => x !== s.id)
                                  )
                                }
                              />
                              <span>
                                {s.dayNumber ? `Day ${String(s.dayNumber).padStart(2, "0")}: ` : ""}
                                {s.title}
                              </span>
                            </label>
                          );
                        })}
                        {dailyReports.map((d) => {
                          const checked = selectedDailyIds.includes(d.id);
                          return (
                            <label
                              key={d.id}
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11.5px] border cursor-pointer ${
                                checked
                                  ? "bg-[#D7193F]/20 border-[#D7193F]/50 text-white"
                                  : "bg-[#121216] border-[#BFC2C7]/15 text-[#BFC2C7]"
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={(e) =>
                                  setSelectedDailyIds((p) =>
                                    e.target.checked ? [...p, d.id] : p.filter((x) => x !== d.id)
                                  )
                                }
                              />
                              <span>
                                {d.dayNumber ? `Day ${String(d.dayNumber).padStart(2, "0")} Log` : `Log ${d.reportDate}`}
                              </span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </form>
              </SpotlightCard>

              {/* Preview & Review Editor */}
              {activeReport && (
                <SpotlightCard className="p-6 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#BFC2C7]/15 no-print">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge label={`VERSION v${activeReport.version}`} tone="titanium" />
                      <StatusBadge
                        label={activeReport.status.toUpperCase()}
                        tone={activeReport.status === "approved" ? "success" : "warning"}
                      />
                      <span className="text-[11.5px] font-mono text-[#929292]">
                        {activeReport.sourceRefs.length} sources cited
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void saveReport(false, false)}
                        disabled={saving}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#18181F] border border-[#BFC2C7]/25 text-white text-[12px]"
                      >
                        <Save className="w-3.5 h-3.5" /> Save Draft
                      </button>
                      <button
                        type="button"
                        onClick={() => void saveReport(true, false)}
                        disabled={saving}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600/25 border border-emerald-500/45 text-emerald-300 text-[12px] font-semibold"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Approve & Save
                      </button>
                      <button
                        type="button"
                        onClick={() => void saveReport(false, true)}
                        disabled={saving}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#18181F] border border-[#BFC2C7]/25 text-[#BFC2C7] text-[12px]"
                      >
                        <RefreshCw className="w-3.5 h-3.5" /> Save New Version
                      </button>
                      <button
                        type="button"
                        onClick={() => window.print()}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#D7193F] text-white text-[12px] font-semibold"
                      >
                        <Printer className="w-3.5 h-3.5" /> PDF
                      </button>
                      <button
                        type="button"
                        onClick={() => exportDocx(activeReport)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white text-[#090909] text-[12px] font-semibold"
                      >
                        <Download className="w-3.5 h-3.5" /> DOCX
                      </button>
                      <button
                        type="button"
                        onClick={() => exportMarkdown(activeReport)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#18181F] border border-[#BFC2C7]/25 text-white text-[12px]"
                      >
                        <FileCode2 className="w-3.5 h-3.5" /> MD
                      </button>
                    </div>
                  </div>

                  {/* Editable Cover Header */}
                  <div className="rounded-2xl bg-gradient-to-r from-[#2A0B14] via-[#15151B] to-[#11141B] border border-[#D7193F]/35 p-6 space-y-3">
                    <div className="text-[10.5px] font-mono tracking-[0.2em] uppercase text-[#FF8A9E]">
                      NETRA-AI ENTERPRISE CORPORATE REPORT
                    </div>
                    <input
                      value={activeReport.title}
                      onChange={(e) =>
                        setActiveReport((p) => (p ? { ...p, title: e.target.value } : p))
                      }
                      className="w-full bg-transparent font-display text-2xl font-bold text-white focus:outline-none border-b border-transparent focus:border-white/30"
                    />
                    <div className="flex flex-wrap items-center gap-4 text-[12px] text-[#BFC2C7]">
                      <span>
                        Period:{" "}
                        <input
                          value={activeReport.reportingPeriod}
                          onChange={(e) =>
                            setActiveReport((p) =>
                              p ? { ...p, reportingPeriod: e.target.value } : p
                            )
                          }
                          className="bg-transparent border-b border-white/20 text-white font-mono px-1"
                        />
                      </span>
                      <span>Generated by: {activeReport.generatedByName}</span>
                      <span>Date: {new Date(activeReport.createdAt).toLocaleDateString()}</span>
                      {activeReport.githubSummary?.repoFullName && (
                        <span className="inline-flex items-center gap-1 text-emerald-300 font-mono">
                          <GitBranch className="w-3.5 h-3.5" /> {activeReport.githubSummary.repoFullName}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Report Sections */}
                  <div className="space-y-4">
                    {activeReport.sections.map((sec, idx) => (
                      <div
                        key={sec.id}
                        className="rounded-xl bg-[#121216] border border-[#BFC2C7]/12 p-4 space-y-2"
                      >
                        <div className="flex items-center justify-between">
                          <h3 className="font-display font-semibold text-white text-[15px]">
                            {idx + 1}. {sec.heading}
                          </h3>
                        </div>
                        <textarea
                          rows={Math.min(12, Math.max(3, sec.content.split("\n").length + 1))}
                          value={sec.content}
                          onChange={(e) =>
                            setActiveReport((prev) =>
                              prev
                                ? {
                                    ...prev,
                                    sections: prev.sections.map((x) =>
                                      x.id === sec.id ? { ...x, content: e.target.value } : x
                                    ),
                                  }
                                : prev
                            )
                          }
                          className="w-full bg-transparent text-[13px] text-[#D1D5DB] leading-relaxed focus:outline-none resize-y"
                        />
                      </div>
                    ))}
                  </div>

                  {/* Follow-up Q&A on Active Report */}
                  <div className="rounded-xl bg-[#111115] border border-[#BFC2C7]/15 p-4 space-y-3 no-print">
                    <div className="font-display font-semibold text-white text-[14px]">
                      Ask Follow-Up Questions About This Report
                    </div>
                    {activeReport.followUps.map((fu) => (
                      <div key={fu.id} className="rounded-lg bg-[#17171D] p-3 space-y-1.5 text-[12.5px]">
                        <div className="font-semibold text-white">Q: {fu.question}</div>
                        <div className="text-[#D1D5DB] whitespace-pre-wrap">{fu.answer}</div>
                        <div className="text-[11px] font-mono text-[#929292]">
                          Sources: {fu.sources.join(" · ")}
                        </div>
                      </div>
                    ))}
                    <form onSubmit={askFollowUp} className="flex gap-2">
                      <input
                        value={followUpQ}
                        onChange={(e) => setFollowUpQ(e.target.value)}
                        placeholder="e.g. Which uploaded document supports this conclusion? Which GitHub commits relate?"
                        className="flex-1 bg-[#17171D] border border-[#BFC2C7]/20 rounded-xl px-3.5 py-2 text-[12.5px] text-white"
                      />
                      <button
                        type="submit"
                        disabled={askingFollowUp}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#D7193F] text-white text-[12.5px] font-semibold"
                      >
                        <Send className="w-3.5 h-3.5" /> Ask
                      </button>
                    </form>
                  </div>
                </SpotlightCard>
              )}
            </div>
          )}

          {tab === "library" && (
            <div className="space-y-4">
              <div className="relative max-w-md">
                <Search className="w-4 h-4 text-[#929292] absolute left-3.5 top-2.5" />
                <input
                  value={libSearch}
                  onChange={(e) => setLibSearch(e.target.value)}
                  placeholder="Search saved reports by title, period, or author..."
                  className="w-full bg-[#121216] border border-[#BFC2C7]/20 rounded-xl pl-10 pr-4 py-2 text-[13px] text-white"
                />
              </div>

              {filteredLibrary.length === 0 ? (
                <SpotlightCard className="p-8 text-center space-y-2">
                  <FileText className="w-7 h-7 text-[#D7193F] mx-auto" />
                  <div className="font-display font-semibold text-white">Report Library is Empty</div>
                  <p className="text-[12.5px] text-[#929292]">
                    Generate and save a report in the Generator tab to archive it here with full version history.
                  </p>
                </SpotlightCard>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {filteredLibrary.map((r) => (
                    <SpotlightCard key={r.id} className="p-5 space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <StatusBadge label={`v${r.version}`} tone="titanium" />
                            <StatusBadge
                              label={r.status}
                              tone={r.status === "approved" ? "success" : "warning"}
                            />
                            <span className="font-mono text-[11px] text-[#929292]">{r.reportingPeriod}</span>
                          </div>
                          <h3 className="font-display text-lg font-semibold text-white mt-1">{r.title}</h3>
                          <div className="text-[11.5px] text-[#929292]">
                            By {r.generatedByName} · {new Date(r.createdAt).toLocaleString()} · {r.sourceRefs.length} sources
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => void deleteSavedReport(r.id, r.title)}
                          className="p-1.5 rounded-lg bg-[#260D14] border border-[#D7193F]/40 text-[#FF8A9E]"
                          title="Delete report"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="flex flex-wrap gap-2 pt-2 border-t border-[#BFC2C7]/10">
                        <button
                          type="button"
                          onClick={() => {
                            setActiveReport(r);
                            setTab("generator");
                          }}
                          className="px-3 py-1.5 rounded-lg bg-[#D7193F] text-white text-[12px] font-semibold"
                        >
                          Open & Preview
                        </button>
                        <button
                          type="button"
                          onClick={() => exportDocx(r)}
                          className="px-3 py-1.5 rounded-lg bg-white text-[#090909] text-[12px] font-semibold"
                        >
                          DOCX
                        </button>
                        <button
                          type="button"
                          onClick={() => exportMarkdown(r)}
                          className="px-3 py-1.5 rounded-lg bg-[#18181F] border border-[#BFC2C7]/20 text-white text-[12px]"
                        >
                          Markdown
                        </button>
                      </div>
                    </SpotlightCard>
                  ))}
                </div>
              )}
            </div>
          )}
        </PageTransition>
      )}
    </PortalShell>
  );
}
