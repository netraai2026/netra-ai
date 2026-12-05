"use client";

import React from "react";
import { motion } from "framer-motion";

interface NetraLogoProps {
  size?: "sm" | "md" | "lg" | "hero";
  animated?: boolean;
  className?: string;
}

export function NetraLogo({
  size = "md",
  animated = false,
  className = "",
}: NetraLogoProps) {
  const dimensions = {
    sm: { width: 132, height: 42 },
    md: { width: 162, height: 50 },
    lg: { width: 250, height: 78 },
    hero: { width: 340, height: 106 },
  }[size];

  return (
    <div
      className={`inline-flex items-center justify-center select-none ${className}`}
      style={{ width: dimensions.width, height: dimensions.height }}
    >
      <svg
        viewBox="0 0 340 112"
        className="w-full h-full overflow-visible"
        aria-label="NETRA-AI"
      >
        <defs>
          <radialGradient id="netraOrbGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
            <stop offset="45%" stopColor="#e4e4e7" stopOpacity="0.6" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="netraArcGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.08" />
            <stop offset="45%" stopColor="#e4e4e7" stopOpacity="0.82" />
            <stop offset="75%" stopColor="#f4f4f5" stopOpacity="0.92" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0.1" />
          </linearGradient>
        </defs>

        {/* Orbital ellipse sweeping around the right side of the wordmark */}
        <motion.path
          d="M 152 20 A 68 46 -12 1 1 132 95"
          fill="none"
          stroke="url(#netraArcGrad)"
          strokeWidth="2.1"
          strokeLinecap="round"
          initial={animated ? { pathLength: 0, opacity: 0 } : false}
          animate={animated ? { pathLength: 1, opacity: 1 } : undefined}
          transition={{ duration: 1.4, ease: "easeInOut" }}
        />

        {/* Subtle inner secondary orbital hairline */}
        <motion.path
          d="M 162 24 A 62 41 -12 0 1 258 64"
          fill="none"
          stroke="#ffffff"
          strokeOpacity="0.22"
          strokeWidth="0.9"
          initial={animated ? { pathLength: 0, opacity: 0 } : false}
          animate={animated ? { pathLength: 1, opacity: 0.22 } : undefined}
          transition={{ duration: 1.6, delay: 0.2, ease: "easeOut" }}
        />

        {/* Glowing orbital node at upper-right */}
        <motion.g
          initial={animated ? { scale: 0, opacity: 0 } : false}
          animate={
            animated
              ? { scale: [0.9, 1.12, 0.96], opacity: 1 }
              : undefined
          }
          transition={
            animated
              ? { duration: 2.8, repeat: Infinity, ease: "easeInOut" }
              : undefined
          }
          style={{ transformOrigin: "238px 25px" }}
        >
          <circle cx="238" cy="25" r="11" fill="url(#netraOrbGlow)" />
          <circle cx="238" cy="25" r="4.2" fill="#ffffff" />
        </motion.g>

        {/* NETRA-AI crisp geometric hollow/outlined-feel or crisp clean wordmark matching screenshot */}
        <motion.text
          x="16"
          y="64"
          fill="#f4f4f5"
          fontSize="24"
          fontWeight="500"
          letterSpacing="8.5"
          fontFamily="var(--font-inter), system-ui, sans-serif"
          initial={animated ? { opacity: 0, letterSpacing: "13px" } : false}
          animate={animated ? { opacity: 1, letterSpacing: "8.5px" } : undefined}
          transition={{ duration: 1.0, ease: "easeOut" }}
        >
          NETRA-AI
        </motion.text>
      </svg>
    </div>
  );
}
