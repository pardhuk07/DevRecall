export function classifyHindsightMemory(mem: {
  text: string;
  context?: string | null;
  documentId?: string | null;
  metadata?: Record<string, unknown>;
}): {
  isResolved: boolean;
  isUnresolved: boolean;
  isDemo: boolean;
} {
  const text = mem.text || "";
  const ctx = mem.context || "";
  const docId = mem.documentId || "";
  const outcomeMeta =
    typeof mem.metadata?.outcome === "string" ? mem.metadata.outcome : "";

  const isUnresolved =
    outcomeMeta === "unresolved" ||
    ctx.includes(":unresolved:") ||
    docId.endsWith("-unresolved") ||
    /\b(not resolved|unresolved|unsuccessful|did not resolve|did not fix|failed to resolve|still hangs|still timed out|still fails)\b/i.test(
      text
    );

  const isResolved =
    !isUnresolved &&
    (outcomeMeta === "resolved" ||
      ctx.includes(":resolved:") ||
      docId.endsWith("-resolved") ||
      /\b(confirmed resolved|resolution status:\s*resolved|resolved the issue|fixed the issue|explicitly confirmed|verified working|eliminated .* warning)\b/i.test(
        text
      ));

  const isDemo =
    mem.metadata?.isDemo === "true" ||
    docId.startsWith("devrecall-demo-") ||
    /\[SYNTHETIC DEMO RECORD\]|synthetic demo/i.test(text);

  return { isResolved, isUnresolved, isDemo };
}
