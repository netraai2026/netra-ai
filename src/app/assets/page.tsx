"use client";

import React, { useState } from "react";
import { Briefcase, Plus } from "lucide-react";
import { PortalShell } from "@/components/shell/portal-shell";
import { PageTransition, SkeletonBlock, SpotlightCard, StatusBadge } from "@/components/ui/motion-primitives";
import { useWorkspace } from "@/lib/use-workspace";
import { useNetraApp } from "@/components/providers/app-providers";
import { formatINR } from "@/lib/format";

export default function AssetsAndSubscriptionsPage() {
  const { data, loading, reload } = useWorkspace();
  const { notify } = useNetraApp();
  const [name, setName] = useState("");
  const [assetTag, setAssetTag] = useState("");
  const [cost, setCost] = useState("");

  async function addAsset(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/collaboration", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ domain: "asset_create", name, assetTag, cost: Number(cost) || 0 }),
    });
    const json = await res.json();
    if (!res.ok) {
      notify(json.error || "Requires assets:create permission.", "error");
      return;
    }
    setName("");
    setAssetTag("");
    setCost("");
    notify("Asset registered.", "success");
    await reload();
  }

  return (
    <PortalShell>
      {loading || !data ? (
        <SkeletonBlock className="h-96" />
      ) : (
        <PageTransition className="space-y-5">
          <div>
            <div className="text-[10px] font-mono tracking-[0.18em] uppercase text-[#929292]">
              HARDWARE, LICENCES & VENDOR SUBSCRIPTIONS
            </div>
            <h1 className="font-display text-2xl font-bold text-white mt-0.5">
              Company Assets & Subscriptions
            </h1>
          </div>

          <SpotlightCard className="p-5">
            <form onSubmit={addAsset} className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <input required value={assetTag} onChange={(e) => setAssetTag(e.target.value)} placeholder="Asset Tag (e.g. NTR-HW-09)" className="bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-[13px] font-mono text-white" />
              <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Hardware / Licence Name" className="md:col-span-2 bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-[13px] text-white" />
              <div className="flex gap-2">
                <input type="number" value={cost} onChange={(e) => setCost(e.target.value)} placeholder="Cost ($)" className="w-28 bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-[13px] text-white" />
                <button type="submit" className="flex-1 inline-flex items-center justify-center gap-1 rounded-xl bg-white text-[#090909] font-semibold text-[12px]">
                  <Plus className="w-3.5 h-3.5" /> Add
                </button>
              </div>
            </form>
          </SpotlightCard>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <SpotlightCard className="p-5 space-y-3">
              <h2 className="font-display text-lg font-semibold text-white flex items-center gap-2">
                <Briefcase className="w-4 h-4 text-[#D7193F]" /> Hardware & Equipment
              </h2>
              {data.assets.map((a) => (
                <div key={a.id} className="rounded-xl bg-[#121215] border border-[#BFC2C7]/12 p-3.5 flex justify-between items-center">
                  <div>
                    <div className="font-mono text-[11px] text-[#BFC2C7]">{a.assetTag} · {a.category}</div>
                    <div className="text-[13.5px] font-medium text-white">{a.name}</div>
                    <div className="text-[11px] text-[#929292]">Warranty until {a.warrantyExpires}</div>
                  </div>
                  <div className="text-right">
                    <div className="font-mono text-white">{formatINR(a.cost)}</div>
                    <StatusBadge label={a.status} tone="success" />
                  </div>
                </div>
              ))}
            </SpotlightCard>

            <SpotlightCard className="p-5 space-y-3">
              <h2 className="font-display text-lg font-semibold text-white">Cloud & Software Subscriptions</h2>
              {data.subscriptions.map((s) => (
                <div key={s.id} className="rounded-xl bg-[#121215] border border-[#BFC2C7]/12 p-3.5 flex justify-between items-center">
                  <div>
                    <div className="text-[13.5px] font-medium text-white">{s.provider}</div>
                    <div className="text-[11.5px] text-[#929292]">{s.subscriptionType} · Renews {s.renewalDate}</div>
                  </div>
                  <div className="text-right">
                    <div className="font-mono text-white">{formatINR(s.monthlyCost)}/mo</div>
                    <StatusBadge label={s.status} tone="titanium" />
                  </div>
                </div>
              ))}
            </SpotlightCard>
          </div>
        </PageTransition>
      )}
    </PortalShell>
  );
}
