"use client";

import React, { useState } from "react";
import { CheckCircle2, FileCheck2 } from "lucide-react";
import { PortalShell } from "@/components/shell/portal-shell";
import { PageTransition, SkeletonBlock, SpotlightCard, StatusBadge } from "@/components/ui/motion-primitives";
import { useWorkspace } from "@/lib/use-workspace";
import { useNetraApp } from "@/components/providers/app-providers";

export default function AdminApprovalsPage() {
  const { data, loading, reload } = useWorkspace();
  const { notify } = useNetraApp();
  const [comments, setComments] = useState<Record<string, string>>({});

  async function decide(id: string, action: "approved" | "rejected" | "revision_required") {
    const res = await fetch("/api/approvals", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, action, comment: comments[id] || "" }),
    });
    const json = await res.json();
    if (!res.ok) {
      notify(json.error || "Approval action forbidden.", "error");
      return;
    }
    notify(`Request marked ${action.replace("_", " ")}.`, "success");
    await reload();
  }

  return (
    <PortalShell requireAdmin>
      {loading || !data ? (
        <SkeletonBlock className="h-96" />
      ) : (
        <PageTransition className="space-y-5">
          <div>
            <div className="text-[10px] font-mono tracking-[0.18em] uppercase text-[#FF7A93]">
              WORKFLOW ENGINE
            </div>
            <h1 className="font-display text-2xl font-bold text-white mt-0.5">
              Enterprise Approvals & History
            </h1>
          </div>

          <div className="space-y-3">
            {data.approvals.map((apr) => (
              <SpotlightCard key={apr.id} className="p-5 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <FileCheck2 className="w-4 h-4 text-[#D7193F]" />
                      <span className="font-mono text-[11px] uppercase text-[#929292]">
                        {apr.module} · {apr.entityType} · Step {apr.currentStep}/{apr.totalSteps}
                      </span>
                      <StatusBadge
                        label={apr.status.replace("_", " ")}
                        tone={apr.status === "approved" ? "success" : apr.status === "rejected" ? "crimson" : "warning"}
                      />
                    </div>
                    <h2 className="font-display text-lg font-semibold text-white mt-1">{apr.title}</h2>
                    <p className="text-[12.5px] text-[#929292]">{apr.description}</p>
                  </div>
                </div>

                <div className="space-y-1 text-[11.5px] bg-[#121215] p-3 rounded-xl border border-[#BFC2C7]/10">
                  {apr.history.map((h, i) => (
                    <div key={i} className="font-mono text-[#BFC2C7]">
                      [{new Date(h.at).toLocaleString()}] Step {h.step}: {h.action.toUpperCase()} {h.comment ? `— ${h.comment}` : ""}
                    </div>
                  ))}
                </div>

                {(apr.status === "pending" || apr.status === "in_review") && (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <input
                      value={comments[apr.id] || ""}
                      onChange={(e) => setComments((prev) => ({ ...prev, [apr.id]: e.target.value }))}
                      placeholder="Decision comment / reason..."
                      className="flex-1 min-w-[200px] bg-[#121215] border border-[#BFC2C7]/15 rounded-lg px-3 py-1.5 text-[12px] text-white"
                    />
                    <button type="button" onClick={() => decide(apr.id, "approved")} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600/25 border border-emerald-500/40 text-emerald-300 text-[12px]">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                    </button>
                    <button type="button" onClick={() => decide(apr.id, "revision_required")} className="px-3 py-1.5 rounded-lg bg-amber-600/20 border border-amber-500/40 text-amber-300 text-[12px]">
                      Revision
                    </button>
                    <button type="button" onClick={() => decide(apr.id, "rejected")} className="px-3 py-1.5 rounded-lg bg-[#260D14] border border-[#D7193F]/45 text-[#FF8A9E] text-[12px]">
                      Reject
                    </button>
                  </div>
                )}
              </SpotlightCard>
            ))}
          </div>
        </PageTransition>
      )}
    </PortalShell>
  );
}
