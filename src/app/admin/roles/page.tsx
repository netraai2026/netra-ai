"use client";

import React, { useState } from "react";
import { KeyRound, Plus } from "lucide-react";
import { PortalShell } from "@/components/shell/portal-shell";
import { PageTransition, SkeletonBlock, SpotlightCard, StatusBadge } from "@/components/ui/motion-primitives";
import { useWorkspace } from "@/lib/use-workspace";
import { useNetraApp } from "@/components/providers/app-providers";

export default function AdminRolesPage() {
  const { data, loading, reload } = useWorkspace();
  const { notify } = useNetraApp();

  const [roleName, setRoleName] = useState("");
  const [roleSlug, setRoleSlug] = useState("");

  async function createRole(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/roles", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "create_role", name: roleName, slug: roleSlug }),
    });
    const json = await res.json();
    if (!res.ok) {
      notify(json.error || "Unable to create role.", "error");
      return;
    }
    setRoleName("");
    setRoleSlug("");
    notify("Custom role created.", "success");
    await reload();
  }

  async function toggleUserRole(employeeId: string, roleId: string, currentRoleIds: string[]) {
    const next = currentRoleIds.includes(roleId)
      ? currentRoleIds.filter((r) => r !== roleId)
      : [...currentRoleIds, roleId];
    const res = await fetch("/api/roles", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "user_roles", employeeId, roleIds: next }),
    });
    const json = await res.json();
    if (!res.ok) {
      notify(json.error || "Role update blocked.", "error");
      return;
    }
    notify("User access roles updated.", "success");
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
              RBAC GOVERNANCE
            </div>
            <h1 className="font-display text-2xl font-bold text-white mt-0.5">
              Technical Roles & User Access Assignments
            </h1>
          </div>

          <SpotlightCard className="p-5 space-y-3">
            <h2 className="font-display font-semibold text-white flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-[#D7193F]" /> Create Custom Role
            </h2>
            <form onSubmit={createRole} className="flex flex-wrap gap-2">
              <input required value={roleName} onChange={(e) => setRoleName(e.target.value)} placeholder="Role Display Name" className="flex-1 min-w-[180px] bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-[13px] text-white" />
              <input required value={roleSlug} onChange={(e) => setRoleSlug(e.target.value)} placeholder="role_slug (lowercase_underscore)" className="flex-1 min-w-[180px] bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-[13px] font-mono text-white" />
              <button type="submit" className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-white text-[#090909] font-semibold text-[12.5px]">
                <Plus className="w-3.5 h-3.5" /> Create Role
              </button>
            </form>
          </SpotlightCard>

          <SpotlightCard className="p-5 space-y-3">
            <h2 className="font-display font-semibold text-white">Employee Technical Role Assignments</h2>
            <div className="space-y-3">
              {data.employees.map((emp) => (
                <div key={emp.id} className="rounded-xl bg-[#121215] border border-[#BFC2C7]/12 p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="font-semibold text-white">{emp.fullName}</span>{" "}
                      <span className="text-[12px] text-[#929292]">({emp.designationTitle})</span>
                    </div>
                    {emp.isSuperAdmin && <StatusBadge label="SUPER ADMIN" tone="crimson" />}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {data.roles.map((r) => {
                      const active = emp.roleIds.includes(r.id);
                      return (
                        <button
                          key={r.id}
                          type="button"
                          onClick={() => toggleUserRole(emp.id, r.id, emp.roleIds)}
                          className={`px-2.5 py-1 rounded-lg text-[11.5px] border transition-colors ${
                            active
                              ? r.isSuperAdmin
                                ? "bg-[#D7193F] border-[#D7193F] text-white"
                                : "bg-white text-[#090909] border-white font-medium"
                              : "bg-[#171717] border-[#BFC2C7]/15 text-[#929292] hover:text-white"
                          }`}
                        >
                          {r.name}
                        </button>
                      );
                    })}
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
