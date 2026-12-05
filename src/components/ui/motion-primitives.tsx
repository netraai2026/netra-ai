"use client";

import React, { useEffect, useRef, useState } from "react";
import { motion, useInView } from "framer-motion";
import { LucideIcon } from "lucide-react";

export function PageTransition({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function StaggerGrid({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={{
        hidden: {},
        visible: {
          transition: { staggerChildren: 0.05 },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function StaggerCard({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 12, scale: 0.985 },
        visible: {
          opacity: 1,
          y: 0,
          scale: 1,
          transition: { duration: 0.3, ease: [0.22, 1, 0.36, 1] },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function SpotlightCard({
  children,
  className = "",
  accent = "titanium",
  onClick,
}: {
  children: React.ReactNode;
  className?: string;
  accent?: "titanium" | "crimson";
  onClick?: () => void;
}) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [coords, setCoords] = useState({ x: 0, y: 0, active: false });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = cardRef.current?.getBoundingClientRect();
    if (!rect) return;
    setCoords({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      active: true,
    });
  };

  return (
    <div
      ref={cardRef}
      onClick={onClick}
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setCoords((c) => ({ ...c, active: false }))}
      className={`relative overflow-hidden rounded-xl netra-surface transition-colors duration-200 ${
        accent === "crimson"
          ? "border-[#D7193F]/30 hover:border-[#D7193F]/60"
          : "hover:border-[#BFC2C7]/28"
      } ${onClick ? "cursor-pointer" : ""} ${className}`}
    >
      <div
        className="pointer-events-none absolute -inset-px transition-opacity duration-300"
        style={{
          opacity: coords.active ? 1 : 0,
          background:
            accent === "crimson"
              ? `radial-gradient(260px circle at ${coords.x}px ${coords.y}px, rgba(215, 25, 63, 0.14), transparent 70%)`
              : `radial-gradient(260px circle at ${coords.x}px ${coords.y}px, rgba(191, 194, 199, 0.11), transparent 70%)`,
        }}
      />
      <div
        className={`relative z-10 ${
          className.includes("flex") ? "h-full flex flex-col min-h-0 flex-1" : ""
        }`}
      >
        {children}
      </div>
    </div>
  );
}

export function AnimatedCounter({
  value,
  prefix = "",
  suffix = "",
  decimals = 0,
  className = "",
}: {
  value: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (!inView) return;
    const duration = 650;
    const start = performance.now();
    let raf = 0;

    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(value * eased);
      if (progress < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        setDisplay(value);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, inView]);

  const formatted = display.toLocaleString(undefined, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });

  return (
    <span ref={ref} className={className}>
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
}

export function MagneticButton({
  children,
  className = "",
  onClick,
  type = "button",
  disabled = false,
}: {
  children: React.ReactNode;
  className?: string;
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  type?: "button" | "submit" | "reset";
  disabled?: boolean;
}) {
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  return (
    <motion.button
      type={type}
      disabled={disabled}
      onClick={onClick}
      animate={{ x: offset.x, y: offset.y }}
      whileTap={{ scale: 0.97 }}
      transition={{ type: "spring", stiffness: 320, damping: 22 }}
      onMouseMove={(e) => {
        if (disabled) return;
        const rect = e.currentTarget.getBoundingClientRect();
        const dx = (e.clientX - (rect.left + rect.width / 2)) * 0.14;
        const dy = (e.clientY - (rect.top + rect.height / 2)) * 0.14;
        setOffset({ x: dx, y: dy });
      }}
      onMouseLeave={() => setOffset({ x: 0, y: 0 })}
      className={className}
    >
      {children}
    </motion.button>
  );
}

export function SkeletonBlock({ className = "h-24 w-full" }: { className?: string }) {
  return (
    <div
      className={`animate-pulse rounded-xl bg-gradient-to-r from-[#141416] via-[#1c1c20] to-[#141416] border border-[#BFC2C7]/10 ${className}`}
    />
  );
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="netra-surface rounded-xl p-8 text-center flex flex-col items-center justify-center gap-3">
      <div className="w-11 h-11 rounded-full bg-[#1D1D1F] border border-[#BFC2C7]/20 flex items-center justify-center text-[#BFC2C7]">
        <Icon className="w-5 h-5" />
      </div>
      <div>
        <h3 className="font-display text-[15px] font-semibold text-white">{title}</h3>
        <p className="text-[12.5px] text-[#929292] mt-1 max-w-md">{description}</p>
      </div>
      {action && <div className="mt-1">{action}</div>}
    </div>
  );
}

export function StatusBadge({
  label,
  tone = "neutral",
}: {
  label: string;
  tone?: "neutral" | "titanium" | "crimson" | "success" | "warning";
}) {
  const styles: Record<string, string> = {
    neutral: "bg-[#171717] text-[#BFC2C7] border-[#BFC2C7]/20",
    titanium: "bg-[#1D1D1F] text-white border-[#BFC2C7]/35",
    crimson: "bg-[#260D14] text-[#FF6B86] border-[#D7193F]/45",
    success: "bg-[#0F1F17] text-[#6EE7B7] border-[#10B981]/35",
    warning: "bg-[#221A0E] text-[#FCD34D] border-[#F59E0B]/35",
  };

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-mono uppercase tracking-wider border ${styles[tone]}`}
    >
      {label}
    </span>
  );
}
