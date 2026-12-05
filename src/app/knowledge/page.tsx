"use client";

import React, { useMemo, useState } from "react";
import { BookOpen, Plus, Search } from "lucide-react";
import { PortalShell } from "@/components/shell/portal-shell";
import { PageTransition, SkeletonBlock, SpotlightCard, StatusBadge } from "@/components/ui/motion-primitives";
import { useWorkspace } from "@/lib/use-workspace";
import { useNetraApp } from "@/components/providers/app-providers";

export default function KnowledgeCentrePage() {
  const { data, loading, reload } = useWorkspace();
  const { notify } = useNetraApp();
  const [query, setQuery] = useState("");
  const [showNew, setShowNew] = useState(false);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Company SOPs");
  const [content, setContent] = useState("");

  const docs = useMemo(() => {
    if (!data) return [];
    const q = query.toLowerCase();
    return data.knowledgeDocs.filter(
      (d) =>
        !q ||
        d.title.toLowerCase().includes(q) ||
        d.contentMarkdown.toLowerCase().includes(q) ||
        d.tags.some((t) => t.toLowerCase().includes(q))
    );
  }, [data, query]);

  async function createDoc(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/collaboration", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ domain: "knowledge_doc", title, category, contentMarkdown: content }),
    });
    if (res.ok) {
      setTitle("");
      setContent("");
      setShowNew(false);
      notify("Knowledge document published.", "success");
      await reload();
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
                COMPANY SOPS, POLICIES & RUNBOOKS
              </div>
              <h1 className="font-display text-2xl font-bold text-white mt-0.5">
                NETRA Knowledge Centre
              </h1>
            </div>
            <button
              type="button"
              onClick={() => setShowNew((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#D7193F] text-white font-semibold text-[12.5px]"
            >
              <Plus className="w-4 h-4" /> New Document
            </button>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-[#929292] absolute left-3.5 top-2.5" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search SOPs, technical guides, policies..."
              className="w-full bg-[#121215] border border-[#BFC2C7]/15 rounded-xl pl-10 pr-3 py-2 text-[13px] text-white"
            />
          </div>

          {showNew && (
            <SpotlightCard className="p-5">
              <form onSubmit={createDoc} className="space-y-3">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Document Title" className="md:col-span-2 bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-[13px] text-white" />
                  <select value={category} onChange={(e) => setCategory(e.target.value)} className="bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-[13px] text-white">
                    <option>Company SOPs</option>
                    <option>Technical Guides</option>
                    <option>Internal Policies</option>
                    <option>Onboarding Guides</option>
                    <option>Troubleshooting Guides</option>
                  </select>
                </div>
                <textarea required rows={4} value={content} onChange={(e) => setContent(e.target.value)} placeholder="Markdown content..." className="w-full bg-[#121215] border border-[#BFC2C7]/20 rounded-xl p-3 text-[13px] font-mono text-white" />
                <div className="flex justify-end">
                  <button type="submit" className="px-4 py-2 rounded-xl bg-white text-[#090909] font-semibold text-[12.5px]">
                    Publish Document
                  </button>
                </div>
              </form>
            </SpotlightCard>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {docs.map((d) => (
              <SpotlightCard key={d.id} className="p-5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-[#BFC2C7]" />
                    <StatusBadge label={d.category} tone="titanium" />
                  </div>
                  <span className="font-mono text-[10.5px] text-[#929292]">v{d.version}</span>
                </div>
                <h2 className="font-display text-lg font-semibold text-white">{d.title}</h2>
                <pre className="whitespace-pre-wrap font-sans text-[12.5px] text-[#BFC2C7] leading-relaxed">
                  {d.contentMarkdown}
                </pre>
              </SpotlightCard>
            ))}
          </div>
        </PageTransition>
      )}
    </PortalShell>
  );
}
