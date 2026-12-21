"use client";

import { createContext, useContext } from "react";
import { Vector3 } from "three";
import { DOORS } from "./layout";
import type { AgentId, RoomId } from "./layout";
import type { Screens } from "./screens";
import type { Member, MgChallenge, MgEvent, MgPackage, MgPartner, PanelId } from "../hub/types";

export type Sel =
  | { kind: "object"; id: string }
  | { kind: "room"; id: RoomId }
  | { kind: "agent"; id: AgentId }
  | null;

/** Satu entri riwayat signal / trade. Semua field angka bisa null bila sumber data tidak mengirimnya. */
export interface SignalEntry {
  id: string; symbol: string; side: "BUY" | "SELL" | "UNKNOWN";
  lots: number | null; openPrice: number | null; closePrice: number | null;
  sl: number | null; tp: number | null; profit: number | null;
  status: "OPEN" | "CLOSED" | "PENDING" | "UNKNOWN";
  openedMs: number | null; closedMs: number | null;
  /** Pergerakan harga (pips / points) dan durasi trade, bila sumber mengirimnya. */
  move: number | null; moveUnit: "pts" | "pips" | null; durationSec: number | null; returnPct: number | null;
}

export interface PortfolioStats {
  winRatePct: number | null; profitFactor: number | null; totalTrades: number | null;
  winsCount: number | null; lossesCount: number | null; tradingDays: number | null;
  netProfitUsd: number | null; profitPct: number | null; profitTargetPct: number | null;
  targetProgressPct: number | null; totalVolume: number | null; avgDurationSec: number | null;
}
export interface TopPair { symbol: string; trades: number; volume: number; winRatePct: number; netProfitUsd: number }
export interface MtfTrend { tf: string; dir: number; valid: boolean }

export interface PortfolioSnapshot {
  label: string; broker: string; currency: string;
  connectionStatus: "LIVE" | "STALE" | "OFFLINE";
  lastUpdatedMs: number | null; ageSec: number | null;
  balance: number; equity: number; floatingProfitUsd: number;
  openPositionsCount: number; dailyLossPct: number; dailyLossLimitPct: number;
  overallLossPct: number; overallLossLimitPct: number;
  guardStatus: "SAFE" | "GUARD_ACTIVE" | "LOCKOUT" | "NEWS_BLACKOUT";
  eaEnabled: boolean; eaVersion: string;
  /** null / undefined = sumber data tidak mengirim riwayat signal (bukan berarti kosong). */
  signals?: SignalEntry[] | null;
  stats?: PortfolioStats | null;
  topPairs?: TopPair[];
  mtf?: MtfTrend[];
  sessionNow?: string;
  leverage?: string;
}

export interface UIState {
  tv: { on: boolean; mode: number; muted: boolean; video: { id: string; title: string; thumb: string; source?: "youtube" | "bilibili" | "hls"; url?: string } | null };
  disp: { on: boolean; mode: number };
  coffee: boolean;
  fridge: boolean;
  arcade: Record<string, boolean>;
  /** kunci "row_sisi"; undefined = menyala */
  mon: Record<string, boolean>;
  /** pair & timeframe per monitor (kunci sama dengan `mon`); kosong = default dari PAIRS */
  monCfg: Record<string, { symbol: string; interval: string }>;
  hockey: boolean;
  lights: Record<RoomId, boolean>;
  night: boolean;
  paused: boolean;
}

export const initialUI: UIState = {
  tv: { on: true, mode: 0, muted: false, video: null },
  disp: { on: true, mode: 0 },
  coffee: false,
  fridge: false,
  arcade: { arc1: true, arc2: false, arc3: false },
  mon: {},
  monCfg: {},
  hockey: false,
  lights: {
    trading: true, meeting: true, lounge: true, reception: true, corridor: true,
    media: true, games: true, pantry: true, restroom: true, server: true,
  },
  night: false,
  paused: false,
};

/* State mutable per-frame (tidak memicu re-render React). */
export interface DoorState { open: number; manual: boolean; requests: number; hold: number; holder: AgentId | null }
export interface CharState { pos: Vector3; yaw: number; room: RoomId; label: string; moving: boolean }
export interface Sim {
  doors: Record<string, DoorState>;
  chars: Partial<Record<AgentId, CharState>>;
  occ: Map<string, AgentId>;
  paused: boolean;
  seed: number;
  screens: Screens | null;
}
export function createSim(seed = 1337): Sim {
  const doors: Record<string, DoorState> = {};
  for (const d of DOORS) doors[d.id] = { open: 0, manual: false, requests: 0, hold: 0, holder: null };
  return { doors, chars: {}, occ: new Map(), paused: false, seed, screens: null };
}

/** Ringkasan data Mystery Gacha untuk objek 3D (papan event, misi, partner, level). */
export interface HubLite { events: MgEvent[]; partners: MgPartner[]; challenges: MgChallenge[]; packages: MgPackage[]; member: Member | null }

export interface WorldApi {
  ui: UIState;
  setUI: (f: (u: UIState) => UIState) => void;
  sim: Sim;
  sel: Sel;
  setSel: (s: Sel) => void;
  hover: (text: string | null) => void;
  selectAgent: (id: AgentId) => void;
  pickRoom: (id: RoomId) => void;
  /** terbang ke layar (tv / ticker / mon_*) dan aktifkan mode interaksi langsung */
  focusScreen: (id: string) => void;
  portfolio: PortfolioSnapshot | null;
  portfolioError: string | null;
  hub: HubLite;
  /** buka panel 2D (portfolio / events / partner / misi / gacha / signals / notif / akun) dari objek 3D */
  openPanel: (id: PanelId) => void;
}

export const WorldCtx = createContext<WorldApi | null>(null);
export function useWorld(): WorldApi {
  const v = useContext(WorldCtx);
  if (!v) throw new Error("useWorld harus dipakai di dalam <WorldCtx.Provider>");
  return v;
}