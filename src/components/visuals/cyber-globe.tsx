"use client";

import React, { useEffect, useRef, useState } from "react";
import { Globe, ShieldCheck } from "lucide-react";

interface HubNode {
  label: string;
  lat: number;
  lon: number;
  status: "healthy" | "monitored";
}

const CONCEPTUAL_HUBS: HubNode[] = [
  { label: "HQ · Mumbai", lat: 19.07, lon: 72.87, status: "healthy" },
  { label: "Edge · Bengaluru", lat: 12.97, lon: 77.59, status: "healthy" },
  { label: "Cloud · Frankfurt", lat: 50.11, lon: 8.68, status: "monitored" },
  { label: "Core · Virginia", lat: 38.9, lon: -77.03, status: "healthy" },
  { label: "Relay · Singapore", lat: 1.35, lon: 103.82, status: "healthy" },
  { label: "DR · Tokyo", lat: 35.68, lon: 139.69, status: "monitored" },
];

export function CyberGlobe({
  activeProjects,
  totalTasks,
  overdueTasks,
}: {
  activeProjects: number;
  totalTasks: number;
  overdueTasks: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [selectedHub, setSelectedHub] = useState<HubNode>(CONCEPTUAL_HUBS[0]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId = 0;
    let angle = 0;

    const project = (lat: number, lon: number, rot: number, r: number, cx: number, cy: number) => {
      const phi = (90 - lat) * (Math.PI / 180);
      const theta = (lon + 180) * (Math.PI / 180) + rot;
      const x = -r * Math.sin(phi) * Math.cos(theta);
      const z = r * Math.sin(phi) * Math.sin(theta);
      const y = r * Math.cos(phi);
      return { x: cx + x, y: cy - y, z };
    };

    const render = () => {
      const w = canvas.width;
      const h = canvas.height;
      const cx = w / 2;
      const cy = h / 2;
      const r = Math.min(w, h) * 0.38;

      ctx.clearRect(0, 0, w, h);

      // Outer atmospheric glow
      const glow = ctx.createRadialGradient(cx, cy, r * 0.4, cx, cy, r * 1.25);
      glow.addColorStop(0, "rgba(215, 25, 63, 0.14)");
      glow.addColorStop(0.6, "rgba(191, 194, 199, 0.04)");
      glow.addColorStop(1, "rgba(9, 9, 9, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);

      // Latitude / Longitude wireframe dots
      for (let lat = -60; lat <= 60; lat += 20) {
        for (let lon = -180; lon < 180; lon += 15) {
          const p = project(lat, lon, angle, r, cx, cy);
          if (p.z > -r * 0.15) {
            const alpha = Math.max(0.08, (p.z + r) / (2 * r)) * 0.55;
            ctx.fillStyle = `rgba(191, 194, 199, ${alpha.toFixed(2)})`;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.z > 0 ? 1.4 : 0.9, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // Globe rim
      ctx.strokeStyle = "rgba(191, 194, 199, 0.18)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();

      // Connection arcs between HQ and hubs
      const hq = project(CONCEPTUAL_HUBS[0].lat, CONCEPTUAL_HUBS[0].lon, angle, r, cx, cy);
      for (let i = 1; i < CONCEPTUAL_HUBS.length; i++) {
        const pt = project(CONCEPTUAL_HUBS[i].lat, CONCEPTUAL_HUBS[i].lon, angle, r, cx, cy);
        if (hq.z > -r * 0.3 && pt.z > -r * 0.3) {
          ctx.strokeStyle =
            CONCEPTUAL_HUBS[i].status === "monitored"
              ? "rgba(215, 25, 63, 0.45)"
              : "rgba(16, 185, 129, 0.35)";
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(hq.x, hq.y);
          ctx.quadraticCurveTo(cx, cy - r * 0.35, pt.x, pt.y);
          ctx.stroke();
        }
      }

      // Hub nodes
      for (const hub of CONCEPTUAL_HUBS) {
        const p = project(hub.lat, hub.lon, angle, r, cx, cy);
        if (p.z > 0) {
          ctx.fillStyle = hub.status === "monitored" ? "#D7193F" : "#10B981";
          ctx.beginPath();
          ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
          ctx.font = "10px monospace";
          ctx.fillText(hub.label, p.x + 7, p.y + 3);
        }
      }

      angle += 0.004;
      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, []);

  const postureScore = Math.max(65, Math.min(99, 96 - overdueTasks * 4));

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-center">
      <div className="lg:col-span-2 flex flex-col items-center justify-center relative">
        <canvas ref={canvasRef} width={440} height={260} className="w-full max-w-[440px] h-auto" />
        <div className="text-[10.5px] font-mono text-[#929292] flex items-center gap-1.5 mt-1">
          <Globe className="w-3.5 h-3.5 text-[#D7193F]" />
          <span>Conceptual Global Infrastructure Visualisation · Live Portal Metrics Linked</span>
        </div>
      </div>
      <div className="space-y-3">
        <div className="rounded-xl bg-[#121216] border border-[#BFC2C7]/15 p-3.5 space-y-1">
          <div className="flex items-center justify-between text-[11px] font-mono text-[#929292]">
            <span>SECURITY POSTURE</span>
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="font-display text-3xl font-bold text-white">{postureScore}%</div>
          <div className="text-[11.5px] text-[#BFC2C7]">
            {activeProjects} active projects · {totalTasks} tracked tasks
          </div>
        </div>
        <div className="space-y-1.5">
          <div className="text-[10.5px] font-mono uppercase text-[#929292]">Infrastructure Nodes</div>
          <div className="flex flex-wrap gap-1.5">
            {CONCEPTUAL_HUBS.map((h) => (
              <button
                key={h.label}
                type="button"
                onClick={() => setSelectedHub(h)}
                className={`px-2 py-1 rounded-lg text-[11px] font-mono border ${
                  selectedHub.label === h.label
                    ? "bg-[#D7193F]/20 border-[#D7193F]/50 text-white"
                    : "bg-[#121216] border-[#BFC2C7]/15 text-[#BFC2C7]"
                }`}
              >
                {h.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
