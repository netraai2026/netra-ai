import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { fadeSceneEnvelope, SceneHeaderSlug, springIn } from "../ScenePrimitives";

const STAGES = [
  {
    code: "01 · FINDING & RECOMMENDATION",
    title: "FW-DC-01 · Rule #118",
    detail: "Deny VLAN 40 Guest → SRV-CUST-01 & enforce session-end logging",
    badge: "PATCH-R118",
    delay: 15,
  },
  {
    code: "02 · ISOLATED DIGITAL TWIN",
    title: "Sandbox Reachability Check",
    detail: "1,420 corporate traffic flows verified · 0 legitimate disruptions",
    badge: "100% SAFE",
    delay: 115,
  },
  {
    code: "03 · VALIDATION RESULT",
    title: "Attack Path Closed",
    detail: "Enterprise risk reduced 74 → 28 · Compliance 68% → 96% (Simulated)",
    badge: "VERIFIED",
    delay: 205,
  },
];

export const Scene8RemediationProtection: React.FC<{ durationFrames: number }> = ({
  durationFrames,
}) => {
  const frame = useCurrentFrame();
  const env = fadeSceneEnvelope(frame, durationFrames);

  const shieldActive = frame >= 210;
  const handlerAlertIn = springIn(frame, 265, 16);
  const pulsePos = interpolate(frame, [20, 205], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill style={{ opacity: env }}>
      <SceneHeaderSlug
        code="SCENE 08 / 09"
        title="REMEDIATION AND PROTECTION"
        accent={shieldActive ? "emerald" : "crimson"}
      />

      <div className="w-full h-full px-16 pt-28 pb-16 flex flex-col justify-between">
        {/* Top 3-Stage Remediation Pipeline */}
        <div className="grid grid-cols-3 gap-6">
          {STAGES.map((st, idx) => {
            const p = springIn(frame, st.delay, 16);
            const isVerified = idx === 2 && shieldActive;
            return (
              <div
                key={st.code}
                style={{
                  opacity: p,
                  transform: `translateY(${(1 - p) * 20}px)`,
                }}
                className={`rounded-xl bg-[#111115] border p-5 ${
                  isVerified
                    ? "border-[#22c55e]/55"
                    : idx === 0 && !shieldActive
                    ? "border-[#e31b35]/55"
                    : "border-[#26262f]"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-mono tracking-widest text-[#71717a]">
                    {st.code}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded text-[10.5px] font-mono ${
                      isVerified
                        ? "bg-[#0f2217] text-[#4ade80] border border-[#22c55e]/35"
                        : "bg-[#1a1a21] text-[#d4d4d8] border border-[#2c2c35]"
                    }`}
                  >
                    {st.badge}
                  </span>
                </div>
                <div className="text-[18px] font-semibold text-[#f4f4f5] mt-2">
                  {st.title}
                </div>
                <p className="text-[13.5px] text-[#8e8e98] mt-1.5 leading-relaxed">
                  {st.detail}
                </p>
              </div>
            );
          })}
        </div>

        {/* Middle Animated Simulation: Before vs Validated Path Isolation */}
        <div className="rounded-xl bg-[#0e0e13] border border-[#22222b] p-4">
          <svg viewBox="0 0 1760 290" className="w-full h-[230px]">
            {/* Guest Source */}
            <rect x={60} y={95} width={250} height={86} rx={10} fill="#141419" stroke="#32323c" strokeWidth="1.5" />
            <text x={185} y={132} textAnchor="middle" fill="#f4f4f5" fontSize="17" fontWeight="600">
              VLAN 40 - Guest
            </text>
            <text x={185} y={156} textAnchor="middle" fill="#8e8e98" fontSize="13">
              Low-Trust Segment
            </text>

            {/* Incoming path toward Firewall */}
            <line
              x1={310}
              y1={138}
              x2={700}
              y2={138}
              stroke={shieldActive ? "#52525b" : "#e31b35"}
              strokeWidth="3"
              strokeDasharray="8 6"
            />
            {!shieldActive && (
              <circle
                cx={310 + (1200 - 310) * pulsePos}
                cy={138}
                r={7}
                fill="#e31b35"
              />
            )}

            {/* Firewall Shield Node */}
            <rect
              x={700}
              y={78}
              width={320}
              height={120}
              rx={12}
              fill="#131318"
              stroke={shieldActive ? "#22c55e" : "#e31b35"}
              strokeWidth="2.2"
            />
            <text x={860} y={120} textAnchor="middle" fill="#f4f4f5" fontSize="18" fontWeight="600">
              FW-DC-01 · {shieldActive ? "PATCH-R118 ACTIVE" : "RULE #118 EXPOSED"}
            </text>
            <text
              x={860}
              y={148}
              textAnchor="middle"
              fill={shieldActive ? "#4ade80" : "#fca5a5"}
              fontSize="13"
              fontFamily="var(--font-mono), monospace"
            >
              {shieldActive ? "GUEST → VAULT BLOCKED · LOGGING ON" : "UNRESTRICTED TRANSIT"}
            </text>

            {/* Blocked / Protected Barrier */}
            {shieldActive && (
              <line x1={1055} y1={72} x2={1055} y2={204} stroke="#22c55e" strokeWidth="3.5" />
            )}

            {/* Outgoing segment to Customer DB */}
            <line
              x1={1020}
              y1={138}
              x2={1420}
              y2={138}
              stroke={shieldActive ? "#272730" : "#e31b35"}
              strokeWidth={shieldActive ? "1.6" : "3"}
              strokeDasharray={shieldActive ? "4 8" : "8 6"}
            />

            {/* Customer Vault Target */}
            <rect
              x={1420}
              y={95}
              width={270}
              height={86}
              rx={10}
              fill="#141419"
              stroke={shieldActive ? "#22c55e" : "#e31b35"}
              strokeOpacity="0.7"
              strokeWidth="1.8"
            />
            <text x={1555} y={132} textAnchor="middle" fill="#f4f4f5" fontSize="17" fontWeight="600">
              SRV-CUST-01
            </text>
            <text
              x={1555}
              y={156}
              textAnchor="middle"
              fill={shieldActive ? "#4ade80" : "#fca5a5"}
              fontSize="12.5"
              fontFamily="var(--font-mono), monospace"
            >
              {shieldActive ? "PROTECTED · 0 LEGIT FLOWS BROKEN" : "EXPOSED ASSET"}
            </text>
          </svg>
        </div>

        {/* Bottom: Security Handler Alert Notification */}
        <div
          style={{
            opacity: handlerAlertIn,
            transform: `translateY(${(1 - handlerAlertIn) * 18}px)`,
          }}
          className="rounded-xl bg-[#121217] border border-[#2c2c36] px-6 py-4 flex items-center justify-between"
        >
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 rounded-full bg-[#1d1d25] border border-[#343440] flex items-center justify-center text-[13px] font-semibold text-[#f4f4f5]">
              AM
            </div>
            <div>
              <div className="text-[14.5px] font-medium text-[#f4f4f5]">
                Security Handler Dispatched: Alex Morgan (SOC Lead · Northstar Financial)
              </div>
              <div className="text-[12.5px] text-[#8e8e98] mt-0.5">
                Verified patch package + rollback script + insider review brief awaiting engineer approval (Simulated)
              </div>
            </div>
          </div>
          <span className="px-3 py-1.5 rounded-md bg-[#0f2217] border border-[#22c55e]/40 text-[11.5px] font-mono text-[#4ade80]">
            READY FOR DEPLOYMENT
          </span>
        </div>
      </div>
    </AbsoluteFill>
  );
};
