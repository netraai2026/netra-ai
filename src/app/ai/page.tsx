"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  FileUp,
  MessageSquarePlus,
  PanelLeft,
  Search,
  Send,
  ShieldAlert,
  Sparkles,
  X,
  XCircle,
} from "lucide-react";
import { PortalShell } from "@/components/shell/portal-shell";
import { PageTransition, StatusBadge } from "@/components/ui/motion-primitives";
import { AIConversation } from "@/lib/types";
import { useNetraApp } from "@/components/providers/app-providers";

const SUGGESTIONS = [
  "Identify overdue tasks and active project blockers",
  "Find SOPs for incident triage and expense policy",
  "Explain current finance budget and expenditure status",
  "Create draft task: Review Q4 firewall shadow rules",
];

export default function NetraAiWorkspacePage() {
  const { user, notify } = useNetraApp();

  const [providerStatus, setProviderStatus] = useState<{
    configured: boolean;
    provider: string;
  } | null>(null);
  const [conversations, setConversations] = useState<AIConversation[]>([]);
  const [activeConvId, setActiveConvId] = useState<string>("");
  const [searchConv, setSearchConv] = useState("");
  const [prompt, setPrompt] = useState("");
  const [docName, setDocName] = useState("");
  const [docText, setDocText] = useState("");
  const [busy, setBusy] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const endRef = useRef<HTMLDivElement | null>(null);
  const tmpCounterRef = useRef(0);

  async function loadConversations() {
    const res = await fetch("/api/ai", { cache: "no-store" });
    if (res.ok) {
      const d = await res.json();
      setProviderStatus(d.providerStatus);
      setConversations(d.conversations || []);
      if (!activeConvId && d.conversations?.[0]?.id) {
        setActiveConvId(d.conversations[0].id);
      }
    }
  }

  useEffect(() => {
    let active = true;
    fetch("/api/ai", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((d) => {
        if (!active || !d) return;
        setProviderStatus(d.providerStatus);
        setConversations(d.conversations || []);
        if (d.conversations?.[0]?.id) {
          setActiveConvId((prev) => prev || d.conversations[0].id);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const activeConv = conversations.find((c) => c.id === activeConvId) || null;
  const filteredConvs = conversations.filter((c) =>
    !searchConv.trim()
      ? true
      : c.title.toLowerCase().includes(searchConv.toLowerCase()) ||
        c.messages.some((m) => m.content.toLowerCase().includes(searchConv.toLowerCase()))
  );

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeConv?.messages.length, activeConvId, busy]);

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 200_000) {
      notify("Please upload text/markdown documents under 200 KB.", "error");
      return;
    }
    const text = await file.text();
    setDocName(file.name);
    setDocText(text);
    notify(`Loaded "${file.name}" as untrusted context for analysis.`, "info");
  }

  async function sendPrompt(textToSend?: string) {
    const finalPrompt = (textToSend ?? prompt).trim();
    if (!finalPrompt || busy) return;

    tmpCounterRef.current += 1;
    const seq = tmpCounterRef.current;
    const optimisticUserMsg = {
      id: `tmp-${seq}`,
      role: "user" as const,
      content: finalPrompt,
      createdAt: "",
    };
    const prevConvId = activeConvId;
    if (activeConvId) {
      setConversations((prev) =>
        prev.map((c) =>
          c.id === activeConvId
            ? { ...c, messages: [...c.messages, optimisticUserMsg] }
            : c
        )
      );
    } else {
      const tempId = `tmp-conv-${seq}`;
      setActiveConvId(tempId);
      setConversations((prev) => [
        {
          id: tempId,
          userId: user?.id || "",
          title: finalPrompt.slice(0, 42),
          messages: [optimisticUserMsg],
          createdAt: "",
          updatedAt: "",
        },
        ...prev,
      ]);
    }
    setPrompt("");
    setBusy(true);

    try {
      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          conversationId: prevConvId && !prevConvId.startsWith("tmp-") ? prevConvId : undefined,
          prompt: finalPrompt,
          uploadedDocumentName: docName || undefined,
          uploadedDocumentText: docText || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error || "AI request failed.", "error");
        return;
      }
      const savedConv = data.conversation as AIConversation;
      setActiveConvId(savedConv.id);
      setConversations((prev) => {
        const filtered = prev.filter(
          (c) => c.id !== savedConv.id && !c.id.startsWith("tmp-conv-")
        );
        return [savedConv, ...filtered];
      });
    } finally {
      setBusy(false);
    }
  }

  async function handleActionDecision(actionId: string, confirm: boolean) {
    const res = await fetch("/api/ai", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        prompt: confirm ? "confirm" : "cancel",
        confirmActionId: confirm ? actionId : undefined,
        cancelActionId: !confirm ? actionId : undefined,
      }),
    });
    if (res.ok) {
      notify(confirm ? "Draft task confirmed & created." : "Proposed action cancelled.", "success");
      await loadConversations();
    }
  }

  const firstName = user?.fullName?.split(" ")[0] || "there";

  return (
    <PortalShell>
      <PageTransition className="h-[calc(100vh-8.5rem)] min-h-0 flex rounded-2xl overflow-hidden border border-[#26262E] bg-[#0E0E12] shadow-2xl">
        {/* Claude-style Collapsible History Sidebar */}
        {sidebarOpen && (
          <aside className="w-64 shrink-0 bg-[#141419] border-r border-[#26262E] flex flex-col min-h-0">
            <div className="p-3 border-b border-[#26262E] space-y-2.5">
              <button
                type="button"
                onClick={() => setActiveConvId("")}
                className="w-full inline-flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-[#D7193F] hover:bg-[#B81435] text-white font-medium text-[12.5px] transition-colors"
              >
                <MessageSquarePlus className="w-4 h-4" /> New Chat
              </button>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#8A8A96] absolute left-3 top-2.5" />
                <input
                  value={searchConv}
                  onChange={(e) => setSearchConv(e.target.value)}
                  placeholder="Search chats..."
                  className="w-full bg-[#1C1C24] border border-[#2E2E38] rounded-xl pl-8 pr-3 py-1.5 text-[12px] text-white placeholder-[#7A7A86] focus:outline-none focus:border-[#D7193F]/50"
                />
              </div>
            </div>
            <div className="flex-1 min-h-0 overflow-y-auto p-2 space-y-1">
              <div className="px-2.5 py-1 text-[10px] font-mono uppercase tracking-wider text-[#7A7A86]">
                Recents
              </div>
              {filteredConvs.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setActiveConvId(c.id)}
                  className={`w-full text-left px-3 py-2 rounded-xl text-[12.5px] truncate transition-colors ${
                    c.id === activeConvId
                      ? "bg-[#23232D] text-white font-medium"
                      : "text-[#A0A0AC] hover:bg-[#1B1B22] hover:text-white"
                  }`}
                >
                  {c.title}
                </button>
              ))}
            </div>
          </aside>
        )}

        {/* Claude-style Main Chat Area */}
        <div className="flex-1 flex flex-col min-h-0 bg-[#0E0E12]">
          {/* Header */}
          <div className="px-4 py-2.5 border-b border-[#22222A] flex items-center justify-between bg-[#111116]">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setSidebarOpen((v) => !v)}
                className="p-1.5 rounded-lg text-[#9A9AA6] hover:text-white hover:bg-[#1E1E26]"
                title="Toggle sidebar"
              >
                <PanelLeft className="w-4 h-4" />
              </button>
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#D7193F]" />
                <span className="font-display font-semibold text-[14px] text-white">
                  NETRA Intelligence
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Link
                href="/reports"
                className="px-3 py-1 rounded-lg bg-[#1C1C24] border border-[#BFC2C7]/20 hover:border-white text-[11.5px] font-medium text-white"
              >
                AI Corporate Report Generator
              </Link>
              <StatusBadge
                label={
                  providerStatus?.configured
                    ? `NETRA AI · ${providerStatus.provider.toUpperCase()}`
                    : "NETRA INTELLIGENCE ACTIVE"
                }
                tone="success"
              />
            </div>
          </div>

          {/* Scrollable Messages Viewport */}
          <div className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-8 py-6">
            <div className="max-w-3xl mx-auto space-y-6">
              {!activeConv ? (
                <div className="py-12 space-y-8">
                  <div className="space-y-2 text-center">
                    <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-[#D7193F]/15 border border-[#D7193F]/30 text-[#D7193F] mx-auto">
                      <Sparkles className="w-6 h-6" />
                    </div>
                    <h1 className="font-display text-3xl font-bold text-white tracking-tight">
                      How can I help you, {firstName}?
                    </h1>
                    <p className="text-[13.5px] text-[#9A9AA6] max-w-xl mx-auto">
                      Permission-scoped workspace intelligence for tasks, INR finance, SOPs, and untrusted document analysis.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {SUGGESTIONS.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => sendPrompt(s)}
                        className="text-left rounded-2xl bg-[#16161C] hover:bg-[#1E1E26] border border-[#2A2A35] hover:border-[#D7193F]/40 p-4 text-[13px] text-[#D4D4DC] hover:text-white transition-all"
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                activeConv.messages.map((m) =>
                  m.role === "user" ? (
                    <div key={m.id} className="flex justify-end">
                      <div className="max-w-[82%] rounded-2xl bg-[#23232D] border border-[#323240] px-4 py-3 text-[14px] text-[#F4F4F5] whitespace-pre-wrap leading-relaxed shadow-sm">
                        {m.content}
                      </div>
                    </div>
                  ) : (
                    <div key={m.id} className="flex items-start gap-3.5">
                      <div className="w-7 h-7 rounded-lg bg-[#D7193F]/15 border border-[#D7193F]/35 flex items-center justify-center shrink-0 mt-0.5">
                        <Sparkles className="w-3.5 h-3.5 text-[#D7193F]" />
                      </div>
                      <div className="flex-1 min-w-0 space-y-3">
                        <div className="text-[14.5px] text-[#E8E8EE] whitespace-pre-wrap leading-7">
                          {m.content}
                        </div>
                        {m.citations && m.citations.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {m.citations.map((c, idx) => (
                              <span
                                key={idx}
                                className="px-2.5 py-0.5 rounded-full bg-[#191921] border border-[#2E2E3A] font-mono text-[10.5px] text-[#BFC2C7]"
                              >
                                {c}
                              </span>
                            ))}
                          </div>
                        )}
                        {m.pendingAction && (
                          <div className="rounded-xl bg-[#181216] border border-[#D7193F]/35 p-3.5 flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2 text-[12.5px] text-white">
                              <ShieldAlert className="w-4 h-4 text-[#D7193F]" />
                              <span>{m.pendingAction.summary}</span>
                            </div>
                            {m.pendingAction.status === "pending" ? (
                              <div className="flex gap-2">
                                <button
                                  type="button"
                                  onClick={() => handleActionDecision(m.pendingAction!.id, true)}
                                  className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-emerald-600/25 border border-emerald-500/40 text-emerald-300 text-[12px]"
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5" /> Confirm
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleActionDecision(m.pendingAction!.id, false)}
                                  className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-[#260D14] border border-[#D7193F]/40 text-[#FF8A9E] text-[12px]"
                                >
                                  <XCircle className="w-3.5 h-3.5" /> Cancel
                                </button>
                              </div>
                            ) : (
                              <StatusBadge
                                label={m.pendingAction.status}
                                tone={m.pendingAction.status === "confirmed" ? "success" : "neutral"}
                              />
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  )
                )
              )}
              {busy && (
                <div className="flex items-center gap-3 text-[13px] text-[#9A9AA6]">
                  <div className="w-7 h-7 rounded-lg bg-[#D7193F]/15 border border-[#D7193F]/35 flex items-center justify-center">
                    <Sparkles className="w-3.5 h-3.5 text-[#D7193F] animate-pulse" />
                  </div>
                  <span>Thinking...</span>
                </div>
              )}
              <div ref={endRef} />
            </div>
          </div>

          {/* Floating Claude-style Bottom Composer */}
          <div className="px-4 sm:px-8 pb-4 pt-2 bg-gradient-to-t from-[#0E0E12] via-[#0E0E12] to-transparent">
            <div className="max-w-3xl mx-auto">
              {docName && (
                <div className="mb-2 inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-[#1A1A22] border border-[#2E2E3A] text-[11.5px] font-mono text-[#BFC2C7]">
                  <span>Attached: {docName}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setDocName("");
                      setDocText("");
                    }}
                    className="text-[#9A9AA6] hover:text-white"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void sendPrompt();
                }}
                className="rounded-2xl bg-[#18181F] border border-[#2D2D38] focus-within:border-[#D7193F]/60 p-3 shadow-2xl space-y-2"
              >
                <textarea
                  rows={2}
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      void sendPrompt();
                    }
                  }}
                  placeholder="Message NETRA Intelligence... (Enter to send, Shift+Enter for new line)"
                  className="w-full bg-transparent text-[13.5px] text-white placeholder-[#7A7A86] focus:outline-none resize-none"
                />
                <div className="flex items-center justify-between">
                  <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#22222C] hover:bg-[#2A2A36] border border-[#343442] text-[11.5px] text-[#C8C8D2] cursor-pointer transition-colors">
                    <FileUp className="w-3.5 h-3.5 text-[#D7193F]" />
                    <span>Attach Document</span>
                    <input type="file" accept=".txt,.md,.json,.csv,.log" onChange={handleFileUpload} className="hidden" />
                  </label>
                  <button
                    type="submit"
                    disabled={busy || !prompt.trim()}
                    className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-[#D7193F] hover:bg-[#B81435] text-white font-semibold text-[12.5px] disabled:opacity-50 transition-colors"
                  >
                    <Send className="w-3.5 h-3.5" /> Send
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </PageTransition>
    </PortalShell>
  );
}
