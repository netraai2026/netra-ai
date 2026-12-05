import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import {
  AnimatedPacket,
  fadeSceneEnvelope,
  SceneHeaderSlug,
  springIn,
} from "../ScenePrimitives";

const SILO_NODES = [
  { id: "rtr", x: 310, y: 310, label: "RTR-EDGE-01", sub: "Cisco IOS-XE", tag: "CLI" },
  { id: "sw", x: 640, y: 240, label: "SW-CORE-01", sub: "Arista EOS", tag: "SNMP" },
  { id: "fw", x: 960, y: 310, label: "FW-DC-01", sub: "Palo Alto PAN-OS", tag: "XML" },
  { id: "vpn", x: 460, y: 630, label: "VPN-GW-01", sub: "FortiGate 200F", tag: "SYSLOG" },
  { id: "cloud", x: 1290, y: 260, label: "AWS-VPC-PROD", sub: "Cloud Transit", tag: "API" },
  { id: "staff", x: 780, y: 670, label: "Staff Endpoints", sub: "142 Hosts", tag: "EDR" },
  { id: "db", x: 1470, y: 610, label: "SRV-CUST-01", sub: "Customer Ledger DB", tag: "SQL" },
];

const LINKS: [number, number][] = [
  [0, 1],
  [1, 2],
  [2, 4],
  [3, 1],
  [5, 1],
  [2, 6],
  [4, 6],
];

export const Scene1EnterpriseProblem: React.FC<{ durationFrames: number }> = ({
  durationFrames,
}) => {
  const frame = useCurrentFrame();
  const env = fadeSceneEnvelope(frame, durationFrames);

  // Slow cinematic camera drift across the fragmented enterprise network
  const camScale = interpolate(frame, [0, durationFrames], [0.96, 1.04]);
  const camX = interpolate(frame, [0, durationFrames], [-22, 16]);
  const camY = interpolate(frame, [0, durationFrames], [10, -8]);

  // Question card reveal in second half of scene
  const questionIn = springIn(frame, 230, 16);

  return (
    <AbsoluteFill style={{ opacity: env }}>
      <SceneHeaderSlug code="SCENE 01 / 09" title="THE ENTERPRISE PROBLEM" />

      {/* Camera Layer */}
      <div
        className="w-full h-full flex items-center justify-center"
        style={{
          transform: `translate(${camX}px, ${camY}px) scale(${camScale})`,
        }}
      >
        <svg viewBox="0 0 1920 1080" className="w-full h-full">
          <defs>
            <linearGradient id="siloLink" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#3f3f46" stopOpacity="0.3" />
              <stop offset="50%" stopColor="#71717a" stopOpacity="0.65" />
              <stop offset="100%" stopColor="#3f3f46" stopOpacity="0.3" />
            </linearGradient>
          </defs>

          {/* Subtle isometric perspective platform */}
          <path
            d="M 180 790 L 960 890 L 1740 790 L 1540 170 L 380 170 Z"
            fill="#0d0d11"
            fillOpacity="0.55"
            stroke="#1e1e26"
            strokeWidth="1.5"
          />

          {/* Interconnected enterprise links */}
          {LINKS.map(([aIdx, bIdx], idx) => {
            const a = SILO_NODES[aIdx];
            const b = SILO_NODES[bIdx];
            const reveal = interpolate(frame, [20 + idx * 14, 58 + idx * 14], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            });
            return (
              <g key={idx} opacity={reveal}>
                <line
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                  stroke="url(#siloLink)"
                  strokeWidth="2"
                  strokeDasharray="6 6"
                />
                <AnimatedPacket
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                  progress={frame / 75 + idx * 0.21}
                  color={idx === 2 || idx === 5 ? "#e31b35" : "#d4d4d8"}
                  radius={4.5}
                />
              </g>
            );
          })}

          {/* Siloed Device Nodes with independent vendor rings */}
          {SILO_NODES.map((node, i) => {
            const p = springIn(frame, 12 + i * 16, 15);
            const pulse = 0.5 + 0.5 * Math.sin(frame * 0.08 + i * 1.4);
            const isSensitive = node.id === "fw" || node.id === "db";

            return (
              <g
                key={node.id}
                transform={`translate(${node.x}, ${node.y}) scale(${0.82 + 0.18 * p})`}
                opacity={p}
              >
                {/* Independent Silo Boundary Ring */}
                <circle
                  cx={0}
                  cy={0}
                  r={88 + pulse * 8}
                  fill="none"
                  stroke={isSensitive ? "#e31b35" : "#3f3f46"}
                  strokeOpacity={0.22 + pulse * 0.15}
                  strokeWidth="1.2"
                  strokeDasharray="4 6"
                />

                {/* Card Node */}
                <rect
                  x={-118}
                  y={-44}
                  width={236}
                  height={88}
                  rx={12}
                  fill="#121216"
                  stroke={isSensitive ? "#e31b35" : "#2b2b33"}
                  strokeOpacity={isSensitive ? 0.65 : 0.9}
                  strokeWidth="1.6"
                />
                <text
                  x={-94}
                  y={-8}
                  fill="#f4f4f5"
                  fontSize="19"
                  fontWeight="600"
                  fontFamily="var(--font-inter), sans-serif"
                >
                  {node.label}
                </text>
                <text
                  x={-94}
                  y={18}
                  fill="#8e8e98"
                  fontSize="14"
                  fontFamily="var(--font-inter), sans-serif"
                >
                  {node.sub}
                </text>

                {/* Isolated Telemetry Tag */}
                <rect
                  x={48}
                  y={-28}
                  width={54}
                  height={22}
                  rx={5}
                  fill="#1a1a21"
                  stroke="#2e2e38"
                />
                <text
                  x={75}
                  y={-13}
                  textAnchor="middle"
                  fill="#a1a1aa"
                  fontSize="11"
                  fontFamily="var(--font-mono), monospace"
                >
                  {node.tag}
                </text>
              </g>
            );
          })}

          {/* Central Unanswered Security Question */}
          <g
            transform={`translate(960, 495) scale(${0.92 + 0.08 * questionIn})`}
            opacity={questionIn}
          >
            <rect
              x={-350}
              y={-42}
              width={700}
              height={84}
              rx={12}
              fill="#0c0c10"
              fillOpacity="0.94"
              stroke="#e31b35"
              strokeOpacity="0.5"
              strokeWidth="1.5"
            />
            <circle cx={-314} cy={0} r={6} fill="#e31b35" />
            <text
              x={0}
              y={-4}
              textAnchor="middle"
              fill="#f4f4f5"
              fontSize="21"
              fontWeight="500"
              letterSpacing="0.5"
            >
              Fragmented visibility across 6 independent vendor silos
            </text>
            <text
              x={0}
              y={22}
              textAnchor="middle"
              fill="#8e8e98"
              fontSize="14"
              fontFamily="var(--font-mono), monospace"
            >
              IS THE ENTIRE ENVIRONMENT ACTUALLY SECURE?
            </text>
          </g>
        </svg>
      </div>
    </AbsoluteFill>
  );
};
