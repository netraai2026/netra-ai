"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useNetraApp } from "@/components/providers/app-providers";
import { NetraLogo } from "@/components/brand/netra-logo";
import { NetworkIntelligenceBackdrop } from "@/components/visuals/netra-signature-visuals";

export default function RootEntryPage() {
  const { user, loadingAuth } = useNetraApp();
  const router = useRouter();

  useEffect(() => {
    if (!loadingAuth) {
      router.replace(user ? "/my-netra" : "/login");
    }
  }, [loadingAuth, user, router]);

  return (
    <div className="min-h-screen bg-[#090909] flex flex-col items-center justify-center relative overflow-hidden">
      <NetworkIntelligenceBackdrop />
      <div className="relative z-10 flex flex-col items-center gap-4">
        <NetraLogo size="lg" animated />
        <div className="text-[11px] font-mono tracking-[0.2em] uppercase text-[#929292]">
          Initializing NETRA-AI Operating System...
        </div>
      </div>
    </div>
  );
}
