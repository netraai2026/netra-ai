"use client";

import React from "react";
import { HelpCircle, Bell, ChevronDown, Play, X } from "lucide-react";
import { NavSectionId } from "@/data/northstar-data";

const SECTION_LABELS: Record<NavSectionId, string> = {
  "command-centre": "Network Intelligence",
  "product-walkthrough": "Product Walkthrough",
  "network-overview": "Network Overview",
  "configuration-audit": "Configuration Audit",
  "attack-path": "Attack Path Analysis",
  "security-findings": "Security Findings",
  "risk-assessment": "Risk Assessment",
  "network-topology": "Network Topology",
  "router-explorer": "Router Explorer",
  "firewall-policies": "Firewall Policies",
  "configuration-lab": "Configuration Lab",
  "remediation-validation": "Remediation Validation",
  "training-centre": "Training Centre",
  "learning-roadmap": "Learning Roadmap",
};

interface TopHeaderProps {
  activeSection: NavSectionId;
  isPresentation?: boolean;
  onLaunchWalkthrough: () => void;
  onExitPresentation?: () => void;
}

export function TopHeader({
  activeSection,
  isPresentation = false,
  onLaunchWalkthrough,
  onExitPresentation,
}: TopHeaderProps) {
  return (
    <header className="h-12 shrink-0 bg-[#0b0b0d] border-b border-[#1c1c21] px-5 flex items-center justify-between select-none">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-[12px]">
        <span className="text-[#71717a]">Workspace</span>
        <span className="text-[#3f3f46]">/</span>
        <span className="text-[#e4e4e7] font-medium">
          {SECTION_LABELS[activeSection]}
        </span>
        {isPresentation && (
          <span className="ml-2 px-2 py-0.5 rounded bg-[#181214] border border-[#e31b35]/35 text-[10px] font-mono tracking-wider text-[#f87171] uppercase">
            Cinematic Presentation · Simulated Data
          </span>
        )}
      </div>

      {/* Right Status & Controls */}
      <div className="flex items-center gap-3">
        {isPresentation && onExitPresentation ? (
          <button
            type="button"
            onClick={onExitPresentation}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-[#16161a] hover:bg-[#1f1f25] border border-[#2c2c34] text-[11px] font-medium tracking-wider text-[#f4f4f5] transition-colors"
          >
            <X className="w-3.5 h-3.5 text-[#e31b35]" />
            EXIT PRESENTATION
          </button>
        ) : (
          <button
            type="button"
            onClick={onLaunchWalkthrough}
            className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#141418] hover:bg-[#1b1b21] border border-[#27272e] text-[11px] font-medium text-[#e4e4e7] transition-colors"
          >
            <Play className="w-3 h-3 text-[#e31b35] fill-[#e31b35]" />
            Product Walkthrough
          </button>
        )}

        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#121215] border border-[#232329] text-[11px] text-[#a1a1aa]">
          <span className="w-1.5 h-1.5 rounded-full bg-[#71717a]" />
          <span>Demo environment</span>
        </div>

        <button
          type="button"
          aria-label="Help"
          className="p-1.5 rounded-md text-[#71717a] hover:text-[#e4e4e7] hover:bg-[#151519] transition-colors"
        >
          <HelpCircle className="w-4 h-4" />
        </button>

        <button
          type="button"
          aria-label="Notifications"
          className="p-1.5 rounded-md text-[#71717a] hover:text-[#e4e4e7] hover:bg-[#151519] transition-colors relative"
        >
          <Bell className="w-4 h-4" />
          <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-[#e31b35]" />
        </button>

        <div className="flex items-center gap-1.5 pl-1">
          <div className="w-6 h-6 rounded-full bg-[#1d1d22] border border-[#2d2d35] flex items-center justify-center text-[10px] font-medium text-[#e4e4e7]">
            AM
          </div>
          <ChevronDown className="w-3.5 h-3.5 text-[#71717a]" />
        </div>
      </div>
    </header>
  );
}
