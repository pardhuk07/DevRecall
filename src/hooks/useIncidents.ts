"use client";

import { useCallback, useEffect, useState } from "react";
import { computeExtendedInsights } from "@/lib/analytics";
import {
  computeIncidentAnalytics,
  getDemoSeedFlag,
  setDemoSeedFlag,
} from "@/lib/storage";
import { incidentRepository } from "@/repositories/local-storage.repository";
import type { IncidentRecord } from "@/types/devrecall";

export function useIncidents() {
  const [incidents, setIncidents] = useState<IncidentRecord[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [storageError, setStorageError] = useState<string | null>(null);
  const [demoSeeded, setDemoSeeded] = useState(false);

  const reload = useCallback(async () => {
    const res = await incidentRepository.list();
    setIncidents(res.incidents);
    setStorageError(res.error ?? null);
    setDemoSeeded(getDemoSeedFlag());
  }, []);

  useEffect(() => {
    void reload().then(() => setHydrated(true));
  }, [reload]);

  const upsertIncident = useCallback(async (record: IncidentRecord) => {
    const res = await incidentRepository.upsert(record);
    setIncidents(res.incidents);
    setStorageError(res.error ?? null);
    return res;
  }, []);

  const mergeDemoIncidents = useCallback(async (demoRecords: IncidentRecord[]) => {
    const current = (await incidentRepository.list()).incidents;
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
    const saved = await incidentRepository.saveAll(merged);
    setIncidents(merged);
    setStorageError(saved.error ?? null);
    setDemoSeedFlag(true);
    setDemoSeeded(true);
    return saved;
  }, []);

  const removeDemoIncidents = useCallback(async () => {
    const current = (await incidentRepository.list()).incidents;
    const filtered = current.filter((item) => !item.isDemo);
    const saved = await incidentRepository.saveAll(filtered);
    setIncidents(filtered);
    setStorageError(saved.error ?? null);
    setDemoSeedFlag(false);
    setDemoSeeded(false);
  }, []);

  const clearAll = useCallback(async () => {
    await incidentRepository.clear();
    setIncidents([]);
    setStorageError(null);
    setDemoSeeded(false);
  }, []);

  const analytics = computeIncidentAnalytics(incidents);
  const extendedAnalytics = computeExtendedInsights(incidents);

  return {
    incidents,
    hydrated,
    storageError,
    demoSeeded,
    analytics,
    extendedAnalytics,
    upsertIncident,
    mergeDemoIncidents,
    removeDemoIncidents,
    clearAll,
    reload,
  };
}
