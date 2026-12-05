import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { fadeSceneEnvelope, SceneHeaderSlug, springIn } from "../ScenePrimitives";

const VENDOR_PANELS = [
  {
    vendor: "CISCO IOS-XE",
    device: "RTR-EDGE-01",
    lines: [
      "interface GigabitEthernet0/0/1",
      " ip access-group EDGE-IN in",
      " ! verify reverse-path",
      " logging buffered 65536",
    ],
    status: "PARSED",
  },
  {
    vendor: "ARISTA EOS",
    device: "SW-CORE-01",
    lines: [
      "vlan 40",
      " name GUEST-WIFI-LOWTRUST",
      "ip route 10.40.8.0/24 10.10.10.2",
      " ! trunk permits vlan 40 transit",
    ],
    status: "FLAGGED",
  },
  {
    vendor: "PALO ALTO PAN-OS 11.0.3",
    device: "FW-DC-01",
    lines: [
      "rule #118 Allow-Guest-Legacy-Transit",
      " from VLAN-40 -> Customer-Data ALLOW",
      " log-end: FALSE   (AUDIT GAP)",
      "rule #042 Temp-Vendor-2023 (0 hits / 214d)",
    ],
    status: "3 FINDINGS",
  },
];

const AUDIT_CARDS = [
  {
    title: "Excessive access permissions",
    detail: "Rule #118 permits Guest VLAN → Customer Data (TCP/443, 5432)",
    severity: "CRITICAL",
  },
  {
    title: "Unused firewall policies",
    detail: "14 zero-hit legacy rules (Rule #042 inactive 214 days)",
    severity: "MEDIUM",
  },
  {
    title: "Missing logging & drift",
    detail: "Session-end logging disabled on Rule #118 & #121 · TLS mismatch",
    severity: "HIGH",
  },
];

export const Scene4ConfigurationAuditing: React.FC<{ durationFrames: number }> = ({
  durationFrames,
}) => {
  const frame = useCurrentFrame();
  const env = fadeSceneEnvelope(frame, durationFrames);

  const zoom = interpolate(frame, [0, durationFrames], [0.95, 1.03]);
  const scanY = interpolate(frame, [35, 220], [180, 520], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill style={{ opacity: env }}>
      <SceneHeaderSlug
        code="SCENE 04 / 09"
        title="CONFIGURATION AUDITING"
        accent="crimson"
      />

      <div
        className="w-full h-full px-16 pt-28 pb-16 flex flex-col justify-between"
        style={{ transform: `scale(${zoom})` }}
      >
        {/* Top: Multi-Vendor Configuration Inspection Planes */}
        <div className="grid grid-cols-3 gap-6 relative">
          {VENDOR_PANELS.map((panel, idx) => {
            const p = springIn(frame, 12 + idx * 18, 16);
            const isCrimson = idx === 2;
            return (
              <div
                key={panel.device}
                style={{
                  opacity: p,
                  transform: `translateY(${(1 - p) * 26}px)`,
                }}
                className={`rounded-xl bg-[#111115] border p-5 relative overflow-hidden ${
                  isCrimson
                    ? "border-[#e31b35]/60"
                    : "border-[#26262f]"
                }`}
              >
                {/* Animated Laser Scan Sweep */}
                <div
                  className="absolute inset-x-0 h-[2px] pointer-events-none"
                  style={{
                    top: `${((scanY - 180) / 340) * 100}%`,
                    background: isCrimson
                      ? "linear-gradient(90deg, transparent, #e31b35, transparent)"
                      : "linear-gradient(90deg, transparent, #e4e4e7, transparent)",
                    opacity: frame > 35 && frame < 235 ? 0.85 : 0,
                  }}
                />

                <div className="flex items-center justify-between pb-3 border-b border-[#1e1e26]">
                  <div>
                    <div className="text-[11px] font-mono tracking-widest text-[#71717a]">
                      {panel.vendor}
                    </div>
                    <div className="text-[18px] font-semibold text-[#f4f4f5] mt-0.5">
                      {panel.device}
                    </div>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded text-[11px] font-mono ${
                      isCrimson
                        ? "bg-[#241115] text-[#e31b35] border border-[#e31b35]/35"
                        : "bg-[#1a1a21] text-[#d4d4d8] border border-[#2c2c35]"
                    }`}
                  >
                    {panel.status}
                  </span>
                </div>

                <div className="mt-4 space-y-2 font-mono text-[13px]">
                  {panel.lines.map((line, lIdx) => {
                    const highlightLine =
                      (idx === 2 && (lIdx === 0 || lIdx === 1 || lIdx === 2)) ||
                      (idx === 1 && lIdx === 3);
                    const hitHighlight = frame > 120 + lIdx * 18 && highlightLine;
                    return (
                      <div
                        key={lIdx}
                        className={`px-2.5 py-1.5 rounded transition-colors ${
                          hitHighlight
                            ? "bg-[#241115] text-[#fca5a5] border border-[#e31b35]/30"
                            : "bg-[#0c0c10] text-[#a1a1aa]"
                        }`}
                      >
                        {line}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {/* Bottom: Highlighted Security Findings & Frameworks */}
        <div className="space-y-4">
          <div className="flex items-center justify-between text-[12px] font-mono tracking-widest text-[#71717a] uppercase">
            <span>NORMALIZED AST · AI COMPLIANCE EVALUATION</span>
            <span>CIS BENCHMARK · PCI-DSS 4.0 · CERT-IN · DPDP SAFEGUARDS</span>
          </div>
          <div className="grid grid-cols-3 gap-5">
            {AUDIT_CARDS.map((card, i) => {
              const cIn = springIn(frame, 175 + i * 24, 16);
              return (
                <div
                  key={card.title}
                  style={{
                    opacity: cIn,
                    transform: `translateY(${(1 - cIn) * 20}px)`,
                  }}
                  className="rounded-xl bg-[#121216] border border-[#26262f] p-5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-mono text-[#8e8e98]">
                      FINDING 0{i + 1}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded text-[11px] font-mono ${
                        card.severity === "CRITICAL"
                          ? "bg-[#261116] text-[#e31b35] border border-[#e31b35]/40"
                          : "bg-[#1a1a20] text-[#d4d4d8] border border-[#2d2d36]"
                      }`}
                    >
                      {card.severity}
                    </span>
                  </div>
                  <div className="text-[17px] font-semibold text-[#f4f4f5] mt-2">
                    {card.title}
                  </div>
                  <p className="text-[13.5px] text-[#8e8e98] mt-1.5 leading-relaxed">
                    {card.detail}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
