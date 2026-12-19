// Konfigurasi pasar & layar. Ubah simbol di sini bila feed tertentu tidak tersedia di widget gratis TradingView.
import { DESK_X, ROW_Z } from "./layout";

export interface Pair { id: string; label: string; symbol: string }

/** Urutan = urutan monitor (baris 1 sisi a, baris 1 sisi b, baris 2 sisi a, ...). */
export const PAIRS: Pair[] = [
  { id: "xau", label: "XAU/USD", symbol: "OANDA:XAUUSD" },
  { id: "xag", label: "XAG/USD", symbol: "OANDA:XAGUSD" },
  { id: "us100", label: "US100 (Nasdaq)", symbol: "OANDA:NAS100USD" },
  { id: "spx", label: "S&P 500", symbol: "OANDA:SPX500USD" },
  { id: "btc", label: "BTC/USD", symbol: "BITSTAMP:BTCUSD" },
  { id: "eth", label: "ETH/USD", symbol: "BITSTAMP:ETHUSD" },
  { id: "dxy", label: "DXY", symbol: "TVC:DXY" },
  { id: "jpy", label: "USD/JPY", symbol: "OANDA:USDJPY" },
  { id: "idr", label: "USD/IDR", symbol: "FX_IDC:USDIDR" },
  { id: "gbp", label: "GBP/USD", symbol: "OANDA:GBPUSD" },
];

export const INTERVALS: [string, string][] = [["1", "1m"], ["5", "5m"], ["15", "15m"], ["60", "1h"], ["240", "4h"], ["D", "1D"]];
export const DEFAULT_INTERVAL = "5";

export const TICKER_SYMBOLS = PAIRS.map((p) => ({ proName: p.symbol, title: p.label }));

export function defaultCfg(monId: string) {
  const [r, s] = monId.split("_");
  // Urutan fisik dihitung dari pintu utama (+Z): baris terdekat dahulu,
  // lalu monitor yang menghadap pintu (b), kemudian sisi sebaliknya (a).
  const rowFromEntrance = ROW_Z.length - 1 - Number(r);
  const sideFromEntrance = s === "b" ? 0 : 1;
  const pairIndex = rowFromEntrance * 2 + sideFromEntrance;
  const p = PAIRS[pairIndex % PAIRS.length];
  return { symbol: p.symbol, interval: DEFAULT_INTERVAL };
}
export function pairLabel(symbol: string) {
  return PAIRS.find((p) => p.symbol === symbol)?.label ?? symbol;
}

/* ───────────── Titik kamera saat "fokus layar" ───────────── */
export interface ScreenView { target: [number, number, number]; cam: [number, number, number] }
export function screenView(id: string): ScreenView | null {
  if (id === "tv") return { target: [8.6, 1.35, -4.77], cam: [8.6, 1.75, -1.9] };
  if (id === "ticker") return { target: [-7.6, 2.76, -9.235], cam: [-7.6, 3.1, -2.4] };
  if (id.startsWith("mon_")) {
    const [r, s] = id.slice(4).split("_");
    const row = Number(r);
    if (!Number.isFinite(row) || row < 0 || row > 4) return null;
    const side = s === "a" ? -1 : 1;
    const z = ROW_Z[row];
    return { target: [DESK_X, 1.13, z + side * 0.3], cam: [DESK_X, 1.8, z + side * 1.3] };
  }
  return null;
}