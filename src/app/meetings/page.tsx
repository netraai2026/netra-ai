"use client";

import React, { useState } from "react";
import { Plus, Video, CheckCircle2 } from "lucide-react";
import { PortalShell } from "@/components/shell/portal-shell";
import { PageTransition, SkeletonBlock, SpotlightCard, StatusBadge } from "@/components/ui/motion-primitives";
import { useWorkspace } from "@/lib/use-workspace";
import { useNetraApp } from "@/components/providers/app-providers";

export default function MeetingsPage() {
  const { data, loading, reload } = useWorkspace();
  const { notify } = useNetraApp();

  const [title, setTitle] = useState("");
  const [agenda, setAgenda] = useState("");
  const [startsAt, setStartsAt] = useState("");
  const [notesDraft, setNotesDraft] = useState<Record<string, string>>({});

  async function createMeeting(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/collaboration", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        domain: "meeting",
        title,
        agenda,
        startsAt: startsAt ? new Date(startsAt).toISOString() : undefined,
      }),
    });
    if (res.ok) {
      setTitle("");
      setAgenda("");
      notify("Meeting scheduled.", "success");
      await reload();
    }
  }

  async function saveNotes(meetingId: string, currentNotes: string, markAttended = false) {
    const res = await fetch("/api/collaboration", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        domain: "meeting_notes",
        meetingId,
        notesMarkdown: notesDraft[meetingId] ?? currentNotes,
        markAttended,
      }),
    });
    if (res.ok) {
      notify(markAttended ? "Attendance & notes recorded." : "Meeting notes saved.", "success");
      await reload();
    }
  }

  return (
    <PortalShell>
      {loading || !data ? (
        <SkeletonBlock className="h-96" />
      ) : (
        <PageTransition className="space-y-5">
          <div>
            <div className="text-[10px] font-mono tracking-[0.18em] uppercase text-[#929292]">
              SYNCS & DECISIONS
            </div>
            <h1 className="font-display text-2xl font-bold text-white mt-0.5">
              Meetings & Action Notes
            </h1>
          </div>

          <SpotlightCard className="p-5">
            <form onSubmit={createMeeting} className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Meeting Title" className="bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-[13px] text-white" />
              <input type="datetime-local" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} className="bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-[13px] text-white" />
              <button type="submit" className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#D7193F] text-white font-semibold text-[12.5px] px-4 py-2">
                <Plus className="w-4 h-4" /> Schedule Meeting
              </button>
              <textarea value={agenda} onChange={(e) => setAgenda(e.target.value)} placeholder="Meeting agenda..." className="md:col-span-3 bg-[#121215] border border-[#BFC2C7]/20 rounded-xl p-3 text-[13px] text-white" />
            </form>
          </SpotlightCard>

          <div className="space-y-4">
            {data.meetings.map((m) => (
              <SpotlightCard key={m.id} className="p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Video className="w-4 h-4 text-[#D7193F]" />
                    <h2 className="font-display text-lg font-semibold text-white">{m.title}</h2>
                    <StatusBadge label={m.status} tone="titanium" />
                  </div>
                  <span className="font-mono text-[11.5px] text-[#929292]">
                    {new Date(m.startsAt).toLocaleString()} · {m.attendanceIds.length} attended
                  </span>
                </div>
                <p className="text-[12.5px] text-[#BFC2C7] whitespace-pre-wrap">{m.agenda}</p>
                <textarea
                  rows={3}
                  value={notesDraft[m.id] ?? m.notesMarkdown}
                  onChange={(e) => setNotesDraft((prev) => ({ ...prev, [m.id]: e.target.value }))}
                  className="w-full bg-[#121215] border border-[#BFC2C7]/15 rounded-xl p-3 text-[12.5px] font-mono text-white"
                />
                <div className="flex gap-2 justify-end">
                  <button type="button" onClick={() => saveNotes(m.id, m.notesMarkdown, true)} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600/25 border border-emerald-500/40 text-emerald-300 text-[12px]">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Check In & Save
                  </button>
                  <button type="button" onClick={() => saveNotes(m.id, m.notesMarkdown, false)} className="px-3 py-1.5 rounded-lg bg-white text-[#090909] font-semibold text-[12px]">
                    Save Notes
                  </button>
                </div>
              </SpotlightCard>
            ))}
          </div>
        </PageTransition>
      )}
    </PortalShell>
  );
}
