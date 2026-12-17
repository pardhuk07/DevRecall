"use client";

import { useCallback, useEffect, useState } from "react";
import {
  clearIncidentsStorage,
  computeIncidentAnalytics,
  getDemoSeedFlag,
  loadIncidentsFromStorage,
  saveIncidentsToStorage,
  setDemoSeedFlag,
  upsertIncidentInStorage,
} from "@/lib/storage";
import type { IncidentRecord } from "@/types/devrecall";

export function useIncidents() {
  const [incidents, setIncidents] = useState<IncidentRecord[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [storageError, setStorageError] = useState<string | null>(null);
  const [demoSeeded, setDemoSeeded] = useState(false);

  const reload = useCallback(() => {
    const res = loadIncidentsFromStorage();
    setIncidents(res.incidents);
    setStorageError(res.error ?? null);
    setDemoSeeded(getDemoSeedFlag());
  }, []);

  useEffect(() => {
    reload();
    setHydrated(true);
  }, [reload]);

  const upsertIncident = useCallback((record: IncidentRecord) => {
    const res = upsertIncidentInStorage(record);
    setIncidents(res.incidents);
    setStorageError(res.error ?? null);
    return res;
  }, []);

  const mergeDemoIncidents = useCallback((demoRecords: IncidentRecord[]) => {
    const current = loadIncidentsFromStorage().incidents;
    const byId = new Map<string, IncidentRecord>();
    for (const rec of current) {
      byId.set(rec.id, rec);
    }
    for (const demo of demoRecords) {
      byId.set(demo.id, demo);
    }
    const merged = Array.from(byId.values()).sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt)
    );
    const saved = saveIncidentsToStorage(merged);
    setIncidents(merged);
    setStorageError(saved.error ?? null);
    setDemoSeedFlag(true);
    setDemoSeeded(true);
    return saved;
  }, []);

  const removeDemoIncidents = useCallback(() => {
    const current = loadIncidentsFromStorage().incidents;
    const filtered = current.filter((item) => !item.isDemo);
    const saved = saveIncidentsToStorage(filtered);
    setIncidents(filtered);
    setStorageError(saved.error ?? null);
    setDemoSeedFlag(false);
    setDemoSeeded(false);
  }, []);

  const clearAll = useCallback(() => {
    clearIncidentsStorage();
    setIncidents([]);
    setStorageError(null);
    setDemoSeeded(false);
  }, []);

  const analytics = computeIncidentAnalytics(incidents);

  return {
    incidents,
    hydrated,
    storageError,
    demoSeeded,
    analytics,
    upsertIncident,
    mergeDemoIncidents,
    removeDemoIncidents,
    clearAll,
    reload,
  };
}
