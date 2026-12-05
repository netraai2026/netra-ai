import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import {
  AnimatedPacket,
  fadeSceneEnvelope,
  SceneHeaderSlug,
  springIn,
} from "../ScenePrimitives";

const DISCOVERY_NODES = [
  { id: "net", x: 240, y: 510, title: "Internet", sub: "Public WAN", wave: 35, risk: false },
  { id: "rtr", x: 520, y: 510, title: "RTR-EDGE-01", sub: "Cisco ASR 1001-X", wave: 65, risk: false },
  { id: "sw", x: 850, y: 510, title: "SW-CORE-01", sub: "Arista 7050X3", wave: 95, risk: false },
  { id: "vlan", x: 850, y: 270, title: "VLAN 40 - Guest", sub: "172.16.40.0/24", wave: 125, risk: false },
  { id: "staff", x: 850, y: 760, title: "Staff Endpoints", sub: "142 Corporate Hosts", wave: 140, risk: false },
  { id: "fw", x: 1210, y: 510, title: "FW-DC-01", sub: "Palo Alto PAN-OS", wave: 165, risk: true },
  { id: "vpn", x: 1210, y: 270, title: "VPN-GW-01", sub: "FortiGate 200F", wave: 185, risk: false },
  { id: "cloud", x: 1560, y: 270, title: "AWS-VPC-PROD", sub: "Transit Gateway", wave: 210, risk: false },
  { id: "db", x: 1560, y: 510, title: "SRV-CUST-01", sub: "Customer Ledger DB", wave: 225, risk: true },
];

const DISCOVERY_EDGES: [number, number][] = [
  [0, 1],
  [1, 2],
  [3, 2],
  [4, 2],
  [2, 5],
  [4, 5],
  [6, 5],
  [6, 7],
  [5, 8],
  [7, 8],
];

export const Scene3InfrastructureDiscovery: React.FC<{ durationFrames: number }> = ({
  durationFrames,
}) => {
  const frame = useCurrentFrame();
  const env = fadeSceneEnvelope(frame, durationFrames);

  const radarRadius = interpolate(frame, [15, 250], [40, 1080], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const camScale = interpolate(frame, [0, durationFrames], [1.04, 0.98]);

  const discoveredCount = Math.min(
    248,
    Math.floor(interpolate(frame, [25, 250], [0, 248], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }))
  );

  return (
    <AbsoluteFill style={{ opacity: env }}>
      <SceneHeaderSlug code="SCENE 03 / 09" title="INFRASTRUCTURE DISCOVERY" />

      {/* Top-Right Live Discovery Counter */}
      <div className="absolute top-10 right-14 z-20 flex items-center gap-4 px-4 py-2 rounded-lg bg-[#111114]/95 border border-[#24242c]">
        <div>
          <div className="text-[10px] font-mono tracking-widest text-[#71717a] uppercase">
            DISCOVERED ASSETS
          </div>
          <div className="text-[22px] font-semibold font-mono text-[#f4f4f5]">
            {discoveredCount}
          </div>
        </div>
        <div className="h-7 w-px bg-[#24242c]" />
        <div>
          <div className="text-[10px] font-mono tracking-widest text-[#71717a] uppercase">
            TRUST ZONES
          </div>
          <div className="text-[22px] font-semibold font-mono text-[#f4f4f5]">
            06
          </div>
        </div>
      </div>

      <div className="w-full h-full" style={{ transform: `scale(${camScale})` }}>
        <svg viewBox="0 0 1920 1080" className="w-full h-full">
          {/* Radar Scan Rings originating from SW-CORE-01 */}
          <circle
            cx={850}
            cy={510}
            r={radarRadius}
            fill="none"
            stroke="#e4e4e7"
            strokeOpacity={Math.max(0, 0.25 - radarRadius / 4400)}
            strokeWidth="1.5"
          />
          <circle
            cx={850}
            cy={510}
            r={Math.max(0, radarRadius - 140)}
            fill="none"
            stroke="#71717a"
            strokeOpacity={0.14}
            strokeWidth="1"
            strokeDasharray="6 8"
          />

          {/* Auto-mapped topology connections */}
          {DISCOVERY_EDGES.map(([aIdx, bIdx], i) => {
            const a = DISCOVERY_NODES[aIdx];
            const b = DISCOVERY_NODES[bIdx];
            const startAt = Math.max(a.wave, b.wave) + 8;
            const p = interpolate(frame, [startAt, startAt + 28], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            });
            return (
              <g key={i} opacity={p}>
                <line
                  x1={a.x}
                  y1={a.y}
                  x2={a.x + (b.x - a.x) * p}
                  y2={a.y + (b.y - a.y) * p}
                  stroke="#52525b"
                  strokeWidth="2"
                />
                {p >= 0.98 && (
                  <AnimatedPacket
                    x1={a.x}
                    y1={a.y}
                    x2={b.x}
                    y2={b.y}
                    progress={frame / 65 + i * 0.17}
                    color="#d4d4d8"
                    radius={3.8}
                  />
                )}
              </g>
            );
          })}

          {/* Materializing Enterprise Topology Nodes */}
          {DISCOVERY_NODES.map((n, idx) => {
            const p = springIn(frame, n.wave, 16);
            return (
              <g
                key={n.id}
                transform={`translate(${n.x}, ${n.y}) scale(${0.8 + 0.2 * p})`}
                opacity={p}
              >
                <rect
                  x={-114}
                  y={-40}
                  width={228}
                  height={80}
                  rx={10}
                  fill="#121216"
                  stroke={n.risk ? "#e31b35" : "#2c2c34"}
                  strokeOpacity={n.risk ? 0.55 : 1}
                  strokeWidth="1.6"
                />
                <circle
                  cx={-88}
                  cy={0}
                  r={5}
                  fill={n.risk ? "#e31b35" : "#d4d4d8"}
                />
                <text
                  x={-70}
                  y={-6}
                  fill="#f4f4f5"
                  fontSize="17"
                  fontWeight="600"
                >
                  {n.title}
                </text>
                <text x={-70} y={18} fill="#71717a" fontSize="13">
                  {n.sub}
                </text>
                {idx === 5 && (
                  <text
                    x={92}
                    y={-18}
                    textAnchor="end"
                    fill="#71717a"
                    fontSize="10"
                    fontFamily="var(--font-mono), monospace"
                  >
                    MAPPED
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
    </AbsoluteFill>
  );
};
