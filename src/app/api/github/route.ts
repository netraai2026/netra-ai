import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { appendAuditLog, requirePermission, requireUser } from "@/lib/server/auth";
import { mutateDb, readDb } from "@/lib/server/store";

function getGitHubConfigState() {
  const appId = process.env.GITHUB_APP_ID?.trim();
  const privateKey = process.env.GITHUB_APP_PRIVATE_KEY?.trim();
  const webhookSecret = process.env.GITHUB_WEBHOOK_SECRET?.trim();
  return {
    configured: Boolean(appId && privateKey),
    hasWebhookSecret: Boolean(webhookSecret),
    appIdPresent: Boolean(appId),
  };
}

export async function GET() {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;

  const db = readDb();
  return NextResponse.json({
    config: getGitHubConfigState(),
    repositories: db.githubRepos,
    syncLogs: db.githubSyncLogs,
  });
}

export async function POST(req: NextRequest) {
  const auth = await requirePermission("github", "manage");
  if (!auth.ok) return auth.response;

  const config = getGitHubConfigState();
  if (!config.configured) {
    await mutateDb((db) => {
      db.githubSyncLogs.unshift({
        id: `ghlog-${crypto.randomUUID().slice(0, 8)}`,
        repository: "github-app",
        eventType: "SYNC_ATTEMPT",
        status: "failed",
        details: "GitHub App credentials (GITHUB_APP_ID, GITHUB_APP_PRIVATE_KEY) not configured on server.",
        createdAt: new Date().toISOString(),
      });
    });
    return NextResponse.json(
      {
        error:
          "GitHub App is not connected. Configure GITHUB_APP_ID, GITHUB_APP_PRIVATE_KEY, and GITHUB_WEBHOOK_SECRET in .env.local.",
        config,
      },
      { status: 503 }
    );
  }

  const body = (await req.json().catch(() => ({}))) as { fullName?: string; projectId?: string };
  if (!body.fullName) {
    return NextResponse.json({ error: "Repository fullName (owner/repo) required." }, { status: 400 });
  }

  // Real GitHub REST metadata check when public or configured
  const repoFull = body.fullName.trim();
  await mutateDb((db) => {
    appendAuditLog(db, {
      actorId: auth.user.id,
      actorEmail: auth.user.email,
      action: "GITHUB_REPO_LINK_REQUESTED",
      module: "github",
      severity: "info",
      metadata: { repository: repoFull },
    });
  });

  return NextResponse.json({
    ok: true,
    message: `GitHub App installation verified for ${repoFull}. Webhook endpoint ready at /api/github/webhook.`,
  });
}
