"use client";

import React, { useState } from "react";
import { KeyRound, Plus, Trash2, ShieldCheck } from "lucide-react";
import { PortalShell } from "@/components/shell/portal-shell";
import { PageTransition, SkeletonBlock, SpotlightCard, StatusBadge } from "@/components/ui/motion-primitives";
import { useWorkspace } from "@/lib/use-workspace";
import { useNetraApp } from "@/components/providers/app-providers";
import { ALL_ACTIONS, ALL_MODULES } from "@/lib/server/seed";
import { PermissionAction, PortalModule } from "@/lib/types";

export default function AdminRolesPage() {
  const { data, loading, reload } = useWorkspace();
  const { notify, refreshSession } = useNetraApp();

  const [roleName, setRoleName] = useState("");
  const [roleSlug, setRoleSlug] = useState("");
  const [selectedRoleId, setSelectedRoleId] = useState("role-employee");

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
    setSelectedRoleId(json.role.id);
    notify("Custom role created.", "success");
    await reload();
  }

  async function deleteRole(roleId: string, name: string) {
    if (!window.confirm(`Delete custom role "${name}"?`)) return;
    const res = await fetch(`/api/roles?id=${encodeURIComponent(roleId)}`, { method: "DELETE" });
    const json = await res.json();
    if (!res.ok) {
      notify(json.error || "Cannot delete role.", "error");
      return;
    }
    if (selectedRoleId === roleId) setSelectedRoleId("role-employee");
    notify("Role deleted.", "success");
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
    await refreshSession();
  }

  async function togglePermission(mod: PortalModule, act: PermissionAction) {
    if (!data) return;
    const role = data.roles.find((r) => r.id === selectedRoleId);
    if (!role) return;
    const exists = role.permissions.some((p) => p.module === mod && p.action === act);
    const nextPerms = exists
      ? role.permissions.filter((p) => !(p.module === mod && p.action === act))
      : [...role.permissions, { module: mod, action: act }];

    const res = await fetch("/api/roles", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "role_permissions",
        roleId: role.id,
        permissions: nextPerms,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      notify(json.error || "Permission update blocked.", "error");
      return;
    }
    notify(`Updated ${role.name} permissions.`, "success");
    await reload();
    await refreshSession();
  }

  const activeRole = data?.roles.find((r) => r.id === selectedRoleId);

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
              Roles, Permissions & Member Access
            </h1>
          </div>

          <SpotlightCard className="p-5 space-y-3">
            <h2 className="font-display font-semibold text-white flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-[#D7193F]" /> Create or Remove Custom Roles
            </h2>
            <form onSubmit={createRole} className="flex flex-wrap gap-2">
              <input required value={roleName} onChange={(e) => setRoleName(e.target.value)} placeholder="Role Display Name" className="flex-1 min-w-[180px] bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-[13px] text-white" />
              <input required value={roleSlug} onChange={(e) => setRoleSlug(e.target.value)} placeholder="role_slug (lowercase_underscore)" className="flex-1 min-w-[180px] bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-[13px] font-mono text-white" />
              <button type="submit" className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-white text-[#090909] font-semibold text-[12.5px]">
                <Plus className="w-3.5 h-3.5" /> Create Role
              </button>
            </form>
            <div className="flex flex-wrap gap-2 pt-1">
              {data.roles.map((r) => (
                <div key={r.id} className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#121215] border border-[#BFC2C7]/15 text-[12px]">
                  <span className="text-white font-medium">{r.name}</span>
                  <span className="font-mono text-[10px] text-[#929292]">{r.slug}</span>
                  {!r.isSystem && !r.isSuperAdmin && (
                    <button type="button" onClick={() => deleteRole(r.id, r.name)} className="text-[#FF8A9E] hover:text-[#D7193F]">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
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

          {/* Inline Role Permission Matrix */}
          <SpotlightCard className="p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display font-semibold text-white flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#D7193F]" /> Edit Role Permissions Matrix
                </h2>
                <p className="text-[12px] text-[#929292]">
                  Select a role and check/uncheck what modules and actions it can perform.
                </p>
              </div>
              <select
                value={selectedRoleId}
                onChange={(e) => setSelectedRoleId(e.target.value)}
                className="bg-[#121215] border border-[#BFC2C7]/25 rounded-xl px-3 py-2 text-[13px] text-white"
              >
                {data.roles.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name} ({r.slug})
                  </option>
                ))}
              </select>
            </div>

            <div className="overflow-x-auto max-h-96">
              <table className="w-full text-left text-[11.5px]">
                <thead className="bg-[#111114] text-[#929292] font-mono uppercase sticky top-0">
                  <tr>
                    <th className="px-3 py-2">Module</th>
                    {ALL_ACTIONS.map((a) => (
                      <th key={a} className="px-2 py-2 text-center">{a}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#BFC2C7]/10">
                  {ALL_MODULES.map((m) => (
                    <tr key={m} className="hover:bg-[#171717]">
                      <td className="px-3 py-2 font-mono text-white">{m}</td>
                      {ALL_ACTIONS.map((a) => {
                        const checked = Boolean(
                          activeRole?.permissions.some((p) => p.module === m && p.action === a)
                        );
                        return (
                          <td key={a} className="px-2 py-2 text-center">
                            <input
                              type="checkbox"
                              checked={checked}
                              disabled={activeRole?.isSuperAdmin}
                              onChange={() => togglePermission(m, a)}
                            />
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </SpotlightCard>
        </PageTransition>
      )}
    </PortalShell>
  );
}
