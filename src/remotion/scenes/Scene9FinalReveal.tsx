import React from "react";
import { AbsoluteFill, Img, interpolate, useCurrentFrame } from "remotion";
import {
  AnimatedPacket,
  fadeSceneEnvelope,
  SceneHeaderSlug,
  springIn,
} from "../ScenePrimitives";
import { WORKFLOW_STAGES } from "@/data/northstar-data";

const CONSTELLATION = [
  { x: 260, y: 260, label: "RTR-EDGE-01" },
  { x: 520, y: 190, label: "SW-CORE-01" },
  { x: 1400, y: 190, label: "FW-DC-01" },
  { x: 1660, y: 260, label: "SRV-CUST-01" },
  { x: 300, y: 760, label: "VPN-GW-01" },
  { x: 1620, y: 760, label: "AWS-VPC-PROD" },
];

export const Scene9FinalReveal: React.FC<{ durationFrames: number }> = ({
  durationFrames,
}) => {
  const frame = useCurrentFrame();
  const env = fadeSceneEnvelope(frame, durationFrames);

  const zoomOut = interpolate(frame, [0, 140], [1.08, 1.0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const logoIn = springIn(frame, 18, 16);
  const titleIn = springIn(frame, 75, 16);
  const taglineIn = springIn(frame, 125, 16);

  return (
    <AbsoluteFill style={{ opacity: env }}>
      <SceneHeaderSlug
        code="SCENE 09 / 09"
        title="UNIFIED ENTERPRISE SECURITY INTELLIGENCE"
      />

      <div className="w-full h-full" style={{ transform: `scale(${zoomOut})` }}>
        <svg viewBox="0 0 1920 1080" className="w-full h-full">
          {/* Outer Unified Enterprise Constellation Connected to Center */}
          {CONSTELLATION.map((node, i) => {
            const p = springIn(frame, 8 + i * 10, 16);
            return (
              <g key={node.label} opacity={0.55 * p}>
                <line
                  x1={node.x}
                  y1={node.y}
                  x2={960}
                  y2={390}
                  stroke="#3f3f4a"
                  strokeWidth="1.4"
                />
                <AnimatedPacket
                  x1={node.x}
                  y1={node.y}
                  x2={960}
                  y2={390}
                  progress={frame / 90 + i * 0.16}
                  color="#a1a1aa"
                  radius={3}
                />
                <rect
                  x={node.x - 86}
                  y={node.y - 22}
                  width={172}
                  height={44}
                  rx={8}
                  fill="#101014"
                  stroke="#272730"
                />
                <text
                  x={node.x}
                  y={node.y + 5}
                  textAnchor="middle"
                  fill="#a1a1aa"
                  fontSize="12"
                  fontFamily="var(--font-mono), monospace"
                >
                  {node.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Center Final Brand Lockup + Workflow Strip */}
      <div className="absolute inset-0 flex flex-col items-center justify-center px-12 text-center pointer-events-none">
        <div
          style={{
            opacity: logoIn,
            transform: `scale(${0.92 + 0.08 * logoIn})`,
          }}
        >
          <Img
            src="/netra-logo.png"
            alt="NETRA-AI"
            style={{
              width: 430,
              height: "auto",
              filter: "drop-shadow(0 0 28px rgba(255,255,255,0.14))",
            }}
          />
        </div>

        <div
          style={{
            opacity: titleIn,
            transform: `translateY(${(1 - titleIn) * 16}px)`,
          }}
          className="mt-5 text-[22px] font-medium tracking-[0.28em] text-[#f4f4f5] uppercase"
        >
          UNIFIED ENTERPRISE SECURITY INTELLIGENCE
        </div>

        {/* 7-Stage Pipeline Strip */}
        <div className="mt-8 flex flex-wrap items-center justify-center gap-2.5">
          {WORKFLOW_STAGES.map((stage, idx) => {
            const stIn = springIn(frame, 40 + idx * 14, 15);
            return (
              <React.Fragment key={stage}>
                <div
                  style={{
                    opacity: stIn,
                    transform: `translateY(${(1 - stIn) * 10}px)`,
                  }}
                  className="px-4 py-2 rounded-md bg-[#121217] border border-[#2c2c35] text-[13px] font-mono tracking-[0.18em] text-[#f4f4f5]"
                >
                  {stage}
                </div>
                {idx < WORKFLOW_STAGES.length - 1 && (
                  <span
                    style={{ opacity: stIn }}
                    className="text-[#e31b35] font-mono text-[15px]"
                  >
                    →
                  </span>
                )}
              </React.Fragment>
            );
          })}
        </div>

        {/* Final Tagline */}
        <p
          style={{
            opacity: taglineIn,
            transform: `translateY(${(1 - taglineIn) * 12}px)`,
          }}
          className="mt-9 text-[22px] font-normal text-[#d4d4d8] tracking-wide"
        >
          &ldquo;See the entire security environment. Understand the risks. Validate the protection.&rdquo;
        </p>

        <div
          style={{ opacity: taglineIn * 0.7 }}
          className="mt-6 text-[11px] font-mono tracking-[0.18em] text-[#71717a] uppercase"
        >
          SIMULATED ENTERPRISE DEMONSTRATION · NORTHSTAR FINANCIAL MODEL
        </div>
      </div>
    </AbsoluteFill>
  );
};
