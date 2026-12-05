"use client";

import React from "react";
import {
  Activity,
  Network,
  FileCheck2,
  GitBranch,
  AlertTriangle,
  BarChart3,
  Share2,
  Router,
  Shield,
  FlaskConical,
  CheckCircle2,
  GraduationCap,
  Map,
  Search,
  ChevronDown,
  Play,
} from "lucide-react";
import { NetraLogo } from "@/components/brand/netra-logo";
import { NavSectionId } from "@/data/northstar-data";

interface SidebarProps {
  activeSection: NavSectionId;
  onSelectSection: (id: NavSectionId) => void;
  minimized?: boolean;
}

interface NavItem {
  id: NavSectionId;
  label: string;
  icon: React.ElementType;
  badge?: string;
  isWalkthrough?: boolean;
}

const NAV_GROUPS: { title: string; items: NavItem[] }[] = [
  {
    title: "OVERVIEW",
    items: [
      { id: "command-centre", label: "Command centre", icon: Activity },
      {
        id: "product-walkthrough",
        label: "PRODUCT WALKTHROUGH",
        icon: Play,
        badge: "2:00 FILM",
        isWalkthrough: true,
      },
    ],
  },
  {
    title: "INTELLIGENCE",
    items: [
      { id: "network-overview", label: "Network overview", icon: Network },
      { id: "configuration-audit", label: "Configuration audit", icon: FileCheck2 },
      { id: "attack-path", label: "Attack path analysis", icon: GitBranch },
      { id: "security-findings", label: "Security findings", icon: AlertTriangle, badge: "17" },
      { id: "risk-assessment", label: "Risk assessment", icon: BarChart3 },
    ],
  },
  {
    title: "ENGINEERING",
    items: [
      { id: "network-topology", label: "Network topology", icon: Share2 },
      { id: "router-explorer", label: "Router explorer", icon: Router },
      { id: "firewall-policies", label: "Firewall policies", icon: Shield },
      { id: "configuration-lab", label: "Configuration lab", icon: FlaskConical },
      { id: "remediation-validation", label: "Remediation validation", icon: CheckCircle2 },
    ],
  },
  {
    title: "LEARNING & RESEARCH",
    items: [
      { id: "training-centre", label: "Training centre", icon: GraduationCap },
      { id: "learning-roadmap", label: "Learning roadmap", icon: Map },
    ],
  },
];

export function Sidebar({
  activeSection,
  onSelectSection,
  minimized = false,
}: SidebarProps) {
  if (minimized) {
    return null;
  }

  return (
    <aside className="w-[238px] shrink-0 bg-[#0b0b0d] border-r border-[#1c1c21] flex flex-col h-screen select-none z-30">
      {/* Brand Header */}
      <div className="px-4 pt-3.5 pb-3 border-b border-[#19191e] flex items-center justify-center">
        <NetraLogo size="sm" />
      </div>

      {/* Workspace Selector */}
      <div className="px-3 pt-3 pb-2 space-y-2">
        <button
          type="button"
          className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg bg-[#121215] border border-[#222227] hover:border-[#32323a] transition-colors text-left"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-7 h-7 rounded-md bg-[#1c1c22] border border-[#2c2c34] flex items-center justify-center text-xs font-medium text-[#e4e4e7] shrink-0">
              N
            </div>
            <div className="min-w-0">
              <div className="text-[12px] font-medium text-[#f4f4f5] truncate">
                Northstar Financial
              </div>
              <div className="text-[10px] text-[#71717a] truncate">
                Enterprise workspace
              </div>
            </div>
          </div>
          <ChevronDown className="w-3.5 h-3.5 text-[#71717a] shrink-0" />
        </button>

        {/* Jump to... */}
        <button
          type="button"
          onClick={() => onSelectSection("product-walkthrough")}
          className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-[#0f0f12] border border-[#1e1e24] hover:border-[#2e2e36] text-[#71717a] transition-colors"
        >
          <span className="flex items-center gap-2 text-[11px]">
            <Search className="w-3.5 h-3.5" />
            <span>Jump to...</span>
          </span>
          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#18181d] border border-[#27272e] text-[#8e8e98]">
            ⌘K
          </span>
        </button>
      </div>

      {/* Navigation Groups */}
      <nav className="flex-1 overflow-y-auto px-2.5 py-2 space-y-4">
        {NAV_GROUPS.map((group) => (
          <div key={group.title}>
            <div className="px-2 pb-1.5 text-[10px] font-medium tracking-[0.13em] text-[#5c5c66] uppercase">
              {group.title}
            </div>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectSection(item.id)}
                    className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-md text-[12px] transition-colors ${
                      isActive
                        ? "bg-[#191114] text-[#f4f4f5] border border-[#e31b35]/30"
                        : item.isWalkthrough
                        ? "text-[#e4e4e7] hover:bg-[#141418] border border-transparent hover:border-[#25252c]"
                        : "text-[#9ca3af] hover:text-[#f4f4f5] hover:bg-[#131317] border border-transparent"
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon
                        className={`w-3.5 h-3.5 shrink-0 ${
                          isActive || item.isWalkthrough
                            ? "text-[#e31b35]"
                            : "text-[#6b7280]"
                        }`}
                      />
                      <span
                        className={`truncate ${
                          item.isWalkthrough
                            ? "text-[11px] font-medium tracking-wider"
                            : ""
                        }`}
                      >
                        {item.label}
                      </span>
                    </span>
                    {item.badge && (
                      <span
                        className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${
                          item.isWalkthrough
                            ? "bg-[#e31b35]/15 text-[#f87171] border border-[#e31b35]/30 text-[9px] tracking-wider"
                            : "bg-[#221216] text-[#f87171] border border-[#e31b35]/25"
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Bottom Environment & User Profile */}
      <div className="border-t border-[#19191e] p-3 space-y-2.5 bg-[#0a0a0c]">
        <div className="flex items-center justify-between px-1 text-[11px]">
          <span className="flex items-center gap-2 text-[#9ca3af]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#71717a]" />
            <span>Demo environment</span>
          </span>
          <span className="text-[9px] font-mono tracking-wider text-[#64646d] uppercase">
            ISOLATED
          </span>
        </div>
        <button
          type="button"
          className="w-full flex items-center justify-between px-1.5 py-1 rounded-md hover:bg-[#141418] transition-colors"
        >
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-full bg-[#1e1e24] border border-[#2d2d35] flex items-center justify-center text-[10px] font-medium text-[#e4e4e7]">
              AM
            </div>
            <div className="text-left">
              <div className="text-[12px] font-medium text-[#e4e4e7] leading-tight">
                Alex Morgan
              </div>
              <div className="text-[10px] text-[#71717a] leading-tight">
                Security engineer
              </div>
            </div>
          </div>
          <ChevronDown className="w-3.5 h-3.5 text-[#71717a]" />
        </button>
      </div>
    </aside>
  );
}
