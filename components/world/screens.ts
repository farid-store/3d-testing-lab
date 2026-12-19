// Layar animasi berbasis canvas. Semua konten adalah SIMULASI lokal (bukan feed/siaran live).
import { CanvasTexture, MeshBasicMaterial, SRGBColorSpace } from "three";
import type { UIState } from "./context";

interface Surf { c: HTMLCanvasElement; g: CanvasRenderingContext2D; t: CanvasTexture; mat: MeshBasicMaterial; off: boolean }
function surf(w: number, h: number): Surf {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return { c, g: c.getContext("2d")!, t, mat: new MeshBasicMaterial({ map: t, toneMapped: false }), off: false };
}

interface Candle { o: number; h: number; l: number; c: number }
export const ARCADE_IDS = ["arc1", "arc2", "arc3"] as const;

export interface Screens {
  tv: Surf; disp: Surf; mon: Surf; arc: Surf[];
  candles: Candle[]; lastCandle: number; price: number; seed: number;
}

function rnd(s: Screens) {
  s.seed = (s.seed * 1664525 + 1013904223) >>> 0;
  return s.seed / 4294967296;
}
function nextCandle(s: Screens) {
  const o = s.price;
  const c = o + (rnd(s) - 0.48) * 6;
  const h = Math.max(o, c) + rnd(s) * 3;
  const l = Math.min(o, c) - rnd(s) * 3;
  s.price = c;
  s.candles.push({ o, h, l, c });
  if (s.candles.length > 36) s.candles.shift();
}

export function createScreens(): Screens {
  const s: Screens = {
    tv: surf(512, 288), disp: surf(384, 216), mon: surf(256, 160),
    arc: [surf(128, 96), surf(128, 96), surf(128, 96)],
    candles: [], lastCandle: 0, price: 2350, seed: 20261219,
  };
  for (let i = 0; i < 36; i++) nextCandle(s);
  return s;
}

function paintOff(f: Surf) {
  if (f.off) return;
  const { g, c } = f;
  const gr = g.createLinearGradient(0, 0, c.width, c.height);
  gr.addColorStop(0, "#161d22"); gr.addColorStop(0.5, "#0c1114"); gr.addColorStop(1, "#1b242a");
  g.fillStyle = gr; g.fillRect(0, 0, c.width, c.height);
  f.t.needsUpdate = true; f.off = true;
}

function candlesPlot(g: CanvasRenderingContext2D, s: Screens, x: number, y: number, w: number, h: number) {
  const cs = s.candles;
  const min = Math.min(...cs.map((k) => k.l)), max = Math.max(...cs.map((k) => k.h));
  const cw = w / cs.length, Y = (v: number) => y + h - ((v - min) / (max - min || 1)) * h;
  g.strokeStyle = "rgba(255,255,255,.07)"; g.lineWidth = 1;
  for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(x, y + (h / 4) * i); g.lineTo(x + w, y + (h / 4) * i); g.stroke(); }
  cs.forEach((k, i) => {
    const cx = x + i * cw + cw / 2;
    g.strokeStyle = g.fillStyle = k.c >= k.o ? "#43c595" : "#e5685f";
    g.beginPath(); g.moveTo(cx, Y(k.h)); g.lineTo(cx, Y(k.l)); g.stroke();
    const top = Y(Math.max(k.o, k.c)), bot = Y(Math.min(k.o, k.c));
    g.fillRect(cx - cw * 0.3, top, cw * 0.6, Math.max(1.5, bot - top));
  });
}

const SLIDES = ["Ringkasan sesi Asia", "Level kunci minggu ini", "Skenario risiko", "Rencana eksekusi"];

function paintTV(s: Screens, t: number, mode: number) {
  const { g, c } = s.tv; const W = c.width, H = c.height;
  g.fillStyle = "#0d1317"; g.fillRect(0, 0, W, H);
  g.textBaseline = "top";
  if (mode === 0) {
    g.fillStyle = "#e9eef0"; g.font = "700 22px system-ui"; g.fillText("XAU/USD", 20, 14);
    g.fillStyle = "#43c595"; g.font = "600 16px system-ui"; g.fillText(s.price.toFixed(2), 120, 18);
    candlesPlot(g, s, 20, 52, W - 40, H - 80);
  } else if (mode === 1) {
    const i = Math.floor(t / 5) % SLIDES.length;
    g.fillStyle = "#d6a24c"; g.fillRect(0, 0, 10, H);
    g.fillStyle = "#f3efe4"; g.font = "700 30px system-ui"; g.fillText("Daily Briefing", 36, 30);
    g.fillStyle = "#9fb3b8"; g.font = "500 20px system-ui"; g.fillText(`Slide ${i + 1}/${SLIDES.length}`, 36, 76);
    g.fillStyle = "#e9eef0"; g.font = "600 28px system-ui"; g.fillText(SLIDES[i], 36, 130, W - 70);
    g.fillStyle = "rgba(255,255,255,.12)"; g.fillRect(36, H - 40, W - 72, 6);
    g.fillStyle = "#d6a24c"; g.fillRect(36, H - 40, ((t % 5) / 5) * (W - 72), 6);
  } else {
    for (let i = 0; i < 4; i++) {
      g.beginPath();
      g.strokeStyle = `hsla(${170 + i * 22},55%,${55 + i * 5}%,${0.7 - i * 0.12})`; g.lineWidth = 3;
      for (let x = 0; x <= W; x += 8) {
        const y = H * 0.55 + Math.sin(x * 0.018 + t * (0.8 + i * 0.25) + i) * (28 + i * 10);
        x === 0 ? g.moveTo(x, y) : g.lineTo(x, y);
      }
      g.stroke();
    }
    g.fillStyle = "#e9eef0"; g.font = "600 22px system-ui"; g.fillText("Ambient mode", 22, 18);
  }
  g.fillStyle = "rgba(255,255,255,.55)"; g.font = "600 12px system-ui"; g.fillText("DEMO — data simulasi", W - 150, H - 20);
  s.tv.t.needsUpdate = true; s.tv.off = false;
}

function paintDisp(s: Screens, t: number, mode: number) {
  const { g, c } = s.disp; const W = c.width, H = c.height;
  g.fillStyle = "#101a1c"; g.fillRect(0, 0, W, H); g.textBaseline = "top";
  if (mode === 0) {
    g.fillStyle = "#e9eef0"; g.font = "700 18px system-ui"; g.fillText("Dashboard Tim (demo)", 16, 12);
    const bars = ["Risk", "Riset", "Strategi", "Edu", "Market"];
    bars.forEach((b, i) => {
      const v = 0.45 + 0.4 * Math.abs(Math.sin(t * 0.4 + i * 1.3));
      g.fillStyle = "#9fb3b8"; g.font = "500 13px system-ui"; g.fillText(b, 16, 50 + i * 30);
      g.fillStyle = "rgba(255,255,255,.1)"; g.fillRect(84, 52 + i * 30, W - 110, 14);
      g.fillStyle = ["#4f9d9a", "#d9a24f", "#5f8fb8", "#6fa37c", "#cf7d5f"][i]; g.fillRect(84, 52 + i * 30, (W - 110) * v, 14);
    });
  } else if (mode === 1) {
    const i = Math.floor(t / 6) % SLIDES.length;
    g.fillStyle = "#d6a24c"; g.fillRect(0, 0, W, 6);
    g.fillStyle = "#f3efe4"; g.font = "700 26px system-ui"; g.fillText("Presentasi Strategi", 20, 40);
    g.fillStyle = "#e9eef0"; g.font = "600 22px system-ui"; g.fillText(`${i + 1}. ${SLIDES[i]}`, 20, 100, W - 40);
    g.fillStyle = "#9fb3b8"; g.font = "500 14px system-ui"; g.fillText("Slide otomatis berganti tiap 6 detik", 20, H - 30);
  } else {
    const cols = 12, rows = 6, cw = (W - 32) / cols, rh = (H - 70) / rows;
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
      const v = Math.sin(i * 0.9 + j * 1.7 + t * 0.6);
      g.fillStyle = v > 0 ? `rgba(67,197,149,${0.2 + v * 0.6})` : `rgba(229,104,95,${0.2 - v * 0.6})`;
      g.fillRect(16 + i * cw + 1, 50 + j * rh + 1, cw - 2, rh - 2);
    }
    g.fillStyle = "#e9eef0"; g.font = "700 18px system-ui"; g.fillText("Heatmap korelasi (demo)", 16, 12);
  }
  s.disp.t.needsUpdate = true; s.disp.off = false;
}

function paintMon(s: Screens) {
  const { g, c } = s.mon; const W = c.width, H = c.height;
  g.fillStyle = "#0f171a"; g.fillRect(0, 0, W, H);
  candlesPlot(g, s, 10, 14, W - 20, H - 28);
  s.mon.t.needsUpdate = true; s.mon.off = false;
}

function paintArcade(f: Surf, t: number, i: number) {
  const { g, c } = f; const W = c.width, H = c.height;
  g.fillStyle = "#12121f"; g.fillRect(0, 0, W, H);
  const hue = [330, 260, 200][i];
  for (let k = 0; k < 7; k++) {
    const y = (k * 18 + t * 40) % H;
    g.fillStyle = `hsla(${hue},70%,60%,.35)`; g.fillRect(0, y, W, 3);
  }
  const px = W / 2 + Math.sin(t * 2 + i) * (W / 3);
  g.fillStyle = `hsl(${hue},80%,70%)`; g.fillRect(px - 8, H - 24, 16, 10); g.fillRect(px - 2, H - 32, 4, 8);
  for (let k = 0; k < 5; k++) {
    const x = ((k * 29 + t * 18 * (1 + i * 0.3)) % (W - 16)) + 4;
    const y = 10 + ((k * 13 + t * 12) % 30);
    g.fillStyle = "#e5c57c"; g.fillRect(x, y, 10, 7);
  }
  f.t.needsUpdate = true; f.off = false;
}

export function updateScreens(s: Screens, t: number, ui: UIState) {
  if (t - s.lastCandle > 0.8) { nextCandle(s); s.lastCandle = t; }
  ui.tv.on ? paintTV(s, t, ui.tv.mode) : paintOff(s.tv);
  ui.disp.on ? paintDisp(s, t, ui.disp.mode) : paintOff(s.disp);
  paintMon(s); // monitor mati diganti material gelap per-monitor, tekstur bersama tetap jalan
  ARCADE_IDS.forEach((id, i) => (ui.arcade[id] ? paintArcade(s.arc[i], t, i) : paintOff(s.arc[i])));
}
