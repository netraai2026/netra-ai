"use client";

import React from "react";
import { Download } from "lucide-react";
import { PortalShell } from "@/components/shell/portal-shell";
import { PageTransition, SkeletonBlock, SpotlightCard } from "@/components/ui/motion-primitives";
import { useWorkspace } from "@/lib/use-workspace";
import { useNetraApp } from "@/components/providers/app-providers";

export default function AdminAnalyticsPage() {
  const { data, loading } = useWorkspace();
  const { notify } = useNetraApp();

  function exportCsv() {
    if (!data) return;
    const canExport =
      data.user.isSuperAdmin ||
      data.user.permissions.some((p) => p.module === "analytics" && p.action === "export");
    if (!canExport) {
      notify("Export forbidden: requires analytics:export permission.", "error");
      return;
    }
    const rows = [
      ["ProjectCode", "Name", "Status", "ProgressPct", "AllocatedBudget"],
      ...data.projects.map((p) => [p.code, p.name, p.status, String(p.progressPct), String(p.allocatedBudget)]),
    ];
    const csv = rows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `netra-analytics-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    notify("CSV report exported.", "success");
  }

  return (
    <PortalShell requireAdmin>
      {loading || !data ? (
        <SkeletonBlock className="h-80" />
      ) : (
        <PageTransition className="space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-[10px] font-mono tracking-[0.18em] uppercase text-[#FF7A93]">
                COMPANY REPORTING
              </div>
              <h1 className="font-display text-2xl font-bold text-white mt-0.5">
                Enterprise Analytics & Exports
              </h1>
            </div>
            <button
              type="button"
              onClick={exportCsv}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white text-[#090909] font-semibold text-[12.5px]"
            >
              <Download className="w-4 h-4" /> Export CSV Report
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <SpotlightCard className="p-5">
              <div className="text-[11px] font-mono text-[#929292]">TASK COMPLETION RATE</div>
              <div className="font-display text-3xl font-bold text-white mt-1">
                {data.tasks.length
                  ? Math.round((data.tasks.filter((t) => t.status === "completed").length / data.tasks.length) * 100)
                  : 0}%
              </div>
            </SpotlightCard>
            <SpotlightCard className="p-5">
              <div className="text-[11px] font-mono text-[#929292]">ACADEMY ENROLMENTS</div>
              <div className="font-display text-3xl font-bold text-white mt-1">
                {data.courses.reduce((s, c) => s + c.enrolments.length, 0)}
              </div>
            </SpotlightCard>
            <SpotlightCard className="p-5">
              <div className="text-[11px] font-mono text-[#929292]">QUEST SUBMISSIONS</div>
              <div className="font-display text-3xl font-bold text-white mt-1">
                {data.challenges.reduce((s, c) => s + c.submissions.length, 0)}
              </div>
            </SpotlightCard>
          </div>
        </PageTransition>
      )}
    </PortalShell>
  );
}
