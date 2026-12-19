// Material & tekstur prosedural (canvas) — tanpa file aset, ringan untuk web.
// Semua dibuat lazy + di-cache supaya aman untuk SSR dan hemat draw call / memori.
import { BoxGeometry, CanvasTexture, DoubleSide, MeshBasicMaterial, MeshStandardMaterial, RepeatWrapping, SRGBColorSpace } from "three";
import type { MeshStandardMaterialParameters } from "three";

type HSL = [number, number, number];

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const hsl = (c: HSL, dl = 0, a = 1) => `hsla(${c[0]},${c[1]}%,${Math.max(0, Math.min(100, c[2] + dl))}%,${a})`;
function canvas(size: number) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  return c;
}

function paintWood(c: HSL, planks: number, seed: number, size = 512) {
  const cv = canvas(size), g = cv.getContext("2d")!, r = rng(seed), ph = size / planks;
  for (let p = 0; p < planks; p++) {
    const y = p * ph;
    g.fillStyle = hsl(c, (r() - 0.5) * 9);
    g.fillRect(0, y, size, ph);
    for (let i = 0; i < 28; i++) {
      const gy = y + r() * ph;
      g.strokeStyle = `rgba(70,40,18,${0.04 + r() * 0.1})`;
      g.lineWidth = 0.6 + r() * 1.5;
      g.beginPath();
      g.moveTo(0, gy);
      g.bezierCurveTo(size * 0.3, gy + (r() - 0.5) * 5, size * 0.65, gy + (r() - 0.5) * 5, size, gy + (r() - 0.5) * 2);
      g.stroke();
    }
    g.fillStyle = "rgba(40,22,8,.5)";
    g.fillRect(0, y, size, 1.6);
    g.fillRect(r() * size, y, 1.6, ph);
  }
  return cv;
}
function paintCarpet(c: HSL, seed: number, size = 256) {
  const cv = canvas(size), g = cv.getContext("2d")!, r = rng(seed);
  g.fillStyle = hsl(c);
  g.fillRect(0, 0, size, size);
  for (let i = 0; i < 16000; i++) {
    g.fillStyle = hsl(c, (r() - 0.5) * 16, 0.55);
    g.fillRect(r() * size, r() * size, 1.4, 1.4);
  }
  g.fillStyle = "rgba(0,0,0,.035)";
  for (let y = 0; y < size; y += 3) g.fillRect(0, y, size, 1);
  return cv;
}
function paintTile(c: HSL, n: number, grout: HSL, seed: number, size = 512) {
  const cv = canvas(size), g = cv.getContext("2d")!, r = rng(seed), ts = size / n;
  g.fillStyle = hsl(grout);
  g.fillRect(0, 0, size, size);
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      const grad = g.createLinearGradient(i * ts, j * ts, (i + 1) * ts, (j + 1) * ts);
      const dl = (r() - 0.5) * 5;
      grad.addColorStop(0, hsl(c, dl + 2));
      grad.addColorStop(1, hsl(c, dl - 2));
      g.fillStyle = grad;
      g.fillRect(i * ts + 1.5, j * ts + 1.5, ts - 3, ts - 3);
    }
  return cv;
}
function paintConcrete(c: HSL, seed: number, size = 512) {
  const cv = canvas(size), g = cv.getContext("2d")!, r = rng(seed);
  g.fillStyle = hsl(c);
  g.fillRect(0, 0, size, size);
  for (let i = 0; i < 40; i++) {
    const x = r() * size, y = r() * size, rad = 30 + r() * 90;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, hsl(c, (r() - 0.5) * 12, 0.35));
    gr.addColorStop(1, hsl(c, 0, 0));
    g.fillStyle = gr;
    g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  for (let i = 0; i < 5000; i++) {
    g.fillStyle = hsl(c, (r() - 0.5) * 20, 0.4);
    g.fillRect(r() * size, r() * size, 1.2, 1.2);
  }
  return cv;
}
function paintPlaster(c: HSL, seed: number, size = 256) {
  const cv = canvas(size), g = cv.getContext("2d")!, r = rng(seed);
  g.fillStyle = hsl(c);
  g.fillRect(0, 0, size, size);
  for (let i = 0; i < 7000; i++) {
    g.fillStyle = hsl(c, (r() - 0.5) * 7, 0.3);
    g.fillRect(r() * size, r() * size, 1.6, 1.6);
  }
  return cv;
}
function paintFabric(c: HSL, seed: number, size = 128) {
  const cv = canvas(size), g = cv.getContext("2d")!, r = rng(seed);
  g.fillStyle = hsl(c);
  g.fillRect(0, 0, size, size);
  for (let x = 0; x < size; x += 2) { g.fillStyle = `rgba(0,0,0,${0.04 + r() * 0.04})`; g.fillRect(x, 0, 1, size); }
  for (let y = 0; y < size; y += 2) { g.fillStyle = `rgba(255,255,255,${0.03 + r() * 0.04})`; g.fillRect(0, y, size, 1); }
  return cv;
}

function mkTex(cv: HTMLCanvasElement) {
  const t = new CanvasTexture(cv);
  t.wrapS = t.wrapT = RepeatWrapping;
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

const store = new Map<string, unknown>();
function memo<T>(k: string, f: () => T): T {
  if (!store.has(k)) store.set(k, f());
  return store.get(k) as T;
}
const textured = (k: string, paint: () => HTMLCanvasElement, o: MeshStandardMaterialParameters = {}, bump = 0.5) =>
  memo(k, () => {
    const t = mkTex(paint());
    return new MeshStandardMaterial({ map: t, bumpMap: t, bumpScale: bump, ...o });
  });

/** Material warna polos (cache per kombinasi). */
export function solid(color: string, rough = 0.8, metal = 0, extra: MeshStandardMaterialParameters = {}) {
  return memo(`s:${color}:${rough}:${metal}:${JSON.stringify(extra)}`, () => new MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...extra }));
}
export function basic(color: string) {
  return memo(`b:${color}`, () => new MeshBasicMaterial({ color, toneMapped: false }));
}

/** Material bertekstur. Ukuran tile (m) diberikan lewat prop `tile` pada <Box>. */
export const M = {
  get woodFloor() { return textured("woodFloor", () => paintWood([32, 36, 62], 7, 11), { roughness: 0.62 }); },
  get woodLight() { return textured("woodLight", () => paintWood([36, 42, 74], 6, 23), { roughness: 0.66 }); },
  get deskWood() { return textured("deskWood", () => paintWood([28, 46, 58], 3, 5), { roughness: 0.5 }, 0.3); },
  get carpetWork() { return textured("carpetWork", () => paintCarpet([205, 9, 60], 3), { roughness: 1 }, 0.9); },
  get carpetMeet() { return textured("carpetMeet", () => paintCarpet([160, 14, 38], 4), { roughness: 1 }, 0.9); },
  get carpetMedia() { return textured("carpetMedia", () => paintCarpet([218, 16, 30], 6), { roughness: 1 }, 0.9); },
  get rug() { return textured("rug", () => paintCarpet([30, 24, 80], 8), { roughness: 1 }, 0.9); },
  get rubber() { return textured("rubber", () => paintTile([232, 12, 24], 4, [232, 10, 14], 9), { roughness: 0.85 }, 0.3); },
  get tileStone() { return textured("tileStone", () => paintTile([40, 10, 86], 4, [40, 8, 68], 12), { roughness: 0.32, metalness: 0.02 }, 0.2); },
  get tileBath() { return textured("tileBath", () => paintTile([190, 14, 91], 8, [190, 8, 74], 13), { roughness: 0.28 }, 0.2); },
  get tileKitchen() { return textured("tileKitchen", () => paintTile([30, 10, 80], 6, [30, 8, 62], 14), { roughness: 0.4 }, 0.2); },
  get concrete() { return textured("concrete", () => paintConcrete([40, 5, 70], 15), { roughness: 0.55 }, 0.6); },
  get plaster() { return textured("plaster", () => paintPlaster([40, 24, 94], 16), { roughness: 0.95 }, 0.3); },
  get plasterGreen() { return textured("plasterGreen", () => paintPlaster([150, 16, 82], 17), { roughness: 0.95 }, 0.3); },
  get sofaSage() { return textured("sofaSage", () => paintFabric([150, 20, 50], 18), { roughness: 0.95 }, 0.8); },
  get sofaSand() { return textured("sofaSand", () => paintFabric([35, 30, 76], 19), { roughness: 0.95 }, 0.8); },
  get sofaNavy() { return textured("sofaNavy", () => paintFabric([215, 28, 32], 20), { roughness: 0.95 }, 0.8); },
  get chairFabric() { return textured("chairFabric", () => paintFabric([170, 16, 42], 21), { roughness: 0.9 }, 0.8); },
  get doorWood() { return textured("doorWood", () => paintWood([28, 40, 48], 2, 22), { roughness: 0.5 }, 0.3); },
  get dark() { return solid("#2f373d", 0.55, 0.15); },
  get metal() { return solid("#8d9aa0", 0.35, 0.7); },
  get trim() { return solid("#7a5638", 0.6); },
  get screenOff() { return solid("#10171b", 0.25, 0.2); },
  get glass() {
    return memo("glass", () => new MeshStandardMaterial({ color: "#bfe3ec", transparent: true, opacity: 0.2, roughness: 0.05, metalness: 0.1, depthWrite: false, side: DoubleSide }));
  },
  get frosted() {
    return memo("frosted", () => new MeshStandardMaterial({ color: "#e4efec", transparent: true, opacity: 0.55, roughness: 0.7, depthWrite: false, side: DoubleSide }));
  },
  get lampOn() { return memo("lampOn", () => new MeshBasicMaterial({ color: "#ffe2a8", toneMapped: false })); },
  get lampOff() { return solid("#c9c3b4", 0.8); },
  get ledGreen() { return basic("#58e29a"); },
  get ledAmber() { return basic("#ffb84d"); },
  get ledRed() { return basic("#ff6a5c"); },
};

/* ───────────── Geometri kotak ber-UV (tekstur skala dunia) ───────────── */
const geoCache = new Map<string, BoxGeometry>();
export function boxGeo(w: number, h: number, d: number, tile = 0) {
  const key = `${w.toFixed(3)}|${h.toFixed(3)}|${d.toFixed(3)}|${tile}`;
  let g = geoCache.get(key);
  if (!g) {
    g = new BoxGeometry(w, h, d);
    if (tile > 0) {
      const uv = g.attributes.uv;
      // urutan face BoxGeometry: +x, -x, +y, -y, +z, -z (4 vertex per face)
      const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
      for (let f = 0; f < 6; f++)
        for (let v = 0; v < 4; v++) {
          const i = f * 4 + v;
          uv.setXY(i, (uv.getX(i) * dims[f][0]) / tile, (uv.getY(i) * dims[f][1]) / tile);
        }
      uv.needsUpdate = true;
    }
    geoCache.set(key, g);
  }
  return g;
}

/* ───────────── Tekstur label / signage ───────────── */
export function labelMat(key: string, text: string, sub: string, bg: string, fg: string, accent = "#d6a24c", w = 512, h = 128) {
  return memo(`label:${key}`, () => {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    const g = c.getContext("2d")!;
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.fillStyle = accent; g.fillRect(0, 0, 10, h);
    g.fillStyle = fg; g.textBaseline = "middle";
    g.font = `700 ${sub ? h * 0.36 : h * 0.44}px system-ui, sans-serif`;
    g.fillText(text, 28, sub ? h * 0.38 : h * 0.5, w - 44);
    if (sub) { g.fillStyle = accent; g.font = `500 ${h * 0.22}px system-ui, sans-serif`; g.fillText(sub, 28, h * 0.74, w - 44); }
    const t = new CanvasTexture(c);
    t.colorSpace = SRGBColorSpace;
    t.anisotropy = 4;
    return new MeshBasicMaterial({ map: t, toneMapped: false });
  });
}

/** Tampilan cadangan monitor pair (dipakai saat jauh / belum live): nama pair + sparkline statis. */
export function pairMat(label: string) {
  return memo(`pair:${label}`, () => {
    const c = document.createElement("canvas");
    c.width = 256; c.height = 148;
    const g = c.getContext("2d")!;
    g.fillStyle = "#0f171a"; g.fillRect(0, 0, 256, 148);
    let h = 0; for (const ch of label) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    const r = rng(h);
    g.strokeStyle = "#43c595"; g.lineWidth = 2; g.beginPath();
    let y = 104;
    for (let x = 0; x <= 256; x += 8) { y = Math.max(70, Math.min(135, y + (r() - 0.5) * 16)); x === 0 ? g.moveTo(x, y) : g.lineTo(x, y); }
    g.stroke();
    g.fillStyle = "#e9eef0"; g.font = "700 34px system-ui, sans-serif"; g.textBaseline = "top"; g.fillText(label, 14, 12, 228);
    g.fillStyle = "#9fb3b8"; g.font = "500 14px system-ui, sans-serif"; g.fillText("Live saat kamera mendekat", 14, 56);
    const t = new CanvasTexture(c);
    t.colorSpace = SRGBColorSpace;
    return new MeshBasicMaterial({ map: t, toneMapped: false });
  });
}