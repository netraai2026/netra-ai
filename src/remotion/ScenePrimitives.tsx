import React from "react";
import { interpolate, spring } from "remotion";

export const FPS = 30;

export const SCENE_FRAMES = [
  480, // Scene 1: 16s
  300, // Scene 2: 10s
  330, // Scene 3: 11s
  390, // Scene 4: 13s
  420, // Scene 5: 14s
  420, // Scene 6: 14s
  420, // Scene 7: 14s
  420, // Scene 8: 14s
  420, // Scene 9: 14s
] as const;

export const TOTAL_VIDEO_FRAMES = SCENE_FRAMES.reduce((a, b) => a + b, 0); // 3600 frames = 120s

export function getSceneStartFrames(): number[] {
  const starts: number[] = [];
  let acc = 0;
  for (const len of SCENE_FRAMES) {
    starts.push(acc);
    acc += len;
  }
  return starts;
}

export function fadeSceneEnvelope(localFrame: number, durationFrames: number): number {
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

export function springIn(frame: number, delayFrames = 0, damping = 18): number {
  return spring({
    frame: Math.max(0, frame - delayFrames),
    fps: FPS,
    config: { damping, stiffness: 110, mass: 0.9 },
  });
}

interface SceneHeaderPillProps {
  code: string;
  title: string;
  accent?: "neutral" | "crimson" | "emerald";
  opacity?: number;
}

export const SceneHeaderSlug: React.FC<SceneHeaderPillProps> = ({
  code,
  title,
  accent = "neutral",
  opacity = 1,
}) => {
  const dotColor =
    accent === "crimson"
      ? "#e31b35"
      : accent === "emerald"
      ? "#22c55e"
      : "#a1a1aa";

  return (
    <div
      style={{ opacity }}
      className="absolute top-11 left-14 z-20 flex items-center gap-3 select-none"
    >
      <div className="flex items-center gap-2 px-3 py-1 rounded-md bg-[#111115]/90 border border-[#25252d]">
        <span
          className="w-1.5 h-1.5 rounded-full"
          style={{ backgroundColor: dotColor }}
        />
        <span className="text-[12px] font-mono tracking-[0.18em] text-[#8e8e98]">
          {code}
        </span>
      </div>
      <span className="text-[13px] font-medium tracking-[0.16em] text-[#e4e4e7] uppercase">
        {title}
      </span>
    </div>
  );
};

interface PacketDotProps {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  progress: number; // 0..1 repeating
  color?: string;
  radius?: number;
}

export const AnimatedPacket: React.FC<PacketDotProps> = ({
  x1,
  y1,
  x2,
  y2,
  progress,
  color = "#e4e4e7",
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
