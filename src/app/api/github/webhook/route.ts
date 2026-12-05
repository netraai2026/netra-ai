import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { appendAuditLog } from "@/lib/server/auth";
import { verifyGitHubWebhookSignature } from "@/lib/server/crypto";
import { mutateDb } from "@/lib/server/store";

export async function POST(req: NextRequest) {
  const secret = process.env.GITHUB_WEBHOOK_SECRET?.trim();
  if (!secret) {
    return NextResponse.json(
      { error: "GITHUB_WEBHOOK_SECRET is not configured on the server." },
      { status: 503 }
    );
  }

  const rawBody = await req.text();
  const signature = req.headers.get("x-hub-signature-256");
  const deliveryId = req.headers.get("x-github-delivery") || crypto.randomUUID();
  const eventType = req.headers.get("x-github-event") || "unknown";

  if (!verifyGitHubWebhookSignature(rawBody, signature, secret)) {
    await mutateDb((db) => {
      db.githubSyncLogs.unshift({
        id: `ghlog-${crypto.randomUUID().slice(0, 8)}`,
        repository: "webhook",
        eventType,
        status: "failed",
        details: `Invalid HMAC-SHA256 webhook signature (delivery ${deliveryId})`,
        createdAt: new Date().toISOString(),
      });
      appendAuditLog(db, {
        actorId: null,
        actorEmail: "github-webhook@netra-ai.io",
        action: "GITHUB_WEBHOOK_SIGNATURE_INVALID",
        module: "github",
        severity: "critical",
        metadata: { deliveryId, eventType },
      });
    });
    return NextResponse.json({ error: "Invalid webhook signature." }, { status: 401 });
  }

  const payload = JSON.parse(rawBody || "{}") as {
    repository?: { full_name?: string; default_branch?: string; private?: boolean };
    pull_request?: {
      number?: number;
      title?: string;
      state?: string;
      merged?: boolean;
      html_url?: string;
      head?: { ref?: string };
      base?: { ref?: string };
      user?: { login?: string };
    };
  };

  const result = await mutateDb((db) => {
    // Idempotent deduplication by delivery_id
    if (db.githubWebhookEvents.includes(deliveryId)) {
      return { duplicate: true };
    }
    db.githubWebhookEvents.unshift(deliveryId);
    if (db.githubWebhookEvents.length > 500) {
      db.githubWebhookEvents = db.githubWebhookEvents.slice(0, 500);
    }

    const repoName = payload.repository?.full_name || "unknown/repo";
    let repo = db.githubRepos.find((r) => r.fullName === repoName);
    if (!repo && payload.repository?.full_name) {
      repo = {
        id: `ghr-${crypto.randomUUID().slice(0, 8)}`,
        fullName: repoName,
        defaultBranch: payload.repository.default_branch || "main",
        isPrivate: Boolean(payload.repository.private),
        projectId: null,
        lastCommitSha: "",
        lastSyncedAt: new Date().toISOString(),
        syncStatus: "synced",
        branches: [{ name: payload.repository.default_branch || "main", sha: "head", protected: true }],
        pullRequests: [],
        issues: [],
      };
      db.githubRepos.unshift(repo);
    }

    if (repo && eventType === "pull_request" && payload.pull_request?.number !== undefined) {
      const pr = payload.pull_request;
      const prNumber = pr.number!;
      const state: "open" | "closed" | "merged" = pr.merged
        ? "merged"
        : pr.state === "closed"
        ? "closed"
        : "open";
      const existingPr = repo.pullRequests.find((p) => p.number === prNumber);
      const record = {
        number: prNumber,
        title: pr.title || `PR #${prNumber}`,
        state,
        headBranch: pr.head?.ref || "feature",
        baseBranch: pr.base?.ref || repo.defaultBranch,
        author: pr.user?.login || "contributor",
        url: pr.html_url || "",
      };
      if (existingPr) {
        Object.assign(existingPr, record);
      } else {
        repo.pullRequests.unshift(record);
      }
      repo.lastSyncedAt = new Date().toISOString();
    }

    db.githubSyncLogs.unshift({
      id: `ghlog-${crypto.randomUUID().slice(0, 8)}`,
      repository: repoName,
      eventType,
      status: "success",
      details: `Processed verified delivery ${deliveryId}`,
      createdAt: new Date().toISOString(),
    });

    return { duplicate: false };
  });

  return NextResponse.json({ ok: true, ...result });
}
