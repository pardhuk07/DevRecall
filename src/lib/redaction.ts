import type { RedactionReport } from "@/types/devrecall";

interface RedactionRule {
  category: string;
  pattern: RegExp;
  replacement: string;
}

const REDACTION_RULES: RedactionRule[] = [
  {
    category: "Private Key Block",
    pattern: /-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z0-9 ]*PRIVATE KEY-----/g,
    replacement: "[REDACTED_PRIVATE_KEY]",
  },
  {
    category: "Database Connection URI",
    pattern: /\b(postgres(?:ql)?|mysql|mongodb(?:\+srv)?|redis|rediss|amqp):\/\/([^:\s/@]+):([^@\s/]+)@/gi,
    replacement: "$1://$2:[REDACTED_PASSWORD]@",
  },
  {
    category: "API Key / Token",
    pattern: /\b(gsk_[A-Za-z0-9_-]{12,}|sk-[A-Za-z0-9_-]{16,}|sk-proj-[A-Za-z0-9_-]{16,}|ghp_[A-Za-z0-9]{20,}|gho_[A-Za-z0-9]{20,}|xox[baprs]-[A-Za-z0-9-]{12,}|AIza[0-9A-Za-z_-]{20,}|AKIA[0-9A-Z]{16})\b/g,
    replacement: "[REDACTED_TOKEN]",
  },
  {
    category: "Bearer Authorization Header",
    pattern: /\b(Authorization\s*[:=]\s*Bearer\s+)[A-Za-z0-9._~+/=-]{10,}/gi,
    replacement: "$1[REDACTED_BEARER_TOKEN]",
  },
  {
    category: "Bearer Token",
    pattern: /\bBearer\s+[A-Za-z0-9._~+/=-]{16,}\b/gi,
    replacement: "Bearer [REDACTED_TOKEN]",
  },
  {
    category: "Sensitive Environment Variable",
    pattern: /\b([A-Z0-9_]*(?:API_KEY|SECRET|PASSWORD|PASSWD|ACCESS_TOKEN|AUTH_TOKEN|PRIVATE_KEY|JWT_SECRET|DATABASE_URL|DIRECT_URL|REDIS_URL)[A-Z0-9_]*)\s*([:=])\s*(["']?)([^\s"'\r\n]{6,})\3/gi,
    replacement: "$1$2$3[REDACTED_SECRET]$3",
  },
];

export function redactSensitiveText(input: string): {
  text: string;
  count: number;
  categories: string[];
} {
  if (!input) {
    return { text: input, count: 0, categories: [] };
  }

  let output = input;
  let totalCount = 0;
  const matchedCategories = new Set<string>();

  for (const rule of REDACTION_RULES) {
    rule.pattern.lastIndex = 0;
    const matches = output.match(rule.pattern);
    if (matches && matches.length > 0) {
      totalCount += matches.length;
      matchedCategories.add(rule.category);
      output = output.replace(rule.pattern, rule.replacement);
    }
  }

  return {
    text: output,
    count: totalCount,
    categories: Array.from(matchedCategories),
  };
}

export function redactDebugInputs(fields: {
  errorMessage: string;
  codeSnippet?: string;
  context?: string;
}): {
  errorMessage: string;
  codeSnippet?: string;
  context?: string;
  report: RedactionReport;
} {
  const errRes = redactSensitiveText(fields.errorMessage);
  const codeRes = fields.codeSnippet
    ? redactSensitiveText(fields.codeSnippet)
    : { text: undefined, count: 0, categories: [] };
  const ctxRes = fields.context
    ? redactSensitiveText(fields.context)
    : { text: undefined, count: 0, categories: [] };

  const categories = Array.from(
    new Set([...errRes.categories, ...codeRes.categories, ...ctxRes.categories])
  );

  return {
    errorMessage: errRes.text,
    codeSnippet: codeRes.text,
    context: ctxRes.text,
    report: {
      redactionCount: errRes.count + codeRes.count + ctxRes.count,
      categories,
    },
  };
}
