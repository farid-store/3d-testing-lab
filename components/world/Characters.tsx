"use client";

import { useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import type { ThreeEvent } from "@react-three/fiber";
import { CanvasTexture, SRGBColorSpace, Vector3 } from "three";
import type { Group } from "three";
import { useWorld } from "./context";
import type { Sim } from "./context";
import { ACT_LABEL, AGENTS, AGENT_IDS, DOOR_BY_NODE, HOME_SPOT, NODES, ROOMS, SPOTS, SPOT_BY_ID, findPath, roomAt } from "./layout";
import type { Act, AgentId, Spot } from "./layout";
import { solid } from "./materials";

/* ───────────── Otak: jadwal acak berbobot (seeded, bisa direproduksi) ───────────── */
function mulberry(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const BASE: Record<Act, number> = { work: 0, meet: 2.2, relax: 2, watch: 0.8, play: 0.7, eat: 1.2, coffee: 1, drink: 0.5, wash: 0.5 };
const PERSONA: Record<AgentId, Partial<Record<Act, number>>> = {
  market: { play: 1.6, coffee: 1.3 }, research: { relax: 1.3, watch: 1.4 }, strategy: { meet: 1.6 },
  risk: { coffee: 1.7, wash: 0.8 }, education: { meet: 1.6, eat: 1.2 }, lounge: { relax: 1.4, eat: 1.3, play: 1.2 },
};
const DWELL: Record<Act, [number, number]> = {
  work: [22, 55], meet: [18, 40], relax: [12, 30], watch: [15, 35], play: [10, 22], eat: [14, 28], coffee: [5, 9], drink: [4, 7], wash: [5, 9],
};
const ACTS = Object.keys(BASE) as Act[];

interface Brain {
  x: number; z: number; yaw: number; yawT: number;
  sit: number; sitT: number; walk: number; phase: number; hands: number; talk: number; talkOn: boolean; talkTimer: number;
  mode: "dwell" | "rise" | "walk"; timer: number; spot: Spot; next: Spot | null; path: string[]; pi: number;
  held: string | null; waitDoor: number; stuck: number; ghost: number; speed: number; roomT: number;
  rnd: () => number;
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const angDiff = (a: number, b: number) => { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; };
const dur = (b: Brain, act: Act) => lerp(DWELL[act][0], DWELL[act][1], b.rnd());

function pickSpot(id: AgentId, b: Brain, sim: Sim): Spot | null {
  const home = SPOT_BY_ID[HOME_SPOT[id]];
  const free = (s: Spot) => s.id !== b.spot.id && !sim.occ.has(s.id);
  const groups: { w: number; spots: Spot[] }[] = [];
  if (free(home)) groups.push({ w: id === "lounge" ? 4 : 6, spots: [home] });
  for (const act of ACTS) {
    if (act === "work") continue;
    const spots = SPOTS.filter((s) => s.act === act && s.id !== home.id && free(s));
    if (spots.length) groups.push({ w: BASE[act] * (PERSONA[id][act] ?? 1), spots });
  }
  const total = groups.reduce((a, g) => a + g.w, 0);
  if (!total) return null;
  let r = b.rnd() * total;
  for (const g of groups) { r -= g.w; if (r <= 0) return g.spots[Math.floor(b.rnd() * g.spots.length)]; }
  const g = groups[groups.length - 1];
  return g.spots[0];
}

function planNext(id: AgentId, b: Brain, sim: Sim) {
  const s = pickSpot(id, b, sim);
  if (!s) { b.timer = 4; return; }
  const path = findPath(b.spot.id, s.id);
  if (!path || path.length < 2) { b.timer = 4; return; }
  sim.occ.set(s.id, id);
  b.next = s; b.path = path; b.pi = 1; b.sitT = 0;
  if (b.spot.pose === "sit") b.mode = "rise";
  else { b.mode = "walk"; sim.occ.delete(b.spot.id); }
}

function releaseDoor(id: AgentId, b: Brain, sim: Sim) {
  if (!b.held) return;
  const ds = sim.doors[b.held];
  ds.requests = Math.max(0, ds.requests - 1);
  ds.hold = 1.1;
  if (ds.holder === id) ds.holder = null;
  b.held = null;
}

/** Melangkah satu frame sepanjang jalur. Mengembalikan true jika benar-benar bergerak. */
function stepWalk(id: AgentId, b: Brain, sim: Sim, dt: number): boolean {
  const nid = b.path[b.pi];
  const [tx, tz] = NODES[nid];
  const dx = tx - b.x, dz = tz - b.z;
  const dist = Math.hypot(dx, dz);
  b.yawT = Math.atan2(dx, dz);

  // gerbang pintu: minta buka, tunggu giliran & sampai terbuka penuh
  const door = DOOR_BY_NODE[nid];
  if (door && b.held !== door.id) {
    if (dist < 1.9) {
      const ds = sim.doors[door.id];
      if (ds.holder && ds.holder !== id && b.waitDoor < 8) { b.waitDoor += dt; return false; }
      ds.holder = id; ds.requests++; b.held = door.id; b.waitDoor = 0;
    }
  }
  if (door && b.held === door.id && sim.doors[door.id].open < 0.85 && dist < 1.25) return false;

  // belok dulu sebelum jalan (tidak meluncur menyamping)
  const align = Math.max(0, 1 - Math.abs(angDiff(b.yaw, b.yawT)) / 1.1);
  // jaga jarak dengan karakter lain di depan
  let slow = 1;
  if (b.ghost > 0) b.ghost -= dt;
  else {
    for (const [oid, o] of Object.entries(sim.chars)) {
      if (oid === id || !o) continue;
      const ox = o.pos.x - b.x, oz = o.pos.z - b.z, od = Math.hypot(ox, oz);
      if (od < 0.7 && dist > 0.01 && (ox * dx + oz * dz) / (od * dist + 1e-6) > 0.5) slow = Math.min(slow, Math.max(0, (od - 0.38) / 0.32));
    }
  }
  if (slow < 0.05) { b.stuck += dt; if (b.stuck > 2.2) { b.ghost = 2; b.stuck = 0; } } else b.stuck = 0;

  const step = b.speed * slow * align * dt;
  if (dist <= Math.max(step, 0.03)) {
    b.x = tx; b.z = tz;
    if (b.held && !door) releaseDoor(id, b, sim); // sudah lewat pintu → lepas
    b.pi++;
    if (b.pi >= b.path.length) {
      b.spot = b.next!; b.next = null; b.mode = "dwell";
      b.timer = dur(b, b.spot.act); b.yawT = b.spot.yaw; b.sitT = b.spot.pose === "sit" ? 1 : 0;
    }
    return step > 0.001;
  }
  b.x += (dx / dist) * step; b.z += (dz / dist) * step;
  return step > 0.001;
}

/* ───────────── Model ───────────── */
function labelMaterial(name: string, role: string, color: string) {
  const c = document.createElement("canvas");
  c.width = 512; c.height = 128;
  const g = c.getContext("2d")!;
  g.fillStyle = "rgba(31,42,46,.88)";
  g.beginPath(); g.roundRect(4, 14, 504, 100, 20); g.fill();
  g.fillStyle = color; g.fillRect(4, 34, 10, 60);
  g.fillStyle = "#f3efe4"; g.font = "700 44px system-ui, sans-serif"; g.textBaseline = "middle"; g.fillText(name, 34, 50);
  g.fillStyle = "#c9d3d4"; g.font = "500 28px system-ui, sans-serif"; g.fillText(role, 34, 90);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}

function Character({ id }: { id: AgentId }) {
  const api = useWorld();
  const { sim } = api;
  const gl = useThree((s) => s.gl);
  const A = AGENTS[id];
  const R = useRef<Record<string, Group | null>>({});
  const root = useRef<Group>(null);
  const ref = (k: string) => (el: Group | null) => { R.current[k] = el; };
  const tex = useMemo(() => labelMaterial(A.name, A.role, A.shirt), [A]);

  const brain = useRef<Brain | null>(null);
  if (!brain.current) {
    const idx = AGENT_IDS.indexOf(id);
    const rnd = mulberry(sim.seed * 31 + idx * 977);
    const spot = SPOT_BY_ID[HOME_SPOT[id]];
    sim.occ.set(spot.id, id);
    brain.current = {
      x: spot.pos[0], z: spot.pos[1], yaw: spot.yaw, yawT: spot.yaw, sit: spot.pose === "sit" ? 1 : 0, sitT: spot.pose === "sit" ? 1 : 0,
      walk: 0, phase: rnd() * 6, hands: 0, talk: 0, talkOn: false, talkTimer: 2, mode: "dwell", timer: 1 + rnd() * 13, spot, next: null, path: [],
      pi: 0, held: null, waitDoor: 0, stuck: 0, ghost: 0, speed: 1.0 + rnd() * 0.25, roomT: 0, rnd,
    };
    sim.chars[id] = { pos: new Vector3(spot.pos[0], 0, spot.pos[1]), yaw: spot.yaw, room: spot.room, label: ACT_LABEL[spot.act], moving: false };
  }

  useFrame((state, dtRaw) => {
    const b = brain.current!;
    const me = sim.chars[id]!;
    const dt = Math.min(dtRaw, 0.05);
    const t = state.clock.elapsedTime;
    let moving = false;

    if (!sim.paused) {
      if (b.mode === "dwell") {
        b.timer -= dt;
        b.yawT = b.spot.yaw;
        if (b.timer <= 0) planNext(id, b, sim);
      } else if (b.mode === "rise") {
        b.sitT = 0;
        if (b.sit < 0.12) { b.mode = "walk"; sim.occ.delete(b.spot.id); }
      } else moving = stepWalk(id, b, sim, dt);
    }

    // transisi halus
    b.sit = lerp(b.sit, b.sitT, Math.min(1, dt * 4));
    b.walk = lerp(b.walk, moving ? 1 : 0, Math.min(1, dt * 6));
    b.phase += dt * b.speed * 5.4 * b.walk;
    b.yaw += angDiff(b.yaw, b.yawT) * Math.min(1, dt * (moving ? 9 : 5));

    const act = b.spot.act;
    const dwelling = b.mode === "dwell" && !sim.paused;
    const handsT = dwelling && ((act === "work" && b.sit > 0.9) || act === "play" || act === "coffee" || act === "drink") ? 1 : 0;
    b.hands = lerp(b.hands, handsT, Math.min(1, dt * 5));
    b.talkTimer -= dt;
    if (b.talkTimer <= 0) {
      const company = Object.entries(sim.chars).some(([k, o]) => k !== id && o && o.room === me.room);
      b.talkOn = dwelling && (act === "meet" || act === "eat" || act === "relax") && company && b.rnd() > 0.4;
      b.talkTimer = 2 + b.rnd() * 3;
    }
    b.talk = lerp(b.talk, b.talkOn ? 1 : 0, Math.min(1, dt * 4));

    // pose
    const sw = Math.sin(b.phase) * 0.62 * b.walk;
    const sit = b.sit, hands = b.hands;
    const P = R.current;
    if (root.current) { root.current.position.set(b.x, 0.04, b.z); }
    if (P.body) P.body.rotation.y = b.yaw;
    if (P.pelvis) P.pelvis.position.y = lerp(0.88, 0.6, sit) + Math.abs(Math.sin(b.phase)) * 0.03 * b.walk + Math.sin(t * 1.8) * 0.004;
    if (P.lHip) P.lHip.rotation.x = lerp(sw, -1.45, sit);
    if (P.rHip) P.rHip.rotation.x = lerp(-sw, -1.45, sit);
    if (P.lKnee) P.lKnee.rotation.x = lerp(Math.max(0, -Math.cos(b.phase)) * 0.9 * b.walk, 1.45, sit);
    if (P.rKnee) P.rKnee.rotation.x = lerp(Math.max(0, Math.cos(b.phase)) * 0.9 * b.walk, 1.45, sit);
    const lArm = lerp(lerp(-sw * 0.9, -0.5, sit), -0.85 + Math.sin(t * 13) * 0.04, hands);
    let rArm = lerp(lerp(sw * 0.9, -0.5, sit), -0.85 + Math.sin(t * 11 + 1) * 0.04, hands);
    let rElb = lerp(lerp(-0.12 - 0.25 * b.walk, -0.5, sit), -1.0, hands);
    rArm = lerp(rArm, -0.9 + Math.sin(t * 5) * 0.3, b.talk * (1 - hands));
    rElb = lerp(rElb, -1.1 + Math.sin(t * 5 + 1) * 0.3, b.talk * (1 - hands));
    if (P.lArm) P.lArm.rotation.x = lArm;
    if (P.rArm) P.rArm.rotation.x = rArm;
    if (P.lElb) P.lElb.rotation.x = lerp(lerp(-0.12 - 0.25 * b.walk, -0.5, sit), -1.0, hands);
    if (P.rElb) P.rElb.rotation.x = rElb;
    if (P.torso) { P.torso.rotation.x = 0.12 * hands; P.torso.scale.y = 1 + Math.sin(t * 1.8) * 0.012; }
    if (P.head) {
      P.head.rotation.y = Math.sin(t * 0.5 + id.length) * 0.25 * (1 - b.walk);
      P.head.rotation.x = Math.sin(t * 4) * 0.06 * b.talk + (act === "watch" ? -0.05 : 0);
    }

    // laporan untuk HUD & kamera (tanpa setState per frame)
    me.pos.set(b.x, 0, b.z); me.yaw = b.yaw; me.moving = moving;
    b.roomT -= dt;
    if (b.roomT <= 0) {
      b.roomT = 0.4;
      me.room = roomAt(b.x, b.z);
      me.label = sim.paused ? "Dijeda" : b.mode === "walk" && b.next ? `Berjalan ke ${ROOMS[b.next.room].label}` : b.mode === "rise" ? "Berdiri" : ACT_LABEL[act];
    }
  });

  const selected = api.sel?.kind === "agent" && api.sel.id === id;
  const skin = solid(A.skin, 0.8), shirt = solid(A.shirt, 0.85), pants = solid(A.pants, 0.85), hair = solid(A.hair, 0.9), shoe = solid("#2b2a2a", 0.7);
  const eye = solid("#27313a", 0.5);
  return (
    <group
      ref={root}
      onPointerOver={(e: ThreeEvent<PointerEvent>) => { e.stopPropagation(); api.hover(`${A.name} — ${A.role}, klik untuk pilih`); gl.domElement.style.cursor = "pointer"; }}
      onPointerOut={() => { api.hover(null); gl.domElement.style.cursor = ""; }}
      onClick={(e: ThreeEvent<MouseEvent>) => { if (e.delta > 6) return; e.stopPropagation(); api.selectAgent(id); }}
    >
      {selected && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
          <ringGeometry args={[0.38, 0.46, 32]} />
          <meshBasicMaterial color="#ffcf70" toneMapped={false} transparent opacity={0.9} />
        </mesh>
      )}
      <sprite position={[0, 1.95, 0]} scale={[1.4, 0.35, 1]}>
        <spriteMaterial map={tex} transparent opacity={selected ? 1 : 0.85} toneMapped={false} />
      </sprite>
      <group ref={ref("body")} scale={0.9}>
        <group ref={ref("pelvis")} position={[0, 0.88, 0]}>
          <mesh position={[0, 0, 0]} material={pants} castShadow><sphereGeometry args={[0.17, 14, 10]} /></mesh>
          <group ref={ref("torso")}>
            <mesh position={[0, 0.3, 0]} scale={[1.15, 1, 0.78]} material={shirt} castShadow><capsuleGeometry args={[0.16, 0.34, 4, 12]} /></mesh>
            {A.acc === "tie" && <mesh position={[0, 0.34, 0.135]} material={solid("#2f3f5c", 0.6)}><boxGeometry args={[0.06, 0.3, 0.02]} /></mesh>}
            {A.acc === "badge" && <mesh position={[0.1, 0.38, 0.14]} material={solid("#f6f1e5", 0.6)}><boxGeometry args={[0.08, 0.1, 0.01]} /></mesh>}
            <mesh position={[-0.1, 0.38, 0.14]} material={solid("#f6f1e5", 0.6)}><boxGeometry args={[0.07, 0.04, 0.01]} /></mesh>
            <mesh position={[0, 0.66, 0]} material={skin}><cylinderGeometry args={[0.05, 0.055, 0.08, 10]} /></mesh>
            <group ref={ref("head")} position={[0, 0.8, 0]}>
              <mesh scale={[1, 1.08, 1]} material={skin} castShadow><sphereGeometry args={[0.16, 18, 14]} /></mesh>
              <mesh rotation={[-0.3, 0, 0]} position={[0, 0.01, -0.01]} material={hair}><sphereGeometry args={[0.172, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55]} /></mesh>
              {[-0.06, 0.06].map((x) => <mesh key={x} position={[x, 0.02, 0.145]} material={eye}><sphereGeometry args={[0.02, 8, 8]} /></mesh>)}
              {A.acc === "bun" && <mesh position={[0, 0.2, -0.08]} material={hair}><sphereGeometry args={[0.07, 10, 10]} /></mesh>}
              {A.acc === "cap" && <mesh position={[0, 0.07, 0.01]} material={solid("#3d6a52", 0.7)}><sphereGeometry args={[0.18, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.4]} /></mesh>}
              {A.acc === "glasses" && [-0.06, 0.06].map((x) => (
                <mesh key={x} position={[x, 0.02, 0.15]} material={solid("#2b2a2a", 0.4)}><torusGeometry args={[0.035, 0.006, 6, 14]} /></mesh>
              ))}
              {A.acc === "headset" && (
                <>
                  <mesh position={[0, 0.04, 0]} rotation={[0, 0, Math.PI / 2]} material={solid("#2f373d", 0.5)}><torusGeometry args={[0.17, 0.012, 6, 20, Math.PI]} /></mesh>
                  <mesh position={[0.025, -0.05, 0.14]} material={solid("#2f373d", 0.5)}><boxGeometry args={[0.012, 0.012, 0.07]} /></mesh>
                </>
              )}
            </group>
            {[-1, 1].map((s) => (
              <group key={s} ref={ref(s < 0 ? "lArm" : "rArm")} position={[s * 0.22, 0.52, 0]}>
                <mesh position={[0, -0.14, 0]} material={shirt} castShadow><capsuleGeometry args={[0.05, 0.2, 3, 8]} /></mesh>
                <group ref={ref(s < 0 ? "lElb" : "rElb")} position={[0, -0.28, 0]}>
                  <mesh position={[0, -0.12, 0]} material={skin}><capsuleGeometry args={[0.042, 0.18, 3, 8]} /></mesh>
                  <mesh position={[0, -0.26, 0]} material={skin}><sphereGeometry args={[0.048, 8, 8]} /></mesh>
                </group>
              </group>
            ))}
          </group>
          {[-1, 1].map((s) => (
            <group key={s} ref={ref(s < 0 ? "lHip" : "rHip")} position={[s * 0.09, 0, 0]}>
              <mesh position={[0, -0.2, 0]} material={pants} castShadow><capsuleGeometry args={[0.072, 0.26, 3, 8]} /></mesh>
              <group ref={ref(s < 0 ? "lKnee" : "rKnee")} position={[0, -0.42, 0]}>
                <mesh position={[0, -0.2, 0]} material={pants} castShadow><capsuleGeometry args={[0.062, 0.24, 3, 8]} /></mesh>
                <mesh position={[0, -0.43, 0.04]} material={shoe} castShadow><boxGeometry args={[0.11, 0.07, 0.22]} /></mesh>
              </group>
            </group>
          ))}
        </group>
      </group>
    </group>
  );
}

export function Characters() {
  return <>{AGENT_IDS.map((id) => <Character key={id} id={id} />)}</>;
}
