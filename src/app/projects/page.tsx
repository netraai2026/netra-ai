"use client";

import React, { useState } from "react";
import { FolderKanban, Plus, AlertCircle, CheckCircle2 } from "lucide-react";
import { PortalShell } from "@/components/shell/portal-shell";
import {
  PageTransition,
  SkeletonBlock,
  SpotlightCard,
  StatusBadge,
} from "@/components/ui/motion-primitives";
import { useWorkspace } from "@/lib/use-workspace";
import { useNetraApp } from "@/components/providers/app-providers";
import { formatINR } from "@/lib/format";

export default function ProjectsPage() {
  const { data, loading, reload } = useWorkspace();
  const { notify } = useNetraApp();

  const [showNew, setShowNew] = useState(false);
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [allocatedBudget, setAllocatedBudget] = useState("50000");
  const [priority, setPriority] = useState<"low" | "medium" | "high" | "critical">("high");
  const [milestoneTitle, setMilestoneTitle] = useState<Record<string, string>>({});

  async function createProject(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/projects", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code,
        name,
        description,
        departmentId: departmentId || null,
        allocatedBudget: Number(allocatedBudget) || 0,
        priority,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      notify(json.error || "Unable to create project.", "error");
      return;
    }
    setShowNew(false);
    setCode("");
    setName("");
    setDescription("");
    notify("Project created.", "success");
    await reload();
  }

  async function toggleMilestone(projectId: string, milestoneId: string) {
    const res = await fetch("/api/projects", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: projectId, toggleMilestoneId: milestoneId }),
    });
    if (res.ok) await reload();
  }

  async function addMilestone(projectId: string) {
    const title = milestoneTitle[projectId]?.trim();
    if (!title) return;
    const res = await fetch("/api/projects", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: projectId,
        addMilestone: { title, dueDate: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10) },
      }),
    });
    if (res.ok) {
      setMilestoneTitle((prev) => ({ ...prev, [projectId]: "" }));
      await reload();
    }
  }

  async function updateProgress(projectId: string, progressPct: number) {
    await fetch("/api/projects", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: projectId, progressPct }),
    });
    await reload();
  }

  async function deleteProject(projectId: string, projectName: string) {
    if (!window.confirm(`Delete project "${projectName}" and its tasks?`)) return;
    const res = await fetch(`/api/projects?id=${encodeURIComponent(projectId)}`, { method: "DELETE" });
    if (res.ok) {
      notify("Project deleted.", "success");
      await reload();
    } else {
      notify("Requires projects:delete permission.", "error");
    }
  }

  return (
    <PortalShell>
      {loading || !data ? (
        <SkeletonBlock className="h-96" />
      ) : (
        <PageTransition className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-[10px] font-mono tracking-[0.18em] uppercase text-[#929292]">
                PORTFOLIO & DELIVERY
              </div>
              <h1 className="font-display text-2xl font-bold text-white mt-0.5">
                Enterprise Projects
              </h1>
            </div>
            <button
              type="button"
              onClick={() => setShowNew((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#D7193F] hover:bg-[#B81435] text-white font-display font-semibold text-[12.5px]"
            >
              <Plus className="w-4 h-4" /> New Project
            </button>
          </div>

          {showNew && (
            <SpotlightCard className="p-5">
              <form onSubmit={createProject} className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <input
                  required
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="Code (e.g. NTR-VAULT)"
                  className="bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-[13px] text-white font-mono"
                />
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Project Name"
                  className="bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-[13px] text-white md:col-span-2"
                />
                <select
                  value={departmentId}
                  onChange={(e) => setDepartmentId(e.target.value)}
                  className="bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-[13px] text-white"
                >
                  <option value="">Select Department</option>
                  {data.departments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  value={allocatedBudget}
                  onChange={(e) => setAllocatedBudget(e.target.value)}
                  placeholder="Allocated Budget (INR / ₹)"
                  className="bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-[13px] text-white"
                />
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as typeof priority)}
                  className="bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-[13px] text-white"
                >
                  <option value="low">Low Priority</option>
                  <option value="medium">Medium Priority</option>
                  <option value="high">High Priority</option>
                  <option value="critical">Critical Priority</option>
                </select>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Project scope and objectives..."
                  className="bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-[13px] text-white md:col-span-3"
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
                    className="px-4 py-1.5 rounded-lg bg-white text-[#090909] font-semibold text-[12.5px]"
                  >
                    Create Project
                  </button>
                </div>
              </form>
            </SpotlightCard>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {data.projects.map((p) => {
              const dept = data.departments.find((d) => d.id === p.departmentId);
              const manager = data.employees.find((e) => e.id === p.managerId);
              return (
                <SpotlightCard key={p.id} className="p-5 space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <FolderKanban className="w-4 h-4 text-[#D7193F]" />
                        <span className="font-mono text-[11px] text-[#BFC2C7]">{p.code}</span>
                        <StatusBadge label={p.priority} tone={p.priority === "critical" ? "crimson" : "neutral"} />
                        <StatusBadge label={p.status} tone="titanium" />
                      </div>
                      <h2 className="font-display text-lg font-semibold text-white mt-1">
                        {p.name}
                      </h2>
                    </div>
                    <div className="text-right font-mono text-[12px] flex items-center gap-3">
                      <div>
                        <div className="text-white font-semibold">{formatINR(p.allocatedBudget)}</div>
                        <div className="text-[10px] text-[#929292]">BUDGET</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => deleteProject(p.id, p.name)}
                        className="px-2 py-1 rounded-lg bg-[#260D14] border border-[#D7193F]/40 text-[#FF8A9E] text-[11px]"
                      >
                        Delete
                      </button>
                    </div>
                  </div>

                  <p className="text-[12.5px] text-[#929292]">{p.description}</p>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11.5px]">
                      <span className="text-[#BFC2C7]">
                        Dept: {dept?.name || "Cross-functional"} · Lead: {manager?.fullName || "Unassigned"}
                      </span>
                      <span className="font-mono text-white">{p.progressPct}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={p.progressPct}
                      onChange={(e) => updateProgress(p.id, Number(e.target.value))}
                      className="w-full accent-[#D7193F]"
                    />
                  </div>

                  {p.blockers && (
                    <div className="rounded-xl bg-[#260D14]/60 border border-[#D7193F]/30 px-3 py-2 text-[12px] text-[#FF8A9E] flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#D7193F]" />
                      <span>Blocker: {p.blockers}</span>
                    </div>
                  )}

                  <div className="space-y-2 pt-2 border-t border-[#BFC2C7]/10">
                    <div className="text-[11px] font-mono uppercase text-[#929292]">Milestones</div>
                    {p.milestones.map((ms) => (
                      <button
                        key={ms.id}
                        type="button"
                        onClick={() => toggleMilestone(p.id, ms.id)}
                        className="w-full flex items-center justify-between px-3 py-1.5 rounded-lg bg-[#121215] hover:bg-[#17171a] text-left text-[12px]"
                      >
                        <span className="flex items-center gap-2 text-white">
                          <CheckCircle2
                            className={`w-3.5 h-3.5 ${
                              ms.status === "completed" ? "text-emerald-400" : "text-[#5C5F66]"
                            }`}
                          />
                          <span className={ms.status === "completed" ? "line-through text-[#929292]" : ""}>
                            {ms.title}
                          </span>
                        </span>
                        <span className="font-mono text-[10.5px] text-[#929292]">{ms.dueDate}</span>
                      </button>
                    ))}
                    <div className="flex gap-2">
                      <input
                        value={milestoneTitle[p.id] || ""}
                        onChange={(e) => setMilestoneTitle((prev) => ({ ...prev, [p.id]: e.target.value }))}
                        placeholder="Add milestone..."
                        className="flex-1 bg-[#121215] border border-[#BFC2C7]/15 rounded-lg px-2.5 py-1.5 text-[12px] text-white"
                      />
                      <button
                        type="button"
                        onClick={() => addMilestone(p.id)}
                        className="px-3 py-1.5 rounded-lg bg-[#171717] border border-[#BFC2C7]/20 text-[11.5px] text-white"
                      >
                        Add
                      </button>
                    </div>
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
