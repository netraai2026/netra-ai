import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import {
  ExplainerSceneHeader,
  fadeEnvelope,
  HardwareGlyph,
  springProgress,
} from "../ExplainerPrimitives";
import {
  NETRA_PALETTE,
  SIMULATED_AUDIT_FINDINGS,
} from "../data/explainer-scenes";

const CONFIG_DOMAINS = [
  { label: "Router configurations", device: "RTR-EDGE-01 · Cisco IOS-XE", kind: "router" as const, status: "DRIFT" },
  { label: "Switch security settings", device: "SW-CORE-01 · Arista EOS", kind: "switch" as const, status: "CHECKED" },
  { label: "Firewall policies", device: "FW-DC-01 · Palo Alto PAN-OS", kind: "firewall" as const, status: "CRITICAL" },
  { label: "VPN configurations", device: "VPN-GW-01 · FortiGate 200F", kind: "vpn" as const, status: "HIGH" },
  { label: "Cloud security settings", device: "AWS-VPC-PROD · ap-south-1", kind: "cloud" as const, status: "HIGH" },
];

export const Scene4Auditing: React.FC<{ durationFrames: number }> = ({
  durationFrames,
}) => {
  const frame = useCurrentFrame();
  const env = fadeEnvelope(frame, durationFrames);

  const scanY = interpolate(frame, [20, 320], [185, 845], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill style={{ opacity: env }}>
      <ExplainerSceneHeader
        code="SCENE 04 / 08"
        title="CONFIGURATION AUDITING AND COMPLIANCE"
        accent="crimson"
      />

      <div className="w-full h-full px-16 pt-28 pb-32 flex gap-10">
        {/* Left Column: 5 Multi-Vendor Configuration Domains */}
        <div className="w-[42%] flex flex-col gap-3.5 relative">
          <div className="flex items-center justify-between mb-1">
            <span
              className="text-[12px] font-mono tracking-[0.18em] uppercase"
              style={{ color: NETRA_PALETTE.grey }}
            >
              MULTI-VENDOR CONFIG INSPECTION (184 CONFIGS)
            </span>
          </div>

          {CONFIG_DOMAINS.map((domain, idx) => {
            const s = springProgress(frame, 10 + idx * 14, 17);
            const isCrit = domain.status === "CRITICAL";
            return (
              <div
                key={domain.label}
                style={{
                  opacity: s,
                  transform: `translateX(${(1 - s) * -28}px)`,
                  backgroundColor: NETRA_PALETTE.graphite,
                  borderColor: isCrit ? NETRA_PALETTE.crimson : "#262626",
                }}
                className="p-4 rounded-xl border flex items-center justify-between"
              >
                <div className="flex items-center gap-4">
                  <svg width="32" height="32" viewBox="0 0 32 32">
                    <HardwareGlyph
                      kind={domain.kind}
                      x={16}
                      y={16}
                      stroke={isCrit ? NETRA_PALETTE.crimson : NETRA_PALETTE.silver}
                      size={24}
                    />
                  </svg>
                  <div>
                    <div
                      className="text-[16px] font-semibold"
                      style={{ color: NETRA_PALETTE.white }}
                    >
                      {domain.label}
                    </div>
                    <div
                      className="text-[12.5px] font-mono"
                      style={{ color: NETRA_PALETTE.grey }}
                    >
                      {domain.device}
                    </div>
                  </div>
                </div>
                <span
                  className="px-2.5 py-1 rounded text-[11px] font-mono tracking-[0.14em]"
                  style={{
                    backgroundColor: isCrit
                      ? "rgba(215, 25, 63, 0.16)"
                      : "rgba(255, 255, 255, 0.06)",
                    color: isCrit ? NETRA_PALETTE.crimson : NETRA_PALETTE.silver,
                  }}
                >
                  {domain.status}
                </span>
              </div>
            );
          })}

          {/* Animated Scan Laser */}
          <div
            className="absolute inset-x-0 h-[2px] pointer-events-none"
            style={{
              top: scanY - 120,
              background: `linear-gradient(90deg, transparent, ${NETRA_PALETTE.crimson}, transparent)`,
              opacity: frame > 20 && frame < 340 ? 0.85 : 0,
            }}
          />
        </div>

        {/* Right Column: Simulated Audit & Compliance Findings */}
        <div className="w-[58%] flex flex-col gap-3">
          <div className="flex items-center justify-between mb-1">
            <span
              className="text-[12px] font-mono tracking-[0.18em] uppercase"
              style={{ color: NETRA_PALETTE.grey }}
            >
              SIMULATED FINDINGS &amp; COMPLIANCE CONTROLS
            </span>
            <span
              className="text-[11px] font-mono tracking-[0.14em]"
              style={{ color: NETRA_PALETTE.silver }}
            >
              PCI-DSS · CIS · SOC2 · NIST · ISO 27001
            </span>
          </div>

          {SIMULATED_AUDIT_FINDINGS.map((item, idx) => {
            const s = springProgress(frame, 68 + idx * 28, 16);
            const isCrit = item.severity === "CRITICAL";
            return (
              <div
                key={item.id}
                style={{
                  opacity: s,
                  transform: `translateY(${(1 - s) * 18}px)`,
                  backgroundColor: NETRA_PALETTE.graphite,
                  borderColor: isCrit ? NETRA_PALETTE.crimson : "#262626",
                }}
                className="px-5 py-3.5 rounded-xl border flex items-center justify-between"
              >
                <div className="flex flex-col gap-0.5 max-w-[74%]">
                  <div className="flex items-center gap-2.5">
                    <span
                      className="text-[14.5px] font-semibold"
                      style={{ color: NETRA_PALETTE.white }}
                    >
                      {item.category}
                    </span>
                    <span
                      className="text-[11px] font-mono"
                      style={{ color: NETRA_PALETTE.grey }}
                    >
                      · {item.device}
                    </span>
                  </div>
                  <p
                    className="text-[13px]"
                    style={{ color: NETRA_PALETTE.silver }}
                  >
                    {item.detail}
                  </p>
                </div>

                <div className="flex flex-col items-end gap-1.5">
                  <span
                    className="px-2.5 py-0.5 rounded text-[11px] font-mono font-semibold"
                    style={{
                      backgroundColor: isCrit
                        ? NETRA_PALETTE.crimson
                        : "rgba(191, 194, 199, 0.12)",
                      color: isCrit ? NETRA_PALETTE.white : NETRA_PALETTE.silver,
                    }}
                  >
                    {item.severity}
                  </span>
                  <span
                    className="text-[11px] font-mono"
                    style={{ color: NETRA_PALETTE.grey }}
                  >
                    {item.framework}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};
