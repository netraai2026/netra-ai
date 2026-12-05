"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Award,
  Bell,
  Bot,
  Calendar,
  CheckCircle2,
  Clock,
  FolderKanban,
  GraduationCap,
  MessageSquare,
  Sparkles,
  TrendingUp,
  Trophy,
} from "lucide-react";
import { PortalShell } from "@/components/shell/portal-shell";
import {
  AnimatedCounter,
  PageTransition,
  SkeletonBlock,
  SpotlightCard,
  StaggerCard,
  StaggerGrid,
  StatusBadge,
} from "@/components/ui/motion-primitives";
import { useWorkspace } from "@/lib/use-workspace";
import { useNetraApp } from "@/components/providers/app-providers";

export default function MyNetraPage() {
  const { data, loading, reload } = useWorkspace();
  const { notify } = useNetraApp();
  const [dailyAccomplishments, setDailyAccomplishments] = useState("");
  const [dailyBlockers, setDailyBlockers] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const metrics = useMemo(() => {
    if (!data) return null;
    const u = data.user;
    const myTasks = data.tasks.filter((t) => t.assigneeIds.includes(u.id));
    const openTasks = myTasks.filter((t) => t.status !== "completed");
    const myProjects = data.projects.filter(
      (p) => p.memberIds.includes(u.id) || p.managerId === u.id
    );
    const myMeetings = data.meetings.filter(
      (m) => m.participantIds.includes(u.id) || m.organizerId === u.id
    );
    const myBadges = data.employeeBadges
      .filter((eb) => eb.employeeId === u.id)
      .map((eb) => data.badges.find((b) => b.id === eb.badgeId))
      .filter(Boolean);
    const unreadNotifs = data.notifications.filter((n) => !n.isRead);
    const activeQuest = data.challenges.find((c) => c.isActive);
    const recommendedCourse = data.courses[0];
    const mySubmissions = data.submissions.filter((s) => s.employeeId === u.id);

    return {
      myTasks,
      openTasks,
      myProjects,
      myMeetings,
      myBadges,
      unreadNotifs,
      activeQuest,
      recommendedCourse,
      mySubmissions,
    };
  }, [data]);

  async function submitQuickDaily(e: React.FormEvent) {
    e.preventDefault();
    if (!dailyAccomplishments.trim()) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "daily_report",
          accomplishments: dailyAccomplishments,
          blockers: dailyBlockers || "None",
          confidence: 5,
        }),
      });
      if (res.ok) {
        setDailyAccomplishments("");
        setDailyBlockers("");
        notify("Daily progress report logged.", "success");
        await reload();
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <PortalShell>
      {loading || !data || !metrics ? (
        <div className="space-y-4">
          <SkeletonBlock className="h-28" />
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <SkeletonBlock className="h-28" />
            <SkeletonBlock className="h-28" />
            <SkeletonBlock className="h-28" />
            <SkeletonBlock className="h-28" />
          </div>
        </div>
      ) : (
        <PageTransition className="space-y-6">
          {/* Welcome Header */}
          <div className="netra-surface rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.16em] text-[#BFC2C7]">
                <Sparkles className="w-3.5 h-3.5 text-[#D7193F]" />
                <span>MY NETRA · PERSONALIZED WORKSPACE</span>
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
                Welcome back, {data.user.fullName}
              </h1>
              <p className="text-[13px] text-[#929292]">
                {data.user.designationTitle || "Team Member"} ·{" "}
                {data.user.departmentName || "NETRA-AI"} · Roles:{" "}
                <span className="text-[#BFC2C7] font-mono">
                  {data.user.roleNames.join(", ")}
                </span>
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                href="/tasks"
                className="px-3.5 py-2 rounded-xl bg-white text-[#090909] font-display font-semibold text-[12.5px] hover:bg-[#BFC2C7] transition-colors"
              >
                Open Task Board
              </Link>
              <Link
                href="/ai"
                className="px-3.5 py-2 rounded-xl bg-[#171717] border border-[#BFC2C7]/25 text-white text-[12.5px] hover:border-[#BFC2C7]/50 inline-flex items-center gap-1.5"
              >
                <Bot className="w-3.5 h-3.5 text-[#D7193F]" />
                <span>AI Daily Briefing</span>
              </Link>
            </div>
          </div>

          {/* KPI Pulse */}
          <StaggerGrid className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StaggerCard>
              <SpotlightCard className="p-4">
                <div className="text-[11px] font-mono uppercase text-[#929292]">
                  Active Tasks
                </div>
                <div className="font-display text-3xl font-bold text-white mt-1">
                  <AnimatedCounter value={metrics.openTasks.length} />
                </div>
                <div className="text-[11.5px] text-[#BFC2C7] mt-1">
                  {metrics.myTasks.filter((t) => t.status === "blocked").length} blocked ·{" "}
                  {metrics.myTasks.filter((t) => t.status === "completed").length} completed
                </div>
              </SpotlightCard>
            </StaggerCard>
            <StaggerCard>
              <SpotlightCard className="p-4">
                <div className="text-[11px] font-mono uppercase text-[#929292]">
                  Assigned Projects
                </div>
                <div className="font-display text-3xl font-bold text-white mt-1">
                  <AnimatedCounter value={metrics.myProjects.length} />
                </div>
                <div className="text-[11.5px] text-[#BFC2C7] mt-1">
                  Active across {data.departments.length} departments
                </div>
              </SpotlightCard>
            </StaggerCard>
            <StaggerCard>
              <SpotlightCard className="p-4">
                <div className="text-[11px] font-mono uppercase text-[#929292]">
                  Upcoming Meetings
                </div>
                <div className="font-display text-3xl font-bold text-white mt-1">
                  <AnimatedCounter value={metrics.myMeetings.length} />
                </div>
                <div className="text-[11.5px] text-[#BFC2C7] mt-1">
                  Synced with NETRA Calendar
                </div>
              </SpotlightCard>
            </StaggerCard>
            <StaggerCard>
              <SpotlightCard accent="crimson" className="p-4">
                <div className="text-[11px] font-mono uppercase text-[#929292]">
                  Unread Signals
                </div>
                <div className="font-display text-3xl font-bold text-white mt-1">
                  <AnimatedCounter value={metrics.unreadNotifs.length} />
                </div>
                <div className="text-[11.5px] text-[#FF7A93] mt-1">
                  {data.messages.length} channel messages active
                </div>
              </SpotlightCard>
            </StaggerCard>
          </StaggerGrid>

          {/* AI Daily Briefing & Quick Progress */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <SpotlightCard className="lg:col-span-2 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-semibold text-white flex items-center gap-2">
                  <Clock className="w-4 h-4 text-[#D7193F]" />
                  <span>Today&apos;s Tasks & Upcoming Deadlines</span>
                </h2>
                <Link href="/tasks" className="text-[12px] text-[#BFC2C7] hover:text-white">
                  View all →
                </Link>
              </div>
              <div className="space-y-2.5">
                {metrics.openTasks.length === 0 ? (
                  <p className="text-[13px] text-[#929292]">
                    All assigned tasks are completed.
                  </p>
                ) : (
                  metrics.openTasks.slice(0, 5).map((task) => (
                    <div
                      key={task.id}
                      className="rounded-xl bg-[#121215] border border-[#BFC2C7]/12 p-3.5 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[11px] text-[#BFC2C7]">
                            {task.taskKey}
                          </span>
                          <StatusBadge
                            label={task.priority}
                            tone={task.priority === "critical" ? "crimson" : "neutral"}
                          />
                          <StatusBadge label={task.status.replace("_", " ")} tone="titanium" />
                        </div>
                        <div className="text-[13.5px] font-medium text-white mt-1 truncate">
                          {task.title}
                        </div>
                      </div>
                      <div className="text-[11px] font-mono text-[#929292] shrink-0">
                        Due {task.dueDate}
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* AI-Generated Operational Briefing */}
              <div className="rounded-xl bg-[#111114] border border-[#D7193F]/25 p-4 space-y-1.5">
                <div className="flex items-center gap-2 text-[11px] font-mono uppercase text-[#FF7A93]">
                  <Bot className="w-3.5 h-3.5" />
                  <span>NETRA Intelligence Daily Briefing</span>
                </div>
                <p className="text-[12.5px] text-[#BFC2C7] leading-relaxed">
                  You have <strong className="text-white">{metrics.openTasks.length}</strong> open tasks
                  across <strong className="text-white">{metrics.myProjects.length}</strong> projects
                  and <strong className="text-white">{metrics.mySubmissions.length}</strong> recorded
                  submissions.{" "}
                  {data.finance.canApproveFinance
                    ? `${data.finance.reimbursements.filter((r) => r.stage === "finance_review").length} reimbursement claim(s) await your Finance approval.`
                    : "Check Knowledge Centre SOPs or log today's progress below."}
                </p>
              </div>
            </SpotlightCard>

            {/* Quick Daily Progress Logger */}
            <SpotlightCard className="p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-semibold text-white flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-[#BFC2C7]" />
                  <span>Daily Progress</span>
                </h2>
                <Link href="/progress" className="text-[12px] text-[#BFC2C7] hover:text-white">
                  History →
                </Link>
              </div>
              <form onSubmit={submitQuickDaily} className="space-y-3">
                <textarea
                  rows={3}
                  required
                  value={dailyAccomplishments}
                  onChange={(e) => setDailyAccomplishments(e.target.value)}
                  placeholder="What did you advance today?"
                  className="w-full rounded-xl bg-[#121215] border border-[#BFC2C7]/15 p-3 text-[12.5px] text-white placeholder-[#5C5F66] focus:outline-none focus:border-[#BFC2C7]/40"
                />
                <input
                  type="text"
                  value={dailyBlockers}
                  onChange={(e) => setDailyBlockers(e.target.value)}
                  placeholder="Any blockers? (optional)"
                  className="w-full rounded-xl bg-[#121215] border border-[#BFC2C7]/15 px-3 py-2 text-[12.5px] text-white placeholder-[#5C5F66] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-2 rounded-xl bg-[#D7193F] hover:bg-[#B81435] text-white font-display font-semibold text-[12.5px] transition-colors"
                >
                  {submitting ? "Logging..." : "Log Daily Check-in"}
                </button>
              </form>
            </SpotlightCard>
          </div>

          {/* Bottom Row: Projects, Quest, Badges & Learning */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <SpotlightCard className="p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-[15px] font-semibold text-white flex items-center gap-2">
                  <FolderKanban className="w-4 h-4 text-[#BFC2C7]" />
                  <span>Assigned Projects</span>
                </h3>
                <Link href="/projects" className="text-[11px] text-[#929292] hover:text-white">
                  All
                </Link>
              </div>
              {metrics.myProjects.map((p) => (
                <div key={p.id} className="rounded-xl bg-[#121215] border border-[#BFC2C7]/10 p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[11px] text-[#BFC2C7]">{p.code}</span>
                    <span className="font-mono text-[11px] text-white">{p.progressPct}%</span>
                  </div>
                  <div className="text-[13px] font-medium text-white">{p.name}</div>
                  <div className="h-1.5 rounded-full bg-[#1D1D1F] overflow-hidden">
                    <div
                      className="h-full bg-white rounded-full"
                      style={{ width: `${p.progressPct}%` }}
                    />
                  </div>
                </div>
              ))}
            </SpotlightCard>

            <SpotlightCard className="p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-[15px] font-semibold text-white flex items-center gap-2">
                  <Trophy className="w-4 h-4 text-[#D7193F]" />
                  <span>Today&apos;s Challenge & Badges</span>
                </h3>
                <Link href="/quests" className="text-[11px] text-[#929292] hover:text-white">
                  Quests →
                </Link>
              </div>
              {metrics.activeQuest && (
                <div className="rounded-xl bg-[#151215] border border-[#D7193F]/30 p-3.5 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <StatusBadge label={metrics.activeQuest.cadence} tone="crimson" />
                    <span className="font-mono text-[11px] text-white">
                      +{metrics.activeQuest.points} PTS
                    </span>
                  </div>
                  <div className="text-[13px] font-semibold text-white">
                    {metrics.activeQuest.title}
                  </div>
                  <p className="text-[11.5px] text-[#929292]">
                    {metrics.activeQuest.description}
                  </p>
                </div>
              )}
              <div className="flex flex-wrap gap-2 pt-1">
                {metrics.myBadges.map((b) => (
                  <span
                    key={b!.id}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#171717] border border-[#BFC2C7]/20 text-[11px] text-[#BFC2C7]"
                  >
                    <Award className="w-3 h-3 text-[#D7193F]" />
                    {b!.name}
                  </span>
                ))}
              </div>
            </SpotlightCard>

            <SpotlightCard className="p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-[15px] font-semibold text-white flex items-center gap-2">
                  <GraduationCap className="w-4 h-4 text-[#BFC2C7]" />
                  <span>Learning & Meetings</span>
                </h3>
                <Link href="/academy" className="text-[11px] text-[#929292] hover:text-white">
                  Academy →
                </Link>
              </div>
              {metrics.recommendedCourse && (
                <div className="rounded-xl bg-[#121215] border border-[#BFC2C7]/12 p-3.5 space-y-1">
                  <div className="text-[10px] font-mono text-[#929292]">
                    RECOMMENDED · {metrics.recommendedCourse.code}
                  </div>
                  <div className="text-[13px] font-medium text-white">
                    {metrics.recommendedCourse.title}
                  </div>
                  <div className="text-[11px] text-[#BFC2C7]">
                    {metrics.recommendedCourse.lessons.length} lessons ·{" "}
                    {metrics.recommendedCourse.estimatedMinutes} min
                  </div>
                </div>
              )}
              {metrics.myMeetings.slice(0, 2).map((m) => (
                <div
                  key={m.id}
                  className="rounded-xl bg-[#121215] border border-[#BFC2C7]/10 p-3 flex items-center justify-between"
                >
                  <div className="min-w-0">
                    <div className="text-[12.5px] font-medium text-white truncate">{m.title}</div>
                    <div className="text-[11px] text-[#929292] font-mono">
                      {new Date(m.startsAt).toLocaleString()}
                    </div>
                  </div>
                  <Calendar className="w-4 h-4 text-[#BFC2C7] shrink-0" />
                </div>
              ))}
              <div className="flex items-center gap-3 pt-1 text-[11.5px] text-[#BFC2C7]">
                <Link href="/connect" className="inline-flex items-center gap-1 hover:text-white">
                  <MessageSquare className="w-3.5 h-3.5" /> Open Connect
                </Link>
                <Link href="/notifications" className="inline-flex items-center gap-1 hover:text-white">
                  <Bell className="w-3.5 h-3.5" /> Notifications
                </Link>
                <Link href="/submissions" className="inline-flex items-center gap-1 hover:text-white">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Submit Work
                </Link>
              </div>
            </SpotlightCard>
          </div>
        </PageTransition>
      )}
    </PortalShell>
  );
}
