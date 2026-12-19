// Data murni (tanpa three/react) untuk denah kantor Golden Break Capital.
// Dipakai bersama oleh renderer (Office.tsx), karakter (Characters.tsx) dan tes navigasi.

export type V2 = [number, number];
export type AgentId = "market" | "research" | "strategy" | "risk" | "education" | "lounge";
export type RoomId =
  | "trading" | "meeting" | "lounge" | "reception" | "corridor"
  | "media" | "games" | "pantry" | "restroom" | "server";
export type Act = "work" | "meet" | "relax" | "watch" | "play" | "eat" | "coffee" | "drink" | "wash";

export const AGENT_IDS: AgentId[] = ["market", "research", "strategy", "risk", "education", "lounge"];

export const AGENTS: Record<AgentId, {
  name: string; role: string; dept: string; shirt: string; pants: string; hair: string; skin: string; acc: "headset" | "glasses" | "tie" | "bun" | "badge" | "cap";
}> = {
  market:    { name: "Arif",  role: "Market Analyst",    dept: "Market Intelligence", shirt: "#4f9d9a", pants: "#3b4650", hair: "#2b2621", skin: "#e8bf9a", acc: "headset" },
  research:  { name: "Dina",  role: "Research Analyst",  dept: "Research",            shirt: "#d9a24f", pants: "#4a4f5c", hair: "#3a2a22", skin: "#f0c9a4", acc: "glasses" },
  strategy:  { name: "Bayu",  role: "Strategy Assistant", dept: "Strategy",           shirt: "#5f8fb8", pants: "#323a46", hair: "#1f1c1a", skin: "#d9a982", acc: "tie" },
  risk:      { name: "Sari",  role: "Risk Manager",      dept: "Risk Management",     shirt: "#cf7d5f", pants: "#3f3a3a", hair: "#241a16", skin: "#e5b58f", acc: "badge" },
  education: { name: "Nadia", role: "Trading Educator",  dept: "Education",           shirt: "#6fa37c", pants: "#46505a", hair: "#4a3326", skin: "#f1cba8", acc: "cap" },
  lounge:    { name: "Reza",  role: "Community Host",    dept: "Community",           shirt: "#8f7bb8", pants: "#39414c", hair: "#2a211d", skin: "#dcae88", acc: "bun" },
};

export const ROOMS: Record<RoomId, { label: string; rect: [number, number, number, number]; focus: V2; dist: number }> = {
  trading:   { label: "Trading Floor",     rect: [-12.3, -3.2, -9.3, 9.3], focus: [-7.8, 0],    dist: 21 },
  meeting:   { label: "Ruang Meeting",     rect: [-2, 1.9, -9.3, -5.6],    focus: [-0.05, -7.5], dist: 11 },
  lounge:    { label: "Lounge Komunitas",  rect: [-3.2, 1.9, -5.6, 2.6],   focus: [-0.6, -1.5], dist: 13 },
  reception: { label: "Resepsionis",       rect: [-3.2, 1.9, 2.6, 9.3],    focus: [-0.6, 6.2],  dist: 13 },
  corridor:  { label: "Koridor",           rect: [1.9, 4.0, -9.3, 9.3],    focus: [3, 0],       dist: 16 },
  games:     { label: "Ruang Game",        rect: [4, 12.3, -9.3, -4.9],    focus: [8.2, -7],    dist: 12 },
  media:     { label: "Ruang Media (TV)",  rect: [4, 12.3, -4.9, 0.3],     focus: [8.2, -2.3],  dist: 12 },
  pantry:    { label: "Pantry & Makan",    rect: [4, 12.3, 0.3, 5.7],      focus: [8.2, 3],     dist: 12 },
  restroom:  { label: "Toilet",            rect: [4, 8, 5.7, 9.3],         focus: [6, 7.5],     dist: 9 },
  server:    { label: "Ruang Server",      rect: [8, 12.3, 5.7, 9.3],      focus: [10.2, 7.5],  dist: 9 },
};

const ROOM_ORDER: RoomId[] = ["meeting", "restroom", "server", "games", "media", "pantry", "lounge", "reception", "trading", "corridor"];
export function roomAt(x: number, z: number): RoomId {
  for (const id of ROOM_ORDER) {
    const [x0, x1, z0, z1] = ROOMS[id].rect;
    if (x >= x0 && x <= x1 && z >= z0 && z <= z1) return id;
  }
  return "corridor";
}

/* ───────────── Meja kerja ───────────── */
export const ROW_Z = [-6.8, -3.4, 0, 3.4, 6.8] as const;
export const DESK_X = -8.2;
export const ROW_AGENT: AgentId[] = ["market", "research", "strategy", "risk", "education"];

/* ───────────── Dinding ───────────── */
export interface Opening { c: number; w: number; kind: "door" | "window" }
export interface WallDef {
  id: string; axis: "x" | "z"; c: number; s0: number; s1: number; h: number; t: number;
  style?: "plaster" | "glass" | "frosted"; open: Opening[];
}
const win = (c: number): Opening => ({ c, w: 1.9, kind: "window" });
const dr = (c: number, w = 1.1): Opening => ({ c, w, kind: "door" });

export const WALLS: WallDef[] = [
  { id: "back", axis: "x", c: -9.38, s0: -12.5, s1: 12.5, h: 3.2, t: 0.24, open: [win(-10.5), win(-7.8), win(-5.1), win(-0.05)] },
  { id: "left", axis: "z", c: -12.38, s0: -9.5, s1: 9.5, h: 3.2, t: 0.24, open: [-6.8, -3.4, 0, 3.4, 6.8].map(win) },
  { id: "front", axis: "x", c: 9.38, s0: -12.5, s1: 3.95, h: 2.6, t: 0.1, style: "glass", open: [dr(0.2, 1.3)] },
  { id: "spine", axis: "z", c: 4, s0: -9.5, s1: 9.5, h: 2.7, t: 0.16, open: [dr(-6.9), dr(-2.3), dr(3.0), dr(7.7)] },
  { id: "games_media", axis: "x", c: -4.9, s0: 4, s1: 12.4, h: 1.9, t: 0.14, open: [] },
  { id: "media_pantry", axis: "x", c: 0.3, s0: 4, s1: 12.4, h: 1.9, t: 0.14, open: [] },
  { id: "pantry_south", axis: "x", c: 5.7, s0: 4, s1: 12.4, h: 2.2, t: 0.14, open: [dr(10.0)] },
  { id: "rest_east", axis: "z", c: 8, s0: 5.7, s1: 9.4, h: 2.3, t: 0.12, style: "frosted", open: [] },
  { id: "rest_south", axis: "x", c: 9.38, s0: 4, s1: 8, h: 2.3, t: 0.1, style: "frosted", open: [] },
  { id: "meet_south", axis: "x", c: -5.6, s0: -2, s1: 1.9, h: 2.4, t: 0.08, style: "glass", open: [dr(0.2)] },
  { id: "meet_west", axis: "z", c: -2, s0: -9.3, s1: -5.6, h: 2.4, t: 0.08, style: "glass", open: [] },
  { id: "meet_east", axis: "z", c: 1.9, s0: -9.3, s1: -5.6, h: 2.3, t: 0.14, open: [] },
];

/* ───────────── Pintu ───────────── */
export interface DoorDef {
  id: string; label: string; node: string; center: V2; hinge: V2; w: number;
  closedYaw: number; openYaw: number; glass?: boolean;
}
const H = Math.PI / 2;
export const DOORS: DoorDef[] = [
  { id: "main",     label: "Pintu utama",        node: "door_main",     center: [0.2, 9.38],  hinge: [-0.4, 9.38], w: 1.3, closedYaw: 0, openYaw: 1.45, glass: true },
  { id: "meeting",  label: "Pintu ruang meeting", node: "door_meeting",  center: [0.2, -5.6],  hinge: [-0.3, -5.6], w: 1.1, closedYaw: 0, openYaw: 1.45, glass: true },
  { id: "games",    label: "Pintu ruang game",   node: "door_games",    center: [4, -6.9],    hinge: [4, -7.4],    w: 1.1, closedYaw: -H, openYaw: -0.15 },
  { id: "media",    label: "Pintu ruang media",  node: "door_media",    center: [4, -2.3],    hinge: [4, -2.8],    w: 1.1, closedYaw: -H, openYaw: -0.15 },
  { id: "pantry",   label: "Pintu pantry",       node: "door_pantry",   center: [4, 3.0],     hinge: [4, 2.5],     w: 1.1, closedYaw: -H, openYaw: -0.15 },
  { id: "restroom", label: "Pintu toilet",       node: "door_restroom", center: [4, 7.7],     hinge: [4, 7.2],     w: 1.1, closedYaw: -H, openYaw: -0.15 },
  { id: "server",   label: "Pintu ruang server", node: "door_server",   center: [10, 5.7],     hinge: [9.45, 5.7],  w: 1.1, closedYaw: 0, openYaw: -1.45 },
];
export const DOOR_BY_NODE: Record<string, DoorDef> = Object.fromEntries(DOORS.map((d) => [d.node, d]));

/* ───────────── Graf navigasi ───────────── */
export const NODES: Record<string, V2> = {
  // tulang punggung trading floor (x = -4.8)
  S0: [-4.8, -8.5], S1: [-4.8, -5.1], S2: [-4.8, -1.7], S3: [-4.8, 1.7], S4: [-4.8, 5.1], S5: [-4.8, 8.5],
  // koridor silang
  MF: [0.2, -5.1], E1: [3.1, -5.1], LC: [-0.6, 1.7], E3: [3.1, 1.7],
  // koridor timur (x = 3.1)
  E0: [3.1, -6.9], E2: [3.1, -2.3], E4: [3.1, 3.0], E6: [3.1, 7.7],
  // lounge
  L0: [-1.8, 0.7], LB: [-1.8, -1.3], LB2: [-1.8, -2.3], LA: [-0.6, -2.8], AC1: [0.6, -2.8], AC2: [0.6, -1.8],
  // meeting
  MI: [0.2, -6.2],
  MW0: [-1.6, -6.2], MW1: [-1.6, -7.15], MW2: [-1.6, -7.8], MW3: [-1.6, -8.45],
  ME0: [1.5, -6.2], ME1: [1.5, -7.15], ME2: [1.5, -7.8], ME3: [1.5, -8.45],
  // games
  GI: [5.2, -6.9], GJ: [6.2, -7.1], GK: [7.4, -7.1], GL: [8.6, -7.1],
  // media
  MI2: [5.0, -2.3], MJ: [6.3, -1.95], MS1: [7.9, -1.95], MS2: [9.3, -1.95],
  // pantry
  DI: [5.0, 3.0], DA: [6.2, 1.7], DB: [6.2, 5.3], DA1: [7.6, 1.7], DA2: [9.2, 1.7], DA3: [11.2, 1.7], DB1: [7.6, 5.3], DB2: [9.2, 5.3],
  // restroom
  RI: [5.0, 7.7], SV0: [10.1, 7.1], SV1: [10.1, 8.45],
};
for (const d of DOORS) NODES[d.node] = d.center;

export const EDGES: [string, string][] = [
  ["S0", "S1"], ["S1", "S2"], ["S2", "S3"], ["S3", "S4"], ["S4", "S5"],
  ["S1", "MF"], ["MF", "E1"], ["S3", "LC"], ["LC", "E3"],
  ["E0", "E1"], ["E1", "E2"], ["E2", "E3"], ["E3", "E4"], ["E4", "E6"],
  ["LC", "L0"], ["L0", "LB"], ["LB", "LB2"], ["LB2", "LA"], ["LA", "AC1"], ["AC1", "AC2"],
  ["MF", "door_meeting"], ["door_meeting", "MI"], ["MI", "MW0"], ["MI", "ME0"],
  ["MW0", "MW1"], ["MW1", "MW2"], ["MW2", "MW3"], ["ME0", "ME1"], ["ME1", "ME2"], ["ME2", "ME3"],
  ["E0", "door_games"], ["door_games", "GI"], ["GI", "GJ"], ["GJ", "GK"], ["GK", "GL"],
  ["E2", "door_media"], ["door_media", "MI2"], ["MI2", "MJ"], ["MJ", "MS1"], ["MS1", "MS2"],
  ["E4", "door_pantry"], ["door_pantry", "DI"], ["DI", "DA"], ["DI", "DB"], ["DA", "DA1"], ["DA1", "DA2"], ["DA2", "DA3"], ["DB", "DB1"], ["DB1", "DB2"],
  ["E6", "door_restroom"], ["door_restroom", "RI"],
  ["DB2", "door_server"], ["door_server", "SV0"], ["SV0", "SV1"],
];

/* ───────────── Spot aktivitas ───────────── */
export interface Spot {
  id: string; link: string; pos: V2; yaw: number; pose: "sit" | "stand"; act: Act; room: RoomId; home?: AgentId;
}
const spot = (id: string, link: string, pos: V2, yaw: number, pose: "sit" | "stand", act: Act, room: RoomId, home?: AgentId): Spot =>
  ({ id, link, pos, yaw, pose, act, room, home });

export const SPOTS: Spot[] = [
  ...ROW_AGENT.map((a, r) => spot(`desk_${a}`, `AP${r}`, [DESK_X, ROW_Z[r] - 1.05], 0, "sit", "work", "trading", a)),
  spot("ms_w1", "MW1", [-0.95, -7.15], H, "sit", "meet", "meeting"),
  spot("ms_w2", "MW2", [-0.95, -7.8], H, "sit", "meet", "meeting"),
  spot("ms_w3", "MW3", [-0.95, -8.45], H, "sit", "meet", "meeting"),
  spot("ms_e1", "ME1", [0.75, -7.15], -H, "sit", "meet", "meeting"),
  spot("ms_e2", "ME2", [0.75, -7.8], -H, "sit", "meet", "meeting"),
  spot("ms_e3", "ME3", [0.75, -8.45], -H, "sit", "meet", "meeting"),
  spot("sofaB1", "LB", [-2.55, -1.3], H, "sit", "relax", "lounge", "lounge"),
  spot("sofaB2", "LB2", [-2.55, -2.3], H, "sit", "relax", "lounge"),
  spot("sofaA1", "LA", [-1.1, -3.35], 0, "sit", "relax", "lounge"),
  spot("sofaA2", "LA", [-0.1, -3.35], 0, "sit", "relax", "lounge"),
  spot("armchair", "AC2", [1.3, -1.8], -H, "sit", "relax", "lounge"),
  spot("tv1", "MS1", [7.9, -1.1], Math.PI, "sit", "watch", "media"),
  spot("tv2", "MS2", [9.3, -1.1], Math.PI, "sit", "watch", "media"),
  spot("arc1", "GJ", [6.2, -8.0], Math.PI, "stand", "play", "games"),
  spot("arc2", "GK", [7.4, -8.0], Math.PI, "stand", "play", "games"),
  spot("arc3", "GL", [8.6, -8.0], Math.PI, "stand", "play", "games"),
  spot("dine_n1", "DA1", [7.6, 2.5], 0, "sit", "eat", "pantry"),
  spot("dine_n2", "DA2", [9.2, 2.5], 0, "sit", "eat", "pantry"),
  spot("dine_s1", "DB1", [7.6, 4.7], Math.PI, "sit", "eat", "pantry"),
  spot("dine_s2", "DB2", [9.2, 4.7], Math.PI, "sit", "eat", "pantry"),
  spot("coffee", "DA1", [7.5, 1.3], Math.PI, "stand", "coffee", "pantry"),
  spot("fridge", "DA3", [11.2, 1.4], Math.PI, "stand", "drink", "pantry"),
  spot("sink", "RI", [6.8, 6.65], Math.PI, "stand", "wash", "restroom"),
];
// simpul bantu kursi meja kerja
ROW_Z.forEach((z, r) => { NODES[`AP${r}`] = [DESK_X, z - 1.7]; EDGES.push([`AP${r}`, `S${r}`]); });
for (const s of SPOTS) { NODES[s.id] = s.pos; EDGES.push([s.id, s.link]); }

export const SPOT_BY_ID: Record<string, Spot> = Object.fromEntries(SPOTS.map((s) => [s.id, s]));
export const HOME_SPOT: Record<AgentId, string> = {
  market: "desk_market", research: "desk_research", strategy: "desk_strategy", risk: "desk_risk", education: "desk_education", lounge: "sofaB1",
};

export const ACT_LABEL: Record<Act, string> = {
  work: "Bekerja di meja", meet: "Rapat strategi", relax: "Bersantai di lounge", watch: "Menonton TV", play: "Bermain arcade",
  eat: "Makan & ngobrol", coffee: "Membuat kopi", drink: "Ambil minuman dingin", wash: "Ke toilet",
};

/* ───────────── Pathfinding (Dijkstra) ───────────── */
const adj = new Map<string, { to: string; w: number }[]>();
for (const [a, b] of EDGES) {
  const pa = NODES[a], pb = NODES[b];
  if (!pa || !pb) throw new Error(`Edge tidak valid: ${a}-${b}`);
  const w = Math.hypot(pa[0] - pb[0], pa[1] - pb[1]);
  if (!adj.has(a)) adj.set(a, []);
  if (!adj.has(b)) adj.set(b, []);
  adj.get(a)!.push({ to: b, w });
  adj.get(b)!.push({ to: a, w });
}

export function findPath(from: string, to: string): string[] | null {
  if (from === to) return [from];
  const dist = new Map<string, number>([[from, 0]]);
  const prev = new Map<string, string>();
  const open = new Set<string>([from]);
  while (open.size) {
    let cur = "";
    let best = Infinity;
    for (const n of open) { const d = dist.get(n)!; if (d < best) { best = d; cur = n; } }
    open.delete(cur);
    if (cur === to) {
      const path = [cur];
      while (prev.has(path[0])) path.unshift(prev.get(path[0])!);
      return path;
    }
    for (const e of adj.get(cur) ?? []) {
      const nd = best + e.w;
      if (nd < (dist.get(e.to) ?? Infinity)) { dist.set(e.to, nd); prev.set(e.to, cur); open.add(e.to); }
    }
  }
  return null;
}

/* ───────────── Penghalang (footprint furnitur) — untuk tes navigasi ───────────── */
export const OBSTACLES: { id: string; rect: [number, number, number, number] }[] = [
  ...ROW_Z.map((z, r) => ({ id: `bench${r}`, rect: [DESK_X - 1.3, DESK_X + 1.3, z - 0.65, z + 0.65] as [number, number, number, number] })),
  { id: "sofaB", rect: [-3.1, -2.3, -2.7, -0.9] },
  { id: "sofaA", rect: [-1.7, 0.5, -4.0, -3.2] },
  { id: "coffeeTable", rect: [-1.25, 0.05, -2.15, -1.45] },
  { id: "armchair", rect: [0.9, 1.7, -2.2, -1.4] },
  { id: "meetTable", rect: [-0.6, 0.4, -8.9, -6.7] },
  { id: "mediaSofa", rect: [7.4, 9.8, -1.4, -0.6] },
  { id: "mediaTable", rect: [7.9, 9.3, -3.25, -2.55] },
  { id: "arc1", rect: [5.85, 6.55, -9.225, -8.575] },
  { id: "arc2", rect: [7.05, 7.75, -9.225, -8.575] },
  { id: "arc3", rect: [8.25, 8.95, -9.225, -8.575] },
  { id: "hockey", rect: [9.7, 11.7, -7.7, -6.5] },
  { id: "counter", rect: [5.4, 10.4, 0.37, 0.99] },
  { id: "fridge", rect: [10.8, 11.6, 0.37, 1.07] },
  { id: "diningTable", rect: [7.1, 9.7, 3.0, 4.2] },
  { id: "sinkCounter", rect: [6.0, 7.6, 5.77, 6.35] },
  { id: "toilet", rect: [7.2, 7.9, 8.1, 8.7] },
  { id: "reception", rect: [-1.4, 1.4, 6.3, 6.9] },
];
