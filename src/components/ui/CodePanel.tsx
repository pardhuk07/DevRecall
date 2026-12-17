"use client";

import React, { useState } from "react";
import { Check, Copy, Terminal } from "lucide-react";

interface CodePanelProps {
  code: string;
  label?: string;
}

export function CodePanel({ code, label = "Suggested Patch / Command" }: CodePanelProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // clipboard fallback ignored
    }
  };

  return (
    <div className="overflow-hidden rounded border border-white/[0.1] bg-[#080D0C] text-[#F0F5F0]">
      <div className="flex items-center justify-between border-b border-white/[0.08] bg-[#111917] px-3 py-1.5">
        <span className="flex items-center gap-1.5 font-mono text-[11px] text-[#89958D]">
          <Terminal className="h-3.5 w-3.5 text-[#C5F36B]" />
          {label}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1 rounded border border-white/[0.1] bg-[#19221F] px-2 py-0.5 font-mono text-[11px] text-[#F0F5F0] transition hover:border-[#C5F36B]/50 hover:text-[#C5F36B] focus-visible:outline-2 focus-visible:outline-[#C5F36B]"
        >
          {copied ? (
            <>
              <Check className="h-3 w-3 text-[#C5F36B]" />
              Copied
            </>
          ) : (
            <>
              <Copy className="h-3 w-3" />
              Copy
            </>
          )}
        </button>
      </div>
      <pre className="overflow-x-auto p-3.5 font-mono text-xs leading-relaxed text-[#F0F5F0]">
        <code>{code}</code>
      </pre>
    </div>
  );
}
