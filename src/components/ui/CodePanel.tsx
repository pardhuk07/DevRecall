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
    <div className="overflow-hidden rounded border border-[#2A2F38] bg-[#171A1F] text-[#E6E8EB]">
      <div className="flex items-center justify-between border-b border-[#262B34] bg-[#1D2128] px-3 py-1.5">
        <span className="flex items-center gap-1.5 font-mono text-[11px] text-[#9AA0A8]">
          <Terminal className="h-3.5 w-3.5 text-[#C5F36B]" />
          {label}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1 rounded border border-[#2F3540] bg-[#242932] px-2 py-0.5 font-mono text-[11px] text-[#D2D6DC] transition hover:border-[#C5F36B]/50 hover:text-white"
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
      <pre className="overflow-x-auto p-3.5 font-mono text-xs leading-relaxed text-[#E6E8EB]">
        <code>{code}</code>
      </pre>
    </div>
  );
}
