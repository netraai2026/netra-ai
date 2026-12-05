"use client";

import React from "react";
import { Award, Briefcase, Mail, MapPin, Shield, User } from "lucide-react";
import { PortalShell } from "@/components/shell/portal-shell";
import {
  PageTransition,
  SkeletonBlock,
  SpotlightCard,
  StatusBadge,
} from "@/components/ui/motion-primitives";
import { useWorkspace } from "@/lib/use-workspace";

export default function ProfilePage() {
  const { data, loading } = useWorkspace();

  return (
    <PortalShell>
      {loading || !data ? (
        <SkeletonBlock className="h-72" />
      ) : (
        <PageTransition className="space-y-5">
          <SpotlightCard className="p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-[#1D1D1F] border border-[#BFC2C7]/25 flex items-center justify-center font-display text-2xl font-bold text-white">
                {data.user.fullName.split(" ").map((w) => w[0]).join("").slice(0, 2)}
              </div>
              <div>
                <div className="font-mono text-[11px] text-[#929292]">{data.user.employeeCode}</div>
                <h1 className="font-display text-2xl font-bold text-white">{data.user.fullName}</h1>
                <p className="text-[13px] text-[#BFC2C7]">
                  {data.user.designationTitle} · {data.user.departmentName}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <StatusBadge label={data.user.accountStatus} tone="success" />
              <StatusBadge
                label={data.user.mfaEnabled ? "MFA Enabled" : "MFA Optional"}
                tone={data.user.mfaEnabled ? "titanium" : "warning"}
              />
            </div>
          </SpotlightCard>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <SpotlightCard className="p-5 space-y-3">
              <h2 className="font-display font-semibold text-white flex items-center gap-2">
                <User className="w-4 h-4 text-[#BFC2C7]" /> Employment & Identity
              </h2>
              <div className="space-y-2 text-[13px] text-[#BFC2C7]">
                <div className="flex items-center gap-2"><Mail className="w-4 h-4 text-[#929292]" /> {data.user.email}</div>
                <div className="flex items-center gap-2"><MapPin className="w-4 h-4 text-[#929292]" /> {data.user.workLocation}</div>
                <div className="flex items-center gap-2"><Briefcase className="w-4 h-4 text-[#929292]" /> Joined {data.user.joiningDate}</div>
                <div className="flex items-center gap-2"><Shield className="w-4 h-4 text-[#D7193F]" /> Technical Roles: {data.user.roleNames.join(", ")}</div>
              </div>
              <div className="pt-2">
                <div className="text-[11px] font-mono uppercase text-[#929292] mb-1.5">Skills</div>
                <div className="flex flex-wrap gap-1.5">
                  {data.user.skills.map((s) => (
                    <span key={s} className="px-2.5 py-0.5 rounded bg-[#121215] border border-[#BFC2C7]/15 text-[11.5px] text-white">
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            </SpotlightCard>

            <SpotlightCard className="p-5 space-y-3">
              <h2 className="font-display font-semibold text-white flex items-center gap-2">
                <Award className="w-4 h-4 text-[#D7193F]" /> Achievements & Assigned Scope
              </h2>
              <div className="text-[13px] text-[#BFC2C7] space-y-2">
                <div>Assigned Projects: <span className="text-white font-mono">{data.projects.filter((p) => p.memberIds.includes(data.user.id)).length}</span></div>
                <div>Assigned Tasks: <span className="text-white font-mono">{data.tasks.filter((t) => t.assigneeIds.includes(data.user.id)).length}</span></div>
                <div>Work Submissions: <span className="text-white font-mono">{data.submissions.filter((s) => s.employeeId === data.user.id).length}</span></div>
              </div>
            </SpotlightCard>
          </div>
        </PageTransition>
      )}
    </PortalShell>
  );
}
