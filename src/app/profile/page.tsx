"use client";

import React, { useState } from "react";
import { Award, Briefcase, Camera, Mail, MapPin, Save, Shield, User } from "lucide-react";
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
  const [headline, setHeadline] = useState("");
  const [workLocation, setWorkLocation] = useState("");
  const [bio, setBio] = useState("");
  const [skillsText, setSkillsText] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [saving, setSaving] = useState(false);

  function startEdit() {
    if (!data) return;
    setFullName(data.user.fullName);
    setHeadline(data.user.headline || "");
    setWorkLocation(data.user.workLocation);
    setBio(data.user.bio);
    setSkillsText(data.user.skills.join(", "));
    setAvatarUrl(data.user.avatarUrl || "");
    setEditing(true);
  }

  function handleAvatarUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      notify("Please select an image file (PNG, JPG, WebP).", "error");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = async () => {
        const maxDim = 360;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, w, h);
        const compressed = canvas.toDataURL("image/jpeg", 0.84);
        setAvatarUrl(compressed);
        const res = await fetch("/api/profile", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ avatarUrl: compressed }),
        });
        if (res.ok) {
          await reload();
          await refreshSession();
          notify("Profile photo updated!", "success");
        } else {
          notify("Unable to save profile photo.", "error");
        }
      };
      img.src = String(reader.result || "");
    };
    reader.readAsDataURL(file);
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
        body: JSON.stringify({
          fullName,
          headline,
          workLocation,
          bio,
          skills,
          avatarUrl: avatarUrl || undefined,
        }),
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
              <label className="relative group cursor-pointer shrink-0" title="Upload profile photo">
                {data.user.avatarUrl ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={data.user.avatarUrl}
                    alt={data.user.fullName}
                    className="w-20 h-20 rounded-2xl object-cover border border-[#BFC2C7]/35"
                  />
                ) : (
                  <div className="w-20 h-20 rounded-2xl bg-[#1D1D1F] border border-[#BFC2C7]/25 flex items-center justify-center font-display text-2xl font-bold text-white">
                    {data.user.fullName.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase()}
                  </div>
                )}
                <span className="absolute -bottom-1.5 -right-1.5 w-7 h-7 rounded-full bg-[#D7193F] text-white flex items-center justify-center shadow-lg border-2 border-[#090909] group-hover:scale-110 transition-transform">
                  <Camera className="w-3.5 h-3.5" />
                </span>
                <input type="file" accept="image/*" onChange={handleAvatarUpload} className="hidden" />
              </label>
              <div>
                <div className="font-mono text-[11px] text-[#929292]">{data.user.employeeCode}</div>
                <div className="flex flex-wrap items-center gap-2">
                  {data.user.isSuperAdmin && (
                    <span className="px-2 py-0.5 rounded-md bg-[#D7193F]/20 border border-[#D7193F]/50 text-[10.5px] font-mono font-bold text-[#FF8A9E]">
                      FOUNDER
                    </span>
                  )}
                  <h1 className="font-display text-2xl font-bold text-white">{data.user.fullName}</h1>
                </div>
                <p className="text-[13px] text-[#BFC2C7]">
                  {data.user.headline || `${data.user.designationTitle || "Member"} · ${data.user.departmentName || "NETRA-AI"}`}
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
                    <label className="block text-[10.5px] font-mono text-[#929292] mb-1">LinkedIn Headline</label>
                    <input
                      value={headline}
                      onChange={(e) => setHeadline(e.target.value)}
                      placeholder="e.g. Founding Security Engineer @ NETRA-AI | AI & Zero-Trust Systems"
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
