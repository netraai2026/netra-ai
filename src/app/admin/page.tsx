"use client";

import React from "react";
import Link from "next/link";
import { Shield, Users, Building2, KeyRound, FileCheck2, BarChart3, Lock, Sparkles, GitBranch } from "lucide-react";
import { PortalShell } from "@/components/shell/portal-shell";
import { AnimatedCounter, PageTransition, SkeletonBlock, SpotlightCard } from "@/components/ui/motion-primitives";
import { useWorkspace } from "@/lib/use-workspace";

export default function AdminOverviewPage() {
  const { data, loading } = useWorkspace();

  return (
    <PortalShell requireAdmin>
      {loading || !data ? (
        <SkeletonBlock className="h-96" />
      ) : (
        <PageTransition className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-[10px] font-mono tracking-[0.18em] uppercase text-[#FF7A93]">
                NETRA-AI ADMINISTRATIVE CONTROL
              </div>
              <h1 className="font-display text-2xl font-bold text-white mt-0.5">
                Administration Dashboard
              </h1>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                href="/github"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#17171C] border border-[#BFC2C7]/25 hover:border-white text-white font-display font-semibold text-[12.5px]"
              >
                <GitBranch className="w-4 h-4 text-[#D7193F]" /> Connect GitHub Repo
              </Link>
              <Link
                href="/admin/studio"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#D7193F] text-white font-display font-semibold text-[12.5px]"
              >
                <Sparkles className="w-4 h-4" /> Open Super Admin Studio
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <SpotlightCard className="p-4">
              <div className="text-[10.5px] font-mono text-[#929292]">EMPLOYEES</div>
              <div className="font-display text-3xl font-bold text-white mt-1">
                <AnimatedCounter value={data.employees.length} />
              </div>
            </SpotlightCard>
            <SpotlightCard className="p-4">
              <div className="text-[10.5px] font-mono text-[#929292]">ROLES</div>
              <div className="font-display text-3xl font-bold text-white mt-1">
                <AnimatedCounter value={data.roles.length} />
              </div>
            </SpotlightCard>
            <SpotlightCard accent="crimson" className="p-4">
              <div className="text-[10.5px] font-mono text-[#929292]">PENDING APPROVALS</div>
              <div className="font-display text-3xl font-bold text-white mt-1">
                <AnimatedCounter value={data.approvals.filter((a) => a.status === "pending" || a.status === "in_review").length} />
              </div>
            </SpotlightCard>
            <SpotlightCard className="p-4">
              <div className="text-[10.5px] font-mono text-[#929292]">AUDIT EVENTS</div>
              <div className="font-display text-3xl font-bold text-white mt-1">
                <AnimatedCounter value={data.auditLogs.length} />
              </div>
            </SpotlightCard>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              { href: "/admin/employees", title: "Employees & Lifecycle", desc: "Onboard, invite, suspend, offboard, transfer", icon: Users },
              { href: "/admin/departments", title: "Departments & Designations", desc: "Create custom org designations and departments", icon: Building2 },
              { href: "/admin/roles", title: "Roles & RBAC Assignments", desc: "Assign technical access separately from titles", icon: KeyRound },
              { href: "/admin/approvals", title: "Approval Engine", desc: "Multi-stage workflow queue and audit history", icon: FileCheck2 },
              { href: "/admin/analytics", title: "Analytics & CSV Exports", desc: "Permission-checked operational reports", icon: BarChart3 },
              { href: "/admin/security", title: "Security & Audit", desc: "MFA status, immutable logs, integrations", icon: Lock },
            ].map((card) => {
              const Icon = card.icon;
              return (
                <Link key={card.href} href={card.href}>
                  <SpotlightCard className="p-5 h-full space-y-2">
                    <Icon className="w-5 h-5 text-[#D7193F]" />
                    <div className="font-display font-semibold text-white">{card.title}</div>
                    <p className="text-[12.5px] text-[#929292]">{card.desc}</p>
                  </SpotlightCard>
                </Link>
              );
            })}
          </div>
          <div className="flex items-center gap-2 text-[11.5px] font-mono text-[#929292]">
            <Shield className="w-3.5 h-3.5 text-[#D7193F]" />
            <span>Every administrative mutation is verified on the server and logged in Audit Logs.</span>
          </div>
        </PageTransition>
      )}
    </PortalShell>
  );
}
