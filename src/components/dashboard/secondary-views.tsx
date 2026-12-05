"use client";

import React from "react";
import {
  AlertTriangle,
  ShieldCheck,
  CheckCircle2,
  Play,
  ArrowRight,
} from "lucide-react";
import {
  AUDIT_FINDINGS,
  FW_DC_01_RULES,
  INSIDER_BEHAVIOUR_DATA,
  NORTHSTAR_ASSETS,
  NavSectionId,
} from "@/data/northstar-data";

interface SecondaryViewProps {
  section: NavSectionId;
  onNavigate: (id: NavSectionId) => void;
}

export function SecondaryView({ section, onNavigate }: SecondaryViewProps) {
  return (
    <div className="p-6 space-y-5 max-w-[1440px] mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-[10px] font-mono tracking-[0.14em] text-[#64646d] uppercase">
            NORTHSTAR FINANCIAL · SIMULATED ENTERPRISE DATA
          </div>
          <h1 className="text-[22px] font-semibold tracking-tight text-[#f4f4f5] mt-1 capitalize">
            {section.replaceAll("-", " ")}
          </h1>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate("command-centre")}
            className="px-3 py-1.5 rounded-md bg-[#121215] border border-[#27272e] text-[12px] text-[#d4d4d8] hover:border-[#3b3b45]"
          >
            Back to Command centre
          </button>
          <button
            type="button"
            onClick={() => onNavigate("product-walkthrough")}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-[#e31b35] hover:bg-[#c8162d] text-[12px] font-medium text-white"
          >
            <Play className="w-3.5 h-3.5 fill-white" />
            Launch Product Walkthrough
          </button>
        </div>
      </div>

      {/* Policy & Audit Findings Matrix */}
      {(section === "configuration-audit" ||
        section === "security-findings" ||
        section === "firewall-policies" ||
        section === "configuration-lab") && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {AUDIT_FINDINGS.map((finding) => (
              <div
                key={finding.id}
                className="rounded-xl bg-[#111114] border border-[#222227] p-4 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono text-[#8e8e98]">
                    {finding.device} · {finding.ruleId}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-mono ${
                      finding.severity === "CRITICAL"
                        ? "bg-[#241115] text-[#e31b35] border border-[#e31b35]/35"
                        : "bg-[#1a1a20] text-[#d4d4d8] border border-[#2b2b33]"
                    }`}
                  >
                    {finding.severity}
                  </span>
                </div>
                <div className="text-[13.5px] font-medium text-[#f4f4f5]">
                  {finding.title}
                </div>
                <p className="text-[12px] text-[#8e8e98]">{finding.detail}</p>
                <div className="pt-1 flex items-center justify-between text-[11px] text-[#64646d]">
                  <span>{finding.framework}</span>
                  <span>{finding.status}</span>
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-xl bg-[#111114] border border-[#222227] overflow-hidden">
            <div className="px-4 py-3 border-b border-[#1c1c21] text-[12px] font-medium text-[#e4e4e7]">
              FW-DC-01 Policy Table (Simulated PAN-OS 11.0.3)
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[12px]">
                <thead className="bg-[#0d0d10] text-[#71717a] text-[10px] uppercase tracking-wider">
                  <tr>
                    <th className="px-4 py-2.5">Rule</th>
                    <th className="px-4 py-2.5">Source</th>
                    <th className="px-4 py-2.5">Destination</th>
                    <th className="px-4 py-2.5">Service</th>
                    <th className="px-4 py-2.5">Logging</th>
                    <th className="px-4 py-2.5">Assessment</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1b1b20]">
                  {FW_DC_01_RULES.map((r) => (
                    <tr key={r.id} className="hover:bg-[#151519]">
                      <td className="px-4 py-2.5 font-mono text-[#f4f4f5]">
                        {r.id} · {r.name}
                      </td>
                      <td className="px-4 py-2.5 text-[#a1a1aa]">{r.source}</td>
                      <td className="px-4 py-2.5 text-[#a1a1aa]">
                        {r.destination}
                      </td>
                      <td className="px-4 py-2.5 font-mono text-[#a1a1aa]">
                        {r.service}
                      </td>
                      <td className="px-4 py-2.5">
                        {r.logging ? (
                          <span className="text-[#d4d4d8]">Enabled</span>
                        ) : (
                          <span className="text-[#e31b35]">Disabled</span>
                        )}
                      </td>
                      <td className="px-4 py-2.5 text-[#8e8e98]">
                        {r.flag ?? "Compliant"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Attack-Path, Risk, Insider, Remediation & Asset views */}
      {section !== "configuration-audit" &&
        section !== "security-findings" &&
        section !== "firewall-policies" &&
        section !== "configuration-lab" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="lg:col-span-2 rounded-xl bg-[#111114] border border-[#222227] p-5 space-y-4">
              <div className="text-[11px] font-mono uppercase tracking-wider text-[#64646d]">
                ENTERPRISE ASSET INVENTORY · SIMULATED
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {NORTHSTAR_ASSETS.map((asset) => (
                  <div
                    key={asset.id}
                    className={`p-3 rounded-lg border bg-[#0d0d10] ${
                      asset.status === "risk"
                        ? "border-[#e31b35]/40"
                        : "border-[#202026]"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[12.5px] font-medium text-[#f4f4f5]">
                        {asset.name}
                      </span>
                      <span className="text-[10px] font-mono text-[#71717a]">
                        {asset.ip}
                      </span>
                    </div>
                    <div className="text-[11px] text-[#8e8e98] mt-1">
                      {asset.vendorModel}
                    </div>
                    <div className="text-[10px] text-[#64646d] mt-1">
                      Zone: {asset.zone}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl bg-[#111114] border border-[#222227] p-5 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-mono uppercase tracking-wider text-[#64646d]">
                  CORRELATED POSTURE
                </span>
                <AlertTriangle className="w-4 h-4 text-[#e31b35]" />
              </div>
              <div className="space-y-2.5 text-[12px]">
                <div className="p-3 rounded-lg bg-[#0d0d10] border border-[#222227]">
                  <div className="text-[#f4f4f5] font-medium">
                    Modeled Attack Path
                  </div>
                  <div className="text-[#8e8e98] mt-1">
                    VLAN 40 - Guest → SW-CORE-01 → FW-DC-01 (#118) → SRV-CUST-01
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-[#0d0d10] border border-[#222227]">
                  <div className="text-[#f4f4f5] font-medium">
                    Behavioural Signal ({INSIDER_BEHAVIOUR_DATA.displayName})
                  </div>
                  <div className="text-[#8e8e98] mt-1">
                    {INSIDER_BEHAVIOUR_DATA.statusLabel} · Confidence{" "}
                    {INSIDER_BEHAVIOUR_DATA.confidence}%
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-[#0d0d10] border border-[#222227]">
                  <div className="flex items-center gap-1.5 text-[#f4f4f5] font-medium">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#22c55e]" />
                    Sandbox Remediation Ready
                  </div>
                  <div className="text-[#8e8e98] mt-1 flex items-center justify-between">
                    <span>PATCH-FW-DC-01-R118 validated</span>
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#22c55e]" />
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate("product-walkthrough")}
                className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg bg-[#16161b] hover:bg-[#1c1c22] border border-[#2a2a33] text-[12px] text-[#f4f4f5]"
              >
                <span>Open 2-minute explainer video</span>
                <ArrowRight className="w-4 h-4 text-[#e31b35]" />
              </button>
            </div>
          </div>
        )}
    </div>
  );
}
