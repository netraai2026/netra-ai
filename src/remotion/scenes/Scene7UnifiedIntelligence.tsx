import React from "react";
import { AbsoluteFill, Img, interpolate, useCurrentFrame } from "remotion";
import {
  AnimatedPacket,
  fadeSceneEnvelope,
  SceneHeaderSlug,
  springIn,
} from "../ScenePrimitives";

const SIGNALS = [
  {
    id: "net-audit",
    label: "Network Auditing",
    metric: "184 Configs Parsed",
    x: 280,
    y: 230,
    crimson: false,
  },
  {
    id: "sw-fw",
    label: "Switch & Firewall Analysis",
    metric: "PAN-OS · IOS-XE · EOS",
    x: 230,
    y: 440,
    crimson: false,
  },
  {
    id: "compliance",
    label: "Compliance Intelligence",
    metric: "CIS · PCI-DSS · CERT-In",
    x: 280,
    y: 650,
    crimson: false,
  },
  {
    id: "attack-path",
    label: "Attack-Path Analysis",
    metric: "03 Critical Exposures",
    x: 1640,
    y: 310,
    crimson: true,
  },
  {
    id: "insider",
    label: "Insider Threat Intelligence",
    metric: "86% Correlation Confidence",
    x: 1640,
    y: 590,
    crimson: true,
  },
];

export const Scene7UnifiedIntelligence: React.FC<{ durationFrames: number }> = ({
  durationFrames,
}) => {
  const frame = useCurrentFrame();
  const env = fadeSceneEnvelope(frame, durationFrames);

  const coreIn = springIn(frame, 20, 16);
  const postureIn = springIn(frame, 185, 16);
  const pulse = 1 + 0.04 * Math.sin(frame * 0.12);

  return (
    <AbsoluteFill style={{ opacity: env }}>
      <SceneHeaderSlug code="SCENE 07 / 09" title="UNIFIED AI INTELLIGENCE" />

      <svg viewBox="0 0 1920 1080" className="w-full h-full">
        {/* Convergence Conduits flowing into Central Engine (960, 445) */}
        {SIGNALS.map((sig, idx) => {
          const p = springIn(frame, 14 + idx * 18, 16);
          const streamProgress = interpolate(frame, [45 + idx * 15, 140 + idx * 15], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          });
          const xEnd = sig.x + (960 - sig.x) * streamProgress;
          const yEnd = sig.y + (445 - sig.y) * streamProgress;

          return (
            <g key={sig.id}>
              <line
                x1={sig.x}
                y1={sig.y}
                x2={xEnd}
                y2={yEnd}
                stroke={sig.crimson ? "#e31b35" : "#52525b"}
                strokeOpacity={0.7}
                strokeWidth="2.2"
              />
              {streamProgress > 0.95 && (
                <AnimatedPacket
                  x1={sig.x}
                  y1={sig.y}
                  x2={960}
                  y2={445}
                  progress={frame / 48 + idx * 0.19}
                  color={sig.crimson ? "#e31b35" : "#f4f4f5"}
                  radius={4.8}
                />
              )}

              {/* Signal Domain Card */}
              <g
                transform={`translate(${sig.x}, ${sig.y}) scale(${0.86 + 0.14 * p})`}
                opacity={p}
              >
                <rect
                  x={-165}
                  y={-42}
                  width={330}
                  height={84}
                  rx={10}
                  fill="#121217"
                  stroke={sig.crimson ? "#e31b35" : "#2c2c35"}
                  strokeOpacity={sig.crimson ? 0.6 : 1}
                  strokeWidth="1.6"
                />
                <text x={0} y={-6} textAnchor="middle" fill="#f4f4f5" fontSize="17" fontWeight="600">
                  {sig.label}
                </text>
                <text
                  x={0}
                  y={20}
                  textAnchor="middle"
                  fill={sig.crimson ? "#fca5a5" : "#8e8e98"}
                  fontSize="12.5"
                  fontFamily="var(--font-mono), monospace"
                >
                  {sig.metric}
                </text>
              </g>
            </g>
          );
        })}

        {/* Central NETRA-AI Intelligence Core */}
        <g transform={`translate(960, 445) scale(${coreIn * pulse})`} opacity={coreIn}>
          <circle cx={0} cy={0} r={195} fill="#0e0e13" stroke="#2c2c36" strokeWidth="1.6" />
          <circle
            cx={0}
            cy={0}
            r={165}
            fill="none"
            stroke="#e4e4e7"
            strokeOpacity="0.25"
            strokeWidth="1.2"
            strokeDasharray="8 8"
          />
          <circle cx={0} cy={0} r={128} fill="#14141a" stroke="#3f3f4a" strokeWidth="1.4" />
        </g>

        {/* Bottom Unified Risk Posture Strip */}
        <g transform="translate(960, 840)" opacity={postureIn}>
          <rect
            x={-540}
            y={-56}
            width={1080}
            height={112}
            rx={12}
            fill="#111115"
            stroke="#2a2a33"
            strokeWidth="1.6"
          />
          <text x={-490} y={-14} fill="#71717a" fontSize="12" fontFamily="var(--font-mono), monospace">
            UNIFIED ENTERPRISE RISK ENGINE · NORTHSTAR FINANCIAL
          </text>
          <text x={-490} y={24} fill="#f4f4f5" fontSize="22" fontWeight="600">
            Risk Score: 74 / 100 (High) · Priority #1: FW-DC-01 Rule #118 + User Correlation
          </text>
          <rect x={340} y={-22} width={165} height={44} rx={8} fill="#241115" stroke="#e31b35" strokeOpacity="0.5" />
          <text x={422} y={5} textAnchor="middle" fill="#fca5a5" fontSize="13" fontWeight="600" fontFamily="var(--font-mono), monospace">
            ACTIONABLE QUEUE
          </text>
        </g>
      </svg>

      {/* Center Logo Inside Engine Core */}
      <div
        className="absolute inset-0 flex items-center justify-center pointer-events-none"
        style={{ paddingBottom: "190px", opacity: coreIn }}
      >
        <div className="flex flex-col items-center">
          <Img src="/netra-logo.png" alt="NETRA-AI" style={{ width: 200, height: "auto" }} />
          <span className="mt-2 text-[11px] font-mono tracking-[0.22em] text-[#8e8e98]">
            CORRELATION CORE
          </span>
        </div>
      </div>
    </AbsoluteFill>
  );
};
