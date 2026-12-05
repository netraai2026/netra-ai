"use client";

import React, { useState } from "react";
import { UserPlus, ShieldOff, RefreshCw, ArrowRightLeft } from "lucide-react";
import { PortalShell } from "@/components/shell/portal-shell";
import { PageTransition, SkeletonBlock, SpotlightCard, StatusBadge } from "@/components/ui/motion-primitives";
import { useWorkspace } from "@/lib/use-workspace";
import { useNetraApp } from "@/components/providers/app-providers";

export default function AdminEmployeesPage() {
  const { data, loading, reload } = useWorkspace();
  const { notify } = useNetraApp();

  const [invEmail, setInvEmail] = useState("");
  const [invName, setInvName] = useState("");
  const [invDept, setInvDept] = useState("");
  const [invDesig, setInvDesig] = useState("des-swe");
  const [invRole, setInvRole] = useState("role-employee");
  const [generatedLink, setGeneratedLink] = useState<string | null>(null);

  async function sendInvite(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/employees", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "invitation",
        email: invEmail,
        fullName: invName,
        departmentId: invDept || null,
        designationId: invDesig || null,
        roleId: invRole || "role-employee",
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      notify(json.error || "Forbidden or invalid invite.", "error");
      return;
    }
    setGeneratedLink(json.inviteLink);
    setInvEmail("");
    setInvName("");
    notify("Employee invitation issued.", "success");
    await reload();
  }

  async function lifecycleAction(
    employeeId: string,
    action: "suspend" | "reactivate" | "offboard" | "revoke_access" | "transfer",
    departmentId?: string
  ) {
    const res = await fetch("/api/employees", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ employeeId, action, departmentId }),
    });
    const json = await res.json();
    if (!res.ok) {
      notify(json.error || "Action blocked.", "error");
      return;
    }
    notify(`Lifecycle action '${action}' applied.`, "success");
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
              PEOPLE GOVERNANCE
            </div>
            <h1 className="font-display text-2xl font-bold text-white mt-0.5">
              Employee Onboarding & Lifecycle Management
            </h1>
          </div>

          <SpotlightCard className="p-5 space-y-3">
            <h2 className="font-display font-semibold text-white flex items-center gap-2">
              <UserPlus className="w-4 h-4 text-[#D7193F]" /> Invite New Employee
            </h2>
            <form onSubmit={sendInvite} className="grid grid-cols-1 md:grid-cols-5 gap-3">
              <input required value={invName} onChange={(e) => setInvName(e.target.value)} placeholder="Full Name" className="bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-[13px] text-white" />
              <input required type="email" value={invEmail} onChange={(e) => setInvEmail(e.target.value)} placeholder="Work Email" className="bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-[13px] text-white" />
              <select value={invDept} onChange={(e) => setInvDept(e.target.value)} className="bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-[12.5px] text-white">
                <option value="">Department</option>
                {data.departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
              <select value={invDesig} onChange={(e) => setInvDesig(e.target.value)} className="bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-[12.5px] text-white">
                {data.designations.map((d) => <option key={d.id} value={d.id}>{d.title}</option>)}
              </select>
              <div className="flex gap-2">
                <select value={invRole} onChange={(e) => setInvRole(e.target.value)} className="flex-1 bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-2 py-2 text-[12px] text-white">
                  {data.roles.filter((r) => !r.isSuperAdmin).map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
                </select>
                <button type="submit" className="px-3.5 py-2 rounded-xl bg-[#D7193F] text-white font-semibold text-[12px]">
                  Invite
                </button>
              </div>
            </form>
            {generatedLink && (
              <div className="rounded-xl bg-[#121215] border border-emerald-500/35 p-3 text-[12px] font-mono text-emerald-300">
                Invitation URL (share securely with employee): <span className="text-white select-all">{generatedLink}</span>
              </div>
            )}
          </SpotlightCard>

          <SpotlightCard className="p-5 space-y-3">
            <h2 className="font-display font-semibold text-white">Active & Managed Accounts</h2>
            <div className="space-y-2.5">
              {data.employees.map((emp) => (
                <div key={emp.id} className="rounded-xl bg-[#121215] border border-[#BFC2C7]/12 p-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[11px] text-[#929292]">{emp.employeeCode}</span>
                      <span className="font-semibold text-white">{emp.fullName}</span>
                      <StatusBadge label={emp.accountStatus} tone={emp.accountStatus === "active" ? "success" : "crimson"} />
                    </div>
                    <div className="text-[12px] text-[#929292] mt-0.5">
                      {emp.email} · {emp.designationTitle} · {emp.departmentName || "Unassigned"} · Roles: <span className="text-[#BFC2C7]">{emp.roleNames.join(", ") || "Revoked"}</span>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={emp.departmentId || ""}
                      onChange={(e) => lifecycleAction(emp.id, "transfer", e.target.value)}
                      className="bg-[#171717] border border-[#BFC2C7]/20 rounded-lg px-2 py-1 text-[11.5px] text-white"
                      title="Transfer department"
                    >
                      <option value="">Transfer Dept...</option>
                      {data.departments.map((d) => <option key={d.id} value={d.id}>{d.code}</option>)}
                    </select>
                    {emp.accountStatus === "active" ? (
                      <button type="button" onClick={() => lifecycleAction(emp.id, "suspend")} className="px-2.5 py-1 rounded-lg bg-amber-600/20 border border-amber-500/40 text-amber-300 text-[11.5px]">
                        Suspend
                      </button>
                    ) : (
                      <button type="button" onClick={() => lifecycleAction(emp.id, "reactivate")} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600/20 border border-emerald-500/40 text-emerald-300 text-[11.5px]">
                        <RefreshCw className="w-3 h-3" /> Reactivate
                      </button>
                    )}
                    <button type="button" onClick={() => lifecycleAction(emp.id, "revoke_access")} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#171717] border border-[#BFC2C7]/20 text-[#BFC2C7] text-[11.5px]">
                      <ArrowRightLeft className="w-3 h-3" /> Revoke Roles
                    </button>
                    <button type="button" onClick={() => lifecycleAction(emp.id, "offboard")} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#260D14] border border-[#D7193F]/45 text-[#FF8A9E] text-[11.5px]">
                      <ShieldOff className="w-3 h-3" /> Offboard
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </SpotlightCard>
        </PageTransition>
      )}
    </PortalShell>
  );
}
