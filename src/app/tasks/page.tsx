"use client";

import React, { useState } from "react";
import { Calendar, CheckSquare, Columns3, List, Plus, MessageSquare } from "lucide-react";
import { PortalShell } from "@/components/shell/portal-shell";
import {
  PageTransition,
  SkeletonBlock,
  SpotlightCard,
  StatusBadge,
} from "@/components/ui/motion-primitives";
import { useWorkspace } from "@/lib/use-workspace";
import { useNetraApp } from "@/components/providers/app-providers";
import { Task, TaskStatus } from "@/lib/types";

const STATUSES: { key: TaskStatus; label: string }[] = [
  { key: "backlog", label: "Backlog" },
  { key: "todo", label: "To Do" },
  { key: "in_progress", label: "In Progress" },
  { key: "under_review", label: "Under Review" },
  { key: "blocked", label: "Blocked" },
  { key: "completed", label: "Completed" },
];

export default function TasksPage() {
  const { data, loading, reload } = useWorkspace();
  const { notify } = useNetraApp();

  const [view, setView] = useState<"kanban" | "list" | "calendar">("kanban");
  const [showNew, setShowNew] = useState(false);
  const [title, setTitle] = useState("");
  const [projectId, setProjectId] = useState("");
  const [priority, setPriority] = useState<"low" | "medium" | "high" | "critical">("medium");
  const [dueDate, setDueDate] = useState(() =>
    new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10)
  );
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [commentText, setCommentText] = useState("");
  const [subtaskText, setSubtaskText] = useState("");
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);

  async function createTask(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title,
        projectId: projectId || null,
        priority,
        dueDate,
      }),
    });
    if (!res.ok) {
      notify("Unable to create task.", "error");
      return;
    }
    setTitle("");
    setShowNew(false);
    notify("Task created.", "success");
    await reload();
  }

  async function moveTask(taskId: string, status: TaskStatus) {
    const res = await fetch("/api/tasks", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: taskId, status }),
    });
    if (res.ok) {
      const json = await res.json();
      if (selectedTask?.id === taskId) setSelectedTask(json.task);
      await reload();
    }
  }

  async function addComment(taskId: string) {
    if (!commentText.trim()) return;
    const res = await fetch("/api/tasks", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: taskId, addComment: commentText }),
    });
    if (res.ok) {
      const json = await res.json();
      setSelectedTask(json.task);
      setCommentText("");
      await reload();
    }
  }

  async function addSubtask(taskId: string) {
    if (!subtaskText.trim()) return;
    const res = await fetch("/api/tasks", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: taskId, addSubtask: subtaskText }),
    });
    if (res.ok) {
      const json = await res.json();
      setSelectedTask(json.task);
      setSubtaskText("");
      await reload();
    }
  }

  async function toggleSubtask(taskId: string, subId: string) {
    const res = await fetch("/api/tasks", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: taskId, toggleSubtaskId: subId }),
    });
    if (res.ok) {
      const json = await res.json();
      setSelectedTask(json.task);
      await reload();
    }
  }

  async function deleteTask(taskId: string) {
    if (!window.confirm("Delete this task?")) return;
    const res = await fetch(`/api/tasks?id=${encodeURIComponent(taskId)}`, { method: "DELETE" });
    if (res.ok) {
      setSelectedTask(null);
      notify("Task deleted.", "success");
      await reload();
    } else {
      notify("Requires tasks:delete permission.", "error");
    }
  }

  return (
    <PortalShell>
      {loading || !data ? (
        <SkeletonBlock className="h-96" />
      ) : (
        <PageTransition className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-[10px] font-mono tracking-[0.18em] uppercase text-[#929292]">
                EXECUTION WORKFLOWS
              </div>
              <h1 className="font-display text-2xl font-bold text-white mt-0.5">
                Tasks & Sprint Execution
              </h1>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex rounded-xl bg-[#171717] p-1 border border-[#BFC2C7]/15 text-[12px]">
                <button
                  type="button"
                  onClick={() => setView("kanban")}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg ${
                    view === "kanban" ? "bg-white text-[#090909] font-medium" : "text-[#BFC2C7]"
                  }`}
                >
                  <Columns3 className="w-3.5 h-3.5" /> Kanban
                </button>
                <button
                  type="button"
                  onClick={() => setView("list")}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg ${
                    view === "list" ? "bg-white text-[#090909] font-medium" : "text-[#BFC2C7]"
                  }`}
                >
                  <List className="w-3.5 h-3.5" /> List
                </button>
                <button
                  type="button"
                  onClick={() => setView("calendar")}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg ${
                    view === "calendar" ? "bg-white text-[#090909] font-medium" : "text-[#BFC2C7]"
                  }`}
                >
                  <Calendar className="w-3.5 h-3.5" /> Calendar
                </button>
              </div>
              <button
                type="button"
                onClick={() => setShowNew((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#D7193F] hover:bg-[#B81435] text-white font-display font-semibold text-[12.5px]"
              >
                <Plus className="w-4 h-4" /> New Task
              </button>
            </div>
          </div>

          {showNew && (
            <SpotlightCard className="p-4">
              <form onSubmit={createTask} className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Task title"
                  className="md:col-span-2 bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-[13px] text-white"
                />
                <select
                  value={projectId}
                  onChange={(e) => setProjectId(e.target.value)}
                  className="bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-[13px] text-white"
                >
                  <option value="">No project</option>
                  {data.projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.code} · {p.name}
                    </option>
                  ))}
                </select>
                <div className="flex gap-2">
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as typeof priority)}
                    className="flex-1 bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-2.5 py-2 text-[12.5px] text-white"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="critical">Critical</option>
                  </select>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-2.5 py-2 text-[12px] text-white"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-white text-[#090909] font-semibold text-[12.5px]"
                  >
                    Add
                  </button>
                </div>
              </form>
            </SpotlightCard>
          )}

          {view === "kanban" && (
            <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-6 gap-3.5">
              {STATUSES.map((col) => {
                const items = data.tasks.filter((t) => t.status === col.key);
                return (
                  <div
                    key={col.key}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => {
                      if (draggedTaskId) {
                        moveTask(draggedTaskId, col.key);
                        setDraggedTaskId(null);
                      }
                    }}
                    className="rounded-xl bg-[#111113] border border-[#BFC2C7]/12 p-3 min-h-[380px] flex flex-col gap-2.5"
                  >
                    <div className="flex items-center justify-between pb-1 border-b border-[#BFC2C7]/10">
                      <span className="font-mono text-[11px] uppercase tracking-wider text-[#BFC2C7]">
                        {col.label}
                      </span>
                      <span className="font-mono text-[11px] text-[#929292]">{items.length}</span>
                    </div>
                    {items.map((t) => (
                      <div
                        key={t.id}
                        draggable
                        onDragStart={() => setDraggedTaskId(t.id)}
                        onClick={() => setSelectedTask(t)}
                        className="cursor-pointer rounded-xl bg-[#171717] hover:bg-[#1D1D1F] border border-[#BFC2C7]/15 p-3 space-y-2 transition-colors"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-[10.5px] text-[#BFC2C7]">{t.taskKey}</span>
                          <StatusBadge
                            label={t.priority}
                            tone={t.priority === "critical" ? "crimson" : "neutral"}
                          />
                        </div>
                        <div className="text-[12.5px] font-medium text-white leading-snug">
                          {t.title}
                        </div>
                        <div className="flex items-center justify-between text-[10.5px] text-[#929292] font-mono">
                          <span>{t.dueDate}</span>
                          <span>{t.comments.length} cmt</span>
                        </div>
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          )}

          {view === "list" && (
            <SpotlightCard className="overflow-x-auto">
              <table className="w-full text-left text-[12.5px]">
                <thead className="bg-[#111114] text-[#929292] font-mono text-[10.5px] uppercase">
                  <tr>
                    <th className="px-4 py-3">Key</th>
                    <th className="px-4 py-3">Title</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Priority</th>
                    <th className="px-4 py-3">Due</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#BFC2C7]/10">
                  {data.tasks.map((t) => (
                    <tr
                      key={t.id}
                      onClick={() => setSelectedTask(t)}
                      className="cursor-pointer hover:bg-[#171717]"
                    >
                      <td className="px-4 py-3 font-mono text-[#BFC2C7]">{t.taskKey}</td>
                      <td className="px-4 py-3 text-white font-medium">{t.title}</td>
                      <td className="px-4 py-3">
                        <StatusBadge label={t.status.replace("_", " ")} tone="titanium" />
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge
                          label={t.priority}
                          tone={t.priority === "critical" ? "crimson" : "neutral"}
                        />
                      </td>
                      <td className="px-4 py-3 font-mono text-[#929292]">{t.dueDate}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </SpotlightCard>
          )}

          {view === "calendar" && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {data.tasks
                .slice()
                .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
                .map((t) => (
                  <SpotlightCard key={t.id} onClick={() => setSelectedTask(t)} className="p-4 space-y-2">
                    <div className="flex items-center justify-between font-mono text-[11px] text-[#D7193F]">
                      <span>DUE {t.dueDate}</span>
                      <span className="text-[#BFC2C7]">{t.taskKey}</span>
                    </div>
                    <div className="text-[13.5px] font-medium text-white">{t.title}</div>
                    <StatusBadge label={t.status.replace("_", " ")} tone="titanium" />
                  </SpotlightCard>
                ))}
            </div>
          )}

          {selectedTask && (
            <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setSelectedTask(null)}>
              <div className="w-full max-w-xl netra-glass rounded-2xl p-6 space-y-4 max-h-[88vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="font-mono text-[11px] text-[#BFC2C7]">{selectedTask.taskKey}</div>
                    <h2 className="font-display text-xl font-bold text-white">{selectedTask.title}</h2>
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      value={selectedTask.status}
                      onChange={(e) => moveTask(selectedTask.id, e.target.value as TaskStatus)}
                      className="bg-[#171717] border border-[#BFC2C7]/25 rounded-lg px-2.5 py-1.5 text-[12px] text-white"
                    >
                      {STATUSES.map((s) => (
                        <option key={s.key} value={s.key}>
                          {s.label}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => deleteTask(selectedTask.id)}
                      className="px-2.5 py-1.5 rounded-lg bg-[#260D14] border border-[#D7193F]/45 text-[#FF8A9E] text-[12px]"
                    >
                      Delete
                    </button>
                  </div>
                </div>
                <p className="text-[13px] text-[#929292]">{selectedTask.description || "No description."}</p>

                {/* Subtasks */}
                <div className="space-y-2 pt-2 border-t border-[#BFC2C7]/10">
                  <div className="text-[11px] font-mono uppercase text-[#929292] flex items-center gap-1.5">
                    <CheckSquare className="w-3.5 h-3.5" /> Subtasks
                  </div>
                  {selectedTask.subtasks.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => toggleSubtask(selectedTask.id, s.id)}
                      className="w-full text-left px-3 py-1.5 rounded-lg bg-[#121215] text-[12.5px] flex items-center gap-2 text-white"
                    >
                      <input type="checkbox" checked={s.completed} readOnly />
                      <span className={s.completed ? "line-through text-[#929292]" : ""}>{s.title}</span>
                    </button>
                  ))}
                  <div className="flex gap-2">
                    <input
                      value={subtaskText}
                      onChange={(e) => setSubtaskText(e.target.value)}
                      placeholder="Add subtask..."
                      className="flex-1 bg-[#121215] border border-[#BFC2C7]/15 rounded-lg px-2.5 py-1.5 text-[12px] text-white"
                    />
                    <button
                      type="button"
                      onClick={() => addSubtask(selectedTask.id)}
                      className="px-3 py-1.5 rounded-lg bg-[#171717] text-[12px] text-white border border-[#BFC2C7]/20"
                    >
                      Add
                    </button>
                  </div>
                </div>

                {/* Comments */}
                <div className="space-y-2 pt-2 border-t border-[#BFC2C7]/10">
                  <div className="text-[11px] font-mono uppercase text-[#929292] flex items-center gap-1.5">
                    <MessageSquare className="w-3.5 h-3.5" /> Comments & Audit History
                  </div>
                  {selectedTask.comments.map((c) => (
                    <div key={c.id} className="rounded-lg bg-[#121215] p-2.5 text-[12px]">
                      <div className="flex justify-between text-[11px] text-[#929292]">
                        <span className="text-white font-medium">{c.authorName}</span>
                        <span>{new Date(c.createdAt).toLocaleString()}</span>
                      </div>
                      <p className="text-[#BFC2C7] mt-1">{c.body}</p>
                    </div>
                  ))}
                  <div className="flex gap-2">
                    <input
                      value={commentText}
                      onChange={(e) => setCommentText(e.target.value)}
                      placeholder="Add comment..."
                      className="flex-1 bg-[#121215] border border-[#BFC2C7]/15 rounded-lg px-2.5 py-1.5 text-[12px] text-white"
                    />
                    <button
                      type="button"
                      onClick={() => addComment(selectedTask.id)}
                      className="px-3 py-1.5 rounded-lg bg-[#D7193F] text-[12px] text-white"
                    >
                      Post
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </PageTransition>
      )}
    </PortalShell>
  );
}
