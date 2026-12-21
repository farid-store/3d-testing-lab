"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { PortfolioSnapshot } from "./world/context";

const INTERVAL_MS = 30000;

/** Polling /api/portfolio: dijeda saat tab tersembunyi, tanpa request bertumpuk, data terakhir dipertahankan saat gagal. */
export function usePortfolio() {
  const [portfolio, setPortfolio] = useState<PortfolioSnapshot | null>(null);
  const [error, setError] = useState<string | null>("Menghubungkan ke Golden Break Capital…");
  const [loading, setLoading] = useState(true);
  const [fetchedAt, setFetchedAt] = useState<number | null>(null);
  const busy = useRef(false);
  const alive = useRef(true);

  const refresh = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    setLoading(true);
    try {
      const response = await fetch("/api/portfolio", { cache: "no-store" });
      const payload = await response.json() as { item?: PortfolioSnapshot | null; error?: string; fetchedAtMs?: number };
      if (!alive.current) return;
      if (!response.ok) throw new Error(payload.error || `HTTP ${response.status}`);
      if (payload.item) { setPortfolio(payload.item); setError(null); setFetchedAt(payload.fetchedAtMs ?? Date.now()); }
      else setError(payload.error || "Data akun belum tersedia.");
    } catch (e) {
      if (alive.current) setError(e instanceof Error ? e.message : "Koneksi portfolio gagal.");
    } finally {
      busy.current = false;
      if (alive.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    alive.current = true;
    void refresh();
    const timer = window.setInterval(() => { if (!document.hidden) void refresh(); }, INTERVAL_MS);
    const onVisible = () => { if (!document.hidden) void refresh(); };
    document.addEventListener("visibilitychange", onVisible);
    return () => { alive.current = false; window.clearInterval(timer); document.removeEventListener("visibilitychange", onVisible); };
  }, [refresh]);

  return { portfolio, error, loading, fetchedAt, refresh };
}
