export interface MgEvent { id: string; title: string; description?: string; status: "scheduled" | "active" | "ended" | string; startAt: string | null; endAt: string | null; link: string | null }
export interface MgPartner { id: string; name: string; kind: string; url: string; tagline: string; code: string; logo: string; instructions: string; grantLevel: string }
export interface MgBanner { enabled: boolean; imageUrl: string; targetUrl: string; imageAlt: string }
export interface MgChallenge {
  id: string; title: string; description: string; status: string; startAt: string | null; endAt: string | null;
  participantLimit: number; participantCount: number; rewardLabel: string; tasks: unknown[];
  progress?: { overallStatus: string; done: number } | null;
}
export interface MgPackage {
  id: string; name: string; description: string; cost: number; foil: string; startAt: string | null; endAt: string | null;
  pity: { rarity: string; every: number } | null; rates: Record<string, number>;
  items: { title: string; rarity: string; soldOut: boolean }[];
}
export interface MgReward { id: string; title: string; rarity: "common" | "rare" | "epic" | "legendary" }
export interface MgSession { id: string; packageName: string; cost: number; count: number; reward: MgReward; rewards: MgReward[]; status: string }
export interface MgNotification { id: string; title: string; body: string; category?: string; deepLink?: string | null; createdAt: string; read: boolean }
export interface MgSignal {
  id: string; ticket: string; symbol: string; dir: "BUY" | "SELL"; orderType: string; entry: number; currentPrice: number | null;
  sl: number; tp: number; rr: string | null; riskPct: number | null; profitUsd: number | null; volume: number; holdingSec: number; missingSlTp: boolean;
}
export interface MgSignals { accountLabel: string; connectionStatus: string; sessionNow: string; running: MgSignal[]; pending: MgSignal[]; recentAlerts: { id: string; title: string; body: string; symbol: string; at: string }[] }
export interface Checkin { claimedToday: boolean; streak: number; multiplier: number; nextReward: number; rewards: number[] }
export type LevelKey = "member" | "verified" | "vip";
export interface Member { uid: string; email: string | null; name: string | null; level: LevelKey; credits: number; isAdmin: boolean }
export type PanelId = "portfolio" | "events" | "partner" | "misi" | "gacha" | "signals" | "notif" | "akun";
export const LEVEL_RANK: Record<LevelKey, number> = { member: 1, verified: 2, vip: 3 };
export const LEVEL_LABEL: Record<LevelKey, string> = { member: "Member", verified: "Verified", vip: "VIP" };
