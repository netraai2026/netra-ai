"use client";

import React, { useEffect, useState } from "react";
import {
  Bot,
  CheckCircle2,
  FileUp,
  Search,
  Send,
  ShieldAlert,
  Sparkles,
  XCircle,
} from "lucide-react";
import { PortalShell } from "@/components/shell/portal-shell";
import { PageTransition, SpotlightCard, StatusBadge } from "@/components/ui/motion-primitives";
import { AIConversation } from "@/lib/types";
import { useNetraApp } from "@/components/providers/app-providers";

const SUGGESTIONS = [
  "Identify overdue tasks and active project blockers",
  "Find SOPs for incident triage and expense policy",
  "Explain current finance budget and expenditure status",
  "Create draft task: Review Q4 firewall shadow rules",
];

export default function NetraAiWorkspacePage() {
  const { notify } = useNetraApp();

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
    setBusy(true);
    try {
      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          conversationId: activeConvId || undefined,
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
      setPrompt("");
      setActiveConvId(data.conversation.id);
      await loadConversations();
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

  return (
    <PortalShell>
      <PageTransition className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-[10px] font-mono tracking-[0.18em] uppercase text-[#929292]">
              PERMISSION-SCOPED RAG · UNTRUSTED DOC ISOLATION · HUMAN CONFIRMATION
            </div>
            <h1 className="font-display text-2xl font-bold text-white mt-0.5">
              NETRA Intelligence — Company AI Copilot
            </h1>
          </div>
          <StatusBadge
            label={
              providerStatus?.configured
                ? `PROVIDER: ${providerStatus.provider.toUpperCase()}`
                : "PROVIDER KEY UNCONFIGURED (RAG FALLBACK)"
            }
            tone={providerStatus?.configured ? "success" : "warning"}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 h-[calc(100vh-11rem)]">
          {/* Searchable History */}
          <SpotlightCard className="p-4 flex flex-col gap-3 overflow-hidden">
            <button
              type="button"
              onClick={() => setActiveConvId("")}
              className="w-full py-2 rounded-xl bg-[#D7193F] text-white font-semibold text-[12.5px]"
            >
              + New AI Session
            </button>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#929292] absolute left-3 top-2.5" />
              <input
                value={searchConv}
                onChange={(e) => setSearchConv(e.target.value)}
                placeholder="Search history..."
                className="w-full bg-[#121215] border border-[#BFC2C7]/15 rounded-xl pl-8 pr-3 py-1.5 text-[12px] text-white"
              />
            </div>
            <div className="flex-1 overflow-y-auto space-y-1">
              {filteredConvs.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setActiveConvId(c.id)}
                  className={`w-full text-left px-3 py-2 rounded-xl text-[12.5px] truncate ${
                    c.id === activeConvId
                      ? "bg-[#1D1D1F] text-white border border-[#BFC2C7]/25"
                      : "text-[#929292] hover:bg-[#171717] hover:text-white"
                  }`}
                >
                  {c.title}
                </button>
              ))}
            </div>
          </SpotlightCard>

          {/* Chat Workspace */}
          <SpotlightCard className="lg:col-span-3 flex flex-col overflow-hidden">
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {!activeConv ? (
                <div className="space-y-4 py-6">
                  <div className="flex items-center gap-2 text-white font-display text-lg font-semibold">
                    <Sparkles className="w-5 h-5 text-[#D7193F]" />
                    <span>Context-Aware Operations Copilot</span>
                  </div>
                  <p className="text-[13px] text-[#929292] max-w-2xl">
                    NETRA Intelligence strictly follows your RBAC permissions, never fabricates financial figures, treats uploaded documents as untrusted data, and requires your confirmation before creating or mutating records.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {SUGGESTIONS.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => sendPrompt(s)}
                        className="text-left rounded-xl bg-[#121215] hover:bg-[#17171a] border border-[#BFC2C7]/15 p-3 text-[12.5px] text-[#BFC2C7] hover:text-white"
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                activeConv.messages.map((m) => (
                  <div
                    key={m.id}
                    className={`rounded-2xl p-4 space-y-2 ${
                      m.role === "user"
                        ? "bg-[#1D1D1F] border border-[#BFC2C7]/20 ml-10"
                        : "bg-[#121215] border border-[#BFC2C7]/12 mr-6"
                    }`}
                  >
                    <div className="flex items-center gap-2 text-[11px] font-mono text-[#929292]">
                      <Bot className="w-3.5 h-3.5 text-[#D7193F]" />
                      <span>{m.role === "user" ? "YOU" : "NETRA INTELLIGENCE"}</span>
                    </div>
                    <div className="text-[13px] text-white whitespace-pre-wrap leading-relaxed">
                      {m.content}
                    </div>
                    {m.citations && m.citations.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {m.citations.map((c, idx) => (
                          <span key={idx} className="px-2 py-0.5 rounded bg-[#171717] border border-[#BFC2C7]/15 font-mono text-[10px] text-[#BFC2C7]">
                            {c}
                          </span>
                        ))}
                      </div>
                    )}
                    {m.pendingAction && (
                      <div className="rounded-xl bg-[#181215] border border-[#D7193F]/35 p-3 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-[12px] text-white">
                          <ShieldAlert className="w-4 h-4 text-[#D7193F]" />
                          <span>{m.pendingAction.summary}</span>
                        </div>
                        {m.pendingAction.status === "pending" ? (
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => handleActionDecision(m.pendingAction!.id, true)}
                              className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-emerald-600/25 border border-emerald-500/40 text-emerald-300 text-[11.5px]"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" /> Confirm
                            </button>
                            <button
                              type="button"
                              onClick={() => handleActionDecision(m.pendingAction!.id, false)}
                              className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-[#260D14] border border-[#D7193F]/45 text-[#FF8A9E] text-[11.5px]"
                            >
                              <XCircle className="w-3.5 h-3.5" /> Cancel
                            </button>
                          </div>
                        ) : (
                          <StatusBadge label={m.pendingAction.status} tone="titanium" />
                        )}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>

            <div className="p-4 border-t border-[#BFC2C7]/12 space-y-2 bg-[#101013]">
              {docName && (
                <div className="text-[11px] font-mono text-emerald-400 flex items-center justify-between">
                  <span>Attached Untrusted Document: {docName}</span>
                  <button type="button" onClick={() => { setDocName(""); setDocText(""); }} className="text-[#929292] hover:text-white">
                    Clear
                  </button>
                </div>
              )}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  sendPrompt();
                }}
                className="flex items-center gap-2"
              >
                <label className="cursor-pointer p-2.5 rounded-xl bg-[#171717] border border-[#BFC2C7]/20 text-[#BFC2C7] hover:text-white" title="Upload document for analysis">
                  <FileUp className="w-4 h-4" />
                  <input type="file" accept=".txt,.md,.json,.csv" className="hidden" onChange={handleFileUpload} />
                </label>
                <input
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="Ask NETRA Intelligence (SOPs, tasks, blockers, finance, draft tasks)..."
                  className="flex-1 bg-[#171717] border border-[#BFC2C7]/20 rounded-xl px-4 py-2.5 text-[13px] text-white focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={busy}
                  className="px-4 py-2.5 rounded-xl bg-[#D7193F] hover:bg-[#B81435] text-white font-semibold text-[13px] inline-flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Send className="w-4 h-4" /> Send
                </button>
              </form>
            </div>
          </SpotlightCard>
        </div>
      </PageTransition>
    </PortalShell>
  );
}
