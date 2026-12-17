import type { IncidentRecord } from "@/types/devrecall";

export interface IncidentRepository {
  list(): Promise<{ incidents: IncidentRecord[]; error?: string }>;
  upsert(record: IncidentRecord): Promise<{
    incidents: IncidentRecord[];
    ok: boolean;
    error?: string;
  }>;
  saveAll(incidents: IncidentRecord[]): Promise<{ ok: boolean; error?: string }>;
  clear(): Promise<void>;
}
