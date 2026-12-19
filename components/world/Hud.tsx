"use client";

import type { CSSProperties, ReactNode } from "react";
import { AGENTS, ROOMS } from "./layout";
import type { AgentId, RoomId } from "./layout";
import type { Sel, UIState } from "./context";

export type Focus = { type: "all" } | { type: "room"; id: RoomId } | { type: "agent"; id: AgentId };

const NAV: RoomId[] = ["trading", "meeting", "lounge", "reception", "media", "games", "pantry", "restroom", "server"];

const glass: CSSProperties = {
  background: "rgba(250,248,242,.9)", backdropFilter: "blur(8px)", WebkitBackdropFilter: "blur(8px)",
  border: "1px solid rgba(31,42,46,.12)", borderRadius: 10, color: "#1f2a2e", fontSize: 12, lineHeight: 1.35,
  boxShadow: "0 4px 14px rgba(31,42,46,.12)",
};
const btn = (active = false): CSSProperties => ({
  appearance: "none", cursor: "pointer", border: `1px solid ${active ? "#1f2a2e" : "rgba(31,42,46,.18)"}`, borderRadius: 8,
  padding: "6px 10px", fontSize: 12, fontWeight: 600, whiteSpace: "nowrap", font: "inherit",
  background: active ? "#1f2a2e" : "rgba(255,255,255,.7)", color: active ? "#f6f1e5" : "#1f2a2e",
});

function Row({ children }: { children: ReactNode }) {
  return <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 8 }}>{children}</div>;
}

export interface HudProps {
  ui: UIState;
  setUI: (f: (u: UIState) => UIState) => void;
  sel: Sel;
  clearSel: () => void;
  hoverText: string | null;
  focus: Focus;
  info: { room: string; act: string } | null;
  onAll: () => void;
  onRoom: (id: RoomId) => void;
  onFollow: (id: AgentId) => void;
  onRelease: () => void;
}

export function Hud(p: HudProps) {
  const { ui, setUI, sel } = p;
  const modeBtns = (key: "tv" | "disp", names: string[]) => (
    <Row>
      <button style={btn(ui[key].on)} onClick={() => setUI((u) => ({ ...u, [key]: { ...u[key], on: !u[key].on } }))}>{ui[key].on ? "Matikan" : "Nyalakan"}</button>
      {names.map((n, i) => (
        <button key={n} style={btn(ui[key].on && ui[key].mode === i)} onClick={() => setUI((u) => ({ ...u, [key]: { on: true, mode: i } }))}>{n}</button>
      ))}
    </Row>
  );

  let panel: ReactNode = null;
  if (sel?.kind === "object") {
    const id = sel.id;
    if (id === "tv") panel = <><b>TV Ruang Media</b><div style={{ opacity: 0.7 }}>Konten simulasi lokal, bukan siaran atau feed live.</div>{modeBtns("tv", ["Market demo", "Briefing", "Ambient"])}</>;
    else if (id === "disp") panel = <><b>Display Meeting</b><div style={{ opacity: 0.7 }}>Data demo untuk presentasi tim.</div>{modeBtns("disp", ["Dashboard", "Presentasi", "Heatmap"])}</>;
    else if (id === "coffee") panel = <><b>Mesin Kopi</b><Row><button style={btn(ui.coffee)} onClick={() => setUI((u) => ({ ...u, coffee: !u.coffee }))}>{ui.coffee ? "Matikan" : "Nyalakan"}</button></Row></>;
    else if (id === "fridge") panel = <><b>Kulkas</b><Row><button style={btn(ui.fridge)} onClick={() => setUI((u) => ({ ...u, fridge: !u.fridge }))}>{ui.fridge ? "Tutup pintu" : "Buka pintu"}</button></Row></>;
    else if (id.startsWith("arc")) panel = <><b>Mesin Arcade</b><Row><button style={btn(!!ui.arcade[id])} onClick={() => setUI((u) => ({ ...u, arcade: { ...u.arcade, [id]: !u.arcade[id] } }))}>{ui.arcade[id] ? "Berhenti" : "Mulai demo"}</button></Row></>;
    else if (id.startsWith("mon_")) {
      const k = id.slice(4);
      panel = <><b>Monitor Kerja</b><div style={{ opacity: 0.7 }}>Grafik simulasi.</div><Row><button style={btn(ui.mon[k] !== false)} onClick={() => setUI((u) => ({ ...u, mon: { ...u.mon, [k]: u.mon[k] === false } }))}>{ui.mon[k] === false ? "Nyalakan" : "Matikan"}</button></Row></>;
    }
  } else if (sel?.kind === "room") {
    const r = ROOMS[sel.id];
    panel = (
      <>
        <b>{r.label}</b>
        <Row>
          <button style={btn(ui.lights[sel.id])} onClick={() => setUI((u) => ({ ...u, lights: { ...u.lights, [sel.id]: !u.lights[sel.id] } }))}>Lampu {ui.lights[sel.id] ? "menyala" : "mati"}</button>
        </Row>
        <div style={{ opacity: 0.65, marginTop: 6 }}>Efek lampu paling terlihat di mode malam.</div>
      </>
    );
  } else if (sel?.kind === "agent") {
    const a = AGENTS[sel.id];
    const following = p.focus.type === "agent" && p.focus.id === sel.id;
    panel = (
      <>
        <b>{a.name}</b> · {a.role}
        <div style={{ opacity: 0.7 }}>{a.dept}</div>
        <div style={{ marginTop: 6 }}>Ruangan: <b>{p.info?.room ?? "…"}</b></div>
        <div>Aktivitas: <b>{p.info?.act ?? "…"}</b></div>
        <Row>
          <button style={btn(following)} onClick={() => (following ? p.onRelease() : p.onFollow(sel.id))}>{following ? "Lepas kamera" : "Ikuti"}</button>
        </Row>
      </>
    );
  }

  return (
    <div style={{ position: "absolute", inset: 0, pointerEvents: "none", fontFamily: "inherit" }}>
      <div style={{ position: "absolute", top: 8, left: 8, right: 8, display: "flex", flexDirection: "column", gap: 6 }}>
        <div style={{ display: "flex", gap: 6, overflowX: "auto", pointerEvents: "auto", paddingBottom: 2 }}>
          <button style={btn(p.focus.type === "all")} onClick={p.onAll}>Semua</button>
          {NAV.map((id) => <button key={id} style={btn(p.focus.type === "room" && p.focus.id === id)} onClick={() => p.onRoom(id)}>{ROOMS[id].label}</button>)}
        </div>
        <div style={{ display: "flex", gap: 6, pointerEvents: "auto" }}>
          <button style={btn(ui.paused)} onClick={() => setUI((u) => ({ ...u, paused: !u.paused }))}>{ui.paused ? "Lanjutkan karyawan" : "Jeda karyawan"}</button>
          <button style={btn(ui.night)} onClick={() => setUI((u) => ({ ...u, night: !u.night }))}>{ui.night ? "Mode siang" : "Mode malam"}</button>
        </div>
      </div>
      {p.hoverText && !panel && (
        <div style={{ ...glass, position: "absolute", top: 90, left: 8, padding: "5px 9px", maxWidth: "calc(100% - 16px)" }}>{p.hoverText}</div>
      )}
      {panel && (
        <div style={{ ...glass, position: "absolute", top: 90, right: 8, width: 250, maxWidth: "calc(100% - 16px)", padding: 12, pointerEvents: "auto" }}>
          <button aria-label="Tutup panel" onClick={p.clearSel} style={{ ...btn(), position: "absolute", top: 6, right: 6, padding: "2px 8px" }}>×</button>
          {panel}
        </div>
      )}
    </div>
  );
}
