"use client";

import React, { useMemo, useState } from "react";
import { Network, Search, UserCheck, Mail, MapPin, Shield } from "lucide-react";
import { PortalShell } from "@/components/shell/portal-shell";
import {
  PageTransition,
  SkeletonBlock,
  SpotlightCard,
  StatusBadge,
} from "@/components/ui/motion-primitives";
import { useWorkspace } from "@/lib/use-workspace";
import { PublicUser } from "@/lib/types";

export default function DirectoryPage() {
  const { data, loading } = useWorkspace();
  const [search, setSearch] = useState("");
  const [deptFilter, setDeptFilter] = useState("all");
  const [viewMode, setViewMode] = useState<"grid" | "org">("grid");
  const [selected, setSelected] = useState<PublicUser | null>(null);

  const filtered = useMemo(() => {
    if (!data) return [];
    const q = search.toLowerCase();
    return data.employees.filter((e) => {
      if (deptFilter !== "all" && e.departmentId !== deptFilter) return false;
      if (!q) return true;
      return (
        e.fullName.toLowerCase().includes(q) ||
        e.email.toLowerCase().includes(q) ||
        (e.designationTitle || "").toLowerCase().includes(q) ||
        e.skills.some((s) => s.toLowerCase().includes(q))
      );
    });
  }, [data, search, deptFilter]);

  const orgRoots = useMemo(() => {
    if (!data) return [];
    return data.employees.filter((e) => !e.reportingManagerId);
  }, [data]);

  function renderOrgNode(emp: PublicUser, depth = 0): React.ReactNode {
    const reports = (data?.employees || []).filter((e) => e.reportingManagerId === emp.id);
    return (
      <div key={emp.id} className={depth > 0 ? "ml-6 pl-4 border-l border-[#BFC2C7]/20 mt-3" : "mt-3"}>
        <div
          onClick={() => setSelected(emp)}
          className="cursor-pointer rounded-xl bg-[#121215] border border-[#BFC2C7]/15 hover:border-[#BFC2C7]/45 p-3.5 inline-flex items-center gap-3 min-w-[260px]"
        >
          <div className="w-9 h-9 rounded-full bg-[#1D1D1F] border border-[#BFC2C7]/25 flex items-center justify-center font-mono text-[12px] text-white">
            {emp.fullName.split(" ").map((w) => w[0]).join("").slice(0, 2)}
          </div>
          <div>
            <div className="text-[13px] font-semibold text-white">{emp.fullName}</div>
            <div className="text-[11px] text-[#929292]">
              {emp.designationTitle} · {emp.departmentName}
            </div>
          </div>
        </div>
        {reports.map((r) => renderOrgNode(r, depth + 1))}
      </div>
    );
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
                ORGANISATION STRUCTURE & PROFILES
              </div>
              <h1 className="font-display text-2xl font-bold text-white mt-0.5">
                Employee Directory & Interactive Org Chart
              </h1>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                className={`px-3 py-1.5 rounded-lg text-[12px] border ${
                  viewMode === "grid"
                    ? "bg-white text-[#090909] border-white font-medium"
                    : "bg-[#171717] text-[#BFC2C7] border-[#BFC2C7]/15"
                }`}
              >
                Directory Grid
              </button>
              <button
                type="button"
                onClick={() => setViewMode("org")}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] border ${
                  viewMode === "org"
                    ? "bg-white text-[#090909] border-white font-medium"
                    : "bg-[#171717] text-[#BFC2C7] border-[#BFC2C7]/15"
                }`}
              >
                <Network className="w-3.5 h-3.5" /> Org Chart
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-4 h-4 text-[#929292] absolute left-3 top-2.5" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by name, designation, email, or skill..."
                className="w-full bg-[#121215] border border-[#BFC2C7]/15 rounded-xl pl-9 pr-3 py-2 text-[13px] text-white"
              />
            </div>
            <select
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
              className="bg-[#121215] border border-[#BFC2C7]/15 rounded-xl px-3 py-2 text-[13px] text-white"
            >
              <option value="all">All Departments</option>
              {data.departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>

          {viewMode === "org" ? (
            <SpotlightCard className="p-6 overflow-x-auto">
              <div className="text-[11px] font-mono uppercase text-[#929292] mb-2">
                Reporting Hierarchy (Click any node to inspect profile)
              </div>
              {orgRoots.map((r) => renderOrgNode(r))}
            </SpotlightCard>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filtered.map((emp) => (
                <SpotlightCard
                  key={emp.id}
                  onClick={() => setSelected(emp)}
                  className="p-5 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-[#1D1D1F] border border-[#BFC2C7]/25 flex items-center justify-center font-mono text-[12px] text-white">
                        {emp.fullName.split(" ").map((w) => w[0]).join("").slice(0, 2)}
                      </div>
                      <div>
                        <div className="font-display font-semibold text-white text-[14.5px]">
                          {emp.fullName}
                        </div>
                        <div className="text-[11.5px] text-[#BFC2C7]">
                          {emp.designationTitle || "Employee"}
                        </div>
                      </div>
                    </div>
                    <StatusBadge
                      label={emp.accountStatus}
                      tone={emp.accountStatus === "active" ? "success" : "crimson"}
                    />
                  </div>
                  <div className="text-[12px] text-[#929292] space-y-1">
                    <div className="flex items-center gap-1.5">
                      <Mail className="w-3.5 h-3.5" /> {emp.email}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5" /> {emp.workLocation} · {emp.departmentName}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Shield className="w-3.5 h-3.5 text-[#D7193F]" /> Access Roles:{" "}
                      <span className="text-white">{emp.roleNames.join(", ") || "None"}</span>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {emp.skills.slice(0, 4).map((s) => (
                      <span
                        key={s}
                        className="px-2 py-0.5 rounded bg-[#171717] border border-[#BFC2C7]/12 text-[10.5px] text-[#BFC2C7]"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                </SpotlightCard>
              ))}
            </div>
          )}

          {selected && (
            <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setSelected(null)}>
              <div className="w-full max-w-lg netra-glass rounded-2xl p-6 space-y-4" onClick={(e) => e.stopPropagation()}>
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-mono text-[11px] text-[#929292]">{selected.employeeCode}</div>
                    <h2 className="font-display text-xl font-bold text-white">{selected.fullName}</h2>
                    <p className="text-[13px] text-[#BFC2C7]">
                      {selected.designationTitle} · {selected.departmentName}
                    </p>
                  </div>
                  <button type="button" onClick={() => setSelected(null)} className="text-[#929292] hover:text-white text-sm">
                    Close
                  </button>
                </div>
                <p className="text-[13px] text-[#929292]">{selected.bio || "NETRA-AI team member."}</p>
                <div className="grid grid-cols-2 gap-3 text-[12px] bg-[#121215] p-3.5 rounded-xl border border-[#BFC2C7]/12">
                  <div><span className="text-[#929292]">Joining Date:</span> <span className="text-white font-mono">{selected.joiningDate}</span></div>
                  <div><span className="text-[#929292]">Type:</span> <span className="text-white">{selected.employmentType}</span></div>
                  <div><span className="text-[#929292]">MFA:</span> <span className="text-white">{selected.mfaEnabled ? "Enabled" : "Not set"}</span></div>
                  <div><span className="text-[#929292]">Roles:</span> <span className="text-white">{selected.roleNames.join(", ")}</span></div>
                </div>
                <div className="flex items-center gap-2 text-[12px] text-[#BFC2C7]">
                  <UserCheck className="w-4 h-4 text-emerald-400" />
                  <span>
                    Assigned Tasks: {data.tasks.filter((t) => t.assigneeIds.includes(selected.id)).length} · Projects:{" "}
                    {data.projects.filter((p) => p.memberIds.includes(selected.id)).length}
                  </span>
                </div>
              </div>
            </div>
          )}
        </PageTransition>
      )}
    </PortalShell>
  );
}
