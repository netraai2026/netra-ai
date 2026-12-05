"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Hash,
  MessageSquare,
  Paperclip,
  Pin,
  Plus,
  Reply,
  Search,
  Send,
  UserPlus,
  Users,
  X,
  Download,
} from "lucide-react";
import { PortalShell } from "@/components/shell/portal-shell";
import { PageTransition, SkeletonBlock, SpotlightCard } from "@/components/ui/motion-primitives";
import { useWorkspace } from "@/lib/use-workspace";
import { useNetraApp } from "@/components/providers/app-providers";
import { ConnectMessage } from "@/lib/types";

const QUICK_EMOJIS = ["👍", "❤️", "🛡️", "🔥"];

export default function NetraConnectPage() {
  const { data, loading, reload } = useWorkspace();
  const { notify } = useNetraApp();

  const [selectedChannelId, setSelectedChannelId] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState("");
  const [body, setBody] = useState("");
  const [newChannelName, setNewChannelName] = useState("");
  const [showNewCh, setShowNewCh] = useState(false);
  const [showDmPicker, setShowDmPicker] = useState(false);
  const [replyTo, setReplyTo] = useState<ConnectMessage | null>(null);
  const [attachment, setAttachment] = useState<{ name: string; dataUrl: string } | null>(null);
  const [sending, setSending] = useState(false);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const id = setInterval(() => {
      void reload();
    }, 4000);
    return () => clearInterval(id);
  }, [reload]);

  const activeChannelId = selectedChannelId || data?.channels[0]?.id || "";
  const activeChannel = useMemo(
    () => data?.channels.find((c) => c.id === activeChannelId),
    [data, activeChannelId]
  );

  const channelMessages = useMemo(
    () => (data?.messages || []).filter((m) => m.channelId === activeChannelId),
    [data, activeChannelId]
  );

  const pinnedMessages = useMemo(
    () => channelMessages.filter((m) => m.isPinned),
    [channelMessages]
  );

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [channelMessages.length, activeChannelId]);

  function getChannelDisplayName(ch: NonNullable<typeof activeChannel>) {
    if (ch.channelType !== "dm" || !data) return ch.name;
    const otherId = ch.memberIds.find((id) => id !== data.user.id);
    const otherEmp = data.employees.find((e) => e.id === otherId);
    return otherEmp?.fullName || ch.name;
  }

  const filteredChannels = useMemo(() => {
    if (!data) return [];
    const q = searchQuery.trim().toLowerCase();
    return data.channels.filter((ch) => {
      if (!q) return true;
      return getChannelDisplayName(ch).toLowerCase().includes(q);
    });
  }, [data, searchQuery]);

  const dmChannels = filteredChannels.filter((c) => c.channelType === "dm");
  const groupChannels = filteredChannels.filter((c) => c.channelType !== "dm");

  function handleAttachment(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      notify("Chat attachment must be under 2 MB.", "error");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setAttachment({ name: file.name, dataUrl: String(reader.result || "") });
    };
    reader.readAsDataURL(file);
  }

  async function sendMessage(e: React.FormEvent) {
    e.preventDefault();
    if ((!body.trim() && !attachment) || !activeChannelId) return;
    setSending(true);
    try {
      const res = await fetch("/api/collaboration", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          domain: "connect_message",
          channelId: activeChannelId,
          body: body.trim(),
          parentMessageId: replyTo?.id || null,
          attachmentName: attachment?.name || null,
          attachmentDataUrl: attachment?.dataUrl || null,
        }),
      });
      if (!res.ok) {
        const j = await res.json();
        notify(j.error || "Unable to send message.", "error");
        return;
      }
      setBody("");
      setReplyTo(null);
      setAttachment(null);
      await reload();
    } finally {
      setSending(false);
    }
  }

  async function toggleReaction(messageId: string, emoji: string) {
    await fetch("/api/collaboration", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ domain: "connect_reaction", messageId, emoji }),
    });
    await reload();
  }

  async function togglePin(messageId: string) {
    await fetch("/api/collaboration", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ domain: "connect_pin", messageId }),
    });
    await reload();
  }

  async function startDirectMessage(targetUserId: string) {
    const res = await fetch("/api/collaboration", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ domain: "connect_dm", targetUserId }),
    });
    const json = await res.json();
    if (!res.ok) {
      notify(json.error || "Unable to open personal chat.", "error");
      return;
    }
    setShowDmPicker(false);
    setSelectedChannelId(json.channel.id);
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
          {/* Sidebar: Personal Chats (DMs) & Group Channels */}
          <SpotlightCard className="p-4 flex flex-col gap-3 overflow-y-auto">
            <div className="flex items-center justify-between gap-2">
              <span className="font-display font-semibold text-white text-[14px]">NETRA Connect</span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setShowDmPicker((v) => !v);
                    setShowNewCh(false);
                  }}
                  title="New Personal Chat (DM)"
                  className="p-1.5 rounded-lg bg-[#D7193F]/20 text-[#D7193F] hover:bg-[#D7193F] hover:text-white transition-colors"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowNewCh((v) => !v);
                    setShowDmPicker(false);
                  }}
                  title="New Group Channel"
                  className="p-1.5 rounded-lg bg-[#171717] text-[#BFC2C7] hover:text-white transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#929292] absolute left-2.5 top-2.5" />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search chats or teammates..."
                className="w-full bg-[#121215] border border-[#BFC2C7]/15 rounded-xl pl-8 pr-3 py-1.5 text-[12px] text-white"
              />
            </div>

            {showDmPicker && (
              <div className="rounded-xl bg-[#121215] border border-[#D7193F]/30 p-2.5 space-y-1.5">
                <div className="text-[10.5px] font-mono uppercase text-[#D7193F]">Start Personal Chat</div>
                <div className="max-h-40 overflow-y-auto space-y-1">
                  {data.employees
                    .filter((emp) => emp.id !== data.user.id)
                    .map((emp) => (
                      <button
                        key={emp.id}
                        type="button"
                        onClick={() => startDirectMessage(emp.id)}
                        className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-[#1C1C22] text-[12px] text-white flex items-center justify-between"
                      >
                        <span className="truncate">{emp.fullName}</span>
                        <span className="text-[10px] font-mono text-[#929292]">{emp.employeeCode || "Member"}</span>
                      </button>
                    ))}
                </div>
              </div>
            )}

            {showNewCh && (
              <form onSubmit={createChannel} className="flex gap-1.5">
                <input
                  required
                  value={newChannelName}
                  onChange={(e) => setNewChannelName(e.target.value)}
                  placeholder="new-group-name"
                  className="flex-1 bg-[#121215] border border-[#BFC2C7]/20 rounded-lg px-2.5 py-1 text-[12px] text-white"
                />
                <button type="submit" className="px-2.5 py-1 rounded-lg bg-[#D7193F] text-white text-[11.5px]">
                  Create
                </button>
              </form>
            )}

            {/* Personal Chats */}
            <div className="space-y-1">
              <div className="text-[10px] font-mono uppercase tracking-wider text-[#929292] px-1">
                Personal Chats ({dmChannels.length})
              </div>
              {dmChannels.length === 0 ? (
                <p className="text-[11.5px] text-[#7A7A7A] px-2 py-1">
                  Click <UserPlus className="w-3 h-3 inline" /> above to message any teammate privately.
                </p>
              ) : (
                dmChannels.map((ch) => {
                  const last = data.messages.filter((m) => m.channelId === ch.id).at(-1);
                  const displayName = getChannelDisplayName(ch);
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => setSelectedChannelId(ch.id)}
                      className={`w-full text-left px-3 py-2 rounded-xl transition-colors ${
                        ch.id === activeChannelId
                          ? "bg-[#D7193F] text-white"
                          : "text-[#BFC2C7] hover:bg-[#171717]"
                      }`}
                    >
                      <div className="flex items-center justify-between text-[12.5px] font-medium">
                        <span className="truncate">{displayName}</span>
                        <span className="text-[9.5px] font-mono opacity-75">DM</span>
                      </div>
                      {last && (
                        <div className="text-[11px] opacity-75 truncate mt-0.5">{last.body}</div>
                      )}
                    </button>
                  );
                })
              )}
            </div>

            {/* Groups & Channels */}
            <div className="space-y-1 pt-1 border-t border-[#BFC2C7]/10">
              <div className="text-[10px] font-mono uppercase tracking-wider text-[#929292] px-1">
                Groups & Channels ({groupChannels.length})
              </div>
              {groupChannels.map((ch) => {
                const last = data.messages.filter((m) => m.channelId === ch.id).at(-1);
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => setSelectedChannelId(ch.id)}
                    className={`w-full text-left px-3 py-2 rounded-xl transition-colors ${
                      ch.id === activeChannelId
                        ? "bg-[#D7193F] text-white"
                        : "text-[#BFC2C7] hover:bg-[#171717]"
                    }`}
                  >
                    <div className="flex items-center justify-between text-[12.5px] font-medium">
                      <span className="flex items-center gap-1.5 truncate">
                        {ch.channelType === "group" ? (
                          <Users className="w-3.5 h-3.5 shrink-0" />
                        ) : (
                          <Hash className="w-3.5 h-3.5 shrink-0" />
                        )}
                        <span className="truncate">{ch.name}</span>
                      </span>
                      <span className="text-[9.5px] font-mono opacity-75 uppercase">{ch.channelType}</span>
                    </div>
                    {last && <div className="text-[11px] opacity-75 truncate mt-0.5">{last.body}</div>}
                  </button>
                );
              })}
            </div>
          </SpotlightCard>

          {/* WhatsApp-Style Chat Window */}
          <SpotlightCard className="lg:col-span-3 flex flex-col overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#BFC2C7]/12 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <MessageSquare className="w-4 h-4 text-[#D7193F]" />
                <div>
                  <div className="font-display font-semibold text-white text-[14px]">
                    {activeChannel ? getChannelDisplayName(activeChannel) : "Select a chat"}
                  </div>
                  <div className="font-mono text-[10.5px] text-[#929292]">
                    {activeChannel?.channelType === "dm"
                      ? "End-to-end portal personal chat · Auto-syncing"
                      : `${activeChannel?.memberIds.length || 0} members · Channel ACL enforced`}
                  </div>
                </div>
              </div>
              {pinnedMessages.length > 0 && (
                <div className="text-[11px] font-mono text-amber-300 flex items-center gap-1 bg-amber-500/10 border border-amber-500/25 px-2.5 py-1 rounded-full">
                  <Pin className="w-3 h-3" /> {pinnedMessages.length} pinned
                </div>
              )}
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-3 bg-[#0B0B0E]">
              {channelMessages.length === 0 ? (
                <div className="h-full flex items-center justify-center text-[13px] text-[#929292]">
                  No messages yet. Say hello!
                </div>
              ) : (
                channelMessages.map((msg) => {
                  const isMine = msg.senderId === data.user.id;
                  const sender = data.employees.find((e) => e.id === msg.senderId);
                  const quoted = msg.parentMessageId
                    ? channelMessages.find((m) => m.id === msg.parentMessageId)
                    : null;
                  const isImage = msg.attachmentDataUrl?.startsWith("data:image/");

                  return (
                    <div key={msg.id} className={`flex ${isMine ? "justify-end" : "justify-start"}`}>
                      <div
                        className={`max-w-[78%] rounded-2xl px-4 py-2.5 space-y-1.5 border ${
                          isMine
                            ? "bg-[#2A1017] border-[#D7193F]/40 text-white rounded-br-sm"
                            : "bg-[#15151A] border-[#BFC2C7]/15 text-[#E5E7EB] rounded-bl-sm"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-4 text-[11px]">
                          <span className="font-semibold text-white">
                            {isMine ? "You" : sender?.fullName || "Member"}
                          </span>
                          <span className="font-mono text-[#929292]">
                            {new Date(msg.createdAt).toLocaleTimeString([], {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                        </div>

                        {quoted && (
                          <div className="rounded-lg bg-black/30 border-l-2 border-[#D7193F] px-2.5 py-1 text-[11.5px] text-[#BFC2C7]">
                            <div className="font-semibold text-white text-[10.5px]">
                              {data.employees.find((e) => e.id === quoted.senderId)?.fullName || "Member"}
                            </div>
                            <div className="truncate">{quoted.body}</div>
                          </div>
                        )}

                        {msg.body && <p className="text-[13px] whitespace-pre-wrap">{msg.body}</p>}

                        {msg.attachmentName && msg.attachmentDataUrl && (
                          <div className="pt-1">
                            {isImage ? (
                              <img
                                src={msg.attachmentDataUrl}
                                alt={msg.attachmentName}
                                className="max-h-56 rounded-xl border border-white/10"
                              />
                            ) : (
                              <a
                                href={msg.attachmentDataUrl}
                                download={msg.attachmentName}
                                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-black/30 border border-white/10 text-[12px] text-white hover:bg-black/50"
                              >
                                <Download className="w-3.5 h-3.5 text-[#D7193F]" />
                                <span>{msg.attachmentName}</span>
                              </a>
                            )}
                          </div>
                        )}

                        <div className="flex flex-wrap items-center gap-1 pt-1">
                          {Object.entries(msg.reactions).map(([emoji, users]) =>
                            users.length > 0 ? (
                              <button
                                key={emoji}
                                type="button"
                                onClick={() => toggleReaction(msg.id, emoji)}
                                className="px-1.5 py-0.5 rounded-md bg-black/30 border border-white/10 text-[11px] text-white"
                              >
                                {emoji} {users.length}
                              </button>
                            ) : null
                          )}
                          {QUICK_EMOJIS.map((emoji) => (
                            <button
                              key={emoji}
                              type="button"
                              onClick={() => toggleReaction(msg.id, emoji)}
                              className="px-1 py-0.5 rounded hover:bg-white/10 text-[11px] opacity-70 hover:opacity-100"
                              title={`React ${emoji}`}
                            >
                              {emoji}
                            </button>
                          ))}
                          <button
                            type="button"
                            onClick={() => setReplyTo(msg)}
                            className="p-1 rounded hover:bg-white/10 text-[#929292] hover:text-white"
                            title="Reply"
                          >
                            <Reply className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => togglePin(msg.id)}
                            className={`p-1 rounded hover:bg-white/10 ${
                              msg.isPinned ? "text-amber-400" : "text-[#929292] hover:text-white"
                            }`}
                            title={msg.isPinned ? "Unpin" : "Pin"}
                          >
                            <Pin className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={endRef} />
            </div>

            <div className="border-t border-[#BFC2C7]/12 bg-[#101013] p-3 space-y-2">
              {replyTo && (
                <div className="flex items-center justify-between rounded-lg bg-[#17171B] px-3 py-1.5 text-[11.5px] border-l-2 border-[#D7193F]">
                  <span className="truncate text-[#BFC2C7]">
                    Replying to: <strong className="text-white">{replyTo.body}</strong>
                  </span>
                  <button type="button" onClick={() => setReplyTo(null)} className="text-[#929292] hover:text-white">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
              {attachment && (
                <div className="flex items-center justify-between rounded-lg bg-[#17171B] px-3 py-1.5 text-[11.5px]">
                  <span className="truncate text-emerald-300">Attached: {attachment.name}</span>
                  <button type="button" onClick={() => setAttachment(null)} className="text-[#929292] hover:text-white">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
              <form onSubmit={sendMessage} className="flex items-center gap-2">
                <label
                  title="Attach image or file"
                  className="p-2.5 rounded-xl bg-[#171717] border border-[#BFC2C7]/15 text-[#BFC2C7] hover:text-white cursor-pointer"
                >
                  <Paperclip className="w-4 h-4" />
                  <input type="file" onChange={handleAttachment} className="hidden" />
                </label>
                <input
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder={`Message ${activeChannel ? getChannelDisplayName(activeChannel) : "chat"}...`}
                  className="flex-1 bg-[#171717] border border-[#BFC2C7]/15 rounded-xl px-3.5 py-2 text-[13px] text-white focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={sending}
                  className="px-4 py-2 rounded-xl bg-[#D7193F] text-white font-semibold text-[12.5px] inline-flex items-center gap-1.5 disabled:opacity-60"
                >
                  <Send className="w-3.5 h-3.5" /> Send
                </button>
              </form>
            </div>
          </SpotlightCard>
        </PageTransition>
      )}
    </PortalShell>
  );
}
