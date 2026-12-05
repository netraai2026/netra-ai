"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { MotionConfig, AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, AlertTriangle, Info, X } from "lucide-react";
import { PortalConfig, PublicUser } from "@/lib/types";

interface ToastItem {
  id: string;
  title: string;
  tone: "info" | "success" | "error";
}

interface AppContextValue {
  user: PublicUser | null;
  isAdminSession: boolean;
  loadingAuth: boolean;
  portalConfig: PortalConfig | null;
  refreshSession: () => Promise<void>;
  notify: (title: string, tone?: "info" | "success" | "error") => void;
}

const AppContext = createContext<AppContextValue>({
  user: null,
  isAdminSession: false,
  loadingAuth: true,
  portalConfig: null,
  refreshSession: async () => {},
  notify: () => {},
});

export function useNetraApp() {
  return useContext(AppContext);
}

export function AppProviders({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [isAdminSession, setIsAdminSession] = useState(false);
  const [portalConfig, setPortalConfig] = useState<PortalConfig | null>(null);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const refreshSession = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as {
          user: PublicUser | null;
          isAdminSession: boolean;
          portalConfig?: PortalConfig;
        };
        setUser(data.user ?? null);
        setIsAdminSession(Boolean(data.isAdminSession));
        if (data.portalConfig) setPortalConfig(data.portalConfig);
      } else {
        setUser(null);
        setIsAdminSession(false);
      }
    } catch {
      setUser(null);
    } finally {
      setLoadingAuth(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/me", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active) return;
        if (data) {
          setUser(data.user ?? null);
          setIsAdminSession(Boolean(data.isAdminSession));
          if (data.portalConfig) setPortalConfig(data.portalConfig);
        } else {
          setUser(null);
          setIsAdminSession(false);
        }
      })
      .catch(() => {
        if (active) setUser(null);
      })
      .finally(() => {
        if (active) setLoadingAuth(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const notify = useCallback((title: string, tone: "info" | "success" | "error" = "info") => {
    const id = Math.random().toString(36).slice(2);
    setToasts((prev) => [...prev, { id, title, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <AppContext.Provider
        value={{ user, isAdminSession, loadingAuth, portalConfig, refreshSession, notify }}
      >
        {children}

        {/* Animated Toast Notifications */}
        <div className="fixed bottom-4 right-4 z-[90] flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0">
          <AnimatePresence>
            {toasts.map((t) => (
              <motion.div
                key={t.id}
                initial={{ opacity: 0, y: 16, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8, scale: 0.96 }}
                className={`pointer-events-auto netra-glass rounded-xl px-4 py-3 flex items-center justify-between gap-3 shadow-graphite-lg ${
                  t.tone === "error"
                    ? "border-[#D7193F]/50"
                    : t.tone === "success"
                    ? "border-emerald-500/35"
                    : "border-[#BFC2C7]/25"
                }`}
              >
                <div className="flex items-center gap-2.5 text-[12.5px] text-white">
                  {t.tone === "error" ? (
                    <AlertTriangle className="w-4 h-4 text-[#D7193F] shrink-0" />
                  ) : t.tone === "success" ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  ) : (
                    <Info className="w-4 h-4 text-[#BFC2C7] shrink-0" />
                  )}
                  <span>{t.title}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setToasts((prev) => prev.filter((x) => x.id !== t.id))}
                  className="text-[#929292] hover:text-white"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </AppContext.Provider>
    </MotionConfig>
  );
}
