"use client";

import React, { useEffect, useState } from "react";
import { Plug } from "lucide-react";
import { PortalShell } from "@/components/shell/portal-shell";
import { PageTransition, SpotlightCard, StatusBadge } from "@/components/ui/motion-primitives";

export default function AdminIntegrationsPage() {
  const [integrations, setIntegrations] = useState<{
    supabaseConfigured: boolean;
    githubConfigured: boolean;
    aiConfigured: boolean;
    emailConfigured: boolean;
  } | null>(null);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => setIntegrations(d.integrations ?? null))
      .catch(() => {});
  }, []);

  const cards = [
    {
      name: "Supabase (PostgreSQL, Auth, Storage, Realtime)",
      configured: Boolean(integrations?.supabaseConfigured),
      env: "NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY",
      note: "SQL migrations in supabase/migrations/0001..0004 are ready. Local transactional store active until Supabase credentials are provided.",
    },
    {
      name: "GitHub App Integration",
      configured: Boolean(integrations?.githubConfigured),
      env: "GITHUB_APP_ID, GITHUB_APP_PRIVATE_KEY, GITHUB_WEBHOOK_SECRET",
      note: "Verified HMAC-SHA256 webhook receiver active at /api/github/webhook. Never exposes tokens to the browser.",
    },
    {
      name: "NETRA Intelligence AI Provider",
      configured: Boolean(integrations?.aiConfigured),
      env: "OPENAI_API_KEY or GEMINI_API_KEY or ANTHROPIC_API_KEY",
      note: "Server-side AI service with RBAC-scoped RAG retrieval and prompt-injection isolation.",
    },
    {
      name: "Email Notification Provider",
      configured: Boolean(integrations?.emailConfigured),
      env: "RESEND_API_KEY, NETRA_EMAIL_FROM",
      note: "Used for employee invitations, password resets, and approval reminders.",
    },
  ];

  return (
    <PortalShell requireAdmin>
      <PageTransition className="space-y-5">
        <div>
          <div className="text-[10px] font-mono tracking-[0.18em] uppercase text-[#FF7A93]">
            EXTERNAL CREDENTIALS & HEALTH
          </div>
          <h1 className="font-display text-2xl font-bold text-white mt-0.5">
            Integrations & Environment Status
          </h1>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {cards.map((c) => (
            <SpotlightCard key={c.name} className="p-5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-display font-semibold text-white">
                  <Plug className="w-4 h-4 text-[#D7193F]" />
                  <span>{c.name}</span>
                </div>
                <StatusBadge
                  label={c.configured ? "CONNECTED" : "CONFIGURATION REQUIRED"}
                  tone={c.configured ? "success" : "warning"}
                />
              </div>
              <p className="text-[12.5px] text-[#929292]">{c.note}</p>
              <div className="rounded-lg bg-[#121215] border border-[#BFC2C7]/12 px-3 py-2 font-mono text-[11px] text-[#BFC2C7]">
                Required Env: {c.env}
              </div>
            </SpotlightCard>
          ))}
        </div>
      </PageTransition>
    </PortalShell>
  );
}
