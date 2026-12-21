"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { TOUCH, Vector3 } from "three";
import type { AmbientLight, DirectionalLight, HemisphereLight } from "three";
import { WorldCtx, createSim, initialUI } from "./world/context";
import type { PortfolioSnapshot, Sel, Sim, UIState, WorldApi } from "./world/context";
import { ROOMS } from "./world/layout";
import type { AgentId, RoomId } from "./world/layout";
import { createScreens, updateScreens } from "./world/screens";
import { Office } from "./world/Office";
import { Characters } from "./world/Characters";
import { Hud, TvPanel } from "./world/Hud";
import { CssBridge } from "./world/cssLayer";
import { defaultCfg, pairLabel, screenView } from "./world/markets";
import type { Focus } from "./world/Hud";

export type { AgentId } from "./world/layout";

/* ───────────── Kamera ───────────── */
function Rig({ focus, sim }: { focus: Focus; sim: Sim }) {
  const { camera, gl } = useThree();
  const ctl = useRef<OrbitControls | null>(null);
  const want = useRef(new Vector3(0, 0.6, 0));
  const camWant = useRef(new Vector3());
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
    // Gestur eksplisit: satu jari untuk rotasi, dua jari untuk zoom + pan.
    c.touches.ONE = TOUCH.ROTATE;
    c.touches.TWO = TOUCH.DOLLY_PAN;
    ctl.current = c;
    return () => { c.dispose(); ctl.current = null; };
  }, [camera, gl]);

  useEffect(() => {
    anim.current.t = focus.type === "screen" ? 2.2 : 1.8;
    anim.current.dist = focus.type === "room" ? ROOMS[focus.id].dist : focus.type === "agent" ? 11 : 30; // "screen" memakai posisi kamera dari screenView
  }, [focus]);

  useFrame((_, dtRaw) => {
    const c = ctl.current;
    if (!c) return;
    const dt = Math.min(dtRaw, 0.1);
    const k = 1 - Math.exp(-dt * 4.5);
    const a = anim.current;
    const following = focus.type === "agent";
    const sv = focus.type === "screen" ? screenView(focus.id) : null;
    // layar & transisi boleh sangat dekat; selain itu jarak minimum normal
    c.minDistance = sv || a.t > 0 ? 0.4 : 5;

    if (sv) {
      // terbang ke depan layar: target + posisi kamera ditarik bersamaan lalu dibiarkan diam
      want.current.set(sv.target[0], sv.target[1], sv.target[2]);
      if (a.t > 0) {
        a.t -= dt;
        c.target.lerp(want.current, k);
        camera.position.lerp(camWant.current.set(sv.cam[0], sv.cam[1], sv.cam[2]), k);
      }
      c.update();
      return;
    }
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

function Scene({ api, focus, cssRoot }: { api: WorldApi; focus: Focus; cssRoot: HTMLElement | null }) {
  if (!api.sim.screens) api.sim.screens = createScreens();
  api.sim.paused = api.ui.paused;
  return (
    // Context React tidak menembus batas <Canvas>, jadi Provider dipasang di dalam.
    <WorldCtx.Provider value={api}>
      {/* Rig harus sibling SEBELUM CssBridge: kamera final dulu, baru lapisan CSS digambar */}
      <Rig focus={focus} sim={api.sim} />
      <CssBridge root={cssRoot}>
        <Lights night={api.ui.night} />
        <OfficeM />
        <CharactersM />
        <ScreenUpdater ui={api.ui} sim={api.sim} />
      </CssBridge>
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
  const [cssRoot, setCssRoot] = useState<HTMLDivElement | null>(null);
  const [showMonitorMenu, setShowMonitorMenu] = useState(false);
  const [portfolio, setPortfolio] = useState<PortfolioSnapshot | null>(null);
  const [portfolioError, setPortfolioError] = useState<string | null>("Menghubungkan ke Golden Break Capital…");

  useEffect(() => {
    let active = true;
    const refresh = async () => {
      try {
        const response = await fetch("/api/portfolio", { cache: "no-store" });
        const payload = await response.json() as { item?: PortfolioSnapshot | null; error?: string };
        if (!response.ok) throw new Error(payload.error || `HTTP ${response.status}`);
        if (!active) return;
        setPortfolio(payload.item ?? null);
        setPortfolioError(payload.item ? null : (payload.error || "Data akun belum tersedia."));
      } catch (error) {
        if (!active) return;
        setPortfolioError(error instanceof Error ? error.message : "Koneksi portfolio gagal.");
      }
    };
    void refresh();
    const timer = window.setInterval(() => void refresh(), 30000);
    return () => { active = false; window.clearInterval(timer); };
  }, []);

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

  const focusScreen = useCallback((id: string) => setFocus({ type: "screen", id }), []);
  const exitScreen = useCallback(() => setFocus({ type: "all" }), []);
  const inScreen = focus.type === "screen";
  useEffect(() => {
    if (!inScreen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") exitScreen(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [inScreen, exitScreen]);

  const api = useMemo<WorldApi>(() => ({
    ui, setUI, sim, sel, setSel, hover: setHover, selectAgent, pickRoom, focusScreen,
    portfolio, portfolioError,
  }), [ui, sim, sel, selectAgent, pickRoom, focusScreen, portfolio, portfolioError]);

  return (
    <div style={{ position: "relative", width: "100%", height: "100%", overflow: "hidden" }}>
      {/* lapisan CSS3D (iframe YouTube / TradingView) berada di belakang canvas */}
      <div ref={setCssRoot} style={{ position: "absolute", inset: 0, zIndex: 0, overflow: "hidden" }} />
      {/* saat "fokus layar", canvas meneruskan klik ke iframe di belakangnya */}
      <div style={{ position: "absolute", inset: 0, zIndex: 1, pointerEvents: inScreen ? "none" : "auto" }}>
        <Canvas
          shadows dpr={[1, 1.5]} camera={{ position: [16, 17, 19], fov: 34 }} gl={{ antialias: true, alpha: true }}
          onCreated={({ gl }) => { gl.setClearColor("#e9f0ed", 0); }}
        >
          <Scene api={api} focus={focus} cssRoot={cssRoot} />
        </Canvas>
      </div>
      {showHud && (
        <Hud
          ui={ui} setUI={setUI} sel={sel} clearSel={() => setSel(null)} hoverText={hoverText} focus={focus} info={info}
          onAll={() => { setFocus({ type: "all" }); setSel(null); }}
          onRoom={pickRoom}
          onFollow={(id) => setFocus({ type: "agent", id })}
          onRelease={() => setFocus({ type: "all" })}
          onFocusScreen={focusScreen}
          onExitScreen={exitScreen}
          onOpenTv={() => { setUI((u) => ({ ...u, tv: { ...u.tv, on: true } })); setFocus({ type: "room", id: "media" }); setSel({ kind: "object", id: "tv" }); }}
        />
      )}
      {!showHud && inScreen && (
        <button type="button" onClick={exitScreen}
          style={{ position:"absolute", bottom:18, left:"50%", transform:"translateX(-50%)", zIndex:20,
            padding:"10px 16px", border:"1px solid rgba(255,255,255,.3)", borderRadius:10,
            background:"rgba(31,42,46,.94)", color:"#fff", fontSize:12, fontWeight:700, cursor:"pointer" }}>
          Keluar dari fokus · Esc
        </button>
      )}
      {!showHud && (
        <>
          <button
            type="button"
            aria-expanded={showMonitorMenu}
            aria-label="Pilih POV monitor trading"
            onClick={() => { setShowMonitorMenu((v) => !v); setSel(null); }}
            style={{
              position: "absolute", top: 72, right: 132, zIndex: 12,
              display: "inline-flex", alignItems: "center", gap: 8,
              padding: "10px 14px", border: "1px solid rgba(255,255,255,.82)",
              borderRadius: 11, background: showMonitorMenu ? "rgba(241,163,61,.98)" : "rgba(39,49,54,.96)",
              color: showMonitorMenu ? "#1f2a2e" : "#fff",
              boxShadow: "0 7px 20px rgba(37,57,53,.18)",
              fontSize: 12, fontWeight: 700, cursor: "pointer",
            }}
          >
            ◉ Monitor POV
          </button>
          {showMonitorMenu && (
            <div style={{
              position: "absolute", top: 122, right: 18, zIndex: 13,
              width: 310, maxWidth: "calc(100% - 36px)",
              maxHeight: "calc(100% - 142px)", overflowY: "auto",
              padding: 14, border: "1px solid rgba(31,42,46,.12)",
              borderRadius: 12, background: "rgba(250,248,242,.97)",
              color: "#1f2a2e", boxShadow: "0 8px 28px rgba(31,42,46,.2)",
              fontFamily: "inherit", fontSize: 12,
            }}>
              <div style={{ fontWeight: 800, marginBottom: 4 }}>Pilih monitor trading</div>
              <div style={{ opacity: .65, marginBottom: 10 }}>Kamera akan bergerak ke depan monitor yang dipilih.</div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 7 }}>
                {Array.from({ length: 5 }, (_, row) => ["a", "b"].map((side) => {
                  const id = `${row}_${side}`;
                  const cfg = ui.monCfg[id] ?? defaultCfg(id);
                  const label = pairLabel(cfg.symbol);
                  return (
                    <button key={id} type="button"
                      onClick={() => { setFocus({ type: "screen", id: `mon_${id}` }); setSel(null); setShowMonitorMenu(false); }}
                      style={{
                        textAlign: "left", padding: "9px 10px", borderRadius: 8,
                        border: "1px solid rgba(31,42,46,.16)", background: "#fff",
                        color: "#1f2a2e", cursor: "pointer", font: "inherit",
                      }}>
                      <span style={{ display: "block", fontWeight: 800 }}>{label}</span>
                      <span style={{ display: "block", opacity: .6, fontSize: 10 }}>Monitor {row + 1} · {side.toUpperCase()}</span>
                    </button>
                  );
                }))}
              </div>
              <button type="button" onClick={() => setShowMonitorMenu(false)}
                style={{ marginTop: 10, width: "100%", padding: "7px 10px", borderRadius: 8,
                  border: "1px solid rgba(31,42,46,.16)", background: "transparent",
                  color: "#1f2a2e", cursor: "pointer", font: "inherit" }}>Tutup</button>
            </div>
          )}
          <button
            type="button"
            aria-label="Buka YouTube TV"
            onClick={() => {
              setUI((u) => ({ ...u, tv: { ...u.tv, on: true } }));
              setFocus({ type: "room", id: "media" });
              setSel({ kind: "object", id: "tv" });
            }}
            style={{
              position: "absolute", top: 72, right: 18, zIndex: 12,
              display: "inline-flex", alignItems: "center", gap: 8,
              padding: "10px 14px", border: "1px solid rgba(255,255,255,.82)",
              borderRadius: 11, background: "rgba(39,49,54,.96)", color: "#fff",
              boxShadow: "0 7px 20px rgba(37,57,53,.18)",
              fontSize: 12, fontWeight: 700, cursor: "pointer",
            }}
          >
            <span style={{ color: "#f1a33d", fontSize: 13 }}>▶</span>
            YouTube TV
          </button>
          {sel?.kind === "object" && sel.id === "tv" && (
            <div
              style={{
                position: "absolute", top: 122, right: 18, zIndex: 13,
                width: 350, maxWidth: "calc(100% - 36px)",
                maxHeight: "calc(100% - 142px)", overflowY: "auto",
                padding: 14, border: "1px solid rgba(31,42,46,.12)",
                borderRadius: 12, background: "rgba(250,248,242,.97)",
                color: "#1f2a2e", boxShadow: "0 8px 28px rgba(31,42,46,.2)",
                fontFamily: "inherit", fontSize: 12,
              }}
            >
              <button
                type="button"
                aria-label="Tutup YouTube TV"
                onClick={() => setSel(null)}
                style={{
                  position: "absolute", top: 7, right: 8, zIndex: 1,
                  width: 27, height: 27, border: "1px solid rgba(31,42,46,.16)",
                  borderRadius: 7, background: "rgba(255,255,255,.8)",
                  color: "#1f2a2e", fontSize: 18, lineHeight: 1, cursor: "pointer",
                }}
              >
                ×
              </button>
              <TvPanel ui={ui} setUI={setUI} onFocus={() => focusScreen("tv")} />
            </div>
          )}
        </>
      )}
    </div>
  );
}