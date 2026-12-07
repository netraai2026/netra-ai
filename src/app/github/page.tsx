"use client";

import React, { useEffect, useState } from "react";
import { AlertTriangle, GitBranch, GitPullRequest, RefreshCw, ShieldCheck, Trash2 } from "lucide-react";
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
    hasToken: boolean;
    repoFullName: string | null;
    branch: string;
    hasWebhookSecret: boolean;
  } | null>(null);
  const [repos, setRepos] = useState<GitHubRepository[]>([]);
  const [logs, setLogs] = useState<GitHubSyncLog[]>([]);
  const [liveActivity, setLiveActivity] = useState<{
    commits: { sha: string; message: string; author: string; date: string; url?: string }[];
    pullRequests: { number: number; title: string; state: string; url?: string }[];
    changedFiles: string[];
    note: string;
  } | null>(null);
  const [repoName, setRepoName] = useState("");
  const [branch, setBranch] = useState("main");
  const [githubToken, setGithubToken] = useState("");
  const [saving, setSaving] = useState(false);
  const [showConnectForm, setShowConnectForm] = useState(true);

  async function loadGitHub() {
    try {
      const res = await fetch("/api/github", { cache: "no-store" });
      if (res.ok) {
        const d = await res.json();
        setConfig(d.config);
        if (d.config?.repoFullName && !repoName) setRepoName(d.config.repoFullName);
        if (d.config?.branch) setBranch(d.config.branch);
        setRepos(d.repositories || []);
        setLogs(d.syncLogs || []);
        setLiveActivity(d.liveActivity || null);
        setLiveActivity(d.liveActivity || null);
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
        if (d.config?.repoFullName) setRepoName(d.config.repoFullName);
        if (d.config?.branch) setBranch(d.config.branch);
        setRepos(d.repositories || []);
        setLogs(d.syncLogs || []);
        setLiveActivity(d.liveActivity || null);
        setLiveActivity(d.liveActivity || null);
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
    setSaving(true);
    try {
      const res = await fetch("/api/github", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: repoName,
          branch: branch || "main",
          githubToken: githubToken.trim() || undefined,
        }),
      });
      const d = await res.json();
      if (!res.ok) {
        notify(d.error || "Failed to connect GitHub repository.", "error");
        await loadGitHub();
        return;
      }
      notify(d.message || "Repository connected and synced.", "success");
      setGithubToken("");
      await loadGitHub();
    } finally {
      setSaving(false);
    }
  }

  async function disconnectRepo(id?: string, label?: string) {
    const msg = label
      ? `Disconnect and remove "${label}"?`
      : "Disconnect the connected GitHub repository and clear its saved token?";
    if (!window.confirm(msg)) return;
    const url = id ? `/api/github?id=${encodeURIComponent(id)}` : "/api/github";
    const res = await fetch(url, { method: "DELETE" });
    const d = await res.json();
    if (!res.ok) {
      notify(d.error || "Unable to disconnect repository.", "error");
      return;
    }
    if (!id) {
      setRepoName("");
      setGithubToken("");
    }
    notify(d.message || "Repository disconnected.", "success");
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
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => setShowConnectForm((v) => !v)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#D7193F] hover:bg-[#B81435] text-white font-display font-semibold text-[12.5px]"
              >
                <GitBranch className="w-4 h-4" /> Connect GitHub Repo
              </button>
              <StatusBadge
                label={config?.configured ? "GITHUB APP CONNECTED" : "CONNECTION REQUIRED"}
                tone={config?.configured ? "success" : "warning"}
              />
            </div>
          </div>

          {!config?.configured ? (
            <SpotlightCard accent="crimson" className="p-5 space-y-2.5">
              <div className="flex items-center gap-2 font-display font-semibold text-white">
                <AlertTriangle className="w-4 h-4 text-[#D7193F]" />
                <span>Connect Your Team GitHub Repository</span>
              </div>
              <p className="text-[13px] text-[#BFC2C7]">
                Enter the target repository (<code className="text-white font-mono">owner/repo</code>), branch, and a GitHub Personal Access Token (stored securely server-side, never exposed to the browser). Once connected, all files uploaded in{" "}
                <strong className="text-white">Work Submissions</strong> and <strong className="text-white">Research Hub</strong> are automatically committed into <code className="text-white font-mono">submissions/</code> and <code className="text-white font-mono">research/</code>.
              </p>
            </SpotlightCard>
          ) : (
            <SpotlightCard className="p-5 space-y-2 border border-emerald-500/30">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2 font-display font-semibold text-white">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  <span>Connected Repository: <code className="font-mono text-emerald-300">{config.repoFullName}</code> ({config.branch})</span>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge label="AUTO-COMMIT ACTIVE" tone="success" />
                  <button
                    type="button"
                    onClick={() => disconnectRepo(undefined, config.repoFullName || undefined)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#260D14] border border-[#D7193F]/45 text-[#FF8A9E] hover:bg-[#38121D] text-[11.5px] font-medium"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Disconnect Repo
                  </button>
                </div>
              </div>
              <p className="text-[12.5px] text-[#BFC2C7]">
                Submissions and research file uploads commit directly to <code className="text-white font-mono">{config.repoFullName}</code> on branch <code className="text-white font-mono">{config.branch}</code>.
              </p>
            </SpotlightCard>
          )}

          {showConnectForm && (
            <SpotlightCard className="p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display font-semibold text-white flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#BFC2C7]" /> Connect Repository via GitHub Link (2 Easy Steps)
                </h2>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setRepoName("https://github.com/netraai2026/netra-ai");
                      setBranch("main");
                    }}
                    className="px-2.5 py-1 rounded-lg bg-[#1C1C24] border border-[#BFC2C7]/25 text-[11px] font-mono text-white hover:bg-[#252530]"
                  >
                    1-Click Fill: netraai2026/netra-ai
                  </button>
                  <a
                    href="https://github.com/settings/tokens/new?scopes=repo&description=NETRA-AI"
                    target="_blank"
                    rel="noreferrer"
                    className="px-2.5 py-1 rounded-lg bg-[#D7193F]/20 border border-[#D7193F]/45 text-[11px] font-mono text-[#FF8A9E] hover:bg-[#D7193F] hover:text-white transition-colors"
                  >
                    Generate GitHub Token ↗
                  </a>
                </div>
              </div>
              <form onSubmit={triggerSync} className="grid grid-cols-1 md:grid-cols-4 gap-2.5">
                <input
                  required
                  value={repoName}
                  onChange={(e) => setRepoName(e.target.value)}
                  placeholder="Paste GitHub repo link (https://github.com/owner/repo) or owner/repo"
                  className="md:col-span-2 bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-[13px] font-mono text-white"
                />
                <input
                  value={branch}
                  onChange={(e) => setBranch(e.target.value)}
                  placeholder="Branch (e.g. main)"
                  className="bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-[13px] font-mono text-white"
                />
                <input
                  type="password"
                  value={githubToken}
                  onChange={(e) => setGithubToken(e.target.value)}
                  placeholder={config?.hasToken ? "Token saved (leave blank to keep)" : "GitHub PAT (repo scope)"}
                  className="bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-[13px] font-mono text-white"
                />
                <button
                  type="submit"
                  disabled={saving}
                  className="md:col-span-4 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-white text-[#090909] font-semibold text-[12.5px] disabled:opacity-60"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> {saving ? "Verifying & Connecting..." : "Connect GitHub Repo"}
                </button>
              </form>
            </SpotlightCard>
          )}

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

          {liveActivity && (liveActivity.commits.length > 0 || liveActivity.pullRequests.length > 0) && (
            <SpotlightCard className="p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display font-semibold text-white">Live Repository Commits & Pull Requests</h2>
                <span className="text-[11px] font-mono text-[#929292]">
                  Commit ≠ Verified Runtime Test · PR ≠ Merged
                </span>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <div className="text-[11px] font-mono uppercase text-[#929292]">
                    Recent Commits ({liveActivity.commits.length})
                  </div>
                  {liveActivity.commits.slice(0, 6).map((c) => (
                    <div key={c.sha} className="rounded-xl bg-[#121215] p-3 text-[12px] flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-white truncate">{c.message}</div>
                        <div className="text-[11px] font-mono text-[#929292]">
                          {c.sha} · {c.author} · {c.date}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="space-y-2">
                  <div className="text-[11px] font-mono uppercase text-[#929292]">
                    Pull Requests ({liveActivity.pullRequests.length})
                  </div>
                  {liveActivity.pullRequests.length === 0 ? (
                    <p className="text-[12px] text-[#929292]">No pull requests found.</p>
                  ) : (
                    liveActivity.pullRequests.slice(0, 6).map((pr) => (
                      <div key={pr.number} className="rounded-xl bg-[#121215] p-3 text-[12px] flex items-center justify-between gap-2">
                        <span className="text-white truncate">#{pr.number} {pr.title}</span>
                        <StatusBadge label={pr.state} tone={pr.state === "merged" ? "success" : "titanium"} />
                      </div>
                    ))
                  )}
                </div>
              </div>
            </SpotlightCard>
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
