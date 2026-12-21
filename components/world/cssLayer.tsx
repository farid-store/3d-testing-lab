"use client";

// Menempelkan DOM (iframe YouTube / widget TradingView) ke permukaan objek 3D.
// Cara kerja: CSS3DRenderer menggambar elemen di <div> BELAKANG canvas; di layar tersebut canvas
// diberi "lubang" transparan (material NoBlending, opacity 0) sehingga iframe terlihat tembus,
// tetap tertutup objek 3D yang ada di depannya.
import { createContext, useContext, useEffect, useMemo, useRef } from "react";
import type { ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { useFrame, useThree } from "@react-three/fiber";
import { CSS3DObject, CSS3DRenderer } from "three/examples/jsm/renderers/CSS3DRenderer.js";
import { DoubleSide, NoBlending, Quaternion, Scene, Vector3 } from "three";
import type { Group, Mesh } from "three";
import { TICKER_SYMBOLS } from "./markets";

export type Content =
  | { kind: "youtube"; id: string; muted: boolean; key: string }
  | { kind: "bilibili"; id: string; key: string }
  | { kind: "hls"; url: string; key: string }
  | { kind: "chart"; symbol: string; interval: string; key: string }
  | { kind: "calendar"; key: string }
  | { kind: "ticker"; key: string };

type HlsInstance = { loadSource: (url: string) => void; attachMedia: (media: HTMLMediaElement) => void; destroy: () => void };
type HlsConstructor = { new (): HlsInstance; isSupported: () => boolean };
const activeHls = new WeakMap<HTMLElement, { destroy: () => void }>();
function clearWidget(el: HTMLElement) {
  activeHls.get(el)?.destroy();
  activeHls.delete(el);
  el.innerHTML = "";
}

const SceneCtx = createContext<Scene | null>(null);

export function CssBridge({ root, children }: { root: HTMLElement | null; children: ReactNode }) {
  const scene = useMemo(() => new Scene(), []);
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);
  const rend = useRef<CSS3DRenderer | null>(null);

  useEffect(() => {
    if (!root) return;
    const r = new CSS3DRenderer({ element: root });
    rend.current = r;
    r.setSize(size.width, size.height);
    return () => { rend.current = null; root.innerHTML = ""; };
  }, [root]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { rend.current?.setSize(size.width, size.height); }, [size]);

  // dipasang SETELAH <Rig/> (sibling sebelumnya) dan setelah anak-anaknya, jadi kamera & matriks sudah final
  useFrame(() => { rend.current?.render(scene, camera); });
  return <SceneCtx.Provider value={scene}>{children}</SceneCtx.Provider>;
}

/* ───────────── Mount imperatif ───────────── */
function widget(el: HTMLElement, name: string, cfg: object) {
  const box = document.createElement("div");
  box.className = "tradingview-widget-container";
  box.style.cssText = "width:100%;height:100%";
  const inner = document.createElement("div");
  inner.className = "tradingview-widget-container__widget";
  inner.style.cssText = "width:100%;height:100%";
  const s = document.createElement("script");
  s.src = `https://s3.tradingview.com/external-embedding/embed-widget-${name}.js`;
  s.async = true;
  s.innerHTML = JSON.stringify(cfg);
  box.append(inner, s);
  el.append(box);
}

function mount(el: HTMLElement, c: Content) {
  clearWidget(el);
  if (c.kind === "youtube") {
    const f = document.createElement("iframe");
    f.src = `https://www.youtube.com/embed/${encodeURIComponent(c.id)}?autoplay=1&rel=0&playsinline=1&modestbranding=1${c.muted ? "&mute=1" : ""}`;
    f.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
    f.allowFullscreen = true;
    f.title = "YouTube";
    f.style.cssText = "width:100%;height:100%;border:0;background:#000";
    el.append(f);
  } else if (c.kind === "bilibili") {
    const f = document.createElement("iframe");
    f.src = `https://player.bilibili.com/player.html?bvid=${encodeURIComponent(c.id)}&autoplay=1&high_quality=1`;
    f.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
    f.allowFullscreen = true;
    f.referrerPolicy = "strict-origin-when-cross-origin";
    f.title = "Bilibili";
    f.style.cssText = "width:100%;height:100%;border:0;background:#000";
    el.append(f);
  } else if (c.kind === "hls") {
    const video = document.createElement("video");
    video.controls = true;
    video.autoplay = true;
    video.playsInline = true;
    video.style.cssText = "width:100%;height:100%;object-fit:contain;background:#000";
    const src = `/api/hls?url=${encodeURIComponent(c.url)}`;
    if (video.canPlayType("application/vnd.apple.mpegurl")) {
      video.src = src;
      el.append(video);
    } else {
      let cancelled = false;
      let instance: HlsInstance | null = null;
      const script = document.createElement("script");
      script.src = "https://cdn.jsdelivr.net/npm/hls.js@1.5.15/dist/hls.min.js";
      script.async = true;
      script.onload = () => {
        if (cancelled) return;
        const Hls = (window as Window & { Hls?: HlsConstructor }).Hls;
        if (Hls?.isSupported()) {
          instance = new Hls();
          instance.loadSource(src);
          instance.attachMedia(video);
        } else video.src = src;
      };
      script.onerror = () => { if (!cancelled) video.src = src; };
      activeHls.set(el, { destroy: () => { cancelled = true; instance?.destroy(); script.remove(); } });
      el.append(video, script);
    }
  } else if (c.kind === "calendar") {
    widget(el, "events", {
      colorTheme: "dark", isTransparent: false, width: "100%", height: "100%",
      locale: "en", importanceFilter: "-1,0,1", countryFilter: "us,gb,eu,jp",
    });
  } else if (c.kind === "chart") {
    widget(el, "advanced-chart", {
      autosize: true, symbol: c.symbol, interval: c.interval, timezone: "Asia/Jakarta", theme: "dark", style: "1", locale: "en",
      hide_side_toolbar: false, hide_top_toolbar: false, withdateranges: true, allow_symbol_change: false, save_image: false, calendar: false, hide_volume: true,
      support_host: "https://www.tradingview.com",
    });
  } else {
    widget(el, "ticker-tape", {
      symbols: TICKER_SYMBOLS, showSymbolLogo: false, colorTheme: "dark", isTransparent: false, displayMode: "adaptive", locale: "en",
    });
  }
}

/* ───────────── Layar ───────────── */
const tmpS = new Vector3();
const tmpQ = new Quaternion();

/**
 * Permukaan layar di dunia 3D. `children` = tampilan cadangan (tekstur) saat belum live.
 * `near`: jarak kamera (m) di bawah mana konten live dimuat; kosong = selalu live.
 */
export function CssScreen({ worldW, worldH, px, content, near, children, portal }: {
  worldW: number; worldH: number; px: [number, number]; content: Content | null; near?: number; children?: ReactNode; portal?: ReactNode;
}) {
  const scene = useContext(SceneCtx);
  const camera = useThree((s) => s.camera);
  const grp = useRef<Group>(null);
  const fb = useRef<Group>(null);
  const hole = useRef<Mesh>(null);
  const el = useMemo(() => {
    const d = document.createElement("div");
    d.style.cssText = `width:${px[0]}px;height:${px[1]}px;background:#000;overflow:hidden;visibility:hidden`;
    return d;
  }, [px[0], px[1]]); // eslint-disable-line react-hooks/exhaustive-deps
  const obj = useMemo(() => new CSS3DObject(el), [el]);
  const st = useRef({ key: "", t: 0 });
  const contentRef = useRef(content);
  contentRef.current = content;

  // Render konten React di root DOM terpisah, bukan sebagai child R3F.
  // Setiap root memakai elemen "host" sendiri (anak dari `el`) supaya createRoot tidak pernah dipanggil dua kali
  // pada container yang sama (Strict Mode dev), dan unmount ditunda ke microtask agar tidak terjadi
  // "synchronously unmount a root while React was already rendering".
  const hasPortal = portal != null;
  const portalRoot = useRef<Root | null>(null);
  const portalRef = useRef(portal);
  portalRef.current = portal;

  useEffect(() => {
    if (!hasPortal) return;
    const host = document.createElement("div");
    host.style.cssText = "width:100%;height:100%";
    el.appendChild(host);
    const root = createRoot(host);
    portalRoot.current = root;
    root.render(portalRef.current);
    return () => {
      portalRoot.current = null;
      queueMicrotask(() => { root.unmount(); host.remove(); });
    };
  }, [el, hasPortal]);

  useEffect(() => {
    if (hasPortal) portalRoot.current?.render(portal);
  }, [portal, hasPortal]);

  useEffect(() => {
    if (!scene) return;
    scene.add(obj);
    return () => {
      scene.remove(obj);
      el.remove();
      // jangan hapus isi `el` bila dikelola React root; konten non-React dibersihkan di sini
      if (!hasPortal) el.innerHTML = "";
      st.current.key = "";
    };
  }, [scene, obj, el, hasPortal]);

  useFrame((_, dt) => {
    const g = grp.current;
    if (!g) return;
    g.updateWorldMatrix(true, false);
    g.matrixWorld.decompose(obj.position, tmpQ, tmpS);
    obj.quaternion.copy(tmpQ);
    obj.scale.setScalar(worldW / px[0]);

    const s = st.current;
    s.t -= dt;
    if (s.t > 0) return;
    s.t = 0.25;
    const c = contentRef.current;
    const dist = camera.position.distanceTo(obj.position);
    const want = (portal != null || !!c) && (near == null || dist < (s.key ? near * 1.2 : near));
    const key = want ? (portal != null ? "react-portal" : c ? `${c.kind}:${c.key}` : "") : "";
    if (key !== s.key) {
      if (want && c && portal == null) {
        if (!el.isConnected) return;
        mount(el, c);
      } else if (!want && portal == null) clearWidget(el);
      s.key = key;
    }
    const live = s.key !== "";
    el.style.visibility = live ? "visible" : "hidden";
    if (hole.current) hole.current.visible = live;
    if (fb.current) fb.current.visible = !live;
  });

  return (
    <>
    
    <group ref={grp}>
      <mesh ref={hole} visible={false}>
        <planeGeometry args={[worldW, worldH]} />
        <meshBasicMaterial color="#000000" opacity={0} blending={NoBlending} side={DoubleSide} toneMapped={false} />
      </mesh>
      <group ref={fb}>{children}</group>
    </group>
    </>
  );
}