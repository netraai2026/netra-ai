import React from "react";
import { AbsoluteFill, Img, interpolate, useCurrentFrame } from "remotion";
import { fadeSceneEnvelope, SceneHeaderSlug, springIn } from "../ScenePrimitives";

const INFRA_ANCHORS = [
  { x: 260, y: 760, label: "ROUTERS" },
  { x: 540, y: 810, label: "SWITCHES" },
  { x: 820, y: 830, label: "FIREWALLS" },
  { x: 1100, y: 830, label: "VPN GATEWAYS" },
  { x: 1380, y: 810, label: "CLOUD VPC" },
  { x: 1660, y: 760, label: "DATABASES" },
];

export const Scene2IntroducingNetra: React.FC<{ durationFrames: number }> = ({
  durationFrames,
}) => {
  const frame = useCurrentFrame();
  const env = fadeSceneEnvelope(frame, durationFrames);

  const logoIn = springIn(frame, 10, 16);
  const planeIn = springIn(frame, 48, 18);
  const beamProgress = interpolate(frame, [70, 175], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const orbitRotate = interpolate(frame, [0, durationFrames], [0, 28]);

  return (
    <AbsoluteFill style={{ opacity: env }}>
      <SceneHeaderSlug code="SCENE 02 / 09" title="INTRODUCING NETRA-AI" />

      <svg viewBox="0 0 1920 1080" className="w-full h-full">
        <defs>
          <radialGradient id="coreHalo" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.16" />
            <stop offset="60%" stopColor="#ffffff" stopOpacity="0.03" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="intelPlane" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#18181d" stopOpacity="0.1" />
            <stop offset="50%" stopColor="#26262f" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#18181d" stopOpacity="0.1" />
          </linearGradient>
        </defs>

        {/* Subtle luminous halo behind logo */}
        <circle cx={960} cy={310} r={320} fill="url(#coreHalo)" opacity={logoIn} />

        {/* Subtle rotating orbital reticle */}
        <g
          transform={`translate(960, 310) rotate(${orbitRotate})`}
          opacity={0.28 * logoIn}
        >
          <ellipse
            cx={0}
            cy={0}
            rx={340}
            ry={110}
            fill="none"
            stroke="#e4e4e7"
            strokeWidth="1"
            strokeDasharray="6 10"
          />
        </g>

        {/* Unified Intelligence Layer Horizontal Plane */}
        <g opacity={planeIn} transform={`translate(0, ${(1 - planeIn) * 30})`}>
          <path
            d="M 220 555 L 1700 555 L 1810 610 L 110 610 Z"
            fill="url(#intelPlane)"
            stroke="#52525b"
            strokeOpacity="0.45"
            strokeWidth="1.5"
          />
          <text
            x={960}
            y={588}
            textAnchor="middle"
            fill="#e4e4e7"
            fontSize="16"
            fontWeight="500"
            letterSpacing="4.5"
            fontFamily="var(--font-mono), monospace"
          >
            UNIFIED MULTI-VENDOR INTELLIGENCE LAYER
          </text>
        </g>

        {/* Beams connecting intelligence layer down to every infrastructure domain */}
        {INFRA_ANCHORS.map((anchor, idx) => {
          const localBeam = Math.max(
            0,
            Math.min(1, beamProgress * 1.35 - idx * 0.08)
          );
          const targetY = 610 + (anchor.y - 610) * localBeam;
          const targetX = 960 + (anchor.x - 960) * localBeam;

          return (
            <g key={anchor.label}>
              <line
                x1={960}
                y1={610}
                x2={targetX}
                y2={targetY}
                stroke="#d4d4d8"
                strokeOpacity={0.35 * localBeam}
                strokeWidth="1.6"
              />
              {localBeam > 0.7 && (
                <g opacity={(localBeam - 0.7) / 0.3}>
                  <rect
                    x={anchor.x - 96}
                    y={anchor.y - 26}
                    width={192}
                    height={52}
                    rx={8}
                    fill="#121216"
                    stroke="#2c2c35"
                    strokeWidth="1.4"
                  />
                  <circle cx={anchor.x - 72} cy={anchor.y} r={4} fill="#f4f4f5" />
                  <text
                    x={anchor.x + 6}
                    y={anchor.y + 5}
                    textAnchor="middle"
                    fill="#d4d4d8"
                    fontSize="13"
                    fontWeight="500"
                    letterSpacing="1.6"
                    fontFamily="var(--font-mono), monospace"
                  >
                    {anchor.label}
                  </text>
                </g>
              )}
            </g>
          );
        })}
      </svg>

      {/* Original NETRA-AI Logo Image Reveal */}
      <div
        className="absolute inset-x-0 flex flex-col items-center pointer-events-none"
        style={{
          top: "175px",
          opacity: logoIn,
          transform: `scale(${0.88 + 0.12 * logoIn})`,
        }}
      >
        <Img
          src="/netra-logo.png"
          alt="NETRA-AI"
          style={{ width: 470, height: "auto", filter: "drop-shadow(0 0 24px rgba(255,255,255,0.12))" }}
        />
        <div
          className="mt-4 text-[15px] tracking-[0.26em] text-[#a1a1aa] uppercase font-mono"
          style={{ opacity: planeIn }}
        >
          AI-DRIVEN NETWORK COMPLIANCE & SECURITY INTELLIGENCE
        </div>
      </div>
    </AbsoluteFill>
  );
};
