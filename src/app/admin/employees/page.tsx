"use client";

import React, { useState } from "react";
import { UserPlus, ShieldOff, RefreshCw, ArrowRightLeft, Trash2, Edit3, AlertTriangle } from "lucide-react";
import { PortalShell } from "@/components/shell/portal-shell";
import { PageTransition, SkeletonBlock, SpotlightCard, StatusBadge } from "@/components/ui/motion-primitives";
import { useWorkspace } from "@/lib/use-workspace";
import { useNetraApp } from "@/components/providers/app-providers";
import { PublicUser } from "@/lib/types";

export default function AdminEmployeesPage() {
  const { data, loading, reload } = useWorkspace();
  const { notify, refreshSession } = useNetraApp();

  const [addMode, setAddMode] = useState<"direct" | "invite">("direct");

  // Direct add or Invite form
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [dept, setDept] = useState("");
  const [desig, setDesig] = useState("des-swe");
  const [role, setRole] = useState("role-employee");
  const [generatedLink, setGeneratedLink] = useState<string | null>(null);

  // Edit modal
  const [editingEmp, setEditingEmp] = useState<PublicUser | null>(null);
  const [editName, setEditName] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [editLocation, setEditLocation] = useState("");
  const [editDept, setEditDept] = useState("");
  const [editDesig, setEditDesig] = useState("");

  async function submitMember(e: React.FormEvent) {
    e.preventDefault();
    if (addMode === "direct") {
      const res = await fetch("/api/employees", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "employee",
          fullName: name,
          email,
          password,
          departmentId: dept || null,
          designationId: desig || null,
          roleIds: [role || "role-employee"],
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        notify(json.error || "Unable to add member.", "error");
        return;
      }
      setName("");
      setEmail("");
      setPassword("");
      notify("Member account created and active!", "success");
      await reload();
      return;
    }

    const res = await fetch("/api/employees", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "invitation",
        email,
        fullName: name,
        departmentId: dept || null,
        designationId: desig || null,
        roleId: role || "role-employee",
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      notify(json.error || "Forbidden or invalid invite.", "error");
      return;
    }
    setGeneratedLink(json.inviteLink);
    setEmail("");
    setName("");
    notify("Employee invitation issued.", "success");
    await reload();
  }

  function openEdit(emp: PublicUser) {
    setEditingEmp(emp);
    setEditName(emp.fullName);
    setEditEmail(emp.email);
    setEditLocation(emp.workLocation || "");
    setEditDept(emp.departmentId || "");
    setEditDesig(emp.designationId || "");
  }

  async function saveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingEmp) return;
    const res = await fetch("/api/employees", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        employeeId: editingEmp.id,
        action: "update",
        fullName: editName,
        email: editEmail,
        workLocation: editLocation,
        departmentId: editDept || null,
        designationId: editDesig || null,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      notify(json.error || "Update failed.", "error");
      return;
    }
    setEditingEmp(null);
    notify("Member updated.", "success");
    await reload();
    await refreshSession();
  }

  async function deleteEmployee(emp: PublicUser) {
    if (!window.confirm(`Permanently delete ${emp.fullName} (${emp.email})?`)) return;
    const res = await fetch(`/api/employees?id=${encodeURIComponent(emp.id)}`, {
      method: "DELETE",
    });
    const json = await res.json();
    if (!res.ok) {
      notify(json.error || "Delete blocked.", "error");
      return;
    }
    notify(`${emp.fullName} deleted.`, "success");
    await reload();
  }

  async function clearDemoData() {
    if (
      !window.confirm(
        "Remove all demo employees (Alex, Priya, Marcus, Elena) and sample demo records while keeping your real accounts, roles, and departments?"
      )
    ) {
      return;
    }
    const res = await fetch("/api/studio", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "clear_demo_data" }),
    });
    const json = await res.json();
    if (!res.ok) {
      notify(json.error || "Unable to clear demo data.", "error");
      return;
    }
    notify("All demo people and sample records removed!", "success");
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
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-[10px] font-mono tracking-[0.18em] uppercase text-[#FF7A93]">
                PEOPLE GOVERNANCE
              </div>
              <h1 className="font-display text-2xl font-bold text-white mt-0.5">
                Add, Edit, Invite & Remove Members
              </h1>
            </div>
            <button
              type="button"
              onClick={clearDemoData}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#260D14] border border-[#D7193F]/45 text-[#FF8A9E] hover:bg-[#36111B] text-[12px] font-medium"
            >
              <AlertTriangle className="w-4 h-4" /> Clear All Demo People & Sample Data
            </button>
          </div>

          <SpotlightCard className="p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display font-semibold text-white flex items-center gap-2">
                <UserPlus className="w-4 h-4 text-[#D7193F]" /> Add Team Member
              </h2>
              <div className="flex rounded-xl bg-[#121215] p-1 border border-[#BFC2C7]/15 text-[12px]">
                <button
                  type="button"
                  onClick={() => setAddMode("direct")}
                  className={`px-3 py-1 rounded-lg ${addMode === "direct" ? "bg-white text-[#090909] font-semibold" : "text-[#929292]"}`}
                >
                  Create Account Directly
                </button>
                <button
                  type="button"
                  onClick={() => setAddMode("invite")}
                  className={`px-3 py-1 rounded-lg ${addMode === "invite" ? "bg-white text-[#090909] font-semibold" : "text-[#929292]"}`}
                >
                  Generate Invite Link
                </button>
              </div>
            </div>

            <form onSubmit={submitMember} className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Full Name" className="bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-[13px] text-white" />
              <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Work Email" className="bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-[13px] text-white" />
              {addMode === "direct" ? (
                <input required minLength={10} type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Initial Password (min 10 chars)" className="bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-[13px] text-white" />
              ) : (
                <div className="flex items-center text-[12px] text-[#929292] px-2">Employee will set their own password via link.</div>
              )}
              <select value={dept} onChange={(e) => setDept(e.target.value)} className="bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-[12.5px] text-white">
                <option value="">Select Department</option>
                {data.departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
              <select value={desig} onChange={(e) => setDesig(e.target.value)} className="bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-[12.5px] text-white">
                {data.designations.map((d) => <option key={d.id} value={d.id}>{d.title}</option>)}
              </select>
              <div className="flex gap-2">
                <select value={role} onChange={(e) => setRole(e.target.value)} className="flex-1 bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-2.5 py-2 text-[12px] text-white">
                  {data.roles.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
                </select>
                <button type="submit" className="px-4 py-2 rounded-xl bg-[#D7193F] text-white font-semibold text-[12.5px]">
                  {addMode === "direct" ? "Add Member" : "Create Invite"}
                </button>
              </div>
            </form>

            {generatedLink && (
              <div className="rounded-xl bg-[#121215] border border-emerald-500/35 p-3 text-[12px] font-mono text-emerald-300">
                Invitation URL (share with employee): <span className="text-white select-all">{generatedLink}</span>
              </div>
            )}
          </SpotlightCard>

          <SpotlightCard className="p-5 space-y-3">
            <h2 className="font-display font-semibold text-white">Members ({data.employees.length})</h2>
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
                    <button type="button" onClick={() => openEdit(emp)} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#171717] border border-[#BFC2C7]/25 text-white text-[11.5px]">
                      <Edit3 className="w-3 h-3" /> Edit
                    </button>
                    <select
                      value={emp.departmentId || ""}
                      onChange={(e) => lifecycleAction(emp.id, "transfer", e.target.value)}
                      className="bg-[#171717] border border-[#BFC2C7]/20 rounded-lg px-2 py-1 text-[11.5px] text-white"
                      title="Transfer department"
                    >
                      <option value="">Dept...</option>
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
                      <ArrowRightLeft className="w-3 h-3" /> Revoke
                    </button>
                    <button type="button" onClick={() => lifecycleAction(emp.id, "offboard")} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#171717] border border-[#BFC2C7]/20 text-[#929292] text-[11.5px]">
                      <ShieldOff className="w-3 h-3" /> Offboard
                    </button>
                    {emp.id !== data.user.id && (
                      <button type="button" onClick={() => deleteEmployee(emp)} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#260D14] border border-[#D7193F]/45 text-[#FF8A9E] text-[11.5px]">
                        <Trash2 className="w-3 h-3" /> Delete
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </SpotlightCard>

          {editingEmp && (
            <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setEditingEmp(null)}>
              <form onSubmit={saveEdit} onClick={(e) => e.stopPropagation()} className="w-full max-w-md netra-glass rounded-2xl p-6 space-y-3">
                <h3 className="font-display text-lg font-bold text-white">Edit Member: {editingEmp.fullName}</h3>
                <input required value={editName} onChange={(e) => setEditName(e.target.value)} placeholder="Full Name" className="w-full bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-[13px] text-white" />
                <input required type="email" value={editEmail} onChange={(e) => setEditEmail(e.target.value)} placeholder="Email" className="w-full bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-[13px] text-white" />
                <input value={editLocation} onChange={(e) => setEditLocation(e.target.value)} placeholder="Location" className="w-full bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-[13px] text-white" />
                <select value={editDept} onChange={(e) => setEditDept(e.target.value)} className="w-full bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-[13px] text-white">
                  <option value="">No Department</option>
                  {data.departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
                <select value={editDesig} onChange={(e) => setEditDesig(e.target.value)} className="w-full bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-[13px] text-white">
                  {data.designations.map((d) => <option key={d.id} value={d.id}>{d.title}</option>)}
                </select>
                <div className="flex justify-end gap-2 pt-2">
                  <button type="button" onClick={() => setEditingEmp(null)} className="px-3 py-1.5 rounded-lg bg-[#171717] text-[#BFC2C7] text-[12px]">Cancel</button>
                  <button type="submit" className="px-4 py-1.5 rounded-lg bg-white text-[#090909] font-semibold text-[12.5px]">Save Changes</button>
                </div>
              </form>
            </div>
          )}
        </PageTransition>
      )}
    </PortalShell>
  );
}
