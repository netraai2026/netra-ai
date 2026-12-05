import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import {
  ExplainerPacket,
  ExplainerSceneHeader,
  fadeEnvelope,
  HardwareGlyph,
  springProgress,
} from "../ExplainerPrimitives";
import { NETRA_PALETTE } from "../data/explainer-scenes";

interface InfraNode {
  id: string;
  x: number;
  y: number;
  label: string;
  vendor: string;
  tag: string;
  kind: "router" | "switch" | "firewall" | "vpn" | "cloud" | "endpoint" | "database";
}

const ENTERPRISE_NODES: InfraNode[] = [
  { id: "rtr", x: 310, y: 310, label: "RTR-EDGE-01", vendor: "Cisco IOS-XE", tag: "CLI", kind: "router" },
  { id: "sw", x: 640, y: 245, label: "SW-CORE-01", vendor: "Arista EOS", tag: "SNMP", kind: "switch" },
  { id: "fw", x: 960, y: 310, label: "FW-DC-01", vendor: "Palo Alto PAN-OS", tag: "XML", kind: "firewall" },
  { id: "vpn", x: 455, y: 635, label: "VPN-GW-01", vendor: "FortiGate 200F", tag: "SYSLOG", kind: "vpn" },
  { id: "cloud", x: 1300, y: 255, label: "AWS-VPC-PROD", vendor: "Cloud Transit", tag: "API", kind: "cloud" },
  { id: "staff", x: 785, y: 675, label: "Employees (142)", vendor: "Managed Endpoints", tag: "EDR", kind: "endpoint" },
  { id: "db", x: 1490, y: 615, label: "SRV-CUST-01", vendor: "Sensitive Database", tag: "SQL", kind: "database" },
];

const CONNECTIONS: [number, number][] = [
  [0, 1],
  [1, 2],
  [2, 4],
  [3, 1],
  [5, 1],
  [2, 6],
  [4, 6],
  [3, 5],
];

export const Scene1Problem: React.FC<{ durationFrames: number }> = ({
  durationFrames,
}) => {
  const frame = useCurrentFrame();
  const env = fadeEnvelope(frame, durationFrames);

  const camScale = interpolate(frame, [0, durationFrames], [0.96, 1.04]);
  const camX = interpolate(frame, [0, durationFrames], [-18, 14]);
  const camY = interpolate(frame, [0, durationFrames], [8, -8]);
  const questionIn = springProgress(frame, 295, 16);

  return (
    <AbsoluteFill style={{ opacity: env }}>
      <ExplainerSceneHeader
        code="SCENE 01 / 08"
        title="THE ENTERPRISE SECURITY PROBLEM"
      />

      <div
        className="w-full h-full flex items-center justify-center"
        style={{ transform: `translate(${camX}px, ${camY}px) scale(${camScale})` }}
      >
        <svg viewBox="0 0 1920 1080" className="w-full h-full">
          <defs>
            <linearGradient id="s1Link" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#262626" stopOpacity="0.4" />
              <stop offset="50%" stopColor={NETRA_PALETTE.grey} stopOpacity="0.7" />
              <stop offset="100%" stopColor="#262626" stopOpacity="0.4" />
            </linearGradient>
          </defs>

          {/* Architectural network plane */}
          <path
            d="M 170 795 L 960 895 L 1750 795 L 1540 165 L 380 165 Z"
            fill={NETRA_PALETTE.graphite}
            fillOpacity="0.38"
            stroke="#262626"
            strokeWidth="1.5"
          />

          {/* Animated connections */}
          {CONNECTIONS.map(([aIdx, bIdx], idx) => {
            const a = ENTERPRISE_NODES[aIdx];
            const b = ENTERPRISE_NODES[bIdx];
            const reveal = interpolate(frame, [16 + idx * 12, 52 + idx * 12], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            });
            const isCriticalTraffic = idx === 2 || idx === 5;
            return (
              <g key={idx} opacity={reveal}>
                <line
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                  stroke={isCriticalTraffic ? NETRA_PALETTE.crimson : "url(#s1Link)"}
                  strokeOpacity={isCriticalTraffic ? 0.55 : 0.85}
                  strokeWidth={isCriticalTraffic ? 2.2 : 1.8}
                  strokeDasharray="6 6"
                />
                <ExplainerPacket
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                  progress={frame / 72 + idx * 0.19}
                  color={isCriticalTraffic ? NETRA_PALETTE.crimson : NETRA_PALETTE.silver}
                  radius={4.5}
                />
              </g>
            );
          })}

          {/* Fragmented Enterprise Infrastructure Nodes */}
          {ENTERPRISE_NODES.map((node, idx) => {
            const s = springProgress(frame, 8 + idx * 10, 17);
            const isDb = node.id === "db";
            const pulse = isDb ? 0.5 + 0.5 * Math.sin(frame * 0.12) : 0;

            return (
              <g
                key={node.id}
                transform={`translate(${node.x}, ${node.y}) scale(${0.86 + 0.14 * s})`}
                opacity={s}
              >
                {isDb && (
                  <rect
                    x={-118}
                    y={-48}
                    width={236}
                    height={96}
                    rx={12}
                    fill="none"
                    stroke={NETRA_PALETTE.crimson}
                    strokeWidth={1.6}
                    opacity={0.25 + pulse * 0.45}
                  />
                )}

                <rect
                  x={-108}
                  y={-38}
                  width={216}
                  height={76}
                  rx={10}
                  fill={NETRA_PALETTE.graphite}
                  stroke={isDb ? NETRA_PALETTE.crimson : "#2c2c2c"}
                  strokeWidth={isDb ? 1.8 : 1.3}
                />

                <HardwareGlyph
                  kind={node.kind}
                  x={-80}
                  y={0}
                  stroke={isDb ? NETRA_PALETTE.crimson : NETRA_PALETTE.silver}
                  size={24}
                />

                <text
                  x={-54}
                  y={-6}
                  fill={NETRA_PALETTE.white}
                  fontSize="14.5"
                  fontWeight="600"
                  fontFamily="var(--font-sans), sans-serif"
                >
                  {node.label}
                </text>
                <text
                  x={-54}
                  y={16}
                  fill={NETRA_PALETTE.grey}
                  fontSize="11.5"
                  fontFamily="var(--font-sans), sans-serif"
                >
                  {node.vendor}
                </text>

                <rect
                  x={52}
                  y={-28}
                  width={46}
                  height={18}
                  rx={4}
                  fill={NETRA_PALETTE.black}
                  stroke="#303030"
                />
                <text
                  x={75}
                  y={-15}
                  textAnchor="middle"
                  fill={NETRA_PALETTE.silver}
                  fontSize="9.5"
                  fontFamily="var(--font-mono), monospace"
                >
                  {node.tag}
                </text>
              </g>
            );
          })}

          {/* Central Strategic Question Callout */}
          <g
            transform={`translate(960, 488) scale(${0.92 + 0.08 * questionIn})`}
            opacity={questionIn}
          >
            <rect
              x={-370}
              y={-56}
              width={740}
              height={112}
              rx={12}
              fill="rgba(9, 9, 9, 0.94)"
              stroke={NETRA_PALETTE.crimson}
              strokeOpacity={0.7}
              strokeWidth={1.5}
            />
            <text
              x={0}
              y={-16}
              textAnchor="middle"
              fill={NETRA_PALETTE.crimson}
              fontSize="12"
              letterSpacing="3.2"
              fontFamily="var(--font-mono), monospace"
            >
              ISOLATED VISIBILITY · DISCONNECTED CONTROLS
            </text>
            <text
              x={0}
              y={18}
              textAnchor="middle"
              fill={NETRA_PALETTE.white}
              fontSize="21"
              fontWeight="500"
            >
              Is the entire security environment working together effectively?
            </text>
          </g>
        </svg>
      </div>
    </AbsoluteFill>
  );
};
