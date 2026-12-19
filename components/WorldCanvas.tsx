"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { Vector3 } from "three";
import type { AmbientLight, DirectionalLight, HemisphereLight } from "three";
import { WorldCtx, createSim, initialUI } from "./world/context";
import type { Sel, Sim, UIState, WorldApi } from "./world/context";
import { ROOMS } from "./world/layout";
import type { AgentId, RoomId } from "./world/layout";
import { createScreens, updateScreens } from "./world/screens";
import { Office } from "./world/Office";
import { Characters } from "./world/Characters";
import { Hud } from "./world/Hud";
import type { Focus } from "./world/Hud";

export type { AgentId } from "./world/layout";

/* ───────────── Kamera ───────────── */
function Rig({ focus, sim }: { focus: Focus; sim: Sim }) {
  const { camera, gl } = useThree();
  const ctl = useRef<OrbitControls | null>(null);
  const want = useRef(new Vector3(0, 0.6, 0));
  const anim = useRef({ t: 0, dist: 30 });

  useEffect(() => {
    const c = new OrbitControls(camera, gl.domElement);
    c.target.set(0, 0.6, 0);
    c.enableDamping = true;
    c.dampingFactor = 0.085;
    c.minDistance = 5;
    c.maxDistance = 42;
    c.minPolarAngle = 0.12;
    c.maxPolarAngle = Math.PI / 2 - 0.05; // kamera tidak pernah masuk ke bawah lantai
    c.rotateSpeed = 0.9;
    c.zoomSpeed = 1.15;
    c.enablePan = true;
    c.screenSpacePanning = true;
    c.panSpeed = 1.0;
    ctl.current = c;
    return () => { c.dispose(); ctl.current = null; };
  }, [camera, gl]);

  useEffect(() => {
    anim.current.t = 1.8;
    anim.current.dist = focus.type === "room" ? ROOMS[focus.id].dist : focus.type === "agent" ? 11 : 30;
  }, [focus]);

  useFrame((_, dtRaw) => {
    const c = ctl.current;
    if (!c) return;
    const dt = Math.min(dtRaw, 0.1);
    const k = 1 - Math.exp(-dt * 4.5);
    const a = anim.current;
    const following = focus.type === "agent";
    if (focus.type === "agent") {
      const ch = sim.chars[focus.id];
      if (ch) want.current.set(ch.pos.x, 0.9, ch.pos.z);
    } else if (focus.type === "room") want.current.set(ROOMS[focus.id].focus[0], 0.6, ROOMS[focus.id].focus[1]);
    else want.current.set(0, 0.6, 0);

    // target hanya "ditarik" saat transisi atau mengikuti karyawan — selain itu pan bebas
    if (following || a.t > 0) {
      const prev = c.target.clone();
      c.target.lerp(want.current, k);
      c.target.x = Math.max(-14, Math.min(14, c.target.x));
      c.target.z = Math.max(-11, Math.min(11, c.target.z));
      camera.position.add(c.target.clone().sub(prev));
      if (a.t > 0) {
        a.t -= dt;
        const off = camera.position.clone().sub(c.target);
        off.setLength(off.length() + (a.dist - off.length()) * k);
        camera.position.copy(c.target).add(off);
      }
    }
    c.update();
  });
  return null;
}

/* ───────────── Pencahayaan siang/malam ───────────── */
function Lights({ night }: { night: boolean }) {
  const amb = useRef<AmbientLight>(null);
  const hemi = useRef<HemisphereLight>(null);
  const sun = useRef<DirectionalLight>(null);
  const fill = useRef<DirectionalLight>(null);
  const big = useMemo(() => typeof window !== "undefined" && !window.matchMedia("(pointer: coarse)").matches, []);
  useFrame((_, dt) => {
    const k = 1 - Math.exp(-Math.min(dt, 0.1) * 3);
    const m = (r: { current: { intensity: number } | null }, v: number) => { if (r.current) r.current.intensity += (v - r.current.intensity) * k; };
    m(amb, night ? 0.14 : 0.55);
    m(hemi, night ? 0.22 : 0.7);
    m(sun, night ? 0.1 : 1.5);
    m(fill, night ? 0.05 : 0.5);
  });
  return (
    <>
      <ambientLight ref={amb} intensity={0.55} />
      <hemisphereLight ref={hemi} args={["#ffffff", "#b7a58a", 0.7]} />
      <directionalLight
        ref={sun} position={[7, 13, 8]} intensity={1.5} color={night ? "#9fb4d8" : "#fff6e6"} castShadow
        shadow-mapSize-width={big ? 2048 : 1024} shadow-mapSize-height={big ? 2048 : 1024}
        shadow-camera-left={-22} shadow-camera-right={22} shadow-camera-top={22} shadow-camera-bottom={-22}
        shadow-camera-near={1} shadow-camera-far={60} shadow-bias={-0.0006}
      />
      <directionalLight ref={fill} position={[-8, 8, -5]} intensity={0.5} color="#fff0d9" />
    </>
  );
}

function ScreenUpdater({ ui, sim }: { ui: UIState; sim: Sim }) {
  const uiRef = useRef(ui);
  uiRef.current = ui;
  const acc = useRef(1);
  useFrame((s, dt) => {
    acc.current += dt;
    if (acc.current < 0.12 || !sim.screens) return;
    acc.current = 0;
    updateScreens(sim.screens, s.clock.elapsedTime, uiRef.current);
  });
  return null;
}

// memo: hover/HUD tidak perlu me-render ulang seluruh kantor
const OfficeM = memo(Office);
const CharactersM = memo(Characters);

function Scene({ api, focus }: { api: WorldApi; focus: Focus }) {
  // Layar memakai document.createElement("canvas"), jadi hanya dibuat setelah mount browser.
  // Office/Characters baru dirender setelah texture tersedia agar tidak membaca sim.screens=null.
  const [screensReady, setScreensReady] = useState(Boolean(api.sim.screens));
  useEffect(() => {
    if (!api.sim.screens) api.sim.screens = createScreens();
    setScreensReady(true);
  }, [api.sim]);
  api.sim.paused = api.ui.paused;
  return (
    // Context React tidak menembus batas <Canvas>, jadi Provider dipasang di dalam.
    <WorldCtx.Provider value={api}>
      <Lights night={api.ui.night} />
      {screensReady && (
        <>
          <OfficeM />
          <CharactersM />
          <ScreenUpdater ui={api.ui} sim={api.sim} />
        </>
      )}
      <Rig focus={focus} sim={api.sim} />
    </WorldCtx.Provider>
  );
}

/* ───────────── Komponen utama ───────────── */
export default function WorldCanvas({ onSelect, focusAgent, showHud = true, seed = 1337 }: {
  onSelect: (id: AgentId) => void;
  focusAgent: AgentId | null;
  /** Tampilkan overlay kontrol (navigasi ruangan, panel objek, jeda karyawan, mode malam). */
  showHud?: boolean;
  /** Seed acak jadwal karyawan (sama = perilaku bisa direproduksi untuk debugging). */
  seed?: number;
}) {
  const simRef = useRef<Sim | null>(null);
  if (!simRef.current) simRef.current = createSim(seed);
  const sim = simRef.current;

  const [ui, setUI] = useState<UIState>(initialUI);
  const [sel, setSel] = useState<Sel>(null);
  const [hoverText, setHover] = useState<string | null>(null);
  const [focus, setFocus] = useState<Focus>({ type: "all" });
  const [info, setInfo] = useState<{ room: string; act: string } | null>(null);

  useEffect(() => {
    if (focusAgent) { setFocus({ type: "agent", id: focusAgent }); setSel({ kind: "agent", id: focusAgent }); }
    else setFocus({ type: "all" });
  }, [focusAgent]);

  useEffect(() => {
    if (sel?.kind !== "agent") { setInfo(null); return; }
    const id = sel.id;
    const tick = () => { const c = sim.chars[id]; if (c) setInfo({ room: ROOMS[c.room].label, act: c.label }); };
    tick();
    const iv = setInterval(tick, 400);
    return () => clearInterval(iv);
  }, [sel, sim]);

  const selectAgent = useCallback((id: AgentId) => {
    onSelect(id);
    setFocus({ type: "agent", id });
    setSel({ kind: "agent", id });
  }, [onSelect]);
  const pickRoom = useCallback((id: RoomId) => { setFocus({ type: "room", id }); setSel({ kind: "room", id }); }, []);

  const api = useMemo<WorldApi>(() => ({ ui, setUI, sim, sel, setSel, hover: setHover, selectAgent, pickRoom }), [ui, sim, sel, selectAgent, pickRoom]);

  return (
    <div style={{ position: "relative", width: "100%", height: "100%" }}>
      <Canvas
        shadows dpr={[1, 1.5]} camera={{ position: [16, 17, 19], fov: 34 }} gl={{ antialias: true, alpha: true }}
        onCreated={({ gl }) => { gl.setClearColor("#e9f0ed", 0); }}
      >
        <Scene api={api} focus={focus} />
      </Canvas>
      {showHud && (
        <Hud
          ui={ui} setUI={setUI} sel={sel} clearSel={() => setSel(null)} hoverText={hoverText} focus={focus} info={info}
          onAll={() => { setFocus({ type: "all" }); setSel(null); }}
          onRoom={pickRoom}
          onFollow={(id) => setFocus({ type: "agent", id })}
          onRelease={() => setFocus({ type: "all" })}
        />
      )}
    </div>
  );
}
