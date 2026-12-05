import React from "react";
import { interpolate, spring } from "remotion";
import { EXPLAINER_SCENES, NETRA_PALETTE } from "./data/explainer-scenes";

export const EXPLAINER_FPS = 30;

export const EXPLAINER_SCENE_FRAMES = EXPLAINER_SCENES.map(
  (s) => s.durationSec * EXPLAINER_FPS
);

export const EXPLAINER_TOTAL_FRAMES = EXPLAINER_SCENE_FRAMES.reduce(
  (sum, f) => sum + f,
  0
); // 3600 frames = 120s

export function getExplainerSceneStarts(): number[] {
  const starts: number[] = [];
  let acc = 0;
  for (const len of EXPLAINER_SCENE_FRAMES) {
    starts.push(acc);
    acc += len;
  }
  return starts;
}

export function fadeEnvelope(localFrame: number, durationFrames: number): number {
  const fadeIn = interpolate(localFrame, [0, 18], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const fadeOut = interpolate(
    localFrame,
    [durationFrames - 18, durationFrames],
    [1, 0],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    }
  );
  return Math.min(fadeIn, fadeOut);
}

export function springProgress(
  frame: number,
  delayFrames = 0,
  damping = 18
): number {
  return spring({
    frame: Math.max(0, frame - delayFrames),
    fps: EXPLAINER_FPS,
    config: { damping, stiffness: 112, mass: 0.9 },
  });
}

interface SceneHeaderProps {
  code: string;
  title: string;
  accent?: "neutral" | "crimson" | "emerald";
  opacity?: number;
}

export const ExplainerSceneHeader: React.FC<SceneHeaderProps> = ({
  code,
  title,
  accent = "neutral",
  opacity = 1,
}) => {
  const dotColor =
    accent === "crimson"
      ? NETRA_PALETTE.crimson
      : accent === "emerald"
      ? NETRA_PALETTE.emerald
      : NETRA_PALETTE.silver;

  return (
    <div
      style={{ opacity }}
      className="absolute top-11 left-14 z-20 flex items-center gap-3 select-none"
    >
      <div
        className="flex items-center gap-2.5 px-3 py-1 rounded-md border"
        style={{
          backgroundColor: "rgba(23, 23, 23, 0.9)",
          borderColor: NETRA_PALETTE.graphiteBorder,
        }}
      >
        <span
          className="w-1.5 h-1.5 rounded-full"
          style={{ backgroundColor: dotColor }}
        />
        <span
          className="text-[12px] font-mono tracking-[0.18em]"
          style={{ color: NETRA_PALETTE.grey }}
        >
          {code}
        </span>
      </div>
      <span
        className="text-[13px] font-medium tracking-[0.16em] uppercase"
        style={{ color: NETRA_PALETTE.white }}
      >
        {title}
      </span>
    </div>
  );
};

interface PacketProps {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  progress: number;
  color?: string;
  radius?: number;
}

export const ExplainerPacket: React.FC<PacketProps> = ({
  x1,
  y1,
  x2,
  y2,
  progress,
  color = NETRA_PALETTE.silver,
  radius = 4,
}) => {
  const t = ((progress % 1) + 1) % 1;
  const cx = x1 + (x2 - x1) * t;
  const cy = y1 + (y2 - y1) * t;
  return (
    <g>
      <circle cx={cx} cy={cy} r={radius * 2.4} fill={color} opacity={0.18} />
      <circle cx={cx} cy={cy} r={radius} fill={color} opacity={0.95} />
    </g>
  );
};

/**
 * Clean vector hardware glyphs (Router, Switch, Firewall, VPN, Cloud, Database, User)
 * matching NETRA-AI's minimalist monochrome + crimson visual language.
 */
export const HardwareGlyph: React.FC<{
  kind: "router" | "switch" | "firewall" | "vpn" | "cloud" | "database" | "endpoint" | "user";
  x: number;
  y: number;
  stroke?: string;
  size?: number;
}> = ({ kind, x, y, stroke = NETRA_PALETTE.silver, size = 22 }) => {
  const half = size / 2;
  return (
    <g transform={`translate(${x - half}, ${y - half})`}>
      {kind === "router" && (
        <g fill="none" stroke={stroke} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round">
          <circle cx={half} cy={half} r={half * 0.78} />
          <path d={`M ${half} ${half * 0.35} L ${half} ${half * 1.65}`} />
          <path d={`M ${half * 0.35} ${half} L ${half * 1.65} ${half}`} />
        </g>
      )}
      {kind === "switch" && (
        <g fill="none" stroke={stroke} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round">
          <rect x={2} y={half * 0.48} width={size - 4} height={size * 0.52} rx={3} />
          <path d={`M ${half * 0.45} ${half * 0.9} L ${half * 1.55} ${half * 0.9}`} />
          <path d={`M ${half * 0.45} ${half * 1.15} L ${half * 1.55} ${half * 1.15}`} />
        </g>
      )}
      {kind === "firewall" && (
        <g fill="none" stroke={stroke} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round">
          <path d={`M ${half} 2 L ${size - 3} ${half * 0.55} V ${half * 1.1} C ${size - 3} ${half * 1.6} ${half} ${size - 2} ${half} ${size - 2} C ${half} ${size - 2} 3 ${half * 1.6} 3 ${half * 1.1} V ${half * 0.55} Z`} />
        </g>
      )}
      {kind === "vpn" && (
        <g fill="none" stroke={stroke} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round">
          <rect x={4} y={half * 0.9} width={size - 8} height={half * 0.9} rx={2.5} />
          <path d={`M ${half * 0.62} ${half * 0.9} V ${half * 0.58} A ${half * 0.38} ${half * 0.38} 0 0 1 ${half * 1.38} ${half * 0.58} V ${half * 0.9}`} />
        </g>
      )}
      {kind === "cloud" && (
        <g fill="none" stroke={stroke} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round">
          <path d={`M ${half * 0.55} ${half * 1.48} H ${half * 1.52} A ${half * 0.36} ${half * 0.36} 0 0 0 ${half * 1.55} ${half * 0.78} A ${half * 0.48} ${half * 0.48} 0 0 0 ${half * 0.62} ${half * 0.68} A ${half * 0.4} ${half * 0.4} 0 0 0 ${half * 0.55} ${half * 1.48} Z`} />
        </g>
      )}
      {kind === "database" && (
        <g fill="none" stroke={stroke} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round">
          <ellipse cx={half} cy={half * 0.45} rx={half * 0.66} ry={half * 0.24} />
          <path d={`M ${half * 0.34} ${half * 0.45} V ${half * 1.55} A ${half * 0.66} ${half * 0.24} 0 0 0 ${half * 1.66} ${half * 1.55} V ${half * 0.45}`} />
          <path d={`M ${half * 0.34} ${half} A ${half * 0.66} ${half * 0.24} 0 0 0 ${half * 1.66} ${half}`} />
        </g>
      )}
      {kind === "endpoint" && (
        <g fill="none" stroke={stroke} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round">
          <rect x={3} y={4} width={size - 6} height={size * 0.58} rx={2} />
          <path d={`M ${half * 0.65} ${size - 4} H ${half * 1.35}`} />
          <path d={`M ${half} ${size * 0.58 + 4} V ${size - 4}`} />
        </g>
      )}
      {kind === "user" && (
        <g fill="none" stroke={stroke} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round">
          <circle cx={half} cy={half * 0.62} r={half * 0.34} />
          <path d={`M ${half * 0.35} ${size - 3} C ${half * 0.35} ${half * 1.18} ${half * 1.65} ${half * 1.18} ${half * 1.65} ${size - 3}`} />
        </g>
      )}
    </g>
  );
};
