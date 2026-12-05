import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import {
  AnimatedPacket,
  fadeSceneEnvelope,
  SceneHeaderSlug,
  springIn,
} from "../ScenePrimitives";

const TRUST_ZONES = [
  { x: 240, label: "LOW TRUST", sub: "Guest & External" },
  { x: 690, label: "CORE TRANSIT", sub: "Internal Switching" },
  { x: 1150, label: "PERIMETER", sub: "Policy Enforcement" },
  { x: 1600, label: "RESTRICTED", sub: "Customer Vault" },
];

export const Scene5AttackPathIntelligence: React.FC<{ durationFrames: number }> = ({
  durationFrames,
}) => {
  const frame = useCurrentFrame();
  const env = fadeSceneEnvelope(frame, durationFrames);

  // Camera pans slowly toward the exposed perimeter -> database boundary
  const camX = interpolate(frame, [0, durationFrames], [20, -24]);
  const camScale = interpolate(frame, [0, durationFrames], [0.97, 1.04]);

  // Multi-hop trace progress across 3 hops
  const hop1 = interpolate(frame, [45, 95], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const hop2 = interpolate(frame, [100, 155], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const hop3 = interpolate(frame, [160, 220], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  const calloutIn = springIn(frame, 235, 16);

  return (
    <AbsoluteFill style={{ opacity: env }}>
      <SceneHeaderSlug
        code="SCENE 05 / 09"
        title="ATTACK-PATH INTELLIGENCE"
        accent="crimson"
      />

      <div
        className="w-full h-full"
        style={{ transform: `translateX(${camX}px) scale(${camScale})` }}
      >
        <svg viewBox="0 0 1920 1080" className="w-full h-full">
          {/* Vertical Trust Boundary Planes */}
          {TRUST_ZONES.map((z, idx) => (
            <g key={z.label}>
              <rect
                x={z.x - 165}
                y={165}
                width={330}
                height={650}
                rx={14}
                fill="#0e0e13"
                fillOpacity="0.6"
                stroke={idx >= 2 ? "#e31b35" : "#22222b"}
                strokeOpacity={idx >= 2 ? 0.25 : 0.7}
                strokeWidth="1.4"
                strokeDasharray={idx >= 2 ? "6 6" : undefined}
              />
              <text
                x={z.x}
                y={205}
                textAnchor="middle"
                fill={idx === 3 ? "#e31b35" : "#8e8e98"}
                fontSize="13"
                fontWeight="600"
                letterSpacing="2.4"
                fontFamily="var(--font-mono), monospace"
              >
                {z.label}
              </text>
              <text
                x={z.x}
                y={228}
                textAnchor="middle"
                fill="#5c5c66"
                fontSize="12"
              >
                {z.sub}
              </text>
            </g>
          ))}

          {/* Legitimate Staff Baseline Edge (Neutral Silver) */}
          <path
            d="M 690 660 L 1150 470"
            fill="none"
            stroke="#52525b"
            strokeWidth="2"
          />
          <AnimatedPacket
            x1={690}
            y1={660}
            x2={1150}
            y2={470}
            progress={frame / 80}
            color="#a1a1aa"
            radius={3.5}
          />

          {/* Modeled Crimson Risk Path: VLAN 40 -> SW-CORE-01 -> FW-DC-01 -> SRV-CUST-01 */}
          <line
            x1={240}
            y1={360}
            x2={240 + (690 - 240) * hop1}
            y2={360 + (470 - 360) * hop1}
            stroke="#e31b35"
            strokeWidth="3.5"
            strokeDasharray="9 6"
          />
          {hop1 > 0.95 && (
            <AnimatedPacket
              x1={240}
              y1={360}
              x2={690}
              y2={470}
              progress={frame / 50}
              color="#e31b35"
              radius={5.5}
            />
          )}

          <line
            x1={690}
            y1={470}
            x2={690 + (1150 - 690) * hop2}
            y2={470}
            stroke="#e31b35"
            strokeWidth="3.5"
            strokeDasharray="9 6"
          />
          {hop2 > 0.95 && (
            <AnimatedPacket
              x1={690}
              y1={470}
              x2={1150}
              y2={470}
              progress={frame / 50 + 0.35}
              color="#e31b35"
              radius={5.5}
            />
          )}

          <line
            x1={1150}
            y1={470}
            x2={1150 + (1600 - 1150) * hop3}
            y2={470}
            stroke="#e31b35"
            strokeWidth="3.5"
            strokeDasharray="9 6"
          />
          {hop3 > 0.95 && (
            <AnimatedPacket
              x1={1150}
              y1={470}
              x2={1600}
              y2={470}
              progress={frame / 50 + 0.7}
              color="#e31b35"
              radius={5.5}
            />
          )}

          {/* Nodes */}
          {[
            { x: 240, y: 360, title: "VLAN 40 - Guest", sub: "172.16.40.0/24", risk: true },
            { x: 690, y: 470, title: "SW-CORE-01", sub: "Trunk permits VLAN 40", risk: false },
            { x: 690, y: 660, title: "Staff Endpoints", sub: "Authorized Corporate", risk: false },
            { x: 1150, y: 470, title: "FW-DC-01", sub: "Rule #118 · Permissive ACL", risk: true },
            { x: 1600, y: 470, title: "SRV-CUST-01", sub: "Sensitive Customer Data", risk: true },
          ].map((n) => (
            <g key={n.title} transform={`translate(${n.x}, ${n.y})`}>
              <rect
                x={-122}
                y={-42}
                width={244}
                height={84}
                rx={10}
                fill="#131318"
                stroke={n.risk ? "#e31b35" : "#2f2f38"}
                strokeWidth={n.risk ? "2" : "1.5"}
              />
              <text x={0} y={-6} textAnchor="middle" fill="#f4f4f5" fontSize="17" fontWeight="600">
                {n.title}
              </text>
              <text x={0} y={19} textAnchor="middle" fill={n.risk ? "#fca5a5" : "#8e8e98"} fontSize="13">
                {n.sub}
              </text>
            </g>
          ))}

          {/* Modeled Path Callout */}
          <g transform="translate(960, 880)" opacity={calloutIn}>
            <rect
              x={-470}
              y={-36}
              width={940}
              height={72}
              rx={10}
              fill="#140d10"
              stroke="#e31b35"
              strokeOpacity="0.55"
              strokeWidth="1.4"
            />
            <text
              x={0}
              y={-5}
              textAnchor="middle"
              fill="#f4f4f5"
              fontSize="16"
              fontWeight="500"
            >
              Combined Reachability Exposure: Low-Trust Guest → Perimeter Rule #118 → Customer Data
            </text>
            <text
              x={0}
              y={19}
              textAnchor="middle"
              fill="#fca5a5"
              fontSize="12"
              fontFamily="var(--font-mono), monospace"
            >
              MODELED SIMULATION · 3-HOP TRUST BOUNDARY CROSSING DETECTED
            </text>
          </g>
        </svg>
      </div>
    </AbsoluteFill>
  );
};
