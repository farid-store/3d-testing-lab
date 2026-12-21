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
  [key: string]: unknown;
};

type Signal = {
  id: string; symbol: string; side: "BUY" | "SELL" | "UNKNOWN";
  lots: number | null; openPrice: number | null; closePrice: number | null;
  sl: number | null; tp: number | null; profit: number | null;
  status: "OPEN" | "CLOSED" | "PENDING" | "UNKNOWN";
  openedMs: number | null; closedMs: number | null;
  move: number | null; moveUnit: "pts" | "pips" | null; durationSec: number | null; returnPct: number | null;
};

// Nama field yang dicoba (urut) untuk riwayat signal pada payload sumber.
const SIGNAL_KEYS = ["signals", "recentSignals", "recentTrades", "trades", "history"];
const num = (v: unknown): number | null => {
  const n = typeof v === "string" && v.trim() ? Number(v) : v;
  return typeof n === "number" && Number.isFinite(n) ? n : null;
};
const finiteOrZero = (v: unknown): number => num(v) ?? 0;
const pick = (o: Record<string, unknown>, ...keys: string[]) => { for (const k of keys) if (o[k] !== undefined && o[k] !== null) return o[k]; return undefined; };
function toMs(v: unknown): number | null {
  if (typeof v === "number" && Number.isFinite(v) && v > 0) return v < 1e12 ? v * 1000 : v; // detik atau milidetik
  if (typeof v === "string" && v) { const n = Number(v); if (Number.isFinite(n) && n > 0) return toMs(n); const t = Date.parse(v); return Number.isNaN(t) ? null : t; }
  return null;
}
function sanitizeSignals(raw: SourceItem): Signal[] | null {
  const key = SIGNAL_KEYS.find((k) => Array.isArray(raw[k]) && (raw[k] as unknown[]).length > 0)
    ?? SIGNAL_KEYS.find((k) => Array.isArray(raw[k]));
  if (!key) return null;
  const rows = (raw[key] as unknown[]).slice(0, 60);
  return rows.flatMap((row, i): Signal[] => {
    if (!row || typeof row !== "object") return [];
    const o = row as Record<string, unknown>;
    const sideRaw = String(pick(o, "side", "type", "direction", "action") ?? "").toUpperCase();
    const side = sideRaw.includes("BUY") || sideRaw === "0" ? "BUY" : sideRaw.includes("SELL") || sideRaw === "1" ? "SELL" : "UNKNOWN";
    const closedMs = toMs(pick(o, "closedMs", "closeTimeSec", "closeTime", "closedAt", "timeClose"));
    const statusRaw = String(pick(o, "status", "state") ?? "").toUpperCase();
    const openedMs = toMs(pick(o, "openedMs", "openTime", "openedAt", "timeOpen", "time"));
    const status = statusRaw.includes("PEND") ? "PENDING" : statusRaw.includes("OPEN") ? "OPEN" : statusRaw.includes("CLOS") ? "CLOSED" : closedMs ? "CLOSED" : openedMs ? "OPEN" : "UNKNOWN";
    return [{
      id: String(pick(o, "id", "ticket", "positionId", "orderId") ?? `${key}-${i}`).slice(0, 40),
      symbol: String(pick(o, "symbol", "pair", "instrument") ?? "—").slice(0, 20),
      side, status, closedMs,
      lots: num(pick(o, "lots", "volume", "lot")),
      openPrice: num(pick(o, "openPrice", "entry", "priceOpen", "price")),
      closePrice: num(pick(o, "closePrice", "exit", "priceClose")),
      sl: num(pick(o, "sl", "stopLoss")), tp: num(pick(o, "tp", "takeProfit")),
      profit: num(pick(o, "netProfitUsd", "profit", "profitUsd", "pnl", "netProfit")),
      openedMs,
      move: num(pick(o, "moveValue", "move")),
      moveUnit: ((u) => (u === "pts" || u === "pips" ? u : null))(String(pick(o, "moveUnit") ?? "").toLowerCase()),
      durationSec: num(pick(o, "durationSec", "duration")),
      returnPct: num(pick(o, "returnPct")),
    }];
  });
}

function sanitizeExtras(raw: SourceItem) {
  const n = (k: string) => num(raw[k]);
  const stats = {
    winRatePct: n("winRatePct"), profitFactor: n("profitFactor"), totalTrades: n("totalTrades"),
    winsCount: n("winsCount"), lossesCount: n("lossesCount"), tradingDays: n("tradingDays"),
    netProfitUsd: n("netProfitUsd"), profitPct: n("profitPct"), profitTargetPct: n("profitTargetPct"),
    targetProgressPct: n("targetProgressPct"), totalVolume: n("totalVolume"), avgDurationSec: n("avgDurationSec"),
  };
  const hasStats = Object.values(stats).some((v) => v !== null);
  const topPairs = Array.isArray(raw.topPairs)
    ? (raw.topPairs as unknown[]).slice(0, 5).flatMap((r) => {
        if (!r || typeof r !== "object") return [];
        const o = r as Record<string, unknown>;
        return [{ symbol: String(o.symbol ?? "—").slice(0, 20), trades: num(o.trades) ?? 0, volume: num(o.volume) ?? 0, winRatePct: num(o.winRatePct) ?? 0, netProfitUsd: num(o.netProfitUsd) ?? 0 }];
      })
    : [];
  const mtf = Array.isArray(raw.mtfSummary)
    ? (raw.mtfSummary as unknown[]).slice(0, 8).flatMap((r) => {
        if (!r || typeof r !== "object") return [];
        const o = r as Record<string, unknown>;
        const tf = String(o.tf ?? "").slice(0, 6);
        return tf ? [{ tf, dir: num(o.dir) ?? 0, valid: o.valid !== false }] : [];
      })
    : [];
  return {
    stats: hasStats ? stats : null, topPairs, mtf,
    sessionNow: String(raw.sessionNow ?? "").slice(0, 40),
    leverage: String(raw.leverage ?? "").slice(0, 12),
  };
}

const NO_STORE = { "Cache-Control": "no-store" };

function resolveSource(): string {
  const raw = process.env.GBC_LIVE_PORTFOLIO_URL?.trim();
  if (!raw) return DEFAULT_SOURCE;
  try {
    const u = new URL(raw);
    return u.protocol === "https:" ? u.toString() : DEFAULT_SOURCE; // hanya https
  } catch { return DEFAULT_SOURCE; }
}

export async function GET() {
  const source = resolveSource();
  try {
    const response = await fetch(source, { cache: "no-store", signal: AbortSignal.timeout(9000) });
    if (!response.ok) return NextResponse.json({ item: null, error: `Sumber portfolio membalas HTTP ${response.status}` }, { status: 502, headers: NO_STORE });
    const payload = await response.json() as { item?: SourceItem | null };
    const raw = payload.item;
    if (!raw) return NextResponse.json({ item: null, error: "Belum ada akun MT5 yang terkirim." }, { headers: NO_STORE });
    return NextResponse.json({
      item: {
        label: String(raw.label || "Golden Break Account"),
        broker: String(raw.broker || "MT5"),
        currency: String(raw.currency || "USD"),
        connectionStatus: raw.connectionStatus === "LIVE" || raw.connectionStatus === "STALE" || raw.connectionStatus === "OFFLINE" ? raw.connectionStatus : "OFFLINE",
        lastUpdatedMs: typeof raw.lastUpdatedMs === "number" ? raw.lastUpdatedMs : null,
        ageSec: typeof raw.ageSec === "number" ? raw.ageSec : null,
        balance: finiteOrZero(raw.balance),
        equity: finiteOrZero(raw.equity),
        floatingProfitUsd: finiteOrZero(raw.floatingProfitUsd),
        openPositionsCount: Math.max(0, Math.floor(finiteOrZero(raw.openPositionsCount))),
        dailyLossPct: finiteOrZero(raw.dailyLossPct),
        dailyLossLimitPct: Math.max(0, finiteOrZero(raw.dailyLossLimitPct)),
        overallLossPct: finiteOrZero(raw.overallLossPct),
        overallLossLimitPct: Math.max(0, finiteOrZero(raw.overallLossLimitPct)),
        guardStatus: raw.guardStatus === "SAFE" || raw.guardStatus === "GUARD_ACTIVE" || raw.guardStatus === "LOCKOUT" || raw.guardStatus === "NEWS_BLACKOUT" ? raw.guardStatus : "GUARD_ACTIVE",
        eaEnabled: raw.eaEnabled === true,
        eaVersion: String(raw.eaVersion || ""),
        signals: sanitizeSignals(raw),
        ...sanitizeExtras(raw),
      },
      fetchedAtMs: Date.now(),
    }, { headers: NO_STORE });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Koneksi portfolio gagal.";
    return NextResponse.json({ item: null, error: message }, { status: 502, headers: NO_STORE });
  }
}
