"use client";

import React, { useState } from "react";
import { Building2, Plus } from "lucide-react";
import { PortalShell } from "@/components/shell/portal-shell";
import { PageTransition, SkeletonBlock, SpotlightCard, StatusBadge } from "@/components/ui/motion-primitives";
import { useWorkspace } from "@/lib/use-workspace";
import { useNetraApp } from "@/components/providers/app-providers";

export default function AdminDepartmentsPage() {
  const { data, loading, reload } = useWorkspace();
  const { notify } = useNetraApp();

  const [deptCode, setDeptCode] = useState("");
  const [deptName, setDeptName] = useState("");
  const [deptDesc, setDeptDesc] = useState("");
  const [desTitle, setDesTitle] = useState("");
  const [desCat, setDesCat] = useState<"Executive" | "Technology" | "Research" | "Business" | "General" | "Custom">("Custom");

  async function createDept(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/employees", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "department", code: deptCode, name: deptName, description: deptDesc }),
    });
    const json = await res.json();
    if (!res.ok) {
      notify(json.error || "Unable to create department.", "error");
      return;
    }
    setDeptCode("");
    setDeptName("");
    setDeptDesc("");
    notify("Department created.", "success");
    await reload();
  }

  async function createDesignation(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/employees", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "designation", title: desTitle, category: desCat }),
    });
    const json = await res.json();
    if (!res.ok) {
      notify(json.error || "Unable to create designation.", "error");
      return;
    }
    setDesTitle("");
    notify("Custom designation created.", "success");
    await reload();
  }

  async function deleteDept(id: string, name: string) {
    if (!window.confirm(`Delete department "${name}"?`)) return;
    const res = await fetch(`/api/employees?kind=department&id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      notify("Department deleted.", "success");
      await reload();
    } else {
      notify("Requires departments:delete permission.", "error");
    }
  }

  return (
    <PortalShell requireAdmin>
      {loading || !data ? (
        <SkeletonBlock className="h-96" />
      ) : (
        <PageTransition className="space-y-5">
          <div>
            <div className="text-[10px] font-mono tracking-[0.18em] uppercase text-[#FF7A93]">
              ORGANISATION TAXONOMY
            </div>
            <h1 className="font-display text-2xl font-bold text-white mt-0.5">
              Departments & Designations
            </h1>
            <p className="text-[12.5px] text-[#929292] mt-1">
              Note: Designations such as CEO, CTO, or Finance Manager represent organisational hierarchy only and never automatically grant technical permissions.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <SpotlightCard className="p-5 space-y-4">
              <h2 className="font-display font-semibold text-white flex items-center gap-2">
                <Building2 className="w-4 h-4 text-[#D7193F]" /> Departments ({data.departments.length})
              </h2>
              <form onSubmit={createDept} className="grid grid-cols-3 gap-2">
                <input required value={deptCode} onChange={(e) => setDeptCode(e.target.value)} placeholder="Code" className="bg-[#121215] border border-[#BFC2C7]/20 rounded-lg px-3 py-1.5 text-[12.5px] font-mono text-white" />
                <input required value={deptName} onChange={(e) => setDeptName(e.target.value)} placeholder="Department Name" className="col-span-2 bg-[#121215] border border-[#BFC2C7]/20 rounded-lg px-3 py-1.5 text-[12.5px] text-white" />
                <input value={deptDesc} onChange={(e) => setDeptDesc(e.target.value)} placeholder="Description" className="col-span-2 bg-[#121215] border border-[#BFC2C7]/20 rounded-lg px-3 py-1.5 text-[12.5px] text-white" />
                <button type="submit" className="inline-flex items-center justify-center gap-1 rounded-lg bg-white text-[#090909] font-semibold text-[12px]">
                  <Plus className="w-3.5 h-3.5" /> Add
                </button>
              </form>
              <div className="space-y-2">
                {data.departments.map((d) => (
                  <div key={d.id} className="rounded-xl bg-[#121215] border border-[#BFC2C7]/12 p-3 flex justify-between items-center">
                    <div>
                      <div className="text-[13px] font-medium text-white">{d.name}</div>
                      <div className="text-[11px] text-[#929292]">{d.description}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge label={d.code} tone="titanium" />
                      <button
                        type="button"
                        onClick={() => deleteDept(d.id, d.name)}
                        className="px-2 py-0.5 rounded bg-[#260D14] border border-[#D7193F]/40 text-[#FF8A9E] text-[11px]"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </SpotlightCard>

            <SpotlightCard className="p-5 space-y-4">
              <h2 className="font-display font-semibold text-white">
                Designations Catalogue ({data.designations.length})
              </h2>
              <form onSubmit={createDesignation} className="flex gap-2">
                <input required value={desTitle} onChange={(e) => setDesTitle(e.target.value)} placeholder="Custom Designation Title" className="flex-1 bg-[#121215] border border-[#BFC2C7]/20 rounded-lg px-3 py-1.5 text-[12.5px] text-white" />
                <select value={desCat} onChange={(e) => setDesCat(e.target.value as typeof desCat)} className="bg-[#121215] border border-[#BFC2C7]/20 rounded-lg px-2.5 py-1.5 text-[12px] text-white">
                  <option value="Custom">Custom</option>
                  <option value="Executive">Executive</option>
                  <option value="Technology">Technology</option>
                  <option value="Research">Research</option>
                  <option value="Business">Business</option>
                  <option value="General">General</option>
                </select>
                <button type="submit" className="px-3 py-1.5 rounded-lg bg-[#D7193F] text-white font-semibold text-[12px]">Add</button>
              </form>
              <div className="max-h-96 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-2">
                {data.designations.map((d) => (
                  <div key={d.id} className="rounded-lg bg-[#121215] border border-[#BFC2C7]/10 px-3 py-2 flex items-center justify-between text-[12px]">
                    <span className="text-white">{d.title}</span>
                    <span className="font-mono text-[10px] text-[#929292]">{d.category}</span>
                  </div>
                ))}
              </div>
            </SpotlightCard>
          </div>
        </PageTransition>
      )}
    </PortalShell>
  );
}
