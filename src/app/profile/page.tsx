"use client";

import React, { useState } from "react";
import { Award, Briefcase, Mail, MapPin, Save, Shield, User } from "lucide-react";
import { PortalShell } from "@/components/shell/portal-shell";
import {
  PageTransition,
  SkeletonBlock,
  SpotlightCard,
  StatusBadge,
} from "@/components/ui/motion-primitives";
import { useWorkspace } from "@/lib/use-workspace";
import { useNetraApp } from "@/components/providers/app-providers";

export default function ProfilePage() {
  const { data, loading, reload } = useWorkspace();
  const { refreshSession, notify } = useNetraApp();

  const [editing, setEditing] = useState(false);
  const [fullName, setFullName] = useState("");
  const [workLocation, setWorkLocation] = useState("");
  const [bio, setBio] = useState("");
  const [skillsText, setSkillsText] = useState("");
  const [saving, setSaving] = useState(false);

  function startEdit() {
    if (!data) return;
    setFullName(data.user.fullName);
    setWorkLocation(data.user.workLocation);
    setBio(data.user.bio);
    setSkillsText(data.user.skills.join(", "));
    setEditing(true);
  }

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const skills = skillsText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, workLocation, bio, skills }),
      });
      const json = await res.json();
      if (!res.ok) {
        notify(json.error || "Unable to update profile.", "error");
        return;
      }
      setEditing(false);
      await reload();
      await refreshSession();
      notify("Profile updated.", "success");
    } finally {
      setSaving(false);
    }
  }

  return (
    <PortalShell>
      {loading || !data ? (
        <SkeletonBlock className="h-72" />
      ) : (
        <PageTransition className="space-y-5">
          <SpotlightCard className="p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-[#1D1D1F] border border-[#BFC2C7]/25 flex items-center justify-center font-display text-2xl font-bold text-white">
                {data.user.fullName.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase()}
              </div>
              <div>
                <div className="font-mono text-[11px] text-[#929292]">{data.user.employeeCode}</div>
                <h1 className="font-display text-2xl font-bold text-white">{data.user.fullName}</h1>
                <p className="text-[13px] text-[#BFC2C7]">
                  {data.user.designationTitle} · {data.user.departmentName || "NETRA-AI"}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge label={data.user.accountStatus} tone="success" />
              <StatusBadge
                label={data.user.mfaEnabled ? "MFA Enabled" : "MFA Optional"}
                tone={data.user.mfaEnabled ? "titanium" : "warning"}
              />
              {!editing && (
                <button
                  type="button"
                  onClick={startEdit}
                  className="px-3.5 py-1.5 rounded-xl bg-white text-[#090909] font-display font-semibold text-[12px]"
                >
                  Edit My Profile
                </button>
              )}
            </div>
          </SpotlightCard>

          {editing && (
            <SpotlightCard className="p-5">
              <form onSubmit={saveProfile} className="space-y-3">
                <h2 className="font-display font-semibold text-white">Edit Personal Profile</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10.5px] font-mono text-[#929292] mb-1">Full Name</label>
                    <input
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-[13px] text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10.5px] font-mono text-[#929292] mb-1">Work Location</label>
                    <input
                      value={workLocation}
                      onChange={(e) => setWorkLocation(e.target.value)}
                      placeholder="HQ / Remote / City"
                      className="w-full bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-[13px] text-white"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-[10.5px] font-mono text-[#929292] mb-1">Skills (comma separated)</label>
                    <input
                      value={skillsText}
                      onChange={(e) => setSkillsText(e.target.value)}
                      placeholder="Zero Trust, Python, Strategy, Finance"
                      className="w-full bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-[13px] text-white"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-[10.5px] font-mono text-[#929292] mb-1">Bio</label>
                    <textarea
                      rows={3}
                      value={bio}
                      onChange={(e) => setBio(e.target.value)}
                      className="w-full bg-[#121215] border border-[#BFC2C7]/20 rounded-xl p-3 text-[13px] text-white"
                    />
                  </div>
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setEditing(false)}
                    className="px-3 py-1.5 rounded-lg bg-[#171717] text-[#BFC2C7] text-[12px]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#D7193F] text-white font-semibold text-[12.5px]"
                  >
                    <Save className="w-3.5 h-3.5" /> {saving ? "Saving..." : "Save Profile"}
                  </button>
                </div>
              </form>
            </SpotlightCard>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <SpotlightCard className="p-5 space-y-3">
              <h2 className="font-display font-semibold text-white flex items-center gap-2">
                <User className="w-4 h-4 text-[#BFC2C7]" /> Employment & Identity
              </h2>
              <p className="text-[12.5px] text-[#929292]">{data.user.bio || "No bio added yet."}</p>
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
