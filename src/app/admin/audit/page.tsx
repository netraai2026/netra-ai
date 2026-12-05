"use client";

import React from "react";
import { ScrollText } from "lucide-react";
import { PortalShell } from "@/components/shell/portal-shell";
import { PageTransition, SkeletonBlock, SpotlightCard, StatusBadge } from "@/components/ui/motion-primitives";
import { useWorkspace } from "@/lib/use-workspace";

export default function AdminAuditPage() {
  const { data, loading } = useWorkspace();

  return (
    <PortalShell requireAdmin>
      {loading || !data ? (
        <SkeletonBlock className="h-96" />
      ) : (
        <PageTransition className="space-y-5">
          <div>
            <div className="text-[10px] font-mono tracking-[0.18em] uppercase text-[#FF7A93]">
              IMMUTABLE GOVERNANCE LOG
            </div>
            <h1 className="font-display text-2xl font-bold text-white mt-0.5">
              Security & Administrative Audit Logs
            </h1>
          </div>

          <SpotlightCard className="overflow-x-auto">
            {data.auditLogs.length === 0 ? (
              <div className="p-6 text-[13px] text-[#929292] flex items-center gap-2">
                <ScrollText className="w-4 h-4" /> Audit logs require `audit:view` permission.
              </div>
            ) : (
              <table className="w-full text-left text-[12px]">
                <thead className="bg-[#111114] text-[#929292] font-mono text-[10.5px] uppercase">
                  <tr>
                    <th className="px-4 py-3">Timestamp</th>
                    <th className="px-4 py-3">Actor</th>
                    <th className="px-4 py-3">Module</th>
                    <th className="px-4 py-3">Action</th>
                    <th className="px-4 py-3">Severity</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#BFC2C7]/10">
                  {data.auditLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-[#171717]">
                      <td className="px-4 py-2.5 font-mono text-[#929292] whitespace-nowrap">
                        {new Date(log.createdAt).toLocaleString()}
                      </td>
                      <td className="px-4 py-2.5 text-white">{log.actorEmail}</td>
                      <td className="px-4 py-2.5 font-mono text-[#BFC2C7]">{log.module}</td>
                      <td className="px-4 py-2.5 font-mono text-white">{log.action}</td>
                      <td className="px-4 py-2.5">
                        <StatusBadge
                          label={log.severity}
                          tone={log.severity === "critical" ? "crimson" : log.severity === "warning" ? "warning" : "neutral"}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </SpotlightCard>
        </PageTransition>
      )}
    </PortalShell>
  );
}
