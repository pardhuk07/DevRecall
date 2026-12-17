"use client";

import React, { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  Activity,
  BarChart3,
  Bug,
  Database,
  FileWarning,
  LayoutGrid,
  Menu,
  Settings,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { HealthCheckResponse } from "@/types/devrecall";

interface NavItem {
  label: string;
  sublabel: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  tag?: string;
}

const NAV_ITEMS: NavItem[] = [
  {
    label: "Overview",
    sublabel: "Command Center",
    href: "/",
    icon: LayoutGrid,
  },
  {
    label: "Debugging Lab",
    sublabel: "Forensic Console",
    href: "/debug",
    icon: Bug,
    tag: "CORE",
  },
  {
    label: "Incident History",
    sublabel: "Archive",
    href: "/incidents",
    icon: FileWarning,
  },
  {
    label: "Memory Vault",
    sublabel: "Neural Pond",
    href: "/memory",
    icon: Database,
  },
  {
    label: "Insights",
    sublabel: "Telemetry",
    href: "/insights",
    icon: BarChart3,
  },
  {
    label: "Settings",
    sublabel: "Diagnostics",
    href: "/settings",
    icon: Settings,
  },
];

export function Sidebar({ health }: { health: HealthCheckResponse | null }) {
  const pathname = usePathname();
  const shouldReduceMotion = useReducedMotion();
  const [mobileOpen, setMobileOpen] = useState(false);

  const hindsightStatus = health?.hindsight.status ?? "disconnected";
  const groqDiag = health?.groq.diagnosticStatus;
  const groqConnected = groqDiag === "connected";
  const groqLabel =
    groqDiag === "connected"
      ? "Connected"
      : groqDiag === "authentication_failed"
        ? "Auth Failed"
        : groqDiag === "service_unavailable"
          ? "Unavailable"
          : health?.groq.configured
            ? "Configured"
            : "Missing Key";

  const navContent = (
    <div className="flex h-full flex-col border-r border-white/[0.09] bg-[#0B1210] text-[#F0F5F0]">
      {/* Brand Header */}
      <div className="flex items-center justify-between border-b border-white/[0.09] px-5 py-4">
        <Link
          href="/"
          onClick={() => setMobileOpen(false)}
          className="group flex items-center gap-2.5 focus:outline-none"
        >
          <div className="flex h-7 w-7 items-center justify-center rounded border border-[#C5F36B]/50 bg-[#C5F36B]/15 text-[#C5F36B] transition group-hover:bg-[#C5F36B] group-hover:text-[#080D0C]">
            <Activity className="h-4 w-4 stroke-[2.2]" />
          </div>
          <div>
            <div className="flex items-center gap-1.5 font-display text-sm font-semibold tracking-tight text-[#F0F5F0]">
              <span>DevRecall</span>
              <span className="rounded border border-white/[0.1] bg-[#19221F] px-1.5 py-0.5 font-mono text-[9px] font-medium text-[#72D9C5]">
                v2.0
              </span>
            </div>
            <p className="font-mono text-[10px] uppercase tracking-widest text-[#89958D]">
              Incident Memory
            </p>
          </div>
        </Link>

        <button
          type="button"
          aria-label="Close navigation menu"
          onClick={() => setMobileOpen(false)}
          className="rounded p-1 text-[#89958D] hover:bg-[#19221F] hover:text-[#F0F5F0] lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 px-3 py-4" aria-label="Primary Navigation">
        <p className="px-2.5 pb-1.5 font-mono text-[10px] font-medium uppercase tracking-widest text-[#5F6B64]">
          Platform
        </p>
        {NAV_ITEMS.map((item) => {
          const isActive =
            item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href);
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={`group relative flex items-center justify-between rounded px-3 py-2 text-[13px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-[#C5F36B] ${
                isActive
                  ? "bg-[#19221F] text-[#F0F5F0]"
                  : "text-[#89958D] hover:bg-[#111917] hover:text-[#F0F5F0]"
              }`}
            >
              {isActive && (
                <motion.span
                  layoutId={shouldReduceMotion ? undefined : "sidebar-active-pill"}
                  aria-hidden="true"
                  transition={{ type: "spring", stiffness: 380, damping: 32 }}
                  className="absolute left-0 top-1.5 bottom-1.5 w-[2.5px] rounded-r bg-[#C5F36B]"
                />
              )}
              <span className="flex items-center gap-2.5">
                <Icon
                  className={`h-4 w-4 transition-colors ${
                    isActive
                      ? "text-[#C5F36B]"
                      : "text-[#5F6B64] group-hover:text-[#72D9C5]"
                  }`}
                />
                <span className="flex flex-col leading-tight">
                  <span>{item.label}</span>
                  <span className="font-mono text-[10px] text-[#5F6B64]">
                    {item.sublabel}
                  </span>
                </span>
              </span>
              {item.tag && (
                <span
                  className={`rounded border px-1.5 py-0.5 font-mono text-[9px] tracking-wider ${
                    isActive
                      ? "border-[#C5F36B]/30 bg-[#C5F36B]/10 text-[#C5F36B]"
                      : "border-white/[0.08] bg-[#111917] text-[#5F6B64]"
                  }`}
                >
                  {item.tag}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Live System Telemetry Footer */}
      <div className="border-t border-white/[0.09] px-4 pt-3.5 pb-12 text-xs">
        <p className="mb-2 font-mono text-[10px] uppercase tracking-widest text-[#5F6B64]">
          Engine Status
        </p>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[#89958D]">Hindsight</span>
            <span className="flex items-center gap-1.5 font-mono text-[11px]">
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  hindsightStatus === "connected"
                    ? "bg-[#72D9C5]"
                    : hindsightStatus === "error"
                      ? "bg-[#FF735F]"
                      : "bg-[#5F6B64]"
                }`}
              />
              <span
                className={
                  hindsightStatus === "connected"
                    ? "text-[#72D9C5]"
                    : hindsightStatus === "error"
                      ? "text-[#FF735F]"
                      : "text-[#89958D]"
                }
              >
                {hindsightStatus === "connected"
                  ? "Connected"
                  : hindsightStatus === "error"
                    ? "Error"
                    : "Disconnected"}
              </span>
            </span>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-[#89958D]">Groq LLM</span>
            <span className="flex items-center gap-1.5 font-mono text-[11px]">
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  groqConnected ? "bg-[#C5F36B]" : "bg-[#FF735F]"
                }`}
              />
              <span className={groqConnected ? "text-[#C5F36B]" : "text-[#FF735F]"}>
                {groqLabel}
              </span>
            </span>
          </div>

          {health?.hindsight.bankId && (
            <div className="mt-2 truncate rounded border border-white/[0.08] bg-[#080D0C] px-2 py-1 font-mono text-[10px] text-[#89958D]">
              bank: {health.hindsight.bankId}
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile Header Bar */}
      <div className="sticky top-0 z-30 flex items-center justify-between border-b border-white/[0.09] bg-[#0B1210]/95 px-4 py-3 text-[#F0F5F0] backdrop-blur-sm lg:hidden">
        <Link href="/" className="flex items-center gap-2">
          <div className="flex h-6 w-6 items-center justify-center rounded border border-[#C5F36B]/50 bg-[#C5F36B]/15 text-[#C5F36B]">
            <Activity className="h-3.5 w-3.5 stroke-[2.2]" />
          </div>
          <span className="font-display text-sm font-semibold tracking-tight">
            DevRecall
          </span>
        </Link>
        <button
          type="button"
          aria-label="Open navigation menu"
          onClick={() => setMobileOpen(true)}
          className="rounded border border-white/[0.12] bg-[#111917] p-1.5 text-[#F0F5F0] hover:border-[#C5F36B]/40"
        >
          <Menu className="h-4 w-4" />
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/70"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 w-64 max-w-[82vw] shadow-2xl">
            {navContent}
          </div>
        </div>
      )}

      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-20 lg:block lg:w-60">
        {navContent}
      </aside>
    </>
  );
}
