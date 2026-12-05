"use client";

import React from "react";
import { motion } from "framer-motion";

export function NetworkIntelligenceBackdrop({
  className = "",
  intensity = "subtle",
}: {
  className?: string;
  intensity?: "subtle" | "medium";
}) {
  const nodes = [
    { cx: 120, cy: 90, r: 2.6 },
    { cx: 340, cy: 60, r: 2.2 },
    { cx: 580, cy: 140, r: 3.1 },
    { cx: 820, cy: 75, r: 2.4 },
    { cx: 1060, cy: 170, r: 2.8 },
    { cx: 210, cy: 260, r: 2.5 },
    { cx: 480, cy: 310, r: 2.2 },
    { cx: 760, cy: 270, r: 3.0 },
    { cx: 990, cy: 340, r: 2.4 },
    { cx: 150, cy: 440, r: 2.2 },
    { cx: 610, cy: 460, r: 2.6 },
    { cx: 900, cy: 490, r: 2.5 },
  ];

  const links = [
    [0, 1], [1, 2], [2, 3], [3, 4],
    [0, 5], [5, 6], [6, 7], [7, 8],
    [2, 6], [3, 7], [5, 9], [6, 10], [7, 11], [8, 11],
  ];

  const opacity = intensity === "medium" ? 0.35 : 0.18;

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none fixed inset-0 overflow-hidden z-0 ${className}`}
      style={{ opacity }}
    >
      <svg
        viewBox="0 0 1200 600"
        preserveAspectRatio="xMidYMid slice"
        className="w-full h-full"
      >
        <defs>
          <radialGradient id="netraBackdropGlow" cx="72%" cy="18%" r="55%">
            <stop offset="0%" stopColor="#BFC2C7" stopOpacity="0.16" />
            <stop offset="50%" stopColor="#D7193F" stopOpacity="0.05" />
            <stop offset="100%" stopColor="#090909" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="1200" height="600" fill="url(#netraBackdropGlow)" />
        {links.map(([a, b], idx) => (
          <line
            key={idx}
            x1={nodes[a].cx}
            y1={nodes[a].cy}
            x2={nodes[b].cx}
            y2={nodes[b].cy}
            stroke="#BFC2C7"
            strokeOpacity="0.18"
            strokeWidth="0.8"
          />
        ))}
        {links.slice(0, 6).map(([a, b], idx) => (
          <motion.circle
            key={`pulse-${idx}`}
            r="2"
            fill={idx === 2 ? "#D7193F" : "#FFFFFF"}
            initial={{ cx: nodes[a].cx, cy: nodes[a].cy, opacity: 0 }}
            animate={{
              cx: [nodes[a].cx, nodes[b].cx],
              cy: [nodes[a].cy, nodes[b].cy],
              opacity: [0, 0.9, 0],
            }}
            transition={{
              duration: 4 + idx * 0.7,
              repeat: Infinity,
              ease: "linear",
              delay: idx * 0.8,
            }}
          />
        ))}
        {nodes.map((n, idx) => (
          <circle
            key={idx}
            cx={n.cx}
            cy={n.cy}
            r={n.r}
            fill="#BFC2C7"
            fillOpacity="0.55"
          />
        ))}
      </svg>
    </div>
  );
}

export interface RadarEventPoint {
  id: string;
  label: string;
  severity: "info" | "warning" | "critical";
  angleDeg: number;
  distancePct: number; // 20 - 85
}

export function SecurityRadar({
  events,
  statusLabel = "NOMINAL",
}: {
  events: RadarEventPoint[];
  statusLabel?: string;
}) {
  return (
    <div className="relative flex flex-col items-center justify-center py-2">
      <div className="relative w-48 h-48">
        <svg viewBox="0 0 200 200" className="w-full h-full">
          <defs>
            <linearGradient id="radarSweep" x1="50%" y1="50%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#D7193F" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#BFC2C7" stopOpacity="0" />
            </linearGradient>
          </defs>
          {/* Concentric rings */}
          {[30, 56, 82].map((r) => (
            <circle
              key={r}
              cx="100"
              cy="100"
              r={r}
              fill="none"
              stroke="#BFC2C7"
              strokeOpacity="0.14"
              strokeWidth="1"
            />
          ))}
          <line x1="18" y1="100" x2="182" y2="100" stroke="#BFC2C7" strokeOpacity="0.1" strokeWidth="1" />
          <line x1="100" y1="18" x2="100" y2="182" stroke="#BFC2C7" strokeOpacity="0.1" strokeWidth="1" />

          {/* Sweeping radar sector */}
          <motion.g
            animate={{ rotate: 360 }}
            transition={{ duration: 7, repeat: Infinity, ease: "linear" }}
            style={{ transformOrigin: "100px 100px" }}
          >
            <path
              d="M 100 100 L 100 18 A 82 82 0 0 1 168 55 Z"
              fill="url(#radarSweep)"
            />
            <line
              x1="100"
              y1="100"
              x2="100"
              y2="18"
              stroke="#D7193F"
              strokeOpacity="0.7"
              strokeWidth="1.2"
            />
          </motion.g>

          {/* Real telemetry event markers */}
          {events.map((ev) => {
            const rad = (ev.angleDeg * Math.PI) / 180;
            const dist = (Math.min(85, Math.max(20, ev.distancePct)) / 100) * 82;
            const x = 100 + dist * Math.cos(rad);
            const y = 100 + dist * Math.sin(rad);
            const color =
              ev.severity === "critical"
                ? "#D7193F"
                : ev.severity === "warning"
                ? "#F59E0B"
                : "#BFC2C7";
            return (
              <g key={ev.id}>
                <circle cx={x} cy={y} r="6" fill={color} fillOpacity="0.2" />
                <circle cx={x} cy={y} r="2.8" fill={color}>
                  <title>{ev.label}</title>
                </circle>
              </g>
            );
          })}

          <circle cx="100" cy="100" r="3.5" fill="#FFFFFF" />
        </svg>
      </div>
      <div className="mt-2 flex items-center gap-2 text-[11px] font-mono text-[#BFC2C7]">
        <span
          className={`w-1.5 h-1.5 rounded-full ${
            events.some((e) => e.severity === "critical")
              ? "bg-[#D7193F]"
              : "bg-emerald-400"
          }`}
        />
        <span>{statusLabel}</span>
        <span className="text-[#929292]">· {events.length} active telemetry signals</span>
      </div>
    </div>
  );
}
