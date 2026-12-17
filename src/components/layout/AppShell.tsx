"use client";

import React, { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Sidebar } from "@/components/layout/Sidebar";
import { useHealth } from "@/hooks/useHealth";

interface AppShellProps {
  eyebrow?: string;
  title: string;
  subtitle: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}

export function AppShell({
  eyebrow,
  title,
  subtitle,
  actions,
  children,
}: AppShellProps) {
  const { health } = useHealth();
  const shouldReduceMotion = useReducedMotion();
  const [spotlight, setSpotlight] = useState<{ x: number; y: number; active: boolean }>({
    x: 0,
    y: 0,
    active: false,
  });

  return (
    <div className="min-h-screen bg-[#080D0C] text-[#F0F5F0]">
      <Sidebar health={health} />

      <div className="lg:pl-60">
        <header
          onPointerMove={(e) => {
            if (shouldReduceMotion) return;
            const rect = e.currentTarget.getBoundingClientRect();
            setSpotlight({
              x: e.clientX - rect.left,
              y: e.clientY - rect.top,
              active: true,
            });
          }}
          onPointerLeave={() =>
            setSpotlight((prev) => ({ ...prev, active: false }))
          }
          className="relative overflow-hidden border-b border-white/[0.09] bg-[#0D1412] px-4 py-4 sm:px-8"
        >
          {spotlight.active && !shouldReduceMotion && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 transition-opacity duration-300"
              style={{
                background: `radial-gradient(420px circle at ${spotlight.x}px ${spotlight.y}px, rgba(114, 217, 197, 0.08), transparent 65%)`,
              }}
            />
          )}

          <div className="relative z-10 mx-auto flex max-w-7xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              {eyebrow && (
                <p className="mb-1 font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-[#72D9C5]">
                  {eyebrow}
                </p>
              )}
              <h1 className="text-xl font-semibold tracking-tight text-[#F0F5F0]">
                {title}
              </h1>
              <p className="mt-0.5 text-sm text-[#89958D]">{subtitle}</p>
            </div>
            {actions && (
              <div className="flex flex-wrap items-center gap-2.5">{actions}</div>
            )}
          </div>
        </header>

        <motion.main
          initial={shouldReduceMotion ? false : { opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="mx-auto max-w-7xl px-4 py-6 sm:px-8"
        >
          {children}
        </motion.main>
      </div>
    </div>
  );
}
