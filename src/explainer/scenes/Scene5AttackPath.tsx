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

export const Scene5AttackPath: React.FC<{ durationFrames: number }> = ({
  durationFrames,
}) => {
  const frame = useCurrentFrame();
  const env = fadeEnvelope(frame, durationFrames);

  const pathHighlight = interpolate(frame, [70, 220], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const calloutIn = springProgress(frame, 185, 16);
  const pulse = 0.55 + 0.45 * Math.sin(frame * 0.14);

  return (
    <AbsoluteFill style={{ opacity: env }}>
      <ExplainerSceneHeader
        code="SCENE 05 / 08"
        title="ATTACK-PATH INTELLIGENCE"
        accent="crimson"
      />

      <svg viewBox="0 0 1920 1080" className="w-full h-full">
        {/* Trust Boundary Zones */}
        <g opacity={0.85}>
          {/* Untrusted / Edge */}
          <rect
            x={130}
            y={180}
            width={450}
            height={630}
            rx={16}
            fill="rgba(23, 23, 23, 0.35)"
            stroke="#2a2a2a"
            strokeDasharray="6 6"
          />
          <text x={156} y={214} fill={NETRA_PALETTE.grey} fontSize="12" fontFamily="var(--font-mono), monospace" letterSpacing="2">
            TRUST BOUNDARY 01 · EXTERNAL / EDGE
          </text>

          {/* Core + Low Trust Guest */}
          <rect
            x={625}
            y={180}
            width={460}
            height={630}
            rx={16}
            fill="rgba(23, 23, 23, 0.45)"
            stroke="#2a2a2a"
            strokeDasharray="6 6"
          />
          <text x={651} y={214} fill={NETRA_PALETTE.grey} fontSize="12" fontFamily="var(--font-mono), monospace" letterSpacing="2">
            TRUST BOUNDARY 02 · CORE &amp; GUEST VLAN
          </text>

          {/* Perimeter + Restricted Data Vault */}
          <rect
            x={1130}
            y={180}
            width={660}
            height={630}
            rx={16}
            fill="rgba(23, 23, 23, 0.5)"
            stroke={NETRA_PALETTE.crimson}
            strokeOpacity={0.35 + pathHighlight * 0.35}
            strokeDasharray="6 6"
          />
          <text x={1156} y={214} fill={NETRA_PALETTE.crimson} fontSize="12" fontFamily="var(--font-mono), monospace" letterSpacing="2">
            TRUST BOUNDARY 03 · PERIMETER &amp; RESTRICTED DATA
          </text>
        </g>

        {/* Normal Monitored Links */}
        <line x1={290} y1={500} x2={470} y2={500} stroke="#404040" strokeWidth={2} />
        <line x1={470} y1={500} x2={855} y2={500} stroke="#404040" strokeWidth={2} />
        <line x1={855} y1={700} x2={1290} y2={500} stroke="#404040" strokeWidth={2} />

        {/* Risky Attack Path: VLAN 40 Guest -> SW-CORE-01 -> FW-DC-01 -> SRV-CUST-01 */}
        <path
          d="M 855 310 L 855 500 L 1290 500 L 1630 500"
          fill="none"
          stroke={NETRA_PALETTE.crimson}
          strokeWidth={3.5}
          strokeDasharray="10 7"
          opacity={0.3 + pathHighlight * 0.7}
        />

        {pathHighlight > 0.25 && (
          <>
            <ExplainerPacket
              x1={855}
              y1={310}
              x2={855}
              y2={500}
              progress={frame / 44}
              color={NETRA_PALETTE.crimson}
              radius={5}
            />
            <ExplainerPacket
              x1={855}
              y1={500}
              x2={1290}
              y2={500}
              progress={frame / 44 + 0.33}
              color={NETRA_PALETTE.crimson}
              radius={5}
            />
            <ExplainerPacket
              x1={1290}
              y1={500}
              x2={1630}
              y2={500}
              progress={frame / 44 + 0.66}
              color={NETRA_PALETTE.crimson}
              radius={5.5}
            />
          </>
        )}

        {/* Nodes */}
        {[
          { x: 240, y: 500, name: "Internet", sub: "Untrusted", kind: "cloud" as const, risk: false },
          { x: 470, y: 500, name: "RTR-EDGE-01", sub: "Edge Router", kind: "router" as const, risk: false },
          { x: 855, y: 310, name: "VLAN 40 - Guest", sub: "Low Trust Zone", kind: "endpoint" as const, risk: true },
          { x: 855, y: 500, name: "SW-CORE-01", sub: "Core Switch", kind: "switch" as const, risk: false },
          { x: 855, y: 700, name: "Staff Endpoints", sub: "Corporate LAN", kind: "endpoint" as const, risk: false },
          { x: 1290, y: 500, name: "FW-DC-01", sub: "Rule #118 Exposure", kind: "firewall" as const, risk: true },
          { x: 1630, y: 500, name: "SRV-CUST-01", sub: "Customer Data", kind: "database" as const, risk: true },
        ].map((n) => (
          <g key={n.name} transform={`translate(${n.x}, ${n.y})`}>
            {n.risk && (
              <rect
                x={-114}
                y={-44}
                width={228}
                height={88}
                rx={12}
                fill="none"
                stroke={NETRA_PALETTE.crimson}
                strokeWidth={1.6}
                opacity={0.25 + pulse * 0.45 * pathHighlight}
              />
            )}
            <rect
              x={-106}
              y={-36}
              width={212}
              height={72}
              rx={10}
              fill={NETRA_PALETTE.graphite}
              stroke={n.risk ? NETRA_PALETTE.crimson : "#323232"}
              strokeWidth={n.risk ? 1.8 : 1.3}
            />
            <HardwareGlyph
              kind={n.kind}
              x={-76}
              y={0}
              stroke={n.risk ? NETRA_PALETTE.crimson : NETRA_PALETTE.silver}
              size={22}
            />
            <text x={-48} y={-5} fill={NETRA_PALETTE.white} fontSize="14" fontWeight="600">
              {n.name}
            </text>
            <text
              x={-48}
              y={16}
              fill={n.risk ? NETRA_PALETTE.crimson : NETRA_PALETTE.grey}
              fontSize="11.5"
            >
              {n.sub}
            </text>
          </g>
        ))}

        {/* Bottom Risk Correlation Banner */}
        <g
          transform={`translate(960, 868) scale(${0.94 + 0.06 * calloutIn})`}
          opacity={calloutIn}
        >
          <rect
            x={-540}
            y={-38}
            width={1080}
            height={76}
            rx={10}
            fill="rgba(9, 9, 9, 0.94)"
            stroke={NETRA_PALETTE.crimson}
            strokeOpacity={0.75}
          />
          <text
            x={0}
            y={-8}
            textAnchor="middle"
            fill={NETRA_PALETTE.crimson}
            fontSize="11.5"
            fontFamily="var(--font-mono), monospace"
            letterSpacing="2.5"
          >
            MODELED ATTACK-PATH EXPOSURE · SIMULATED DEMO
          </text>
          <text
            x={0}
            y={18}
            textAnchor="middle"
            fill={NETRA_PALETTE.white}
            fontSize="17"
            fontWeight="500"
          >
            Low-trust VLAN 40 + permissive Rule #118 creates an exposed path to SRV-CUST-01
          </text>
        </g>
      </svg>
    </AbsoluteFill>
  );
};
