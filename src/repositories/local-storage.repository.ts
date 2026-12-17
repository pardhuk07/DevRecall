import {
  clearIncidentsStorage,
  loadIncidentsFromStorage,
  saveIncidentsToStorage,
  upsertIncidentInStorage,
} from "@/lib/storage";
import type { IncidentRepository } from "@/repositories/incident.repository";
import type { IncidentRecord } from "@/types/devrecall";

export class LocalStorageIncidentRepository implements IncidentRepository {
  async list(): Promise<{ incidents: IncidentRecord[]; error?: string }> {
    return loadIncidentsFromStorage();
  }

  async upsert(record: IncidentRecord): Promise<{
    incidents: IncidentRecord[];
    ok: boolean;
    error?: string;
  }> {
    return upsertIncidentInStorage(record);
  }

  async saveAll(
    incidents: IncidentRecord[]
  ): Promise<{ ok: boolean; error?: string }> {
    return saveIncidentsToStorage(incidents);
  }

  async clear(): Promise<void> {
    clearIncidentsStorage();
  }
}

export const incidentRepository: IncidentRepository =
  new LocalStorageIncidentRepository();
