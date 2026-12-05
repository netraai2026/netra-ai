"use client";

import React, { useState } from "react";
import { PortalShell } from "@/components/shell/portal-shell";
import { NetworkIntelligenceView } from "@/components/dashboard/network-intelligence-view";
import { SecondaryView } from "@/components/dashboard/secondary-views";
import { WalkthroughPlayer } from "@/components/walkthrough/walkthrough-player";
import { NavSectionId } from "@/data/northstar-data";
import { PageTransition } from "@/components/ui/motion-primitives";
import { Play, Network, Shield, AlertTriangle, GitBranch, Router } from "lucide-react";

const TABS: { id: NavSectionId; label: string; icon: React.ElementType }[] = [
  { id: "command-centre", label: "Network Topology", icon: Network },
  { id: "configuration-audit", label: "Config Audit", icon: Shield },
  { id: "attack-path", label: "Attack Paths", icon: GitBranch },
  { id: "security-findings", label: "Findings", icon: AlertTriangle },
  { id: "router-explorer", label: "Router Explorer", icon: Router },
  { id: "product-walkthrough", label: "2:00 Product Film", icon: Play },
];

export default function IntelligencePortalPage() {
  const [activeSection, setActiveSection] = useState<NavSectionId>("command-centre");

  return (
    <PortalShell>
      <PageTransition className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-[10px] font-mono tracking-[0.18em] uppercase text-[#929292]">
              NETRA SECURITY TELEMETRY · DEMO TOPOLOGY & CINEMATIC WALKTHROUGH
            </div>
            <h1 className="font-display text-2xl font-bold text-white mt-0.5">
              Security Intelligence & Posture Lab
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {TABS.map((t) => {
              const Icon = t.icon;
              const active = activeSection === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveSection(t.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] border transition-colors ${
                    active
                      ? "bg-[#D7193F] border-[#D7193F] text-white font-medium"
                      : "bg-[#171717] border-[#BFC2C7]/15 text-[#BFC2C7] hover:text-white"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl overflow-hidden border border-[#BFC2C7]/15 bg-[#09090b]">
          {activeSection === "product-walkthrough" ? (
            <WalkthroughPlayer onExit={() => setActiveSection("command-centre")} />
          ) : activeSection === "command-centre" ||
            activeSection === "network-overview" ||
            activeSection === "network-topology" ? (
            <NetworkIntelligenceView onNavigate={setActiveSection} />
          ) : (
            <SecondaryView section={activeSection} onNavigate={setActiveSection} />
          )}
        </div>
      </PageTransition>
    </PortalShell>
  );
}
