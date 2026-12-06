"use client";

import React, { useMemo, useState } from "react";
import { UserPlus, Trash2, Edit3, Search, X } from "lucide-react";
import { PortalShell } from "@/components/shell/portal-shell";
import { PageTransition, SkeletonBlock, SpotlightCard, StatusBadge } from "@/components/ui/motion-primitives";
import { useWorkspace } from "@/lib/use-workspace";
import { useNetraApp } from "@/components/providers/app-providers";
import { PublicUser } from "@/lib/types";

export default function AdminEmployeesPage() {
  const { data, loading, reload } = useWorkspace();
  const { notify, refreshSession } = useNetraApp();

  const [search, setSearch] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [addMode, setAddMode] = useState<"direct" | "invite">("direct");

  // Add / Invite form
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [dept, setDept] = useState("");
  const [desig, setDesig] = useState("des-employee");
  const [role, setRole] = useState("role-employee");
  const [generatedLink, setGeneratedLink] = useState<string | null>(null);

  // Clean unified Edit modal
  const [editingEmp, setEditingEmp] = useState<PublicUser | null>(null);
  const [editName, setEditName] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [editPassword, setEditPassword] = useState("");
  const [editLocation, setEditLocation] = useState("");
  const [editDept, setEditDept] = useState("");
  const [editDesig, setEditDesig] = useState("");
  const [editRole, setEditRole] = useState("");
  const [editStatus, setEditStatus] = useState<"active" | "suspended">("active");

  const filteredEmployees = useMemo(() => {
    if (!data) return [];
    const q = search.trim().toLowerCase();
    if (!q) return data.employees;
    return data.employees.filter(
      (e) =>
        e.fullName.toLowerCase().includes(q) ||
        e.email.toLowerCase().includes(q) ||
        (e.designationTitle || "").toLowerCase().includes(q)
    );
  }, [data, search]);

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
      setShowAdd(false);
      notify("Team member added!", "success");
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
      notify(json.error || "Unable to create invite.", "error");
      return;
    }
    setGeneratedLink(`${window.location.origin}${json.inviteLink}`);
    setEmail("");
    setName("");
    notify("Invite link created.", "success");
    await reload();
  }

  function openEdit(emp: PublicUser) {
    setEditingEmp(emp);
    setEditName(emp.fullName);
    setEditEmail(emp.email);
    setEditPassword("");
    setEditLocation(emp.workLocation || "");
    setEditDept(emp.departmentId || "");
    setEditDesig(emp.designationId || "");
    setEditRole(emp.roleIds[0] || "role-employee");
    setEditStatus(emp.accountStatus === "suspended" ? "suspended" : "active");
  }

  async function saveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingEmp) return;

    const profileRes = await fetch("/api/employees", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        employeeId: editingEmp.id,
        action: editStatus === "suspended" ? "suspend" : "reactivate",
        fullName: editName,
        email: editEmail,
        newPassword: editPassword.trim() || undefined,
        workLocation: editLocation,
        departmentId: editDept || null,
        designationId: editDesig || null,
      }),
    });
    const pJson = await profileRes.json();
    if (!profileRes.ok) {
      notify(pJson.error || "Unable to update member.", "error");
      return;
    }

    if (editRole && editingEmp.roleIds[0] !== editRole) {
      const roleRes = await fetch("/api/roles", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "user_roles",
          employeeId: editingEmp.id,
          roleIds: [editRole],
        }),
      });
      if (!roleRes.ok) {
        const rJson = await roleRes.json();
        notify(rJson.error || "Profile saved, but role update was blocked.", "error");
      }
    }

    setEditingEmp(null);
    notify("Member updated.", "success");
    await reload();
    await refreshSession();
  }

  async function deleteEmployee(emp: PublicUser) {
    if (!window.confirm(`Remove ${emp.fullName} (${emp.email}) from NETRA-AI?`)) return;
    const res = await fetch(`/api/employees?id=${encodeURIComponent(emp.id)}`, {
      method: "DELETE",
    });
    const json = await res.json();
    if (!res.ok) {
      notify(json.error || "Cannot remove member.", "error");
      return;
    }
    notify(`${emp.fullName} removed.`, "success");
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
              <div className="text-[10px] font-mono tracking-[0.18em] uppercase text-[#929292]">
                TEAM MANAGEMENT
              </div>
              <h1 className="font-display text-2xl font-bold text-white mt-0.5">
                Team & Members ({data.employees.length})
              </h1>
            </div>
            <button
              type="button"
              onClick={() => setShowAdd((v) => !v)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#D7193F] hover:bg-[#B81435] text-white font-display font-semibold text-[13px]"
            >
              <UserPlus className="w-4 h-4" /> Add Team Member
            </button>
          </div>

          {showAdd && (
            <SpotlightCard className="p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display font-semibold text-white">New Team Member</h2>
                <div className="flex rounded-xl bg-[#121215] p-1 border border-[#BFC2C7]/15 text-[12px]">
                  <button
                    type="button"
                    onClick={() => setAddMode("direct")}
                    className={`px-3 py-1 rounded-lg ${addMode === "direct" ? "bg-white text-[#090909] font-semibold" : "text-[#929292]"}`}
                  >
                    Add Directly
                  </button>
                  <button
                    type="button"
                    onClick={() => setAddMode("invite")}
                    className={`px-3 py-1 rounded-lg ${addMode === "invite" ? "bg-white text-[#090909] font-semibold" : "text-[#929292]"}`}
                  >
                    Invite Link
                  </button>
                </div>
              </div>

              <form onSubmit={submitMember} className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Full Name" className="bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-[13px] text-white" />
                <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email Address" className="bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-[13px] text-white" />
                {addMode === "direct" ? (
                  <input required minLength={6} type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password (min 6 chars)" className="bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-[13px] text-white" />
                ) : (
                  <div className="flex items-center text-[12px] text-[#929292] px-2">They will set their own password via the link.</div>
                )}
                <select value={dept} onChange={(e) => setDept(e.target.value)} className="bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-[12.5px] text-white">
                  <option value="">Department (Optional)</option>
                  {data.departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
                <select value={desig} onChange={(e) => setDesig(e.target.value)} className="bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-[12.5px] text-white">
                  {data.designations.map((d) => <option key={d.id} value={d.id}>{d.title}</option>)}
                </select>
                <div className="flex gap-2">
                  <select value={role} onChange={(e) => setRole(e.target.value)} className="flex-1 bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-2.5 py-2 text-[12px] text-white">
                    {data.roles.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
                  </select>
                  <button type="submit" className="px-4 py-2 rounded-xl bg-white text-[#090909] font-semibold text-[12.5px]">
                    Save
                  </button>
                </div>
              </form>
            </SpotlightCard>
          )}

          {generatedLink && (
            <div className="rounded-xl bg-[#121215] border border-emerald-500/35 p-3.5 text-[12px] font-mono text-emerald-300 flex items-center justify-between gap-3">
              <span>Invite Link: <span className="text-white select-all">{generatedLink}</span></span>
              <button type="button" onClick={() => setGeneratedLink(null)} className="text-[#929292] hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          <div className="relative">
            <Search className="w-4 h-4 text-[#929292] absolute left-3.5 top-2.5" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search team members by name, email, or title..."
              className="w-full bg-[#121215] border border-[#BFC2C7]/15 rounded-xl pl-10 pr-3 py-2 text-[13px] text-white"
            />
          </div>

          <SpotlightCard className="divide-y divide-[#BFC2C7]/10">
            {filteredEmployees.map((emp) => (
              <div key={emp.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-[#1D1D1F] border border-[#BFC2C7]/20 flex items-center justify-center font-mono text-[12px] text-white">
                    {emp.fullName.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      {emp.isSuperAdmin && (
                        <span className="px-2 py-0.5 rounded-md bg-[#D7193F]/20 border border-[#D7193F]/50 text-[10px] font-mono font-bold tracking-wider text-[#FF8A9E]">
                          FOUNDER
                        </span>
                      )}
                      <span className="font-semibold text-white">{emp.fullName}</span>
                      <StatusBadge label={emp.accountStatus} tone={emp.accountStatus === "active" ? "success" : "crimson"} />
                      {emp.isSuperAdmin && <StatusBadge label="Super Admin" tone="titanium" />}
                    </div>
                    <div className="text-[12px] text-[#929292]">
                      {emp.email} · {emp.designationTitle || "Member"} · {emp.departmentName || "General"} · Role: <span className="text-[#BFC2C7]">{emp.roleNames.join(", ") || "None"}</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openEdit(emp)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#171717] hover:bg-[#1D1D1F] border border-[#BFC2C7]/25 text-white text-[12px]"
                  >
                    <Edit3 className="w-3.5 h-3.5" /> Edit
                  </button>
                  {emp.id !== data.user.id && (
                    <button
                      type="button"
                      onClick={() => deleteEmployee(emp)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#260D14] hover:bg-[#38121D] border border-[#D7193F]/45 text-[#FF8A9E] text-[12px]"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Remove
                    </button>
                  )}
                </div>
              </div>
            ))}
          </SpotlightCard>

          {editingEmp && (
            <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setEditingEmp(null)}>
              <form onSubmit={saveEdit} onClick={(e) => e.stopPropagation()} className="w-full max-w-md netra-glass rounded-2xl p-6 space-y-3.5">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-lg font-bold text-white">Edit Member</h3>
                  <button type="button" onClick={() => setEditingEmp(null)} className="text-[#929292] hover:text-white">
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div>
                  <label className="block text-[10.5px] font-mono text-[#929292] mb-1">Full Name</label>
                  <input required value={editName} onChange={(e) => setEditName(e.target.value)} className="w-full bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-[13px] text-white" />
                </div>
                <div>
                  <label className="block text-[10.5px] font-mono text-[#929292] mb-1">Email</label>
                  <input required type="email" value={editEmail} onChange={(e) => setEditEmail(e.target.value)} className="w-full bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-[13px] text-white" />
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[10.5px] font-mono text-[#929292] mb-1">Department</label>
                    <select value={editDept} onChange={(e) => setEditDept(e.target.value)} className="w-full bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-2.5 py-2 text-[12.5px] text-white">
                      <option value="">General</option>
                      {data.departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10.5px] font-mono text-[#929292] mb-1">Title</label>
                    <select value={editDesig} onChange={(e) => setEditDesig(e.target.value)} className="w-full bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-2.5 py-2 text-[12.5px] text-white">
                      {data.designations.map((d) => <option key={d.id} value={d.id}>{d.title}</option>)}
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[10.5px] font-mono text-[#929292] mb-1">Access Role</label>
                    <select value={editRole} onChange={(e) => setEditRole(e.target.value)} className="w-full bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-2.5 py-2 text-[12.5px] text-white">
                      {data.roles.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10.5px] font-mono text-[#929292] mb-1">Account Status</label>
                    <select value={editStatus} onChange={(e) => setEditStatus(e.target.value as "active" | "suspended")} className="w-full bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-2.5 py-2 text-[12.5px] text-white">
                      <option value="active">Active</option>
                      <option value="suspended">Suspended</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-[10.5px] font-mono text-[#929292] mb-1">Reset Password (Optional)</label>
                  <input minLength={6} type="password" value={editPassword} onChange={(e) => setEditPassword(e.target.value)} placeholder="Leave blank to keep existing password" className="w-full bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-[13px] text-white" />
                </div>
                <div>
                  <label className="block text-[10.5px] font-mono text-[#929292] mb-1">Location</label>
                  <input value={editLocation} onChange={(e) => setEditLocation(e.target.value)} placeholder="HQ / Remote" className="w-full bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-[13px] text-white" />
                </div>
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
