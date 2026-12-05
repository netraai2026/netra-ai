"use client";

import React from "react";
import Link from "next/link";
import { Bell, CheckCheck } from "lucide-react";
import { PortalShell } from "@/components/shell/portal-shell";
import {
  EmptyState,
  PageTransition,
  SkeletonBlock,
  SpotlightCard,
} from "@/components/ui/motion-primitives";
import { useWorkspace } from "@/lib/use-workspace";

export default function NotificationsPage() {
  const { data, loading, reload } = useWorkspace();

  async function markAllRead() {
    await fetch("/api/collaboration", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ domain: "notification_read" }),
    });
    await reload();
  }

  return (
    <PortalShell>
      {loading || !data ? (
        <SkeletonBlock className="h-72" />
      ) : (
        <PageTransition className="space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-[10px] font-mono tracking-[0.18em] uppercase text-[#929292]">
                ALERT & EVENT INBOX
              </div>
              <h1 className="font-display text-2xl font-bold text-white mt-0.5">
                Notifications
              </h1>
            </div>
            <button
              type="button"
              onClick={markAllRead}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#171717] border border-[#BFC2C7]/20 text-[12px] text-white"
            >
              <CheckCheck className="w-3.5 h-3.5" /> Mark All Read
            </button>
          </div>

          {data.notifications.length === 0 ? (
            <EmptyState
              icon={Bell}
              title="All clear"
              description="No notifications are currently queued for your account."
            />
          ) : (
            <div className="space-y-2.5">
              {data.notifications.map((n) => (
                <SpotlightCard key={n.id} accent={n.isRead ? "titanium" : "crimson"} className="p-4">
                  <div className="flex items-center justify-between">
                    <div className="font-display font-semibold text-white text-[14px]">
                      {n.title}
                    </div>
                    <span className="font-mono text-[11px] text-[#929292]">
                      {new Date(n.createdAt).toLocaleString()}
                    </span>
                  </div>
                  <p className="text-[12.5px] text-[#BFC2C7] mt-1">{n.body}</p>
                  {n.actionUrl && (
                    <Link href={n.actionUrl} className="inline-block mt-2 text-[12px] text-[#D7193F] hover:underline">
                      Open related module →
                    </Link>
                  )}
                </SpotlightCard>
              ))}
            </div>
          )}
        </PageTransition>
      )}
    </PortalShell>
  );
}
