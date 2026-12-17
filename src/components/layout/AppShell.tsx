"use client";

import React from "react";
import { Sidebar } from "@/components/layout/Sidebar";
import { useHealth } from "@/hooks/useHealth";

interface AppShellProps {
  title: string;
  subtitle: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}

export function AppShell({ title, subtitle, actions, children }: AppShellProps) {
  const { health } = useHealth();

  return (
    <div className="min-h-screen bg-[#F5F5F1] text-[#20242A]">
      <Sidebar health={health} />

      <div className="lg:pl-60">
        <header className="border-b border-[#E0E2DC] bg-[#FAFAF7] px-4 py-4 sm:px-8">
          <div className="mx-auto flex max-w-7xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-xl font-semibold tracking-tight text-[#20242A]">
                {title}
              </h1>
              <p className="mt-0.5 text-sm text-[#777D85]">{subtitle}</p>
            </div>
            {actions && (
              <div className="flex flex-wrap items-center gap-2.5">{actions}</div>
            )}
          </div>
        </header>

        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-8">{children}</main>
      </div>
    </div>
  );
}
