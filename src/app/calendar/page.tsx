"use client";

import React, { useMemo } from "react";
import { Calendar as CalendarIcon } from "lucide-react";
import { PortalShell } from "@/components/shell/portal-shell";
import { PageTransition, SkeletonBlock, SpotlightCard, StatusBadge } from "@/components/ui/motion-primitives";
import { useWorkspace } from "@/lib/use-workspace";

export default function CalendarPage() {
  const { data, loading } = useWorkspace();

  const timeline = useMemo(() => {
    if (!data) return [];
    const items: { id: string; date: string; kind: string; title: string; tone: "crimson" | "titanium" | "neutral" }[] = [];
    data.meetings.forEach((m) =>
      items.push({ id: m.id, date: m.startsAt.slice(0, 10), kind: "MEETING", title: m.title, tone: "titanium" })
    );
    data.tasks.forEach((t) =>
      items.push({ id: t.id, date: t.dueDate, kind: "TASK DEADLINE", title: `${t.taskKey}: ${t.title}`, tone: t.priority === "critical" ? "crimson" : "neutral" })
    );
    data.projects.forEach((p) =>
      p.milestones.forEach((ms) =>
        items.push({ id: ms.id, date: ms.dueDate, kind: "MILESTONE", title: `${p.code}: ${ms.title}`, tone: "titanium" })
      )
    );
    return items.sort((a, b) => a.date.localeCompare(b.date));
  }, [data]);

  return (
    <PortalShell>
      {loading || !data ? (
        <SkeletonBlock className="h-80" />
      ) : (
        <PageTransition className="space-y-5">
          <div>
            <div className="text-[10px] font-mono tracking-[0.18em] uppercase text-[#929292]">
              COMPANY & DEPARTMENT SCHEDULE
            </div>
            <h1 className="font-display text-2xl font-bold text-white mt-0.5">
              Unified Operational Calendar
            </h1>
          </div>

          <div className="space-y-2.5">
            {timeline.map((ev) => (
              <SpotlightCard key={ev.id} className="p-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <CalendarIcon className="w-4 h-4 text-[#D7193F]" />
                  <div>
                    <div className="font-medium text-white text-[13.5px]">{ev.title}</div>
                    <div className="text-[11px] font-mono text-[#929292]">{ev.date}</div>
                  </div>
                </div>
                <StatusBadge label={ev.kind} tone={ev.tone} />
              </SpotlightCard>
            ))}
          </div>
        </PageTransition>
      )}
    </PortalShell>
  );
}
