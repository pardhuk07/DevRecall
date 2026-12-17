"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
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
import type { HealthCheckResponse } from "@/types/devrecall";

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  tag?: string;
}

const NAV_ITEMS: NavItem[] = [
  { label: "Overview", href: "/", icon: LayoutGrid },
  { label: "New Debug", href: "/debug", icon: Bug, tag: "CORE" },
  { label: "Incidents", href: "/incidents", icon: FileWarning },
  { label: "Memory Vault", href: "/memory", icon: Database },
  { label: "Insights", href: "/insights", icon: BarChart3 },
  { label: "Settings", href: "/settings", icon: Settings },
];

export function Sidebar({ health }: { health: HealthCheckResponse | null }) {
  const pathname = usePathname();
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
    <div className="flex h-full flex-col bg-[#171A1F] text-[#E6E8EB]">
      {/* Brand Header */}
      <div className="flex items-center justify-between border-b border-[#262B34] px-5 py-4">
        <Link
          href="/"
          onClick={() => setMobileOpen(false)}
          className="flex items-center gap-2.5"
        >
          <div className="flex h-7 w-7 items-center justify-center rounded border border-[#C5F36B]/40 bg-[#C5F36B] text-[#171A1F]">
            <Activity className="h-4 w-4 stroke-[2.25]" />
          </div>
          <div>
            <div className="flex items-center gap-1.5 text-sm font-semibold tracking-tight text-white">
              <span>DevRecall</span>
              <span className="rounded border border-[#2F3540] bg-[#20252C] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#C5F36B]">
                v1.0
              </span>
            </div>
            <p className="font-mono text-[10px] uppercase tracking-wider text-[#8C939E]">
              Incident Memory
            </p>
          </div>
        </Link>

        <button
          type="button"
          aria-label="Close navigation menu"
          onClick={() => setMobileOpen(false)}
          className="rounded p-1 text-[#9AA0A8] hover:bg-[#242932] hover:text-white lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 px-3 py-4" aria-label="Primary Navigation">
        <p className="px-2.5 pb-1.5 font-mono text-[10px] font-medium uppercase tracking-widest text-[#6D7480]">
          Workbench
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
              className={`group relative flex items-center justify-between rounded px-3 py-2 text-[13px] font-medium transition-colors ${
                isActive
                  ? "bg-[#222730] text-white"
                  : "text-[#A0A6B0] hover:bg-[#1E222A] hover:text-white"
              }`}
            >
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r bg-[#C5F36B]"
                />
              )}
              <span className="flex items-center gap-2.5">
                <Icon
                  className={`h-4 w-4 ${
                    isActive
                      ? "text-[#C5F36B]"
                      : "text-[#7D8490] group-hover:text-[#C5CBD3]"
                  }`}
                />
                <span>{item.label}</span>
              </span>
              {item.tag && (
                <span
                  className={`font-mono text-[9px] tracking-wider px-1.5 py-0.5 rounded ${
                    isActive
                      ? "bg-[#C5F36B]/15 text-[#C5F36B]"
                      : "bg-[#232832] text-[#7D8490]"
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
      <div className="border-t border-[#262B34] px-4 pt-3.5 pb-12 text-xs">
        <p className="mb-2 font-mono text-[10px] uppercase tracking-widest text-[#6D7480]">
          Engine Status
        </p>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[#9AA0A8]">Hindsight</span>
            <span className="flex items-center gap-1.5 font-mono text-[11px]">
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  hindsightStatus === "connected"
                    ? "bg-[#C5F36B]"
                    : hindsightStatus === "error"
                      ? "bg-[#D95D52]"
                      : "bg-[#777D85]"
                }`}
              />
              <span
                className={
                  hindsightStatus === "connected"
                    ? "text-[#C5F36B]"
                    : hindsightStatus === "error"
                      ? "text-[#E6887F]"
                      : "text-[#8C939E]"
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
            <span className="text-[#9AA0A8]">Groq LLM</span>
            <span className="flex items-center gap-1.5 font-mono text-[11px]">
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  groqConnected ? "bg-[#438B68]" : "bg-[#D95D52]"
                }`}
              />
              <span className={groqConnected ? "text-[#9FD3B9]" : "text-[#E6887F]"}>
                {groqLabel}
              </span>
            </span>
          </div>

          {health?.hindsight.bankId && (
            <div className="mt-2 truncate rounded border border-[#282D36] bg-[#13161A] px-2 py-1 font-mono text-[10px] text-[#7D8490]">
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
      <div className="sticky top-0 z-30 flex items-center justify-between border-b border-[#262B34] bg-[#171A1F] px-4 py-3 text-white lg:hidden">
        <Link href="/" className="flex items-center gap-2">
          <div className="flex h-6 w-6 items-center justify-center rounded bg-[#C5F36B] text-[#171A1F]">
            <Activity className="h-3.5 w-3.5 stroke-[2.25]" />
          </div>
          <span className="text-sm font-semibold tracking-tight">DevRecall</span>
        </Link>
        <button
          type="button"
          aria-label="Open navigation menu"
          onClick={() => setMobileOpen(true)}
          className="rounded border border-[#2F3540] p-1.5 text-[#C5CBD3] hover:bg-[#222730]"
        >
          <Menu className="h-4 w-4" />
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 w-64 max-w-[80vw] shadow-xl">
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
