import { NextRequest, NextResponse } from "next/server";
import {
  listOrSearchVaultMemories,
  reflectOverDebuggingMemory,
} from "@/lib/hindsight";
import { memoryQuerySchema } from "@/lib/validation";
import type { MemoryVaultResponse } from "@/types/devrecall";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);

  const parsed = memoryQuerySchema.safeParse({
    q: searchParams.get("q") ?? undefined,
    reflect: searchParams.get("reflect") ?? undefined,
    limit: searchParams.get("limit") ?? 30,
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid query parameters." },
      { status: 400 }
    );
  }

  const { q, reflect, limit } = parsed.data;
  const vault = await listOrSearchVaultMemories({ query: q, limit });

  let reflection: MemoryVaultResponse["reflection"] = null;
  if (reflect && reflect.trim().length > 0 && vault.status === "connected") {
    const reflectRes = await reflectOverDebuggingMemory(reflect.trim());
    if (reflectRes.text) {
      reflection = {
        prompt: reflect.trim(),
        text: reflectRes.text,
      };
    }
  }

  const response: MemoryVaultResponse = {
    status: vault.status,
    bankId: vault.bankId,
    query: q ?? null,
    memories: vault.memories,
    totalAvailable: vault.memories.length,
    reflection,
    errorMessage: vault.errorMessage,
  };

  return NextResponse.json(response, { status: 200 });
}
