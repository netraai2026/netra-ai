import React from "react";
import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import {
  ExplainerPacket,
  ExplainerSceneHeader,
  fadeEnvelope,
  springProgress,
} from "../ExplainerPrimitives";
import { NETRA_PALETTE } from "../data/explainer-scenes";

const INFRA_DOMAINS = [
  { x: 250, y: 765, label: "ROUTERS" },
  { x: 535, y: 815, label: "SWITCHES" },
  { x: 820, y: 835, label: "FIREWALLS" },
  { x: 1105, y: 835, label: "VPN GATEWAYS" },
  { x: 1390, y: 815, label: "CLOUD VPC" },
  { x: 1670, y: 765, label: "DATABASES" },
];

export const Scene2Introducing: React.FC<{ durationFrames: number }> = ({
  durationFrames,
}) => {
  const frame = useCurrentFrame();
  const env = fadeEnvelope(frame, durationFrames);

  const logoIn = springProgress(frame, 10, 16);
  const layerIn = springProgress(frame, 54, 18);
  const beamProgress = interpolate(frame, [78, 195], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const orbitRotate = interpolate(frame, [0, durationFrames], [0, 26]);

  return (
    <AbsoluteFill style={{ opacity: env }}>
      <ExplainerSceneHeader code="SCENE 02 / 08" title="INTRODUCING NETRA-AI" />

      <svg viewBox="0 0 1920 1080" className="w-full h-full">
        <defs>
          <radialGradient id="s2Halo" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={NETRA_PALETTE.white} stopOpacity="0.14" />
            <stop offset="60%" stopColor={NETRA_PALETTE.silver} stopOpacity="0.03" />
            <stop offset="100%" stopColor={NETRA_PALETTE.black} stopOpacity="0" />
          </radialGradient>
          <linearGradient id="s2Layer" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={NETRA_PALETTE.graphite} stopOpacity="0.2" />
            <stop offset="50%" stopColor="#262626" stopOpacity="0.95" />
            <stop offset="100%" stopColor={NETRA_PALETTE.graphite} stopOpacity="0.2" />
          </linearGradient>
        </defs>

        <circle cx={960} cy={305} r={320} fill="url(#s2Halo)" opacity={logoIn} />

        {/* Orbital Reticle */}
        <g
          transform={`translate(960, 305) rotate(${orbitRotate})`}
          opacity={0.28 * logoIn}
        >
          <ellipse
            cx={0}
            cy={0}
            rx={350}
            ry={112}
            fill="none"
            stroke={NETRA_PALETTE.silver}
            strokeWidth="1"
            strokeDasharray="6 10"
          />
        </g>

        {/* NETRA-AI Intelligence Layer Plane */}
        <g opacity={layerIn} transform={`translate(0, ${(1 - layerIn) * 28})`}>
          <path
            d="M 220 555 L 1700 555 L 1810 612 L 110 612 Z"
            fill="url(#s2Layer)"
            stroke={NETRA_PALETTE.grey}
            strokeOpacity="0.45"
            strokeWidth="1.5"
          />
          <text
            x={960}
            y={589}
            textAnchor="middle"
            fill={NETRA_PALETTE.white}
            fontSize="16"
            fontWeight="500"
            letterSpacing="4.5"
            fontFamily="var(--font-mono), monospace"
          >
            NETRA-AI UNIFIED INTELLIGENCE LAYER
          </text>
        </g>

        {/* Beams connecting intelligence layer down to every infrastructure domain */}
        {INFRA_DOMAINS.map((anchor, idx) => {
          const localBeam = Math.max(
            0,
            Math.min(1, beamProgress * 1.35 - idx * 0.08)
          );
          const targetY = 612 + (anchor.y - 612) * localBeam;
          const targetX = 960 + (anchor.x - 960) * localBeam;

          return (
            <g key={anchor.label}>
              <line
                x1={960}
                y1={612}
                x2={targetX}
                y2={targetY}
                stroke={NETRA_PALETTE.silver}
                strokeOpacity={0.38}
                strokeWidth={1.6}
              />
              {localBeam > 0.9 && (
                <ExplainerPacket
                  x1={960}
                  y1={612}
                  x2={anchor.x}
                  y2={anchor.y}
                  progress={frame / 56 + idx * 0.17}
                  color={NETRA_PALETTE.white}
                  radius={3.5}
                />
              )}
              <g opacity={localBeam}>
                <rect
                  x={anchor.x - 94}
                  y={anchor.y - 22}
                  width={188}
                  height={44}
                  rx={8}
                  fill={NETRA_PALETTE.graphite}
                  stroke="#2f2f2f"
                />
                <text
                  x={anchor.x}
                  y={anchor.y + 5}
                  textAnchor="middle"
                  fill={NETRA_PALETTE.silver}
                  fontSize="12.5"
                  letterSpacing="2"
                  fontFamily="var(--font-mono), monospace"
                >
                  {anchor.label}
                </text>
              </g>
            </g>
          );
        })}
      </svg>

      {/* Original NETRA-AI Logo Reveal */}
      <div
        className="absolute inset-x-0 top-[195px] flex flex-col items-center pointer-events-none"
        style={{
          opacity: logoIn,
          transform: `scale(${0.9 + 0.1 * logoIn})`,
        }}
      >
        <Img
          src={staticFile("netra-logo.png")}
          alt="NETRA-AI"
          style={{ width: 420, height: "auto" }}
        />
        <p
          className="mt-4 text-[17px] tracking-[0.26em] uppercase"
          style={{ color: NETRA_PALETTE.silver }}
        >
          MULTI-VENDOR NETWORK SECURITY COMPLIANCE &amp; INTELLIGENCE
        </p>
      </div>
    </AbsoluteFill>
  );
};
