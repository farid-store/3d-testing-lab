"use client";

import { useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import type { ThreeEvent } from "@react-three/fiber";
import { BoxGeometry, EdgesGeometry } from "three";
import type { Group, Material } from "three";
import { Vector3 } from "three";
import { TradingViewEmbed } from "./ExternalWidgets";
import { M, basic, boxGeo, solid } from "./materials";
import { useWorld } from "./context";
import type { DoorDef, WallDef, RoomId } from "./layout";

export type V3 = [number, number, number];

/* ───────────── Primitif ───────────── */
export function Box({ position, size, mat, color = "#cfcfcf", rough = 0.8, metal = 0, tile = 0, rotation, cast }: {
  position: V3; size: V3; mat?: Material; color?: string; rough?: number; metal?: number; tile?: number; rotation?: V3; cast?: boolean;
}) {
  const geo = boxGeo(size[0], size[1], size[2], tile);
  const material = mat ?? solid(color, rough, metal);
  const c = cast ?? Math.max(size[0], size[1], size[2]) > 0.45;
  return <mesh position={position} rotation={rotation} geometry={geo} material={material} castShadow={c} receiveShadow />;
}

export function Cyl({ position, r, r2, h, mat, color = "#cfcfcf", seg = 16, rotation, scale, cast = false }: {
  position: V3; r: number; r2?: number; h: number; mat?: Material; color?: string; seg?: number; rotation?: V3; scale?: V3; cast?: boolean;
}) {
  return (
    <mesh position={position} rotation={rotation} scale={scale} material={mat ?? solid(color, 0.7)} castShadow={cast} receiveShadow>
      <cylinderGeometry args={[r2 ?? r, r, h, seg]} />
    </mesh>
  );
}

export function Ball({ position, r, mat, color = "#cfcfcf", scale, rough = 0.8 }: {
  position: V3; r: number; mat?: Material; color?: string; scale?: V3; rough?: number;
}) {
  return (
    <mesh position={position} scale={scale} material={mat ?? solid(color, rough)} castShadow receiveShadow>
      <sphereGeometry args={[r, 18, 14]} />
    </mesh>
  );
}

/* ───────────── Sistem interaksi ───────────── */
export function Interactive({ id, label, hint, onActivate, box, children, position, rotation, panel = true }: {
  id: string; label: string; hint: string; onActivate: () => void;
  box?: { size: V3; pos?: V3 }; children: ReactNode; position?: V3; rotation?: V3; panel?: boolean;
}) {
  const api = useWorld();
  const gl = useThree((s) => s.gl);
  const [hov, setHov] = useState(false);
  const key = box ? box.size.join(",") : "";
  const edges = useMemo(() => (box ? new EdgesGeometry(new BoxGeometry(box.size[0], box.size[1], box.size[2])) : null), [key]); // eslint-disable-line react-hooks/exhaustive-deps
  const selected = api.sel?.kind === "object" && api.sel.id === id;
  return (
    <group
      position={position}
      rotation={rotation}
      onPointerOver={(e: ThreeEvent<PointerEvent>) => { e.stopPropagation(); setHov(true); api.hover(`${label} — ${hint}`); gl.domElement.style.cursor = "pointer"; }}
      onPointerOut={() => { setHov(false); api.hover(null); gl.domElement.style.cursor = ""; }}
      onClick={(e: ThreeEvent<MouseEvent>) => {
        if (e.delta > 6) return; // geser kamera, bukan klik
        e.stopPropagation();
        if (panel) api.setSel({ kind: "object", id });
        onActivate();
      }}
    >
      {children}
      {edges && (hov || selected) && (
        <lineSegments geometry={edges} position={box?.pos}>
          <lineBasicMaterial color={selected ? "#ffffff" : "#ffcf70"} toneMapped={false} />
        </lineSegments>
      )}
    </group>
  );
}

/* ───────────── Pintu berengsel ───────────── */
export function DoorLeaf({ d }: { d: DoorDef }) {
  const api = useWorld();
  const g = useRef<Group>(null);
  const st = api.sim.doors[d.id];
  const lw = d.w - 0.1;
  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05);
    if (st.requests === 0 && st.hold > 0) st.hold -= dt;
    const want = st.manual || st.requests > 0 || st.hold > 0;
    st.open = Math.min(1, Math.max(0, st.open + (want ? 1 : -1) * dt * 1.8));
    const e = st.open * st.open * (3 - 2 * st.open);
    if (g.current) g.current.rotation.y = d.closedYaw + (d.openYaw - d.closedYaw) * e;
  });
  return (
    <group position={[d.hinge[0], 0, d.hinge[1]]}>
      <group ref={g} rotation={[0, d.closedYaw, 0]}>
        <Interactive
          id={`door_${d.id}`} label={d.label} hint="klik untuk buka / tutup" panel={false}
          onActivate={() => { st.manual = !st.manual; }}
          box={{ size: [lw, 2.05, 0.1], pos: [lw / 2, 1.025, 0] }}
        >
          {d.glass ? (
            <>
              <Box position={[lw / 2, 1.025, 0]} size={[lw, 2.05, 0.05]} mat={M.glass} cast={false} />
              <Box position={[lw / 2, 0.04, 0]} size={[lw, 0.08, 0.06]} mat={M.dark} />
              <Box position={[lw / 2, 2.01, 0]} size={[lw, 0.08, 0.06]} mat={M.dark} />
              <Box position={[0.025, 1.025, 0]} size={[0.05, 2.05, 0.06]} mat={M.dark} />
              <Box position={[lw - 0.025, 1.025, 0]} size={[0.05, 2.05, 0.06]} mat={M.dark} />
              <Box position={[lw - 0.12, 1.0, 0.05]} size={[0.025, 0.28, 0.03]} mat={M.metal} />
              <Box position={[lw - 0.12, 1.0, -0.05]} size={[0.025, 0.28, 0.03]} mat={M.metal} />
            </>
          ) : (
            <>
              <Box position={[lw / 2, 1.025, 0]} size={[lw, 2.05, 0.045]} mat={M.doorWood} tile={1.2} />
              <Box position={[lw / 2, 1.5, 0.026]} size={[lw - 0.26, 0.7, 0.012]} color="#a97c52" />
              <Box position={[lw / 2, 0.6, 0.026]} size={[lw - 0.26, 0.7, 0.012]} color="#a97c52" />
              <Box position={[lw / 2, 1.5, -0.026]} size={[lw - 0.26, 0.7, 0.012]} color="#a97c52" />
              <Box position={[lw / 2, 0.6, -0.026]} size={[lw - 0.26, 0.7, 0.012]} color="#a97c52" />
              <Box position={[lw - 0.1, 1.0, 0.045]} size={[0.13, 0.026, 0.035]} mat={M.metal} />
              <Box position={[lw - 0.1, 1.0, -0.045]} size={[0.13, 0.026, 0.035]} mat={M.metal} />
            </>
          )}
        </Interactive>
        {[0.25, 1.0, 1.8].map((y) => <Cyl key={y} position={[0.005, y, 0]} r={0.02} h={0.12} mat={M.metal} seg={8} />)}
      </group>
    </group>
  );
}

/* ───────────── Dinding (lubang pintu & jendela) ───────────── */
const WHITE = "#f2eee6";
export function Wall({ w }: { w: WallDef }) {
  const style = w.style ?? "plaster";
  const out: ReactNode[] = [];
  let k = 0;
  const put = (s0: number, s1: number, y0: number, y1: number, mat: Material, opts: { tile?: number; thick?: number; cast?: boolean } = {}) => {
    const len = s1 - s0, hh = y1 - y0;
    if (len < 0.01 || hh < 0.01) return;
    const th = opts.thick ?? w.t, mid = (s0 + s1) / 2, ym = (y0 + y1) / 2;
    const position: V3 = w.axis === "x" ? [mid, ym, w.c] : [w.c, ym, mid];
    const size: V3 = w.axis === "x" ? [len, hh, th] : [th, hh, len];
    out.push(<Box key={k++} position={position} size={size} mat={mat} tile={opts.tile ?? 0} cast={opts.cast} />);
  };
  const seg = (s0: number, s1: number) => {
    if (s1 - s0 < 0.01) return;
    if (style === "plaster") {
      put(s0, s1, 0, w.h, M.plaster, { tile: 1.8 });
      put(s0, s1, 0, 0.11, M.trim, { thick: w.t + 0.03, cast: false });
    } else {
      const split = style === "glass" ? 0.75 : 1.05;
      put(s0, s1, 0, split, M.plaster, { tile: 1.8 });
      put(s0, s1, 0, 0.11, M.trim, { thick: w.t + 0.03, cast: false });
      put(s0, s1, split, w.h, style === "glass" ? M.glass : M.frosted, { thick: 0.03, cast: false });
      put(s0, s1, w.h - 0.05, w.h, M.dark, { thick: w.t + 0.02 });
      put(s0, s1, split - 0.02, split + 0.03, M.dark, { thick: w.t + 0.02 });
      for (let s = s0 + 1.5; s < s1 - 0.4; s += 1.5) put(s - 0.02, s + 0.02, split, w.h, M.dark, { thick: 0.05, cast: false });
      put(s0 - 0.0, s0 + 0.04, split, w.h, M.dark, { thick: 0.06, cast: false });
      put(s1 - 0.04, s1, split, w.h, M.dark, { thick: 0.06, cast: false });
    }
  };
  const ops = [...w.open].sort((a, b) => a.c - b.c);
  let cur = w.s0;
  for (const o of ops) {
    const a = o.c - o.w / 2, b = o.c + o.w / 2;
    seg(cur, a);
    if (o.kind === "door") {
      if (w.h > 2.1) put(a, b, 2.1, w.h, style === "plaster" ? M.plaster : M.dark, { tile: style === "plaster" ? 1.8 : 0 });
      put(a, a + 0.06, 0, 2.1, M.trim, { thick: w.t + 0.04, cast: false });
      put(b - 0.06, b, 0, 2.1, M.trim, { thick: w.t + 0.04, cast: false });
      put(a, b, 2.07, 2.13, M.trim, { thick: w.t + 0.04, cast: false });
    } else {
      put(a, b, 0, 0.95, M.plaster, { tile: 1.8 });
      put(a, b, 2.3, w.h, M.plaster, { tile: 1.8 });
      const frame = solid(WHITE, 0.6);
      put(a, b, 0.93, 0.99, frame, { thick: w.t + 0.1, cast: false });
      put(a, b, 2.27, 2.33, frame, { thick: w.t + 0.03, cast: false });
      put(a, a + 0.06, 0.95, 2.3, frame, { thick: w.t + 0.03, cast: false });
      put(b - 0.06, b, 0.95, 2.3, frame, { thick: w.t + 0.03, cast: false });
      put(o.c - 0.025, o.c + 0.025, 0.95, 2.3, frame, { thick: 0.05, cast: false });
      put(a + 0.06, b - 0.06, 0.99, 2.27, M.glass, { thick: 0.02, cast: false });
    }
    cur = b;
  }
  seg(cur, w.s1);
  return <group>{out}</group>;
}

/* ───────────── Furnitur ───────────── */
export function Chair({ position, yaw = 0, mat = M.chairFabric }: { position: V3; yaw?: number; mat?: Material }) {
  return (
    <group position={position} rotation={[0, yaw, 0]}>
      {[0, 1, 2, 3, 4].map((i) => (
        <group key={i} rotation={[0, (i * Math.PI * 2) / 5, 0]}>
          <Box position={[0.14, 0.1, 0]} size={[0.28, 0.025, 0.045]} mat={M.dark} cast={false} />
          <Ball position={[0.27, 0.04, 0]} r={0.032} mat={M.dark} />
        </group>
      ))}
      <Cyl position={[0, 0.27, 0]} r={0.028} h={0.3} mat={M.metal} seg={10} />
      <Box position={[0, 0.465, 0]} size={[0.46, 0.07, 0.46]} mat={mat} cast />
      <Box position={[0, 0.74, -0.22]} size={[0.44, 0.46, 0.06]} mat={mat} rotation={[-0.08, 0, 0]} cast />
      {[-1, 1].map((s) => (
        <group key={s}>
          <Box position={[s * 0.25, 0.6, 0]} size={[0.04, 0.03, 0.3]} mat={M.dark} cast={false} />
          <Box position={[s * 0.25, 0.54, 0.02]} size={[0.025, 0.1, 0.025]} mat={M.dark} cast={false} />
        </group>
      ))}
    </group>
  );
}

export function DiningChair({ position, yaw = 0 }: { position: V3; yaw?: number }) {
  return (
    <group position={position} rotation={[0, yaw, 0]}>
      <Box position={[0, 0.45, 0]} size={[0.44, 0.05, 0.44]} mat={M.woodLight} tile={0.9} cast />
      <Box position={[0, 0.74, -0.2]} size={[0.42, 0.5, 0.04]} mat={M.woodLight} tile={0.9} cast />
      {[-1, 1].flatMap((sx) => [-1, 1].map((sz) => (
        <Box key={`${sx}${sz}`} position={[sx * 0.19, 0.22, sz * 0.19]} size={[0.04, 0.44, 0.04]} mat={M.trim} cast={false} />
      )))}
    </group>
  );
}

export function Sofa({ position, yaw = 0, w = 1.8, mat = M.sofaSage, pillow = "#e2c48e" }: {
  position: V3; yaw?: number; w?: number; mat?: Material; pillow?: string;
}) {
  const n = w > 1.5 ? 2 : 1;
  const cw = (w - 0.44) / n;
  return (
    <group position={position} rotation={[0, yaw, 0]}>
      <Box position={[0, 0.2, 0]} size={[w, 0.2, 0.8]} mat={M.dark} />
      {[-1, 1].map((s) => <Box key={s} position={[s * (w / 2 - 0.11), 0.4, 0]} size={[0.22, 0.4, 0.8]} mat={mat} tile={0.8} />)}
      <Box position={[0, 0.55, -0.3]} size={[w - 0.44, 0.5, 0.2]} mat={mat} tile={0.8} />
      {Array.from({ length: n }, (_, i) => {
        const x = -((w - 0.44) / 2) + cw * (i + 0.5);
        return (
          <group key={i}>
            <Box position={[x, 0.42, 0.06]} size={[cw - 0.02, 0.18, 0.6]} mat={mat} tile={0.8} />
            <Box position={[x, 0.66, -0.17]} size={[cw - 0.02, 0.4, 0.14]} mat={mat} tile={0.8} rotation={[-0.14, 0, 0]} />
          </group>
        );
      })}
      <Box position={[-(w / 2 - 0.4), 0.7, -0.1]} size={[0.34, 0.34, 0.1]} color={pillow} rough={0.95} rotation={[-0.2, 0.4, 0.1]} cast={false} />
      {[-1, 1].flatMap((sx) => [-1, 1].map((sz) => (
        <Cyl key={`${sx}${sz}`} position={[sx * (w / 2 - 0.1), 0.05, sz * 0.32]} r={0.03} h={0.1} mat={M.trim} seg={8} />
      )))}
    </group>
  );
}

export function Plant({ position, scale = 1, kind = 0 }: { position: V3; scale?: number; kind?: number }) {
  const leaves = kind === 0 ? 9 : 6;
  return (
    <group position={position} scale={scale}>
      <Cyl position={[0, 0.2, 0]} r={0.17} r2={0.22} h={0.4} color="#c4825a" seg={14} cast />
      <Cyl position={[0, 0.38, 0]} r={0.2} h={0.05} color="#3b2b22" seg={14} />
      {kind === 1 && <Cyl position={[0, 0.8, 0]} r={0.02} h={0.9} color="#5b8a54" seg={6} />}
      {Array.from({ length: leaves }, (_, i) => {
        const a = (i / leaves) * Math.PI * 2 + (kind ? 0.6 : 0);
        const tall = kind === 1 ? 0.95 + (i % 3) * 0.13 : 0.62 + (i % 3) * 0.1;
        const lean = kind === 1 ? 0.5 : 0.7;
        return (
          <mesh key={i} position={[Math.cos(a) * 0.16, tall, Math.sin(a) * 0.16]} rotation={[Math.sin(a) * lean, 0, -Math.cos(a) * lean]} scale={[0.09, kind === 1 ? 0.28 : 0.34, 0.04]} castShadow material={solid(["#4d9b72", "#5fa97c", "#3f8a64"][i % 3], 0.75)}>
            <sphereGeometry args={[1, 10, 8]} />
          </mesh>
        );
      })}
    </group>
  );
}

export function FloorLamp({ position, room }: { position: V3; room: RoomId }) {
  const { ui } = useWorld();
  const on = ui.lights[room];
  return (
    <group position={position}>
      <Cyl position={[0, 0.02, 0]} r={0.16} h={0.04} mat={M.dark} />
      <Cyl position={[0, 0.8, 0]} r={0.015} h={1.55} mat={M.metal} seg={8} />
      <Cyl position={[0, 1.6, 0]} r={0.17} r2={0.12} h={0.26} mat={on ? M.lampOn : M.lampOff} seg={16} />
    </group>
  );
}

const MONITOR_SYMBOLS: Record<string, string> = {
  "0_a": "OANDA:XAUUSD", "0_b": "FX:EURUSD",
  "1_a": "FX:GBPUSD", "1_b": "FX:USDJPY",
  "2_a": "FX:AUDUSD", "2_b": "FX:USDCAD",
  "3_a": "BITSTAMP:BTCUSD", "3_b": "BINANCE:ETHUSDT",
  "4_a": "OANDA:XAGUSD", "4_b": "TVC:DXY",
};

export function Monitor({ position, yaw = 0, id }: { position: V3; yaw?: number; id: string }) {
  const api = useWorld();
  const on = api.ui.mon[id] !== false;
  const scr = api.sim.screens!;
  const camera = useThree((s) => s.camera);
  const root = useRef<Group>(null);
  const nearRef = useRef(false);
  const [near, setNear] = useState(false);
  const worldPos = useMemo(() => new Vector3(), []);
  const symbol = MONITOR_SYMBOLS[id] || "OANDA:XAUUSD";

  useFrame(() => {
    if (!root.current) return;
    root.current.getWorldPosition(worldPos);
    const next = camera.position.distanceToSquared(worldPos) < 28 * 28;
    if (next !== nearRef.current) {
      nearRef.current = next;
      setNear(next);
    }
  });

  return (
    <group ref={root} position={position} rotation={[0, yaw, 0]}>
      <Cyl position={[0, 0.008, -0.03]} r={0.1} h={0.016} mat={M.dark} seg={16} />
      <Box position={[0, 0.12, -0.04]} size={[0.04, 0.22, 0.03]} mat={M.dark} cast={false} />
      <Interactive
        id={`mon_${id}`} label={`Monitor ${symbol}`} hint="klik untuk pilih atau matikan monitor"
        onActivate={() => api.setUI((u) => ({ ...u, mon: { ...u.mon, [id]: !(u.mon[id] !== false) } }))}
        box={{ size: [0.64, 0.4, 0.06], pos: [0, 0.36, 0] }}
      >
        <Box position={[0, 0.36, 0]} size={[0.62, 0.38, 0.03]} mat={M.dark} cast={false} />
        {!near && <mesh position={[0, 0.36, 0.0165]} material={on ? scr.mon.mat : M.screenOff}><planeGeometry args={[0.57, 0.33]} /></mesh>}
      </Interactive>
      {on && near && <TradingViewEmbed key={symbol} element="tv-advanced-chart" script="https://widgets.tradingview-widget.com/w/en/tv-advanced-chart.js" attributes={{ symbol, interval: "15", theme: "dark", timezone: "Asia/Jakarta", locale: "en" }} position={[0, 0.36, 0.0165]} width={570} height={330} distanceFactor={0.4} />}
    </group>
  );
}

export function Cabinet({ position, w = 1.3, h = 1.5, d = 0.45, yaw = 0 }: { position: V3; w?: number; h?: number; d?: number; yaw?: number }) {
  return (
    <group position={position} rotation={[0, yaw, 0]}>
      <Box position={[0, h / 2, 0]} size={[w, h, d]} mat={M.woodLight} tile={1.2} />
      {[-1, 1].map((s) => (
        <group key={s}>
          <Box position={[s * (w / 4), h / 2, d / 2 + 0.006]} size={[w / 2 - 0.04, h - 0.1, 0.012]} color="#dccbb0" cast={false} />
          <Box position={[s * 0.04, h / 2, d / 2 + 0.03]} size={[0.02, 0.2, 0.02]} mat={M.metal} cast={false} />
        </group>
      ))}
    </group>
  );
}

export function Blinkers({ leds }: { leds: { pos: V3; kind: "green" | "amber" | "red"; speed: number }[] }) {
  const refs = useRef<(Group | null)[]>([]);
  useFrame((s) => {
    const t = s.clock.elapsedTime;
    leds.forEach((l, i) => {
      const m = refs.current[i];
      if (m) m.visible = Math.sin(t * l.speed + i * 1.7) > -0.2;
    });
  });
  return (
    <>
      {leds.map((l, i) => (
        <group key={i} ref={(g) => { refs.current[i] = g; }} position={l.pos}>
          <mesh material={l.kind === "green" ? M.ledGreen : l.kind === "amber" ? M.ledAmber : M.ledRed}>
            <boxGeometry args={[0.025, 0.012, 0.012]} />
          </mesh>
        </group>
      ))}
    </>
  );
}

export { basic };
