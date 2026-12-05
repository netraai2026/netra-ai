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

interface DiscoveredNode {
  id: string;
  name: string;
  vendor: string;
  x: number;
  y: number;
  wave: number;
  kind: "router" | "switch" | "firewall" | "vpn" | "cloud" | "database" | "endpoint";
}

const DISCOVERED_TOPOLOGY: DiscoveredNode[] = [
  { id: "internet", name: "Internet", vendor: "WAN Transit", x: 240, y: 500, wave: 1, kind: "cloud" },
  { id: "rtr", name: "RTR-EDGE-01", vendor: "Cisco IOS-XE", x: 520, y: 500, wave: 1, kind: "router" },
  { id: "sw", name: "SW-CORE-01", vendor: "Arista EOS", x: 840, y: 500, wave: 1, kind: "switch" },
  { id: "vlan", name: "VLAN 40 - Guest", vendor: "Aruba ClearPass", x: 840, y: 270, wave: 2, kind: "endpoint" },
  { id: "staff", name: "Staff Endpoints", vendor: "142 Workstations", x: 840, y: 730, wave: 2, kind: "endpoint" },
  { id: "fw", name: "FW-DC-01", vendor: "Palo Alto PAN-OS", x: 1180, y: 500, wave: 2, kind: "firewall" },
  { id: "vpn", name: "VPN-GW-01", vendor: "FortiGate 200F", x: 1180, y: 270, wave: 3, kind: "vpn" },
  { id: "cloud", name: "AWS-VPC-PROD", vendor: "ap-south-1 Transit", x: 1520, y: 270, wave: 3, kind: "cloud" },
  { id: "db", name: "SRV-CUST-01", vendor: "Customer Data DB", x: 1520, y: 500, wave: 3, kind: "database" },
];

const TOPOLOGY_EDGES: [number, number][] = [
  [0, 1],
  [1, 2],
  [3, 2],
  [4, 2],
  [2, 5],
  [6, 5],
  [5, 8],
  [6, 7],
  [7, 8],
];

export const Scene3Discovery: React.FC<{ durationFrames: number }> = ({
  durationFrames,
}) => {
  const frame = useCurrentFrame();
  const env = fadeEnvelope(frame, durationFrames);

  const radarRadius = interpolate(frame, [10, 270], [80, 1450], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const assetCount = Math.min(248, Math.round(interpolate(frame, [20, 280], [0, 248], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  })));

  return (
    <AbsoluteFill style={{ opacity: env }}>
      <ExplainerSceneHeader code="SCENE 03 / 08" title="INFRASTRUCTURE DISCOVERY" />

      {/* Discovery Counter Pill */}
      <div
        className="absolute top-11 right-14 z-20 px-4 py-2 rounded-lg border flex items-center gap-4"
        style={{
          backgroundColor: "rgba(23, 23, 23, 0.92)",
          borderColor: "#262626",
        }}
      >
        <span className="text-[11px] font-mono tracking-[0.16em]" style={{ color: NETRA_PALETTE.grey }}>
          ASSETS MAPPED (DEMO)
        </span>
        <span className="text-[18px] font-semibold font-mono" style={{ color: NETRA_PALETTE.white }}>
          {assetCount} / 248
        </span>
      </div>

      <svg viewBox="0 0 1920 1080" className="w-full h-full">
        {/* Expanding Discovery Radar Rings */}
        {[0, 1, 2].map((ring) => {
          const r = Math.max(0, radarRadius - ring * 260);
          return (
            <circle
              key={ring}
              cx={840}
              cy={500}
              r={r}
              fill="none"
              stroke={NETRA_PALETTE.silver}
              strokeOpacity={Math.max(0, 0.2 - r / 5500)}
              strokeWidth={1.4}
              strokeDasharray="6 8"
            />
          );
        })}

        {/* Edges */}
        {TOPOLOGY_EDGES.map(([aIdx, bIdx], idx) => {
          const a = DISCOVERED_TOPOLOGY[aIdx];
          const b = DISCOVERED_TOPOLOGY[bIdx];
          const waveDelay = Math.max(a.wave, b.wave) * 58;
          const p = interpolate(frame, [waveDelay, waveDelay + 36], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          });
          return (
            <g key={idx} opacity={p}>
              <line
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                stroke={NETRA_PALETTE.grey}
                strokeOpacity={0.55}
                strokeWidth={1.8}
              />
              {p > 0.85 && (
                <ExplainerPacket
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                  progress={frame / 62 + idx * 0.14}
                  color={NETRA_PALETTE.white}
                  radius={3.6}
                />
              )}
            </g>
          );
        })}

        {/* Discovered Nodes */}
        {DISCOVERED_TOPOLOGY.map((node) => {
          const s = springProgress(frame, node.wave * 48 - 22, 16);
          return (
            <g
              key={node.id}
              transform={`translate(${node.x}, ${node.y}) scale(${0.84 + 0.16 * s})`}
              opacity={s}
            >
              <rect
                x={-112}
                y={-40}
                width={224}
                height={80}
                rx={10}
                fill={NETRA_PALETTE.graphite}
                stroke="#303030"
                strokeWidth={1.4}
              />
              <HardwareGlyph
                kind={node.kind}
                x={-80}
                y={0}
                stroke={NETRA_PALETTE.white}
                size={24}
              />
              <text
                x={-52}
                y={-6}
                fill={NETRA_PALETTE.white}
                fontSize="14.5"
                fontWeight="600"
              >
                {node.name}
              </text>
              <text
                x={-52}
                y={16}
                fill={NETRA_PALETTE.grey}
                fontSize="11.5"
              >
                {node.vendor}
              </text>
            </g>
          );
        })}
      </svg>
    </AbsoluteFill>
  );
};
