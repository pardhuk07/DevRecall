"use client";

import React, { useEffect } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";

export interface ToastMessage {
  id: string;
  tone: "success" | "error" | "info";
  title: string;
  description?: string;
}

interface ToastBannerProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

export function ToastBanner({ toast, onDismiss }: ToastBannerProps) {
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(onDismiss, 4500);
    return () => clearTimeout(timer);
  }, [toast, onDismiss]);

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed right-4 bottom-4 z-50 w-full max-w-sm"
    >
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
            transition={{ duration: 0.2 }}
            className={`pointer-events-auto flex items-start gap-2.5 rounded-md border p-3.5 shadow-xl backdrop-blur-md ${
              toast.tone === "success"
                ? "border-[#C5F36B]/40 bg-[#111917]/95 text-[#F0F5F0]"
                : toast.tone === "error"
                  ? "border-[#FF735F]/45 bg-[#191211]/95 text-[#FF998A]"
                  : "border-[#72D9C5]/40 bg-[#111917]/95 text-[#F0F5F0]"
            }`}
          >
            {toast.tone === "success" ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#C5F36B]" />
            ) : toast.tone === "error" ? (
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#FF735F]" />
            ) : (
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#72D9C5]" />
            )}
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-[#F0F5F0]">
                {toast.title}
              </p>
              {toast.description && (
                <p className="mt-0.5 text-[11px] text-[#89958D]">
                  {toast.description}
                </p>
              )}
            </div>
            <button
              type="button"
              aria-label="Dismiss notification"
              onClick={onDismiss}
              className="rounded p-0.5 text-[#89958D] hover:text-[#F0F5F0]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
