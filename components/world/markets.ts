// Konfigurasi pasar & layar. Ubah simbol di sini bila feed tertentu tidak tersedia di widget gratis TradingView.
import { DESK_X, ROW_Z } from "./layout";

export interface Pair { id: string; label: string; symbol: string }

/** Urutan = urutan monitor (baris 1 sisi a, baris 1 sisi b, baris 2 sisi a, ...). */
export const PAIRS: Pair[] = [
  // Pair dipasangkan berurutan per dua monitor fisik, sesuai layout trading floor Claude.
  { id: "xau", label: "XAU/USD", symbol: "OANDA:XAUUSD" },
  { id: "eur", label: "EUR/USD", symbol: "OANDA:EURUSD" },
  { id: "gbp", label: "GBP/USD", symbol: "OANDA:GBPUSD" },
  { id: "jpy", label: "USD/JPY", symbol: "OANDA:USDJPY" },
  { id: "aud", label: "AUD/USD", symbol: "OANDA:AUDUSD" },
  { id: "cad", label: "USD/CAD", symbol: "OANDA:USDCAD" },
  { id: "btc", label: "BTC/USD", symbol: "BINANCE:BTCUSDT" },
  { id: "eth", label: "ETH/USDT", symbol: "BINANCE:ETHUSDT" },
  { id: "xag", label: "XAG/USD", symbol: "OANDA:XAGUSD" },
  { id: "dxy", label: "DXY", symbol: "TVC:DXY" },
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