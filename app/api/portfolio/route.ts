import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const DEFAULT_SOURCE = "https://golden-break-capital.vercel.app/api/admin/live-portofolio";

type SourceItem = {
  label?: string; broker?: string; currency?: string;
  connectionStatus?: "LIVE" | "STALE" | "OFFLINE";
  lastUpdatedMs?: number | null; ageSec?: number | null;
  balance?: number; equity?: number; floatingProfitUsd?: number;
  openPositionsCount?: number; dailyLossPct?: number; dailyLossLimitPct?: number;
  overallLossPct?: number; overallLossLimitPct?: number;
  guardStatus?: "SAFE" | "GUARD_ACTIVE" | "LOCKOUT" | "NEWS_BLACKOUT";
  eaEnabled?: boolean; eaVersion?: string;
};

export async function GET() {
  const source = process.env.GBC_LIVE_PORTFOLIO_URL || DEFAULT_SOURCE;
  try {
    const response = await fetch(source, { cache: "no-store", signal: AbortSignal.timeout(9000) });
    if (!response.ok) return NextResponse.json({ item: null, error: `Sumber portfolio membalas HTTP ${response.status}` }, { status: 502 });
    const payload = await response.json() as { item?: SourceItem | null };
    const raw = payload.item;
    if (!raw) return NextResponse.json({ item: null, error: "Belum ada akun MT5 yang terkirim." });
    return NextResponse.json({
      item: {
        label: String(raw.label || "Golden Break Account"),
        broker: String(raw.broker || "MT5"),
        currency: String(raw.currency || "USD"),
        connectionStatus: raw.connectionStatus || "OFFLINE",
        lastUpdatedMs: typeof raw.lastUpdatedMs === "number" ? raw.lastUpdatedMs : null,
        ageSec: typeof raw.ageSec === "number" ? raw.ageSec : null,
        balance: Number(raw.balance || 0),
        equity: Number(raw.equity || 0),
        floatingProfitUsd: Number(raw.floatingProfitUsd || 0),
        openPositionsCount: Number(raw.openPositionsCount || 0),
        dailyLossPct: Number(raw.dailyLossPct || 0),
        dailyLossLimitPct: Number(raw.dailyLossLimitPct || 0),
        overallLossPct: Number(raw.overallLossPct || 0),
        overallLossLimitPct: Number(raw.overallLossLimitPct || 0),
        guardStatus: raw.guardStatus || "SAFE",
        eaEnabled: raw.eaEnabled === true,
        eaVersion: String(raw.eaVersion || ""),
      },
      fetchedAtMs: Date.now(),
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Koneksi portfolio gagal.";
    return NextResponse.json({ item: null, error: message }, { status: 502 });
  }
}
