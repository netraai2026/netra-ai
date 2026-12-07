"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { formatINR } from "@/lib/format";
import { CyberGlobe } from "@/components/visuals/cyber-globe";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Activity,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  DollarSign,
  FlaskConical,
  FolderKanban,
  GitBranch,
  ShieldAlert,
  Users,
} from "lucide-react";
import { PortalShell } from "@/components/shell/portal-shell";
import {
  AnimatedCounter,
  PageTransition,
  SkeletonBlock,
  SpotlightCard,
  StaggerCard,
  StaggerGrid,
} from "@/components/ui/motion-primitives";
import { SecurityRadar, RadarEventPoint } from "@/components/visuals/netra-signature-visuals";
import { useWorkspace } from "@/lib/use-workspace";

export default function CommandCentrePage() {
  const { data, loading } = useWorkspace();
  const [deptFilter, setDeptFilter] = useState<string>("all");

  const stats = useMemo(() => {
    if (!data) return null;
    const today = new Date().toISOString().slice(0, 10);
    const activeDepts = data.departments.filter((d) => d.status === "active");
    const projects =
      deptFilter === "all"
        ? data.projects
        : data.projects.filter((p) => p.departmentId === deptFilter);
    const projectIds = new Set(projects.map((p) => p.id));
    const tasks =
      deptFilter === "all"
        ? data.tasks
        : data.tasks.filter((t) => !t.projectId || projectIds.has(t.projectId));

    const activeProjects = projects.filter((p) => p.status === "active").length;
    const completedProjects = projects.filter((p) => p.status === "completed").length;
    const pendingTasks = tasks.filter((t) => t.status !== "completed").length;
    const overdueTasks = tasks.filter(
      (t) => t.status !== "completed" && t.dueDate && t.dueDate < today
    ).length;

    const avgResearch =
      data.researchProjects.length > 0
        ? Math.round(
            data.researchProjects.reduce((s, r) => s + r.progressPct, 0) /
              data.researchProjects.length
          )
        : 0;
    const avgDev =
      projects.length > 0
        ? Math.round(projects.reduce((s, p) => s + p.progressPct, 0) / projects.length)
        : 0;

    const approvedBudgets = data.finance.budgets
      .filter((b) => b.status === "approved" || b.status === "locked")
      .reduce((s, b) => s + b.approvedAmount, 0);
    const actualExpenditure = data.finance.payments
      .filter((p) => p.direction === "outbound")
      .reduce((s, p) => s + p.amount, 0);
    const pendingReimbursements = data.finance.reimbursements.filter(
      (r) => r.stage !== "paid" && r.stage !== "rejected"
    ).length;

    const deptChartData = activeDepts.map((d) => {
      const budget = data.finance.budgets
        .filter((b) => b.departmentId === d.id && b.status === "approved")
        .reduce((s, b) => s + b.approvedAmount, 0);
      const spend = data.finance.expenses
        .filter((e) => e.departmentId === d.id && (e.approvalStatus === "approved" || e.approvalStatus === "paid"))
        .reduce((s, e) => s + e.amount, 0);
      return { name: d.code, approvedBudget: budget, actualSpend: spend };
    });

    const radarSignals: RadarEventPoint[] = [];
    tasks
      .filter((t) => t.priority === "critical" && t.status !== "completed")
      .forEach((t, idx) => {
        radarSignals.push({
          id: t.id,
          label: `${t.taskKey}: ${t.title}`,
          severity: "critical",
          angleDeg: 35 + idx * 55,
          distancePct: 48,
        });
      });
    data.approvals
      .filter((a) => a.status === "pending" || a.status === "in_review")
      .forEach((a, idx) => {
        radarSignals.push({
          id: a.id,
          label: a.title,
          severity: "warning",
          angleDeg: 185 + idx * 45,
          distancePct: 68,
        });
      });

    return {
      totalEmployees: data.employees.filter((e) => e.accountStatus === "active").length,
      activeDepts: activeDepts.length,
      activeProjects,
      completedProjects,
      pendingTasks,
      overdueTasks,
      avgResearch,
      avgDev,
      approvedBudgets,
      actualExpenditure,
      pendingReimbursements,
      upcomingMeetings: data.meetings.filter((m) => m.status === "scheduled").length,
      githubRepos: data.githubRepos.length,
      pendingApprovals: data.approvals.filter(
        (a) => a.status === "pending" || a.status === "in_review"
      ).length,
      deptChartData,
      radarSignals,
    };
  }, [data, deptFilter]);

  return (
    <PortalShell>
      {loading || !data || !stats ? (
        <div className="space-y-4">
          <SkeletonBlock className="h-20" />
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <SkeletonBlock className="h-28" />
            <SkeletonBlock className="h-28" />
            <SkeletonBlock className="h-28" />
            <SkeletonBlock className="h-28" />
          </div>
          <SkeletonBlock className="h-72" />
        </div>
      ) : (
        <PageTransition className="space-y-6">
          <div className="rounded-2xl nexus-grid bg-[#0B0B0F]/90 border border-[#BFC2C7]/15 p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-[10px] font-mono tracking-[0.22em] uppercase text-[#FF7A93]">
                NETRA NEXUS · INTELLIGENCE IN MOTION · LIVE TELEMETRY
              </div>
              <h1 className="font-display text-3xl sm:text-4xl font-bold text-white tracking-tight mt-1">
                Command Centre
              </h1>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={deptFilter}
                onChange={(e) => setDeptFilter(e.target.value)}
                className="bg-[#141418] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-[12.5px] text-white focus:outline-none"
              >
                <option value="all">All Departments</option>
                {data.departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} ({d.code})
                  </option>
                ))}
              </select>
              <Link
                href="/reports"
                className="px-3.5 py-2 rounded-xl bg-[#141418] border border-[#BFC2C7]/20 text-[12.5px] text-white hover:border-white transition-colors"
              >
                Report Studio →
              </Link>
              <Link
                href="/intelligence"
                className="px-3.5 py-2 rounded-xl bg-[#D7193F] hover:bg-[#B81435] text-[12.5px] font-semibold text-white transition-colors"
              >
                Security Topology →
              </Link>
            </div>
          </div>

          {/* Primary KPI Matrix */}
          <StaggerGrid className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StaggerCard>
              <SpotlightCard className="p-4">
                <div className="flex items-center justify-between text-[11px] font-mono uppercase text-[#929292]">
                  <span>Active Employees</span>
                  <Users className="w-3.5 h-3.5 text-[#BFC2C7]" />
                </div>
                <div className="font-display text-3xl font-bold text-white mt-1.5">
                  <AnimatedCounter value={stats.totalEmployees} />
                </div>
                <div className="text-[11.5px] text-[#929292] mt-1">
                  Across {stats.activeDepts} active departments
                </div>
              </SpotlightCard>
            </StaggerCard>

            <StaggerCard>
              <SpotlightCard className="p-4">
                <div className="flex items-center justify-between text-[11px] font-mono uppercase text-[#929292]">
                  <span>Projects & Tasks</span>
                  <FolderKanban className="w-3.5 h-3.5 text-[#BFC2C7]" />
                </div>
                <div className="font-display text-3xl font-bold text-white mt-1.5">
                  <AnimatedCounter value={stats.activeProjects} />
                  <span className="text-sm text-[#929292] font-normal ml-1.5">
                    active / {stats.completedProjects} done
                  </span>
                </div>
                <div className="text-[11.5px] text-[#BFC2C7] mt-1">
                  {stats.pendingTasks} pending tasks ·{" "}
                  <span className={stats.overdueTasks > 0 ? "text-[#D7193F]" : ""}>
                    {stats.overdueTasks} overdue
                  </span>
                </div>
              </SpotlightCard>
            </StaggerCard>

            <StaggerCard>
              <SpotlightCard className="p-4">
                <div className="flex items-center justify-between text-[11px] font-mono uppercase text-[#929292]">
                  <span>Approved Budgets vs Paid</span>
                  <DollarSign className="w-3.5 h-3.5 text-[#BFC2C7]" />
                </div>
                <div className="font-display text-2xl font-bold text-white mt-1.5">
                  ₹<AnimatedCounter value={stats.approvedBudgets} />
                </div>
                <div className="text-[11.5px] text-[#BFC2C7] mt-1">
                  Actual Paid: {formatINR(stats.actualExpenditure)} ·{" "}
                  {stats.pendingReimbursements} claims
                </div>
              </SpotlightCard>
            </StaggerCard>

            <StaggerCard>
              <SpotlightCard accent="crimson" className="p-4">
                <div className="flex items-center justify-between text-[11px] font-mono uppercase text-[#929292]">
                  <span>Pending Approvals</span>
                  <ShieldAlert className="w-3.5 h-3.5 text-[#D7193F]" />
                </div>
                <div className="font-display text-3xl font-bold text-white mt-1.5">
                  <AnimatedCounter value={stats.pendingApprovals} />
                </div>
                <div className="text-[11.5px] text-[#FF7A93] mt-1">
                  {stats.upcomingMeetings} meetings · {stats.githubRepos} GH repos
                </div>
              </SpotlightCard>
            </StaggerCard>
          </StaggerGrid>

          {/* 3D Infrastructure & Security Posture Globe */}
          <SpotlightCard className="p-5">
            <CyberGlobe
              activeProjects={stats.activeProjects}
              totalTasks={stats.pendingTasks + stats.overdueTasks}
              overdueTasks={stats.overdueTasks}
            />
          </SpotlightCard>

          {/* Charts + Security Radar */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <SpotlightCard className="lg:col-span-2 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-display text-lg font-semibold text-white">
                    Department Approved Budget vs Actual Expenditure
                  </h2>
                  <p className="text-[12px] text-[#929292]">
                    Calculated strictly from approved budgets and verified expense records
                  </p>
                </div>
                <Link href="/finance" className="text-[12px] text-[#BFC2C7] hover:text-white">
                  Finance Centre →
                </Link>
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={stats.deptChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(191,194,199,0.08)" />
                    <XAxis dataKey="name" stroke="#929292" fontSize={12} />
                    <YAxis stroke="#929292" fontSize={12} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#141417",
                        borderColor: "rgba(191,194,199,0.2)",
                        borderRadius: "10px",
                        color: "#fff",
                      }}
                    />
                    <Bar dataKey="approvedBudget" name="Approved Budget" fill="#BFC2C7" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="actualSpend" name="Approved/Paid Spend" fill="#D7193F" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </SpotlightCard>

            <SpotlightCard className="p-5 flex flex-col justify-between">
              <div>
                <h2 className="font-display text-lg font-semibold text-white">
                  Operational Telemetry Radar
                </h2>
                <p className="text-[12px] text-[#929292]">
                  Live critical tasks & pending governance approvals
                </p>
              </div>
              <SecurityRadar
                events={stats.radarSignals}
                statusLabel={
                  stats.radarSignals.some((s) => s.severity === "critical")
                    ? "ATTENTION REQUIRED"
                    : "NOMINAL"
                }
              />
              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#BFC2C7]/10 text-[12px]">
                <div className="rounded-lg bg-[#121215] p-2.5">
                  <div className="text-[10px] font-mono text-[#929292]">DEV PROGRESS</div>
                  <div className="font-display text-lg font-semibold text-white">{stats.avgDev}%</div>
                </div>
                <div className="rounded-lg bg-[#121215] p-2.5">
                  <div className="text-[10px] font-mono text-[#929292]">RESEARCH</div>
                  <div className="font-display text-lg font-semibold text-white">{stats.avgResearch}%</div>
                </div>
              </div>
            </SpotlightCard>
          </div>

          {/* Drill-down operational strip */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <SpotlightCard className="p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-display text-[14px] font-semibold text-white flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-[#BFC2C7]" />
                  Departments
                </span>
                <Link href="/directory" className="text-[11px] text-[#929292] hover:text-white">
                  Org Chart →
                </Link>
              </div>
              <div className="space-y-2">
                {data.departments.map((d) => (
                  <div key={d.id} className="flex items-center justify-between text-[12.5px] py-1 border-b border-[#BFC2C7]/10 last:border-0">
                    <span className="text-white">{d.name}</span>
                    <span className="font-mono text-[11px] text-[#BFC2C7]">{d.code}</span>
                  </div>
                ))}
              </div>
            </SpotlightCard>

            <SpotlightCard className="p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-display text-[14px] font-semibold text-white flex items-center gap-2">
                  <FlaskConical className="w-4 h-4 text-[#BFC2C7]" />
                  Research & Engineering
                </span>
                <Link href="/research" className="text-[11px] text-[#929292] hover:text-white">
                  Workspace →
                </Link>
              </div>
              <div className="space-y-2">
                {data.researchProjects.slice(0, 3).map((r) => (
                  <div key={r.id} className="rounded-lg bg-[#121215] p-2.5 space-y-1">
                    <div className="flex items-center justify-between text-[11px] font-mono text-[#929292]">
                      <span>{r.code}</span>
                      <span className="text-white">{r.progressPct}%</span>
                    </div>
                    <div className="text-[12.5px] text-white truncate">{r.title}</div>
                  </div>
                ))}
              </div>
            </SpotlightCard>

            <SpotlightCard className="p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-display text-[14px] font-semibold text-white flex items-center gap-2">
                  <Activity className="w-4 h-4 text-[#D7193F]" />
                  Quick Operations
                </span>
                <GitBranch className="w-4 h-4 text-[#929292]" />
              </div>
              <div className="grid grid-cols-2 gap-2 text-[12px]">
                <Link href="/tasks" className="rounded-lg bg-[#121215] border border-[#BFC2C7]/12 p-2.5 hover:border-[#BFC2C7]/35 flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#BFC2C7]" /> Tasks
                </Link>
                <Link href="/submissions" className="rounded-lg bg-[#121215] border border-[#BFC2C7]/12 p-2.5 hover:border-[#BFC2C7]/35 flex items-center gap-2">
                  <Clock className="w-3.5 h-3.5 text-[#BFC2C7]" /> Submissions
                </Link>
                <Link href="/meetings" className="rounded-lg bg-[#121215] border border-[#BFC2C7]/12 p-2.5 hover:border-[#BFC2C7]/35 flex items-center gap-2">
                  <Calendar className="w-3.5 h-3.5 text-[#BFC2C7]" /> Meetings
                </Link>
                <Link href="/github" className="rounded-lg bg-[#121215] border border-[#BFC2C7]/12 p-2.5 hover:border-[#BFC2C7]/35 flex items-center gap-2">
                  <GitBranch className="w-3.5 h-3.5 text-[#BFC2C7]" /> GitHub Hub
                </Link>
              </div>
            </SpotlightCard>
          </div>
        </PageTransition>
      )}
    </PortalShell>
  );
}
