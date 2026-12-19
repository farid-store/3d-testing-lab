"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { MOUSE, TOUCH, Vector3 } from "three";
import type { AmbientLight, DirectionalLight, HemisphereLight } from "three";
import { WorldCtx, createSim, initialUI } from "./world/context";
import type { PortfolioSnapshot, Sel, Sim, UIState, WorldApi } from "./world/context";
import { ROOMS } from "./world/layout";
import type { AgentId, RoomId } from "./world/layout";
import { createScreens, updateScreens } from "./world/screens";
import { Office } from "./world/Office";
import { Characters } from "./world/Characters";
import { Hud } from "./world/Hud";
import type { Focus } from "./world/Hud";

export type { AgentId } from "./world/layout";

type MediaSearchItem = {
  id: string;
  url?: string;
  title: string;
  channel?: string;
  dur?: string;
  views?: string;
  thumb?: string;
};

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
    c.minDistance = 3.8;
    c.maxDistance = 48;
    c.minPolarAngle = 0.12;
    c.maxPolarAngle = Math.PI / 2 - 0.05; // kamera tidak pernah masuk ke bawah lantai
    c.enableRotate = true;
    c.enableZoom = true;
    c.enablePan = true;
    c.rotateSpeed = 0.78;
    c.zoomSpeed = 1.12;
    c.panSpeed = 0.82;
    c.screenSpacePanning = true;
    c.mouseButtons.LEFT = MOUSE.ROTATE;
    c.mouseButtons.MIDDLE = MOUSE.DOLLY;
    c.mouseButtons.RIGHT = MOUSE.PAN;
    c.touches.ONE = TOUCH.ROTATE;
    c.touches.TWO = TOUCH.DOLLY_PAN;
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
  const [portfolio, setPortfolio] = useState<PortfolioSnapshot | null>(null);
  const [portfolioError, setPortfolioError] = useState<string | null>("Menghubungkan ke Golden Break Capital…");
  const [mediaUrl, setMediaUrl] = useState("");
  const [mediaDraft, setMediaDraft] = useState("");
  const [mediaMessage, setMediaMessage] = useState("");
  const [mediaSearchSource, setMediaSearchSource] = useState<"yt" | "bili">("yt");
  const [mediaSearchMode, setMediaSearchMode] = useState<"grid" | "list">("grid");
  const [mediaResults, setMediaResults] = useState<MediaSearchItem[]>([]);
  const [mediaNext, setMediaNext] = useState("");
  const [mediaLoading, setMediaLoading] = useState(false);
  const [mediaSearchError, setMediaSearchError] = useState("");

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

  const searchMedia = useCallback(async (continuation = "") => {
    const value = mediaDraft.trim();
    if (!value || mediaLoading) return;

    if (!continuation) {
      try {
        const parsed = new URL(value);
        if (!["http:", "https:"].includes(parsed.protocol)) throw new Error("URL tidak diizinkan");
        setMediaUrl(value);
        setMediaMessage("Sumber dikirim ke TV.");
        setMediaSearchError("");
        return;
      } catch {
        // Non-URL input is treated as a search query.
      }
      setMediaResults([]);
      setMediaNext("");
      setMediaSearchError("");
    }

    setMediaLoading(true);
    try {
      const params = new URLSearchParams({ q: value, p: mediaSearchSource });
      if (continuation) params.set("c", continuation);
      const response = await fetch("/api/media-search?" + params.toString(), { cache: "no-store" });
      const payload = await response.json() as { ok?: boolean; items?: MediaSearchItem[]; next?: string; error?: string };
      if (!response.ok || !payload.ok || !Array.isArray(payload.items)) {
        throw new Error(payload.error || "Pencarian media gagal.");
      }
      setMediaResults((current) => continuation ? [...current, ...payload.items!] : payload.items!);
      setMediaNext(payload.next || "");
      setMediaSearchError(payload.items.length ? "" : "Tidak ada hasil. Coba kata kunci lain.");
    } catch (error) {
      setMediaSearchError(error instanceof Error ? error.message : "Pencarian media gagal.");
    } finally {
      setMediaLoading(false);
    }
  }, [mediaDraft, mediaLoading, mediaSearchSource]);

  const playMediaItem = useCallback((item: MediaSearchItem) => {
    const url = item.url || (mediaSearchSource === "bili"
      ? "https://www.bilibili.com/video/" + item.id
      : "https://www.youtube.com/watch?v=" + item.id);
    setMediaUrl(url);
    setMediaMessage("Memutar: " + item.title);
  }, [mediaSearchSource]);

  const selectAgent = useCallback((id: AgentId) => {
    onSelect(id);
    setFocus({ type: "agent", id });
    setSel({ kind: "agent", id });
  }, [onSelect]);
  const pickRoom = useCallback((id: RoomId) => { setFocus({ type: "room", id }); setSel({ kind: "room", id }); }, []);

  const api = useMemo<WorldApi>(() => ({
    ui, setUI, sim, sel, setSel, hover: setHover, selectAgent, pickRoom,
    portfolio, portfolioError, mediaUrl,
  }), [ui, sim, sel, selectAgent, pickRoom, portfolio, portfolioError, mediaUrl]);

  return (
    <div style={{ position: "relative", width: "100%", height: "100%" }}>
      <Canvas
        shadows dpr={[1, 1.5]} camera={{ position: [16, 17, 19], fov: 34 }} gl={{ antialias: true, alpha: true }}
        onCreated={({ gl }) => { gl.setClearColor("#e9f0ed", 0); }}
      >
        <Scene api={api} focus={focus} />
      </Canvas>
      {sel?.kind === "object" && sel.id === "tv" && (
        <section style={{ position: "absolute", zIndex: 20, right: 14, top: 70, width: "min(430px, calc(100% - 28px))", maxHeight: "calc(100% - 86px)", display: "flex", flexDirection: "column", overflow: "hidden", borderRadius: 14, background: "rgba(11,16,20,.97)", border: "1px solid rgba(214,162,76,.36)", color: "#f2f5f3", boxShadow: "0 18px 48px rgba(0,0,0,.38)", fontFamily: "DM Sans, sans-serif", backdropFilter: "blur(18px)" }}>
          <header style={{ padding: "12px 13px 10px", display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid rgba(255,255,255,.08)" }}>
            <div>
              <div style={{ fontSize: 10, letterSpacing: ".17em", color: "#d9a24f", fontWeight: 800 }}>GOLDEN BREAK CAPITAL</div>
              <strong style={{ display: "block", marginTop: 3, fontSize: 13 }}>MEDIA ROOM · SEARCH & PLAY</strong>
            </div>
            <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
              <button type="button" onClick={() => { setMediaUrl(""); setMediaMessage("Layar dihentikan."); }} style={{ border: "1px solid rgba(255,255,255,.13)", background: "#151d22", color: "#e7c17f", cursor: "pointer", borderRadius: 8, padding: "7px 10px", fontSize: 10, fontWeight: 700 }}>STOP</button>
              <button type="button" onClick={() => setUI((u) => ({ ...u, tv: { ...u.tv, on: !u.tv.on } }))} style={{ border: "1px solid rgba(255,255,255,.13)", background: ui.tv.on ? "rgba(217,162,79,.14)" : "#d9a24f", color: ui.tv.on ? "#e7c17f" : "#171d20", cursor: "pointer", borderRadius: 8, padding: "7px 10px", fontSize: 10, fontWeight: 800 }}>{ui.tv.on ? "MATIKAN" : "NYALAKAN"}</button>
              <button type="button" aria-label="Tutup panel pencarian media" title="Tutup panel" onClick={() => setSel(null)} style={{ width: 29, height: 29, border: "1px solid rgba(255,255,255,.16)", borderRadius: 7, background: "#151d22", color: "#dce4df", cursor: "pointer", fontSize: 18, lineHeight: 1 }}>×</button>
            </div>
          </header>

          <form onSubmit={(event) => { event.preventDefault(); void searchMedia(); }} style={{ padding: 12, display: "flex", flexDirection: "column", gap: 8, borderBottom: "1px solid rgba(255,255,255,.08)" }}>
            <div style={{ display: "flex", gap: 7 }}>
              <input aria-label="Cari video atau tempel link media" value={mediaDraft} onChange={(event) => setMediaDraft(event.target.value)} placeholder="Cari video atau tempel link stream…" style={{ minWidth: 0, flex: 1, height: 38, padding: "0 12px", borderRadius: 8, border: "1px solid rgba(255,255,255,.14)", color: "#f2f5f3", background: "#070c10", fontSize: 11, outline: "none" }} />
              <button type="submit" disabled={mediaLoading || !mediaDraft.trim()} style={{ border: 0, borderRadius: 8, padding: "0 14px", background: "#d9a24f", color: "#171d20", fontWeight: 800, fontSize: 11, cursor: "pointer", opacity: mediaLoading ? .65 : 1 }}>{mediaLoading ? "…" : "CARI"}</button>
            </div>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
              <div style={{ display: "flex", gap: 5 }}>
                <button type="button" onClick={() => setMediaSearchSource("yt")} style={{ border: "1px solid " + (mediaSearchSource === "yt" ? "rgba(217,162,79,.65)" : "rgba(255,255,255,.12)"), background: mediaSearchSource === "yt" ? "rgba(217,162,79,.16)" : "#12191e", color: mediaSearchSource === "yt" ? "#e8bd74" : "#9ba8a7", borderRadius: 7, padding: "6px 9px", fontSize: 10, cursor: "pointer" }}>▶ YouTube</button>
                <button type="button" onClick={() => setMediaSearchSource("bili")} style={{ border: "1px solid " + (mediaSearchSource === "bili" ? "rgba(217,162,79,.65)" : "rgba(255,255,255,.12)"), background: mediaSearchSource === "bili" ? "rgba(217,162,79,.16)" : "#12191e", color: mediaSearchSource === "bili" ? "#e8bd74" : "#9ba8a7", borderRadius: 7, padding: "6px 9px", fontSize: 10, cursor: "pointer" }}>▣ Bilibili</button>
              </div>
              <div style={{ display: "flex", gap: 3, padding: 3, background: "#070c10", borderRadius: 7 }}>
                <button type="button" onClick={() => setMediaSearchMode("grid")} aria-label="Grid view" style={{ border: 0, borderRadius: 5, width: 28, height: 25, background: mediaSearchMode === "grid" ? "#d9a24f" : "transparent", color: mediaSearchMode === "grid" ? "#151a1d" : "#9ba8a7", cursor: "pointer" }}>▦</button>
                <button type="button" onClick={() => setMediaSearchMode("list")} aria-label="List view" style={{ border: 0, borderRadius: 5, width: 28, height: 25, background: mediaSearchMode === "list" ? "#d9a24f" : "transparent", color: mediaSearchMode === "list" ? "#151a1d" : "#9ba8a7", cursor: "pointer" }}>☰</button>
              </div>
            </div>
          </form>

          <div style={{ overflowY: "auto", minHeight: 0, padding: 10 }}>
            {mediaMessage && <div style={{ color: "#9fb5aa", fontSize: 10, margin: "1px 2px 9px", lineHeight: 1.4 }}>{mediaMessage}</div>}
            {mediaSearchError && <div style={{ padding: 10, border: "1px solid rgba(239,133,133,.2)", background: "rgba(239,133,133,.07)", borderRadius: 8, color: "#e9a09a", fontSize: 11, marginBottom: 8 }}>{mediaSearchError}</div>}
            {!mediaResults.length && !mediaLoading && !mediaSearchError && (
              <div style={{ padding: "30px 15px", textAlign: "center", color: "#82928f", fontSize: 11, lineHeight: 1.65 }}>
                <div style={{ fontSize: 22, marginBottom: 7, color: "#d9a24f" }}>⌕</div>
                <b style={{ color: "#d9e1dd" }}>Cari media untuk TV</b>
                <div>Masukkan judul video, atau tempel URL YouTube, Bilibili, maupun stream HLS / M3U8.</div>
              </div>
            )}
            <div style={{ display: "grid", gridTemplateColumns: mediaSearchMode === "grid" ? "repeat(2,minmax(0,1fr))" : "1fr", gap: 9 }}>
              {mediaResults.map((item) => (
                <button key={item.id} type="button" onClick={() => playMediaItem(item)} style={{ minWidth: 0, display: "flex", flexDirection: mediaSearchMode === "grid" ? "column" : "row", gap: 8, textAlign: "left", padding: 7, border: "1px solid rgba(255,255,255,.09)", borderRadius: 9, background: "#11191e", color: "#edf1ee", cursor: "pointer" }}>
                  {item.thumb
                    ? <img src={item.thumb} alt="" loading="lazy" referrerPolicy="no-referrer" style={{ width: mediaSearchMode === "grid" ? "100%" : 112, height: mediaSearchMode === "grid" ? 78 : 64, objectFit: "cover", borderRadius: 6, background: "#080d11", flexShrink: 0 }} />
                    : <div style={{ width: mediaSearchMode === "grid" ? "100%" : 112, height: mediaSearchMode === "grid" ? 78 : 64, display: "grid", placeItems: "center", background: "#080d11", borderRadius: 6, color: "#d9a24f", flexShrink: 0 }}>▶</div>}
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ fontSize: 10, fontWeight: 700, lineHeight: 1.4, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{item.title}</div>
                    <div style={{ marginTop: 5, fontSize: 9, color: "#83918f", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{item.channel || "Media"}{item.dur ? " · " + item.dur : ""}</div>
                    <div style={{ marginTop: 6, fontSize: 9, color: "#d9a24f", fontWeight: 800 }}>▶ PUTAR</div>
                  </div>
                </button>
              ))}
            </div>
            {mediaNext && <button type="button" disabled={mediaLoading} onClick={() => void searchMedia(mediaNext)} style={{ width: "100%", marginTop: 10, padding: 10, border: "1px solid rgba(217,162,79,.35)", borderRadius: 8, color: "#e7c17f", background: "#151d22", cursor: "pointer", fontSize: 10, fontWeight: 800 }}>{mediaLoading ? "Memuat…" : "MUAT HASIL BERIKUTNYA"}</button>}
            {mediaLoading && <div style={{ padding: 14, textAlign: "center", color: "#d9a24f", fontSize: 10 }}>Mencari media…</div>}
          </div>
          <footer style={{ padding: "8px 12px", borderTop: "1px solid rgba(255,255,255,.08)", color: "#657571", fontSize: 9, lineHeight: 1.5 }}>
            YouTube dan Bilibili · URL langsung untuk stream IPTV / HLS M3U8.
          </footer>
        </section>
      )}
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
