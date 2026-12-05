"use client";

import React, { useEffect, useState } from "react";
import { ShieldCheck, Lock } from "lucide-react";
import { PortalShell } from "@/components/shell/portal-shell";
import { PageTransition, SpotlightCard, StatusBadge } from "@/components/ui/motion-primitives";
import { useWorkspace } from "@/lib/use-workspace";

export default function AdminSecurityPage() {
  const { data } = useWorkspace();
  const [bootstrap, setBootstrap] = useState<{
    hasSuperAdmin: boolean;
    bootstrapConsumed: boolean;
    bootstrapSecretConfigured: boolean;
  } | null>(null);

  useEffect(() => {
    fetch("/api/auth/bootstrap-admin")
      .then((r) => r.json())
      .then(setBootstrap)
      .catch(() => {});
  }, []);

  return (
    <PortalShell requireAdmin>
      <PageTransition className="space-y-5">
        <div>
          <div className="text-[10px] font-mono tracking-[0.18em] uppercase text-[#FF7A93]">
            ZERO-TRUST POSTURE
          </div>
          <h1 className="font-display text-2xl font-bold text-white mt-0.5">
            Security & Access Controls
          </h1>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <SpotlightCard className="p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-display font-semibold text-white flex items-center gap-2">
                <Lock className="w-4 h-4 text-[#D7193F]" /> Super Admin Bootstrap Secret
              </span>
              <StatusBadge
                label={bootstrap?.bootstrapConsumed ? "INVALIDATED AFTER USE" : "AWAITING FIRST ADMIN"}
                tone={bootstrap?.bootstrapConsumed ? "success" : "warning"}
              />
            </div>
            <p className="text-[12.5px] text-[#929292]">
              No permanent shared administrator password exists. Initial Super Admin provisioning consumes and permanently invalidates the server bootstrap secret.
            </p>
          </SpotlightCard>

          <SpotlightCard className="p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-display font-semibold text-white flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400" /> MFA Adoption
              </span>
              <StatusBadge
                label={`${data?.employees.filter((e) => e.mfaEnabled).length || 0}/${data?.employees.length || 0} ENROLLED`}
                tone="titanium"
              />
            </div>
            <p className="text-[12.5px] text-[#929292]">
              Employees and administrators can configure RFC 6238 TOTP MFA under Security & Settings.
            </p>
          </SpotlightCard>
        </div>
      </PageTransition>
    </PortalShell>
  );
}
