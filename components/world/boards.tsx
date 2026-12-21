"use client";

import { useEffect, useMemo } from "react";
import { CanvasTexture, MeshBasicMaterial, SRGBColorSpace } from "three";
import { Box, Interactive } from "./parts";
import type { MgChallenge, MgEvent, MgPartner } from "../hub/types";

type V3 = [number, number, number];
export interface BoardLine { text: string; tag?: string; tagColor?: string }

interface Spec { title: string; sub: string; lines: BoardLine[]; empty: string; accent: string; footer: string }

const W = 1024;

function paint(c: HTMLCanvasElement, spec: Spec) {
  const H = c.height;
  const g = c.getContext("2d")!;
  g.clearRect(0, 0, W, H);
  g.fillStyle = "#1f2a2e"; g.fillRect(0, 0, W, H);
  g.fillStyle = spec.accent; g.fillRect(0, 0, 16, H);
  g.textBaseline = "middle"; g.textAlign = "left";
  g.fillStyle = "#f3efe4"; g.font = "700 60px system-ui, sans-serif"; g.fillText(spec.title, 48, 74, W - 90);
  g.fillStyle = spec.accent; g.font = "500 30px system-ui, sans-serif"; g.fillText(spec.sub, 50, 128, W - 90);
  g.fillStyle = "rgba(255,255,255,.12)"; g.fillRect(48, 158, W - 96, 2);
  const top = 190, bottom = H - 70, max = 5;
  const lines = spec.lines.slice(0, max);
  if (!lines.length) {
    g.fillStyle = "#93a29f"; g.font = "500 34px system-ui, sans-serif"; g.fillText(spec.empty, 50, (top + bottom) / 2, W - 100);
  }
  const step = Math.min(96, (bottom - top) / Math.max(1, max));
  lines.forEach((l, i) => {
    const y = top + step * i + step / 2;
    g.fillStyle = "rgba(255,255,255,.05)"; g.fillRect(40, y - step / 2 + 6, W - 80, step - 12);
    let tagW = 0;
    if (l.tag) {
      g.font = "800 26px system-ui, sans-serif";
      tagW = Math.min(300, g.measureText(l.tag).width + 36);
      g.fillStyle = l.tagColor ?? spec.accent;
      g.beginPath(); if (g.roundRect) g.roundRect(W - 56 - tagW, y - 22, tagW, 44, 22); else g.rect(W - 56 - tagW, y - 22, tagW, 44); g.fill();
      g.fillStyle = "#1f2a2e"; g.textAlign = "center"; g.fillText(l.tag, W - 56 - tagW / 2, y + 1, tagW - 16); g.textAlign = "left";
    }
    g.fillStyle = "#f3efe4"; g.font = "600 38px system-ui, sans-serif";
    g.fillText(l.text, 64, y, W - 150 - tagW);
  });
  g.fillStyle = "#7d898a"; g.font = "500 26px system-ui, sans-serif"; g.fillText(spec.footer, 50, H - 34, W - 100);
}

/** Material kanvas dinamis: digambar ulang hanya bila isi papan berubah. */
function useBoardMaterial(spec: Spec, aspect: number) {
  const { canvas, tex, mat } = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = W; c.height = Math.round(W * aspect);
    const t = new CanvasTexture(c);
    t.colorSpace = SRGBColorSpace; t.anisotropy = 4;
    return { canvas: c, tex: t, mat: new MeshBasicMaterial({ map: t, toneMapped: false }) };
  }, [aspect]);
  const key = JSON.stringify(spec);
  useEffect(() => { paint(canvas, JSON.parse(key) as Spec); tex.needsUpdate = true; }, [canvas, tex, key]);
  useEffect(() => () => { tex.dispose(); mat.dispose(); }, [tex, mat]);
  return mat;
}

/** Papan informasi interaktif: menempel di dinding ("wall") atau berdiri di lantai ("easel"). */
export function HubBoard({ id, label, hint, title, sub, lines, empty, accent = "#d6a24c", footer = "klik untuk membuka panel ›", w = 1.0, h = 0.75, position, rotation, mode = "wall", onActivate }: {
  id: string; label: string; hint: string; title: string; sub: string; lines: BoardLine[]; empty: string; accent?: string; footer?: string;
  w?: number; h?: number; position: V3; rotation?: V3; mode?: "wall" | "easel"; onActivate: () => void;
}) {
  const mat = useBoardMaterial({ title, sub, lines, empty, accent, footer }, h / w);
  const cy = mode === "easel" ? 1.15 : 0;
  return (
    <group position={position} rotation={rotation}>
      {mode === "easel" && (
        <>
          <Box position={[-w / 2 + 0.05, 0.6, -0.02]} size={[0.04, 1.2, 0.04]} color="#2f373d" cast={false} />
          <Box position={[w / 2 - 0.05, 0.6, -0.02]} size={[0.04, 1.2, 0.04]} color="#2f373d" cast={false} />
          <Box position={[0, 0.03, -0.02]} size={[w * 0.9, 0.05, 0.36]} color="#2f373d" cast={false} />
        </>
      )}
      <Interactive id={id} label={label} hint={hint} onActivate={onActivate} panel={false} box={{ size: [w + 0.1, h + 0.1, 0.1], pos: [0, cy, 0.02] }}>
        <Box position={[0, cy, 0]} size={[w + 0.08, h + 0.08, 0.04]} color="#2f373d" cast={false} />
        <mesh position={[0, cy, 0.0225]} material={mat}><planeGeometry args={[w, h]} /></mesh>
      </Interactive>
    </group>
  );
}

const GREEN = "#58d5a1", AMBER = "#efc06c", GREY = "#9aa5b8";
const clip = (t: string, n = 26) => (t.length > n ? `${t.slice(0, n - 1)}…` : t);

export function eventLines(events: MgEvent[]): BoardLine[] {
  const live = events.filter((e) => e.status !== "ended");
  const pool = (live.length ? live : events).slice();
  pool.sort((a, b) => (a.status === "active" ? 0 : a.status === "scheduled" ? 1 : 2) - (b.status === "active" ? 0 : b.status === "scheduled" ? 1 : 2));
  return pool.slice(0, 5).map((e) => ({ text: clip(e.title), tag: e.status === "active" ? "LIVE" : e.status === "scheduled" ? "SEGERA" : "SELESAI", tagColor: e.status === "active" ? GREEN : e.status === "scheduled" ? AMBER : GREY }));
}
export function challengeLines(list: MgChallenge[]): BoardLine[] {
  return list.filter((c) => c.status === "active").slice(0, 5).map((c) => {
    const total = Array.isArray(c.tasks) ? c.tasks.length : 0;
    return { text: clip(c.title), tag: c.progress ? `${c.progress.done}/${total}` : "AKTIF", tagColor: c.progress ? AMBER : GREEN };
  });
}
export function partnerLines(list: MgPartner[]): BoardLine[] {
  return list.slice(0, 5).map((p) => ({ text: clip(p.name), tag: p.code ? clip(p.code, 12) : undefined }));
}
