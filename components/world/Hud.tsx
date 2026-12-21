"use client";

import { useState } from "react";
import type { CSSProperties, FormEvent, ReactNode } from "react";
import { AGENTS, ROOMS } from "./layout";
import type { AgentId, RoomId } from "./layout";
import type { Sel, UIState } from "./context";
import { INTERVALS, PAIRS, TICKER_SYMBOLS, defaultCfg } from "./markets";

export type Focus =
  | { type: "all" }
  | { type: "room"; id: RoomId }
  | { type: "agent"; id: AgentId }
  | { type: "screen"; id: string };

const NAV: RoomId[] = ["trading", "meeting", "lounge", "reception", "media", "games", "pantry", "restroom", "server"];

const glass: CSSProperties = {
  background: "rgba(250,248,242,.93)", backdropFilter: "blur(8px)", WebkitBackdropFilter: "blur(8px)",
  border: "1px solid rgba(31,42,46,.12)", borderRadius: 10, color: "#1f2a2e", fontSize: 12, lineHeight: 1.35,
  boxShadow: "0 4px 14px rgba(31,42,46,.12)",
};
const btn = (active = false): CSSProperties => ({
  appearance: "none", cursor: "pointer", border: `1px solid ${active ? "#1f2a2e" : "rgba(31,42,46,.18)"}`, borderRadius: 8,
  padding: "6px 10px", fontSize: 12, fontWeight: 600, whiteSpace: "nowrap", font: "inherit",
  background: active ? "#1f2a2e" : "rgba(255,255,255,.7)", color: active ? "#f6f1e5" : "#1f2a2e",
});
const input: CSSProperties = {
  flex: 1, minWidth: 0, padding: "7px 9px", borderRadius: 8, border: "1px solid rgba(31,42,46,.25)", font: "inherit", fontSize: 13,
  background: "#fff", color: "#1f2a2e",
};

function Row({ children }: { children: ReactNode }) {
  return <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 8 }}>{children}</div>;
}

/* ───────────── YouTube ───────────── */
interface MediaItem { id: string; title: string; channel: string; thumb: string; live: boolean; duration?: string; source: "youtube" | "bilibili" }

/** Menerima link (watch, youtu.be, live, shorts, embed) atau ID 11 karakter. */
export function parseYouTubeId(text: string): string | null {
  const t = text.trim();
  if (/^[\w-]{11}$/.test(t)) return t;
  try {
    const u = new URL(t.startsWith("http") ? t : `https://${t}`);
    if (!/(^|\.)(youtube\.com|youtu\.be)$/.test(u.hostname)) return null;
    if (u.hostname.endsWith("youtu.be")) return u.pathname.slice(1).slice(0, 11) || null;
    const v = u.searchParams.get("v");
    if (v) return v.slice(0, 11);
    const m = u.pathname.match(/^\/(?:live|shorts|embed)\/([\w-]{11})/);
    return m ? m[1] : null;
  } catch { return null; }
}

export function TvPanel({ ui, setUI, onFocus }: { ui: UIState; setUI: (f: (u: UIState) => UIState) => void; onFocus: () => void }) {
  const [q, setQ] = useState("");
  const [live, setLive] = useState(false);
  const [provider, setProvider] = useState<"youtube" | "bilibili" | "hls">("youtube");
  const [view, setView] = useState<"list" | "grid">("list");
  const [items, setItems] = useState<MediaItem[]>([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const v = ui.tv.video;

  const play = (id: string, title: string, thumb: string, source: "youtube" | "bilibili" | "hls" = "youtube", url?: string) =>
    setUI((u) => ({ ...u, tv: { ...u.tv, on: true, video: { id, title, thumb, source, ...(url ? { url } : {}) } } }));

  async function search(e?: FormEvent) {
    e?.preventDefault();
    const text = q.trim();
    if (!text) return;
    if (provider === "hls") {
      try {
        const url = new URL(text);
        if (url.protocol !== "https:" || !/\\.m3u8$/i.test(url.pathname)) throw new Error("Tempel URL HTTPS yang berakhir dengan .m3u8.");
        setItems([]);
        play(url.toString(), "Live stream HLS", "", "hls", url.toString());
        setMsg("Stream dikirim ke TV. Pemutaran bergantung pada izin dan ketersediaan sumber.");
      } catch (err) {
        setMsg(err instanceof Error ? err.message : "URL HLS tidak valid.");
      }
      return;
    }
    if (provider === "bilibili") {
      const bvid = text.match(/BV[\\w]{10}/i)?.[0];
      if (bvid) { play(bvid, "Video Bilibili (dari link)", "", "bilibili"); setItems([]); setMsg(null); return; }
    } else {
      const id = parseYouTubeId(text);
      if (id) { play(id, "Video YouTube (dari link)", `https://i.ytimg.com/vi/${id}/mqdefault.jpg`); setItems([]); setMsg(null); return; }
    }
    setBusy(true); setMsg(null);
    try {
      const endpoint = provider === "bilibili" ? "/api/bilibili/search" : "/api/youtube/search";
      const query = provider === "bilibili" ? `?q=${encodeURIComponent(text)}` : `?q=${encodeURIComponent(text)}${live ? "&live=1" : ""}`;
      const r = await fetch(`${endpoint}${query}`);
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || "Pencarian gagal");
      setItems((j.items as Omit<MediaItem, "source">[]).map((item) => ({ ...item, source: provider })));
      if (!j.items.length) setMsg("Tidak ada hasil yang bisa diputar.");
    } catch (err) {
      setItems([]);
      setMsg(err instanceof Error ? err.message : "Pencarian gagal");
    } finally { setBusy(false); }
  }

  return (
    <>
      <b>TV Ruang Media</b>
      {v && ui.tv.on && (
        <div style={{ display: "flex", gap: 8, marginTop: 8, padding: 6, borderRadius: 8, background: "rgba(31,42,46,.07)", alignItems: "center" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {v.thumb && <img src={v.thumb} alt="" width={64} height={36} style={{ borderRadius: 4, objectFit: "cover" }} />}
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ opacity: 0.65 }}>Sedang diputar</div>
            <div style={{ fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{v.title}</div>
          </div>
        </div>
      )}
      <Row>
        <button style={btn(ui.tv.on)} onClick={() => setUI((u) => ({ ...u, tv: { ...u.tv, on: !u.tv.on } }))}>{ui.tv.on ? "Matikan TV" : "Nyalakan TV"}</button>
        {v && <button style={btn()} onClick={() => setUI((u) => ({ ...u, tv: { ...u.tv, video: null } }))}>Stop video</button>}
        {v && (!v.source || v.source === "youtube") && <button style={btn(ui.tv.muted)} onClick={() => setUI((u) => ({ ...u, tv: { ...u.tv, muted: !u.tv.muted } }))}>{ui.tv.muted ? "Suara mati" : "Suara nyala"}</button>}
        {v && ui.tv.on && <button style={btn()} onClick={onFocus}>Fokus layar</button>}
      </Row>

      <Row>
        {(["youtube", "bilibili", "hls"] as const).map((item) => (
          <button key={item} style={btn(provider === item)} onClick={() => { setProvider(item); setItems([]); setMsg(null); }}>
            {item === "youtube" ? "YouTube" : item === "bilibili" ? "Bilibili" : "HLS / M3U8"}
          </button>
        ))}
      </Row>
      <form onSubmit={search} style={{ display: "flex", gap: 6, marginTop: 10 }}>
        <input style={input} value={q} onChange={(e) => setQ(e.target.value)}
          placeholder={provider === "hls" ? "Tempel URL HTTPS .m3u8…" : provider === "bilibili" ? "Cari Bilibili atau tempel link BV…" : "Cari YouTube atau tempel link…"}
          aria-label={provider === "hls" ? "URL stream HLS" : `Pencarian ${provider}`} />
        <button type="submit" style={btn(true)} disabled={busy}>{busy ? "…" : provider === "hls" ? "Putar" : "Cari"}</button>
      </form>
      {provider === "youtube" && (
        <label style={{ display: "flex", gap: 6, alignItems: "center", marginTop: 6, cursor: "pointer" }}>
          <input type="checkbox" checked={live} onChange={(e) => setLive(e.target.checked)} /> Hanya siaran live
        </label>
      )}

      {msg && <div style={{ marginTop: 8, color: "#a3402f" }}>{msg}</div>}
      {items.length > 0 && (
        <>
          <Row>
            <span style={{ alignSelf: "center", opacity: 0.65 }}>Tampilan hasil</span>
            <button style={btn(view === "list")} onClick={() => setView("list")}>List</button>
            <button style={btn(view === "grid")} onClick={() => setView("grid")}>Grid</button>
          </Row>
          <div style={{ marginTop: 8, display: "grid", gridTemplateColumns: view === "grid" ? "repeat(2,minmax(0,1fr))" : "1fr", gap: 7, maxHeight: 320, overflowY: "auto" }}>
            {items.map((it) => (
              <button key={it.id} onClick={() => play(it.id, it.title, it.thumb, it.source)} style={{
                ...btn(v?.id === it.id), display: "flex", flexDirection: view === "grid" ? "column" : "row",
                gap: 8, textAlign: "left", whiteSpace: "normal", alignItems: "flex-start", padding: 7, minWidth: 0,
              }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={it.thumb} alt="" width={view === "grid" ? "100%" : 120} height={view === "grid" ? 86 : 68} style={{ borderRadius: 4, objectFit: "cover", flexShrink: 0 }} />
                <span style={{ minWidth: 0, width: "100%" }}>
                  <span style={{ display: "block", fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis" }}>{it.title}</span>
                  <span style={{ display: "block", opacity: 0.7, fontWeight: 500 }}>{it.channel} · {it.source === "youtube" ? "YouTube" : "Bilibili"}</span>
                  <span style={{ display: "flex", gap: 5, flexWrap: "wrap", marginTop: 3 }}>
                    {it.duration && <span style={{ fontSize: 10, opacity: 0.75 }}>{it.duration}</span>}
                    {it.live && <span style={{ display: "inline-block", padding: "0 5px", borderRadius: 4, background: "#d94a4a", color: "#fff", fontSize: 10 }}>LIVE</span>}
                  </span>
                </span>
              </button>
            ))}
          </div>
        </>
      )}
      {!items.length && !msg && <div style={{ opacity: 0.65, marginTop: 8 }}>
        {provider === "hls" ? "Stream HLS diputar melalui proxy HTTPS tervalidasi. Pastikan Anda memiliki izin untuk mengakses stream." : provider === "bilibili" ? "Cari video Bilibili atau tempel link BV. Beberapa video mungkin dibatasi wilayah atau login." : "Ketik kata kunci lalu Cari, atau tempel link video/live YouTube."}
      </div>}
    </>
  );
}

/* ───────────── Panel monitor ───────────── */
function MonitorPanel({ id, ui, setUI, onFocus }: { id: string; ui: UIState; setUI: (f: (u: UIState) => UIState) => void; onFocus: () => void }) {
  const k = id.slice(4);
  const hasPair = /^\d_[ab]$/.test(k);
  const on = ui.mon[k] !== false;
  const cfg = ui.monCfg[k] ?? (hasPair ? defaultCfg(k) : null);
  const set = (patch: Partial<{ symbol: string; interval: string }>) =>
    setUI((u) => ({ ...u, monCfg: { ...u.monCfg, [k]: { ...(u.monCfg[k] ?? defaultCfg(k)), ...patch } } }));
  return (
    <>
      <b>Monitor kerja</b>
      {cfg ? <div style={{ opacity: 0.7 }}>Chart TradingView · live saat kamera mendekat</div> : <div style={{ opacity: 0.7 }}>Grafik simulasi.</div>}
      {cfg && (
        <>
          <label style={{ display: "block", marginTop: 8 }}>
            Pair
            <select style={{ ...input, width: "100%", marginTop: 3 }} value={cfg.symbol} onChange={(e) => set({ symbol: e.target.value })}>
              {PAIRS.map((p) => <option key={p.id} value={p.symbol}>{p.label}</option>)}
            </select>
          </label>
          <Row>{INTERVALS.map(([v, l]) => <button key={v} style={btn(cfg.interval === v)} onClick={() => set({ interval: v })}>{l}</button>)}</Row>
        </>
      )}
      <Row>
        <button style={btn(on)} onClick={() => setUI((u) => ({ ...u, mon: { ...u.mon, [k]: u.mon[k] === false } }))}>{on ? "Matikan" : "Nyalakan"}</button>
        {cfg && on && <button style={btn()} onClick={onFocus}>Fokus layar</button>}
      </Row>
    </>
  );
}

/* ───────────── HUD ───────────── */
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
  onFocusScreen: (id: string) => void;
  onExitScreen: () => void;
  onOpenTv: () => void;
}

export function Hud(p: HudProps) {
  const { ui, setUI, sel } = p;
  const dispBtns = (
    <Row>
      <button style={btn(ui.disp.on)} onClick={() => setUI((u) => ({ ...u, disp: { ...u.disp, on: !u.disp.on } }))}>{ui.disp.on ? "Matikan" : "Nyalakan"}</button>
      {["Dashboard", "Presentasi", "Heatmap"].map((n, i) => (
        <button key={n} style={btn(ui.disp.on && ui.disp.mode === i)} onClick={() => setUI((u) => ({ ...u, disp: { ...u.disp, on: true, mode: i } }))}>{n}</button>
      ))}
    </Row>
  );

  let panel: ReactNode = null;
  let wide = false;
  if (sel?.kind === "object") {
    const id = sel.id;
    if (id === "tv") { wide = true; panel = <TvPanel ui={ui} setUI={setUI} onFocus={() => p.onFocusScreen("tv")} />; }
    else if (id === "disp") panel = <><b>Display Meeting</b><div style={{ opacity: 0.7 }}>Data demo untuk presentasi tim.</div>{dispBtns}</>;
    else if (id === "ticker") panel = (
      <>
        <b>Live ticker harga</b>
        <div style={{ opacity: 0.7 }}>TradingView Ticker Tape, berjalan live di dinding trading floor.</div>
        <div style={{ marginTop: 6 }}>{TICKER_SYMBOLS.map((s) => s.title).join(" · ")}</div>
        <Row><button style={btn()} onClick={() => p.onFocusScreen("ticker")}>Fokus layar</button></Row>
      </>
    );
    else if (id === "coffee") panel = <><b>Mesin Kopi</b><Row><button style={btn(ui.coffee)} onClick={() => setUI((u) => ({ ...u, coffee: !u.coffee }))}>{ui.coffee ? "Matikan" : "Nyalakan"}</button></Row></>;
    else if (id === "fridge") panel = <><b>Kulkas</b><Row><button style={btn(ui.fridge)} onClick={() => setUI((u) => ({ ...u, fridge: !u.fridge }))}>{ui.fridge ? "Tutup pintu" : "Buka pintu"}</button></Row></>;
    else if (id === "hockey") panel = <><b>Meja Air Hockey</b><Row><button style={btn(ui.hockey)} onClick={() => setUI((u) => ({ ...u, hockey: !u.hockey }))}>{ui.hockey ? "Berhenti" : "Mulai main"}</button></Row></>;
    else if (id.startsWith("arc")) panel = <><b>Mesin Arcade</b><Row><button style={btn(!!ui.arcade[id])} onClick={() => setUI((u) => ({ ...u, arcade: { ...u.arcade, [id]: !u.arcade[id] } }))}>{ui.arcade[id] ? "Berhenti" : "Mulai demo"}</button></Row></>;
    else if (id.startsWith("mon_")) panel = <MonitorPanel id={id} ui={ui} setUI={setUI} onFocus={() => p.onFocusScreen(id)} />;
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

  const inScreen = p.focus.type === "screen";
  return (
    <div style={{ position: "absolute", inset: 0, pointerEvents: "none", fontFamily: "inherit", zIndex: 2 }}>
      <div style={{ position: "absolute", top: 8, left: 8, right: 8, display: "flex", flexDirection: "column", gap: 6 }}>
        <div style={{ display: "flex", gap: 6, overflowX: "auto", pointerEvents: "auto", paddingBottom: 2 }}>
          <button style={btn(p.focus.type === "all")} onClick={p.onAll}>Semua</button>
          <button style={btn(sel?.kind === "object" && sel.id === "tv")} onClick={p.onOpenTv}>▶ YouTube TV</button>
          {NAV.map((id) => <button key={id} style={btn(p.focus.type === "room" && p.focus.id === id)} onClick={() => p.onRoom(id)}>{ROOMS[id].label}</button>)}
        </div>
        <div style={{ display: "flex", gap: 6, pointerEvents: "auto" }}>
          <button style={btn(ui.paused)} onClick={() => setUI((u) => ({ ...u, paused: !u.paused }))}>{ui.paused ? "Lanjutkan karyawan" : "Jeda karyawan"}</button>
          <button style={btn(ui.night)} onClick={() => setUI((u) => ({ ...u, night: !u.night }))}>{ui.night ? "Mode siang" : "Mode malam"}</button>
        </div>
      </div>
      {inScreen && (
        <div style={{ position: "absolute", bottom: 14, left: 0, right: 0, display: "flex", justifyContent: "center", pointerEvents: "none" }}>
          <button style={{ ...btn(true), pointerEvents: "auto", padding: "9px 16px", fontSize: 13 }} onClick={p.onExitScreen}>Keluar dari layar (Esc)</button>
        </div>
      )}
      {p.hoverText && !panel && !inScreen && (
        <div style={{ ...glass, position: "absolute", top: 90, left: 8, padding: "5px 9px", maxWidth: "calc(100% - 16px)" }}>{p.hoverText}</div>
      )}
      {panel && !inScreen && (
        <div style={{ ...glass, position: "absolute", top: 90, right: 8, width: wide ? 350 : 250, maxWidth: "calc(100% - 16px)", maxHeight: "calc(100% - 110px)", overflowY: "auto", padding: 12, pointerEvents: "auto" }}>
          <button aria-label="Tutup panel" onClick={p.clearSel} style={{ ...btn(), position: "absolute", top: 6, right: 6, padding: "2px 8px" }}>×</button>
          {panel}
        </div>
      )}
    </div>
  );
}