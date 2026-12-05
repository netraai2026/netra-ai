import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import {
  ExplainerPacket,
  ExplainerSceneHeader,
  fadeEnvelope,
  springProgress,
} from "../ExplainerPrimitives";
import { NETRA_PALETTE } from "../data/explainer-scenes";

const INTELLIGENCE_LAYERS = [
  "Multi-vendor auditing",
  "Compliance intelligence",
  "Attack-path analysis",
  "Insider threat intelligence",
  "Identity & access analysis",
];

const REMEDIATION_STAGES = [
  {
    step: "BEFORE",
    title: "Exposed Path",
    detail: "Guest VLAN 40 → FW-DC-01 (#118) → SRV-CUST-01",
    accent: NETRA_PALETTE.crimson,
  },
  {
    step: "RECOMMENDATION",
    title: "Policy Hardening",
    detail: "Deny Guest-to-Vault & enable session-end logging",
    accent: NETRA_PALETTE.silver,
  },
  {
    step: "VALIDATION",
    title: "Isolated Sandbox",
    detail: "Tested against 248 assets in simulated twin",
    accent: NETRA_PALETTE.white,
  },
  {
    step: "RESULT",
    title: "Verified Protection",
    detail: "0 exposed paths · 100% compliance (Simulated)",
    accent: NETRA_PALETTE.emerald,
  },
];

export const Scene7UnifiedRemediation: React.FC<{ durationFrames: number }> = ({
  durationFrames,
}) => {
  const frame = useCurrentFrame();
  const env = fadeEnvelope(frame, durationFrames);

  const flowProgress = interpolate(frame, [15, 165], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const enginePulse = 0.7 + 0.3 * Math.sin(frame * 0.12);

  return (
    <AbsoluteFill style={{ opacity: env }}>
      <ExplainerSceneHeader
        code="SCENE 07 / 08"
        title="UNIFIED INTELLIGENCE AND REMEDIATION"
        accent="emerald"
      />

      <div className="w-full h-full px-16 pt-28 pb-32 flex flex-col justify-between">
        {/* Top Half: 5 Intelligence Layers Flowing into NETRA-AI Engine */}
        <div className="relative h-[46%]">
          <svg viewBox="0 0 1790 360" className="w-full h-full">
            {INTELLIGENCE_LAYERS.map((layer, idx) => {
              const y = 38 + idx * 72;
              const s = springProgress(frame, idx * 10, 17);
              return (
                <g key={layer} opacity={s}>
                  <rect
                    x={20}
                    y={y - 24}
                    width={430}
                    height={48}
                    rx={8}
                    fill={NETRA_PALETTE.graphite}
                    stroke="#2f2f2f"
                  />
                  <text
                    x={44}
                    y={y + 6}
                    fill={NETRA_PALETTE.white}
                    fontSize="16"
                    fontWeight="500"
                  >
                    {layer}
                  </text>

                  <path
                    d={`M 450 ${y} C 670 ${y}, 740 180, 960 180`}
                    fill="none"
                    stroke={NETRA_PALETTE.silver}
                    strokeOpacity={0.35 + flowProgress * 0.4}
                    strokeWidth={1.8}
                  />
                  {flowProgress > 0.3 && (
                    <ExplainerPacket
                      x1={450}
                      y1={y}
                      x2={960}
                      y2={180}
                      progress={frame / 50 + idx * 0.18}
                      color={NETRA_PALETTE.white}
                      radius={4}
                    />
                  )}
                </g>
              );
            })}

            {/* Central NETRA-AI Intelligence Engine */}
            <g transform="translate(1240, 180)">
              <rect
                x={-280}
                y={-90}
                width={560}
                height={180}
                rx={16}
                fill={NETRA_PALETTE.graphite}
                stroke={NETRA_PALETTE.white}
                strokeOpacity={0.45 * enginePulse}
                strokeWidth={1.8}
              />
              <text
                x={0}
                y={-26}
                textAnchor="middle"
                fill={NETRA_PALETTE.grey}
                fontSize="12"
                fontFamily="var(--font-mono), monospace"
                letterSpacing="3"
              >
                CORRELATION &amp; PRIORITISATION CORE
              </text>
              <text
                x={0}
                y={12}
                textAnchor="middle"
                fill={NETRA_PALETTE.white}
                fontSize="26"
                fontWeight="600"
                letterSpacing="2"
              >
                NETRA-AI INTELLIGENCE ENGINE
              </text>
              <text
                x={0}
                y={46}
                textAnchor="middle"
                fill={NETRA_PALETTE.silver}
                fontSize="14"
              >
                Unified Risk Graph · Policy Simulation · Remediation Readiness
              </text>
            </g>
          </svg>
        </div>

        {/* Bottom Half: BEFORE -> RECOMMENDATION -> VALIDATION -> RESULT */}
        <div>
          <div className="mb-3 flex items-center justify-between">
            <span
              className="text-[12px] font-mono tracking-[0.18em]"
              style={{ color: NETRA_PALETTE.grey }}
            >
              ISOLATED SIMULATED REMEDIATION WORKFLOW (PRE-DEPLOYMENT)
            </span>
          </div>
          <div className="grid grid-cols-4 gap-5">
            {REMEDIATION_STAGES.map((stage, idx) => {
              const s = springProgress(frame, 180 + idx * 52, 16);
              return (
                <div
                  key={stage.step}
                  style={{
                    opacity: s,
                    transform: `translateY(${(1 - s) * 18}px)`,
                    backgroundColor: NETRA_PALETTE.graphite,
                    borderColor: stage.accent,
                  }}
                  className="p-5 rounded-xl border flex flex-col justify-between min-h-[152px]"
                >
                  <div className="flex items-center justify-between">
                    <span
                      className="text-[11.5px] font-mono font-semibold tracking-[0.18em]"
                      style={{ color: stage.accent }}
                    >
                      {stage.step}
                    </span>
                    <span
                      className="text-[11px] font-mono"
                      style={{ color: NETRA_PALETTE.grey }}
                    >
                      0{idx + 1}
                    </span>
                  </div>
                  <div>
                    <div
                      className="text-[18px] font-semibold mb-1.5"
                      style={{ color: NETRA_PALETTE.white }}
                    >
                      {stage.title}
                    </div>
                    <p className="text-[13.5px]" style={{ color: NETRA_PALETTE.silver }}>
                      {stage.detail}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
