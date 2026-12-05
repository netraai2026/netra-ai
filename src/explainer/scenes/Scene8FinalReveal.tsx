import React from "react";
import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import {
  ExplainerSceneHeader,
  fadeEnvelope,
  springProgress,
} from "../ExplainerPrimitives";
import {
  EXPLAINER_WORKFLOW_STAGES,
  NETRA_PALETTE,
} from "../data/explainer-scenes";

export const Scene8FinalReveal: React.FC<{ durationFrames: number }> = ({
  durationFrames,
}) => {
  const frame = useCurrentFrame();
  const env = fadeEnvelope(frame, durationFrames);

  const zoomOutScale = interpolate(frame, [0, 140], [1.14, 0.94], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const logoIn = springProgress(frame, 130, 16);
  const taglineIn = springProgress(frame, 190, 16);

  return (
    <AbsoluteFill style={{ opacity: env }}>
      <ExplainerSceneHeader
        code="SCENE 08 / 08"
        title="UNIFIED ENTERPRISE SECURITY INTELLIGENCE"
      />

      {/* Zooming Out Enterprise Network Halo */}
      <div
        className="absolute inset-0 flex items-center justify-center pointer-events-none"
        style={{
          transform: `scale(${zoomOutScale})`,
          opacity: interpolate(frame, [0, 140, 260], [0.55, 0.3, 0.16], {
            extrapolateRight: "clamp",
          }),
        }}
      >
        <svg viewBox="0 0 1920 1080" className="w-full h-full">
          <circle
            cx={960}
            cy={520}
            r={420}
            fill="none"
            stroke="#2c2c2c"
            strokeWidth={1.4}
            strokeDasharray="8 8"
          />
          <circle
            cx={960}
            cy={520}
            r={280}
            fill="none"
            stroke={NETRA_PALETTE.silver}
            strokeOpacity={0.28}
            strokeWidth={1.2}
          />
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
            const a = (i / 8) * Math.PI * 2;
            const x = 960 + Math.cos(a) * 420;
            const y = 520 + Math.sin(a) * 420;
            return (
              <g key={i}>
                <line
                  x1={960}
                  y1={520}
                  x2={x}
                  y2={y}
                  stroke="#333333"
                  strokeWidth={1.3}
                />
                <circle cx={x} cy={y} r={8} fill={NETRA_PALETTE.graphite} stroke={NETRA_PALETTE.silver} />
              </g>
            );
          })}
        </svg>
      </div>

      {/* 7-Stage Workflow Bar */}
      <div className="absolute inset-x-0 top-32 flex justify-center px-16">
        <div
          className="flex items-center gap-3 px-6 py-3 rounded-xl border"
          style={{
            backgroundColor: "rgba(23, 23, 23, 0.9)",
            borderColor: "#2c2c2c",
          }}
        >
          {EXPLAINER_WORKFLOW_STAGES.map((stage, idx) => {
            const active = springProgress(frame, 18 + idx * 14, 18);
            return (
              <React.Fragment key={stage}>
                <span
                  style={{ opacity: active, color: NETRA_PALETTE.white }}
                  className="text-[13px] font-mono tracking-[0.2em] font-semibold"
                >
                  {stage}
                </span>
                {idx < EXPLAINER_WORKFLOW_STAGES.length - 1 && (
                  <span style={{ color: NETRA_PALETTE.crimson, opacity: active }}>→</span>
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {/* Final Screen: Original NETRA-AI Logo + Title + Tagline */}
      <div className="absolute inset-0 flex flex-col items-center justify-center pt-10 pointer-events-none">
        <div
          style={{
            opacity: logoIn,
            transform: `scale(${0.92 + 0.08 * logoIn})`,
          }}
          className="flex flex-col items-center"
        >
          <Img
            src={staticFile("netra-logo.png")}
            alt="NETRA-AI"
            style={{ width: 440, height: "auto" }}
          />
          <h1
            className="mt-6 text-[22px] font-mono tracking-[0.32em] uppercase text-center"
            style={{ color: NETRA_PALETTE.silver }}
          >
            UNIFIED ENTERPRISE SECURITY INTELLIGENCE
          </h1>
        </div>

        <p
          style={{
            opacity: taglineIn,
            transform: `translateY(${(1 - taglineIn) * 14}px)`,
            color: NETRA_PALETTE.white,
          }}
          className="mt-6 text-[24px] font-normal tracking-wide text-center"
        >
          See the entire security environment. Understand the risks. Validate the protection.
        </p>
      </div>
    </AbsoluteFill>
  );
};
