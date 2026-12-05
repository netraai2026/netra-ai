import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import {
  ExplainerSceneHeader,
  fadeEnvelope,
  HardwareGlyph,
  springProgress,
} from "../ExplainerPrimitives";
import { NETRA_PALETTE } from "../data/explainer-scenes";

const BEHAVIOURAL_SIGNALS = [
  {
    id: "SIG-01",
    label: "User Identity & Access",
    detail: "USR-0419 (E. Vance) · VPN auth at 02:14 IST (+4.2σ off-hours)",
    metric: "+4.2σ",
  },
  {
    id: "SIG-02",
    label: "Resource Activity & Data Pattern",
    detail: "312 MB staged read query on SRV-CUST-01 vs 14 MB/day baseline",
    metric: "22× BASELINE",
  },
  {
    id: "SIG-03",
    label: "Unusual Behaviour Correlation",
    detail: "Traversed FW-DC-01 Rule #121 with session-end logging disabled",
    metric: "LOG GAP",
  },
];

export const Scene6InsiderThreat: React.FC<{ durationFrames: number }> = ({
  durationFrames,
}) => {
  const frame = useCurrentFrame();
  const env = fadeEnvelope(frame, durationFrames);

  const profileIn = springProgress(frame, 10, 16);
  const chartProgress = interpolate(frame, [60, 210], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const alertIn = springProgress(frame, 255, 16);

  return (
    <AbsoluteFill style={{ opacity: env }}>
      <ExplainerSceneHeader
        code="SCENE 06 / 08"
        title="INSIDER THREAT INTELLIGENCE"
        accent="crimson"
      />

      <div className="w-full h-full px-16 pt-28 pb-32 flex gap-8">
        {/* Left: Employee Identity & Access Profile */}
        <div
          className="w-[38%] rounded-xl border p-6 flex flex-col justify-between"
          style={{
            opacity: profileIn,
            backgroundColor: NETRA_PALETTE.graphite,
            borderColor: "#262626",
          }}
        >
          <div>
            <div className="flex items-center justify-between mb-5">
              <span
                className="text-[11px] font-mono tracking-[0.18em]"
                style={{ color: NETRA_PALETTE.grey }}
              >
                SIMULATED SUBJECT PROFILE
              </span>
              <span
                className="px-2.5 py-0.5 rounded text-[11px] font-mono font-semibold"
                style={{
                  backgroundColor: "rgba(215, 25, 63, 0.18)",
                  color: NETRA_PALETTE.crimson,
                }}
              >
                RISK SCORE 78 / 100
              </span>
            </div>

            <div className="flex items-center gap-4 mb-6">
              <div
                className="w-14 h-14 rounded-full border flex items-center justify-center"
                style={{
                  backgroundColor: NETRA_PALETTE.black,
                  borderColor: NETRA_PALETTE.crimson,
                }}
              >
                <svg width="28" height="28" viewBox="0 0 28 28">
                  <HardwareGlyph kind="user" x={14} y={14} stroke={NETRA_PALETTE.white} size={24} />
                </svg>
              </div>
              <div>
                <div className="text-[20px] font-semibold" style={{ color: NETRA_PALETTE.white }}>
                  E. Vance · USR-0419
                </div>
                <div className="text-[13.5px]" style={{ color: NETRA_PALETTE.silver }}>
                  Senior Data Operations Analyst
                </div>
              </div>
            </div>

            <div className="space-y-3 text-[13.5px]">
              <div className="flex justify-between py-2 border-b border-[#262626]">
                <span style={{ color: NETRA_PALETTE.grey }}>Normal Hours</span>
                <span className="font-mono" style={{ color: NETRA_PALETTE.silver }}>09:00 – 18:30 IST</span>
              </div>
              <div className="flex justify-between py-2 border-b border-[#262626]">
                <span style={{ color: NETRA_PALETTE.grey }}>Observed Access</span>
                <span className="font-mono" style={{ color: NETRA_PALETTE.crimson }}>02:14 IST (Off-hours)</span>
              </div>
              <div className="flex justify-between py-2 border-b border-[#262626]">
                <span style={{ color: NETRA_PALETTE.grey }}>Baseline Export</span>
                <span className="font-mono" style={{ color: NETRA_PALETTE.silver }}>14 MB / day</span>
              </div>
              <div className="flex justify-between py-2">
                <span style={{ color: NETRA_PALETTE.grey }}>Observed Transfer</span>
                <span className="font-mono font-semibold" style={{ color: NETRA_PALETTE.crimson }}>312 MB staged query</span>
              </div>
            </div>
          </div>

          <p className="text-[11.5px] leading-relaxed" style={{ color: NETRA_PALETTE.grey }}>
            Simulated behavioural indicator for analyst review — does not assert intent or guilt.
          </p>
        </div>

        {/* Right: Data Pattern Spike + Correlated Signals + Handler Alert */}
        <div className="w-[62%] flex flex-col gap-4">
          {/* Data Access Pattern Chart */}
          <div
            className="rounded-xl border p-5"
            style={{
              backgroundColor: NETRA_PALETTE.graphite,
              borderColor: "#262626",
            }}
          >
            <div className="flex justify-between items-center mb-3">
              <span className="text-[12px] font-mono tracking-[0.16em]" style={{ color: NETRA_PALETTE.grey }}>
                DATA ACCESS PATTERN (14-DAY BASELINE VS OBSERVED)
              </span>
              <span className="text-[12px] font-mono" style={{ color: NETRA_PALETTE.crimson }}>
                ANOMALOUS SPIKE DETECTED
              </span>
            </div>
            <svg viewBox="0 0 860 150" className="w-full h-[135px]">
              {[12, 15, 14, 13, 16, 14, 21, 312].map((val, idx) => {
                const barH = Math.min(115, (val / 312) * 115) * chartProgress;
                const x = 40 + idx * 102;
                const isSpike = idx === 7;
                return (
                  <g key={idx}>
                    <rect
                      x={x}
                      y={128 - barH}
                      width={52}
                      height={barH}
                      rx={4}
                      fill={isSpike ? NETRA_PALETTE.crimson : "#3a3a40"}
                    />
                    <text
                      x={x + 26}
                      y={145}
                      textAnchor="middle"
                      fill={isSpike ? NETRA_PALETTE.white : NETRA_PALETTE.grey}
                      fontSize="11"
                      fontFamily="var(--font-mono), monospace"
                    >
                      {isSpike ? "TODAY" : `D-${14 - idx * 2}`}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* 3 Correlated Signals */}
          <div className="grid grid-cols-3 gap-3.5">
            {BEHAVIOURAL_SIGNALS.map((sig, idx) => {
              const s = springProgress(frame, 105 + idx * 32, 16);
              return (
                <div
                  key={sig.id}
                  style={{
                    opacity: s,
                    transform: `translateY(${(1 - s) * 14}px)`,
                    backgroundColor: NETRA_PALETTE.graphite,
                    borderColor: "#2e2e2e",
                  }}
                  className="p-4 rounded-xl border flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-[11px] font-mono" style={{ color: NETRA_PALETTE.grey }}>
                        {sig.id}
                      </span>
                      <span
                        className="text-[11px] font-mono font-semibold"
                        style={{ color: NETRA_PALETTE.crimson }}
                      >
                        {sig.metric}
                      </span>
                    </div>
                    <div className="text-[14px] font-semibold mb-1" style={{ color: NETRA_PALETTE.white }}>
                      {sig.label}
                    </div>
                    <p className="text-[12px] leading-snug" style={{ color: NETRA_PALETTE.silver }}>
                      {sig.detail}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Investigation Alert Reaching Security Handler */}
          <div
            style={{
              opacity: alertIn,
              transform: `translateY(${(1 - alertIn) * 12}px)`,
              backgroundColor: "rgba(215, 25, 63, 0.12)",
              borderColor: NETRA_PALETTE.crimson,
            }}
            className="px-5 py-3.5 rounded-xl border flex items-center justify-between"
          >
            <div>
              <div className="text-[11px] font-mono tracking-[0.16em]" style={{ color: NETRA_PALETTE.crimson }}>
                INVESTIGATION ALERT DISPATCHED TO SECURITY HANDLER
              </div>
              <div className="text-[15px] font-medium" style={{ color: NETRA_PALETTE.white }}>
                Assigned to Alex Morgan (Security Engineer) · Correlated Insider + Firewall Log-Gap Case
              </div>
            </div>
            <span
              className="px-3 py-1.5 rounded text-[12px] font-mono font-semibold"
              style={{ backgroundColor: NETRA_PALETTE.crimson, color: NETRA_PALETTE.white }}
            >
              INVESTIGATE
            </span>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
