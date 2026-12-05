import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import {
  AnimatedPacket,
  fadeSceneEnvelope,
  SceneHeaderSlug,
  springIn,
} from "../ScenePrimitives";
import { INSIDER_BEHAVIOUR_DATA } from "@/data/northstar-data";

export const Scene6InsiderThreatIntelligence: React.FC<{ durationFrames: number }> = ({
  durationFrames,
}) => {
  const frame = useCurrentFrame();
  const env = fadeSceneEnvelope(frame, durationFrames);

  const flowIn = springIn(frame, 18, 16);
  const spikeGrow = interpolate(frame, [120, 210], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const panelIn = springIn(frame, 175, 16);

  const points = INSIDER_BEHAVIOUR_DATA.timelinePoints;

  return (
    <AbsoluteFill style={{ opacity: env }}>
      <SceneHeaderSlug
        code="SCENE 06 / 09"
        title="INSIDER THREAT INTELLIGENCE"
        accent="crimson"
      />

      <div className="w-full h-full px-16 pt-28 pb-16 flex flex-col justify-between">
        {/* Top Row: Identity -> Access Gate -> Resource Flow */}
        <div style={{ opacity: flowIn }}>
          <svg viewBox="0 0 1760 270" className="w-full h-[230px]">
            {/* Identity Node */}
            <rect x={40} y={70} width={310} height={120} rx={12} fill="#121217" stroke="#2c2c35" strokeWidth="1.5" />
            <circle cx={96} cy={130} r={26} fill="#1c1c24" stroke="#3f3f4a" strokeWidth="1.5" />
            <text x={96} y={136} textAnchor="middle" fill="#f4f4f5" fontSize="16" fontWeight="600">
              EV
            </text>
            <text x={140} y={118} fill="#f4f4f5" fontSize="18" fontWeight="600">
              {INSIDER_BEHAVIOUR_DATA.displayName} ({INSIDER_BEHAVIOUR_DATA.subjectId})
            </text>
            <text x={140} y={142} fill="#8e8e98" fontSize="13">
              {INSIDER_BEHAVIOUR_DATA.role}
            </text>
            <text x={140} y={163} fill="#71717a" fontSize="11" fontFamily="var(--font-mono), monospace">
              SESSION: 02:14 IST · OFF-HOURS
            </text>

            {/* Identity Gate */}
            <line x1={350} y1={130} x2={590} y2={130} stroke="#52525b" strokeWidth="2" />
            <AnimatedPacket x1={350} y1={130} x2={590} y2={130} progress={frame / 55} color="#d4d4d8" radius={4} />

            <rect x={590} y={80} width={280} height={100} rx={10} fill="#121217" stroke="#2e2e37" strokeWidth="1.5" />
            <text x={730} y={120} textAnchor="middle" fill="#f4f4f5" fontSize="16" fontWeight="600">
              Identity Verification
            </text>
            <text x={730} y={145} textAnchor="middle" fill="#a1a1aa" fontSize="12" fontFamily="var(--font-mono), monospace">
              MFA VALIDATED · VPN-GW-01
            </text>

            {/* Access & Data Movement Stream */}
            <line
              x1={870}
              y1={130}
              x2={1360}
              y2={130}
              stroke={frame > 130 ? "#e31b35" : "#52525b"}
              strokeWidth={frame > 130 ? "3" : "2"}
              strokeDasharray="7 5"
            />
            <AnimatedPacket
              x1={870}
              y1={130}
              x2={1360}
              y2={130}
              progress={frame / 42}
              color={frame > 130 ? "#e31b35" : "#d4d4d8"}
              radius={5.5}
            />
            <rect x={1020} y={92} width={190} height={28} rx={6} fill="#160f12" stroke="#e31b35" strokeOpacity="0.45" />
            <text x={1115} y={110} textAnchor="middle" fill="#fca5a5" fontSize="11.5" fontFamily="var(--font-mono), monospace">
              312 MB EXPORT (22×)
            </text>

            {/* Target Database */}
            <rect
              x={1360}
              y={70}
              width={340}
              height={120}
              rx={12}
              fill="#121217"
              stroke={frame > 130 ? "#e31b35" : "#2c2c35"}
              strokeOpacity={frame > 130 ? 0.65 : 1}
              strokeWidth="1.8"
            />
            <text x={1530} y={118} textAnchor="middle" fill="#f4f4f5" fontSize="18" fontWeight="600">
              SRV-CUST-01
            </text>
            <text x={1530} y={142} textAnchor="middle" fill="#8e8e98" fontSize="13">
              Customer Ledger Staging Replica
            </text>
            <text x={1530} y={163} textAnchor="middle" fill="#fca5a5" fontSize="11" fontFamily="var(--font-mono), monospace">
              VIA FW-DC-01 RULE #121
            </text>
          </svg>
        </div>

        {/* Bottom Row: Behavioural Baseline Waveform + Investigative Signals Panel */}
        <div className="grid grid-cols-12 gap-6 items-stretch">
          {/* Behavioural Baseline Chart */}
          <div className="col-span-7 rounded-xl bg-[#111115] border border-[#24242c] p-6 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-[11px] font-mono tracking-widest text-[#71717a] uppercase">
                  BEHAVIOURAL BASELINE VS OBSERVED DATA MOVEMENT
                </div>
                <div className="text-[17px] font-semibold text-[#f4f4f5] mt-1">
                  30-Day Rolling Access Profile (Simulated)
                </div>
              </div>
              <span className="px-2.5 py-1 rounded bg-[#18181f] border border-[#2a2a33] text-[11px] font-mono text-[#a1a1aa]">
                NORMAL: 14 MB/DAY
              </span>
            </div>

            <svg viewBox="0 0 800 230" className="w-full h-[210px] mt-4">
              {/* Baseline Envelope Band */}
              <rect x={40} y={155} width={720} height={38} rx={4} fill="#27272f" fillOpacity="0.45" />
              <line x1={40} y1={174} x2={760} y2={174} stroke="#52525b" strokeDasharray="4 4" strokeWidth="1.2" />

              {points.map((pt, idx) => {
                const x = 80 + idx * 94;
                const isToday = idx === points.length - 1;
                const val = isToday ? pt.observed * spikeGrow : pt.observed;
                const barH = Math.min(165, Math.max(12, (val / 320) * 165));
                const y = 195 - barH;
                return (
                  <g key={pt.label}>
                    <rect
                      x={x - 18}
                      y={y}
                      width={36}
                      height={barH}
                      rx={4}
                      fill={isToday ? "#e31b35" : "#52525b"}
                      opacity={isToday ? 0.92 : 0.7}
                    />
                    <text x={x} y={216} textAnchor="middle" fill="#8e8e98" fontSize="12" fontFamily="var(--font-mono), monospace">
                      {pt.label}
                    </text>
                    {isToday && spikeGrow > 0.7 && (
                      <text x={x} y={y - 10} textAnchor="middle" fill="#fca5a5" fontSize="13" fontWeight="600" fontFamily="var(--font-mono), monospace">
                        312 MB
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Investigative Signal Panel (Never declares guilt) */}
          <div
            style={{ opacity: panelIn, transform: `translateY(${(1 - panelIn) * 20}px)` }}
            className="col-span-5 rounded-xl bg-[#111115] border border-[#e31b35]/45 p-6 flex flex-col justify-between"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-mono tracking-widest text-[#fca5a5] uppercase">
                  CORRELATED ANOMALY SIGNALS
                </span>
                <span className="px-2.5 py-0.5 rounded bg-[#241115] border border-[#e31b35]/40 text-[11px] font-mono text-[#e31b35]">
                  ELEVATED · {INSIDER_BEHAVIOUR_DATA.confidence}% CONFIDENCE
                </span>
              </div>

              <div className="space-y-2.5 pt-1">
                {INSIDER_BEHAVIOUR_DATA.signals.map((sig) => (
                  <div
                    key={sig.id}
                    className="p-3 rounded-lg bg-[#0d0d11] border border-[#22222b] flex items-start justify-between gap-3"
                  >
                    <div>
                      <div className="text-[13px] font-medium text-[#f4f4f5]">
                        {sig.category}
                      </div>
                      <div className="text-[11.5px] text-[#8e8e98] mt-0.5">
                        {sig.description}
                      </div>
                    </div>
                    <span className="text-[11px] font-mono text-[#fca5a5] shrink-0">
                      {sig.deviation}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-3 border-t border-[#1e1e26] flex items-center justify-between text-[11.5px]">
              <span className="text-[#f4f4f5] font-medium">
                Status: Flagged for Security Investigation
              </span>
              <span className="text-[#71717a] font-mono">
                ANALYST REVIEW REQUIRED
              </span>
            </div>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
