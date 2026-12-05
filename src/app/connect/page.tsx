"use client";

import React, { useMemo, useState } from "react";
import { Hash, MessageSquare, Plus, Send, Smile } from "lucide-react";
import { PortalShell } from "@/components/shell/portal-shell";
import { PageTransition, SkeletonBlock, SpotlightCard } from "@/components/ui/motion-primitives";
import { useWorkspace } from "@/lib/use-workspace";
import { useNetraApp } from "@/components/providers/app-providers";

export default function NetraConnectPage() {
  const { data, loading, reload } = useWorkspace();
  const { notify } = useNetraApp();

  const [selectedChannelId, setSelectedChannelId] = useState<string>("");
  const [body, setBody] = useState("");
  const [newChannelName, setNewChannelName] = useState("");
  const [showNewCh, setShowNewCh] = useState(false);

  const activeChannelId = selectedChannelId || data?.channels[0]?.id || "";
  const activeChannel = useMemo(
    () => data?.channels.find((c) => c.id === activeChannelId),
    [data, activeChannelId]
  );

  const channelMessages = useMemo(
    () => (data?.messages || []).filter((m) => m.channelId === activeChannelId),
    [data, activeChannelId]
  );

  async function sendMessage(e: React.FormEvent) {
    e.preventDefault();
    if (!body.trim() || !activeChannelId) return;
    const res = await fetch("/api/collaboration", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ domain: "connect_message", channelId: activeChannelId, body }),
    });
    if (!res.ok) {
      const j = await res.json();
      notify(j.error || "Unable to send message.", "error");
      return;
    }
    setBody("");
    await reload();
  }

  async function toggleReaction(messageId: string, emoji: string) {
    await fetch("/api/collaboration", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ domain: "connect_reaction", messageId, emoji }),
    });
    await reload();
  }

  async function createChannel(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/collaboration", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        domain: "connect_channel",
        name: newChannelName,
        channelType: "group",
      }),
    });
    if (res.ok) {
      const json = await res.json();
      setNewChannelName("");
      setShowNewCh(false);
      setSelectedChannelId(json.channel.id);
      await reload();
    }
  }

  return (
    <PortalShell>
      {loading || !data ? (
        <SkeletonBlock className="h-[520px]" />
      ) : (
        <PageTransition className="grid grid-cols-1 lg:grid-cols-4 gap-4 h-[calc(100vh-8.5rem)]">
          {/* Channel List */}
          <SpotlightCard className="p-4 flex flex-col gap-3 overflow-y-auto">
            <div className="flex items-center justify-between">
              <span className="font-display font-semibold text-white text-[14px]">NETRA Connect</span>
              <button type="button" onClick={() => setShowNewCh((v) => !v)} className="p-1 rounded bg-[#171717] text-[#BFC2C7] hover:text-white">
                <Plus className="w-4 h-4" />
              </button>
            </div>
            {showNewCh && (
              <form onSubmit={createChannel} className="flex gap-1.5">
                <input
                  required
                  value={newChannelName}
                  onChange={(e) => setNewChannelName(e.target.value)}
                  placeholder="channel-name"
                  className="flex-1 bg-[#121215] border border-[#BFC2C7]/20 rounded-lg px-2.5 py-1 text-[12px] text-white"
                />
                <button type="submit" className="px-2.5 py-1 rounded-lg bg-[#D7193F] text-white text-[11.5px]">
                  Add
                </button>
              </form>
            )}
            <div className="space-y-1">
              {data.channels.map((ch) => (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => setSelectedChannelId(ch.id)}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-[12.5px] transition-colors ${
                    ch.id === activeChannelId
                      ? "bg-[#D7193F] text-white font-medium"
                      : "text-[#BFC2C7] hover:bg-[#171717]"
                  }`}
                >
                  <span className="flex items-center gap-2 truncate">
                    <Hash className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{ch.name}</span>
                  </span>
                  <span className="text-[10px] font-mono opacity-75 uppercase">{ch.channelType}</span>
                </button>
              ))}
            </div>
          </SpotlightCard>

          {/* Message Stream */}
          <SpotlightCard className="lg:col-span-3 flex flex-col overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#BFC2C7]/12 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-[#D7193F]" />
                <span className="font-display font-semibold text-white">#{activeChannel?.name || "channel"}</span>
              </div>
              <span className="font-mono text-[11px] text-[#929292]">
                {activeChannel?.memberIds.length || 0} members · Channel ACL enforced
              </span>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {channelMessages.map((msg) => {
                const sender = data.employees.find((e) => e.id === msg.senderId);
                return (
                  <div key={msg.id} className="rounded-xl bg-[#121215] border border-[#BFC2C7]/10 p-3.5 space-y-1.5">
                    <div className="flex items-center justify-between text-[11.5px]">
                      <span className="font-semibold text-white">{sender?.fullName || "Member"}</span>
                      <span className="font-mono text-[#929292]">{new Date(msg.createdAt).toLocaleTimeString()}</span>
                    </div>
                    <p className="text-[13px] text-[#BFC2C7]">{msg.body}</p>
                    <div className="flex items-center gap-1.5 pt-1">
                      {Object.entries(msg.reactions).map(([emoji, users]) =>
                        users.length > 0 ? (
                          <button
                            key={emoji}
                            type="button"
                            onClick={() => toggleReaction(msg.id, emoji)}
                            className="px-2 py-0.5 rounded-md bg-[#171717] border border-[#BFC2C7]/15 text-[11px] text-white"
                          >
                            {emoji} {users.length}
                          </button>
                        ) : null
                      )}
                      <button
                        type="button"
                        onClick={() => toggleReaction(msg.id, "🛡️")}
                        className="p-1 rounded hover:bg-[#171717] text-[#929292] hover:text-white"
                        title="React"
                      >
                        <Smile className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <form onSubmit={sendMessage} className="p-4 border-t border-[#BFC2C7]/12 flex gap-2 bg-[#101013]">
              <input
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder={`Message #${activeChannel?.name || "channel"}...`}
                className="flex-1 bg-[#171717] border border-[#BFC2C7]/15 rounded-xl px-3.5 py-2 text-[13px] text-white focus:outline-none"
              />
              <button type="submit" className="px-4 py-2 rounded-xl bg-[#D7193F] text-white font-semibold text-[12.5px] inline-flex items-center gap-1.5">
                <Send className="w-3.5 h-3.5" /> Send
              </button>
            </form>
          </SpotlightCard>
        </PageTransition>
      )}
    </PortalShell>
  );
}
