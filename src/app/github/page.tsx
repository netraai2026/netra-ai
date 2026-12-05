"use client";

import React, { useEffect, useState } from "react";
import { AlertTriangle, GitBranch, GitPullRequest, RefreshCw, ShieldCheck } from "lucide-react";
import { PortalShell } from "@/components/shell/portal-shell";
import {
  EmptyState,
  PageTransition,
  SkeletonBlock,
  SpotlightCard,
  StatusBadge,
} from "@/components/ui/motion-primitives";
import { GitHubRepository, GitHubSyncLog } from "@/lib/types";
import { useNetraApp } from "@/components/providers/app-providers";

export default function GitHubHubPage() {
  const { notify } = useNetraApp();
  const [loading, setLoading] = useState(true);
  const [config, setConfig] = useState<{
    configured: boolean;
    hasWebhookSecret: boolean;
    appIdPresent: boolean;
  } | null>(null);
  const [repos, setRepos] = useState<GitHubRepository[]>([]);
  const [logs, setLogs] = useState<GitHubSyncLog[]>([]);
  const [repoName, setRepoName] = useState("");

  async function loadGitHub() {
    try {
      const res = await fetch("/api/github", { cache: "no-store" });
      if (res.ok) {
        const d = await res.json();
        setConfig(d.config);
        setRepos(d.repositories || []);
        setLogs(d.syncLogs || []);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    fetch("/api/github", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((d) => {
        if (!active || !d) return;
        setConfig(d.config);
        setRepos(d.repositories || []);
        setLogs(d.syncLogs || []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function triggerSync(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/github", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fullName: repoName }),
    });
    const d = await res.json();
    if (!res.ok) {
      notify(d.error || "GitHub App not connected.", "error");
      await loadGitHub();
      return;
    }
    notify(d.message || "Repository synced.", "success");
    setRepoName("");
    await loadGitHub();
  }

  return (
    <PortalShell>
      {loading ? (
        <SkeletonBlock className="h-96" />
      ) : (
        <PageTransition className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-[10px] font-mono tracking-[0.18em] uppercase text-[#929292]">
                GITHUB APP · BRANCHES · PULL REQUESTS · WEBHOOKS
              </div>
              <h1 className="font-display text-2xl font-bold text-white mt-0.5">
                GitHub Development Hub
              </h1>
            </div>
            <StatusBadge
              label={config?.configured ? "GITHUB APP CONNECTED" : "CONNECTION REQUIRED"}
              tone={config?.configured ? "success" : "warning"}
            />
          </div>

          {!config?.configured && (
            <SpotlightCard accent="crimson" className="p-5 space-y-2.5">
              <div className="flex items-center gap-2 font-display font-semibold text-white">
                <AlertTriangle className="w-4 h-4 text-[#D7193F]" />
                <span>GitHub App Credentials Not Configured</span>
              </div>
              <p className="text-[13px] text-[#BFC2C7]">
                To connect live repositories, branches, commits, and pull requests without exposing personal access tokens to the browser, configure{" "}
                <code className="text-white font-mono">GITHUB_APP_ID</code>,{" "}
                <code className="text-white font-mono">GITHUB_APP_PRIVATE_KEY</code>, and{" "}
                <code className="text-white font-mono">GITHUB_WEBHOOK_SECRET</code> in{" "}
                <code className="text-white font-mono">.env.local</code>.
              </p>
              <div className="text-[11.5px] font-mono text-[#929292]">
                Verified HMAC-SHA256 Webhook Endpoint: <span className="text-white">/api/github/webhook</span> · Protected branch auto-merge is permanently disabled.
              </div>
            </SpotlightCard>
          )}

          <SpotlightCard className="p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-semibold text-white flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#BFC2C7]" /> Connect & Synchronise Repository
              </h2>
            </div>
            <form onSubmit={triggerSync} className="flex flex-wrap gap-2">
              <input
                required
                value={repoName}
                onChange={(e) => setRepoName(e.target.value)}
                placeholder="owner/repository (e.g. netra-ai/control-plane)"
                className="flex-1 min-w-[240px] bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-[13px] font-mono text-white"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white text-[#090909] font-semibold text-[12.5px]"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Synchronise Repository
              </button>
            </form>
          </SpotlightCard>

          {repos.length === 0 ? (
            <EmptyState
              icon={GitBranch}
              title="No Repositories Synchronised Yet"
              description="Once your GitHub App is configured and repositories emit signed webhooks or sync events, branches, pull requests, and issues will appear here."
            />
          ) : (
            <div className="space-y-4">
              {repos.map((r) => (
                <SpotlightCard key={r.id} className="p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="font-mono text-[14px] font-semibold text-white">{r.fullName}</div>
                    <StatusBadge label={r.syncStatus} tone="success" />
                  </div>
                  <div className="space-y-2">
                    {r.pullRequests.map((pr) => (
                      <div key={pr.number} className="rounded-xl bg-[#121215] p-3 flex items-center justify-between text-[12.5px]">
                        <span className="flex items-center gap-2 text-white">
                          <GitPullRequest className="w-4 h-4 text-[#D7193F]" />
                          #{pr.number} {pr.title}
                        </span>
                        <StatusBadge label={pr.state} tone={pr.state === "merged" ? "success" : "titanium"} />
                      </div>
                    ))}
                  </div>
                </SpotlightCard>
              ))}
            </div>
          )}

          <SpotlightCard className="p-5 space-y-2.5">
            <h2 className="font-display font-semibold text-white">Integration Audit & Sync Logs</h2>
            {logs.length === 0 ? (
              <p className="text-[12.5px] text-[#929292]">No synchronisation events recorded yet.</p>
            ) : (
              <div className="space-y-1.5 max-h-64 overflow-y-auto font-mono text-[11.5px]">
                {logs.map((l) => (
                  <div key={l.id} className="rounded-lg bg-[#121215] px-3 py-2 flex items-center justify-between gap-3">
                    <span className="text-[#BFC2C7]">
                      [{new Date(l.createdAt).toLocaleString()}] {l.repository} · {l.eventType} — {l.details}
                    </span>
                    <StatusBadge label={l.status} tone={l.status === "success" ? "success" : "crimson"} />
                  </div>
                ))}
              </div>
            )}
          </SpotlightCard>
        </PageTransition>
      )}
    </PortalShell>
  );
}
