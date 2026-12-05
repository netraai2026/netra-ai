"use client";

import React, { useMemo, useState } from "react";
import { Award, Plus, Trophy } from "lucide-react";
import { PortalShell } from "@/components/shell/portal-shell";
import { EmptyState, PageTransition, SkeletonBlock, SpotlightCard, StatusBadge } from "@/components/ui/motion-primitives";
import { useWorkspace } from "@/lib/use-workspace";
import { useNetraApp } from "@/components/providers/app-providers";

export default function QuestsPage() {
  const { data, loading, reload } = useWorkspace();
  const { notify } = useNetraApp();
  const [subText, setSubText] = useState<Record<string, string>>({});
  const [showNew, setShowNew] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [points, setPoints] = useState("50");

  const leaderboard = useMemo(() => {
    if (!data) return [];
    const scores = new Map<string, number>();
    data.employees.forEach((e) => scores.set(e.id, 0));
    data.challenges.forEach((c) => {
      c.submissions.forEach((s) => {
        if (s.status === "verified") {
          scores.set(s.employeeId, (scores.get(s.employeeId) || 0) + c.points);
        }
      });
    });
    return data.employees
      .map((e) => ({ employee: e, points: scores.get(e.id) || 0 }))
      .sort((a, b) => b.points - a.points);
  }, [data]);

  async function createChallenge(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/collaboration", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ domain: "quest_create", title, description, points: Number(points) || 50 }),
    });
    if (res.ok) {
      setTitle("");
      setDescription("");
      setShowNew(false);
      notify("Challenge created.", "success");
      await reload();
    } else {
      notify("Requires quests:manage permission.", "error");
    }
  }

  async function submitQuest(challengeId: string) {
    const text = subText[challengeId]?.trim();
    if (!text) return;
    const res = await fetch("/api/collaboration", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ domain: "quest_submit", challengeId, submissionText: text }),
    });
    if (res.ok) {
      setSubText((p) => ({ ...p, [challengeId]: "" }));
      notify("Quest submission verified & points awarded!", "success");
      await reload();
    }
  }

  return (
    <PortalShell>
      {loading || !data ? (
        <SkeletonBlock className="h-96" />
      ) : (
        <PageTransition className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-[10px] font-mono tracking-[0.18em] uppercase text-[#929292]">
                POSITIVE LEARNING & INNOVATION CHALLENGES
              </div>
              <h1 className="font-display text-2xl font-bold text-white mt-0.5">
                NETRA Quests & Recognition Points
              </h1>
            </div>
            {(data.user.isSuperAdmin || data.user.permissions.some((p) => p.module === "quests" && p.action === "manage")) && (
              <button
                type="button"
                onClick={() => setShowNew((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#D7193F] text-white font-semibold text-[12.5px]"
              >
                <Plus className="w-4 h-4" /> New Challenge
              </button>
            )}
          </div>

          {showNew && (
            <SpotlightCard className="p-5">
              <form onSubmit={createChallenge} className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Challenge Title" className="md:col-span-2 bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-[13px] text-white" />
                <input type="number" value={points} onChange={(e) => setPoints(e.target.value)} placeholder="Points" className="bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-[13px] text-white" />
                <button type="submit" className="rounded-xl bg-white text-[#090909] font-semibold text-[12.5px]">Create</button>
                <input required value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Challenge description..." className="md:col-span-4 bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-[13px] text-white" />
              </form>
            </SpotlightCard>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div className="lg:col-span-2 space-y-4">
              {data.challenges.length === 0 ? (
                <EmptyState
                  icon={Trophy}
                  title="No Active Challenges"
                  description="Admins can create daily, weekly, or monthly learning and innovation challenges above."
                />
              ) : (
                data.challenges.map((ch) => (
                  <SpotlightCard key={ch.id} className="p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Trophy className="w-4 h-4 text-[#D7193F]" />
                        <StatusBadge label={ch.cadence} tone="crimson" />
                        <StatusBadge label={ch.category.replace("_", " ")} tone="titanium" />
                      </div>
                      <span className="font-mono text-[12px] text-white font-semibold">+{ch.points} PTS</span>
                    </div>
                    <h2 className="font-display text-lg font-semibold text-white">{ch.title}</h2>
                    <p className="text-[12.5px] text-[#929292]">{ch.description}</p>
                    <div className="flex gap-2">
                      <input
                        value={subText[ch.id] || ""}
                        onChange={(e) => setSubText((p) => ({ ...p, [ch.id]: e.target.value }))}
                        placeholder="Share your learning, solution, or doc reference..."
                        className="flex-1 bg-[#121215] border border-[#BFC2C7]/15 rounded-xl px-3 py-2 text-[12.5px] text-white"
                      />
                      <button
                        type="button"
                        onClick={() => submitQuest(ch.id)}
                        className="px-4 py-2 rounded-xl bg-white text-[#090909] font-semibold text-[12.5px]"
                      >
                        Complete Quest
                      </button>
                    </div>
                  </SpotlightCard>
                ))
              )}
            </div>

            <SpotlightCard className="p-5 space-y-3 h-fit">
              <h2 className="font-display text-lg font-semibold text-white flex items-center gap-2">
                <Award className="w-4 h-4 text-[#D7193F]" /> Growth Leaderboard
              </h2>
              {leaderboard.map((row, idx) => (
                <div key={row.employee.id} className="rounded-xl bg-[#121215] border border-[#BFC2C7]/10 px-3.5 py-2.5 flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono text-[11px] text-[#929292]">#{idx + 1}</span>
                    <span className="text-[13px] font-medium text-white">{row.employee.fullName}</span>
                  </div>
                  <span className="font-mono text-[12px] text-[#BFC2C7]">{row.points} pts</span>
                </div>
              ))}
            </SpotlightCard>
          </div>
        </PageTransition>
      )}
    </PortalShell>
  );
}
