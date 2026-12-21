"use client";

import { useEffect, useMemo, useState } from "react";
import { MG_SITE } from "@/lib/links";
import { LEVEL_LABEL, LEVEL_RANK } from "./types";
import type { PanelId } from "./types";
import type { ActionResult, Hub } from "./useHub";

export type HubTab = Exclude<PanelId, "portfolio">;
const TABS: [HubTab, string][] = [["events", "Events"], ["partner", "Partner"], ["misi", "Misi"], ["gacha", "Gacha"], ["signals", "Signals"], ["notif", "Notifikasi"], ["akun", "Akun"]];
const RARITY_COLOR: Record<string, string> = { common: "#9aa5b8", rare: "#4a9fd9", epic: "#a77bd5", legendary: "#e6ae54" };
const RARITY_ID: Record<string, string> = { common: "Umum", rare: "Langka", epic: "Epik", legendary: "Legendaris" };

const fmtDate = (iso: string | null) => (iso ? new Date(iso).toLocaleString("id-ID", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" }) : "—");
const safeUrl = (u: string | null | undefined) => (u && /^https?:\/\//i.test(u) ? u : null);
const num = (v: number | null | undefined, d = 2) => (v == null ? "—" : v.toLocaleString("en-US", { maximumFractionDigits: d }));
const holding = (s: number) => (s < 3600 ? `${Math.round(s / 60)} mnt` : `${(s / 3600).toFixed(1)} jam`);

function Empty({ children }: { children: React.ReactNode }) { return <p className="pf-empty">{children}</p>; }

function LoginCta({ hub, text }: { hub: Hub; text: string }) {
  const [msg, setMsg] = useState("");
  if (!hub.authConfigured) return <Empty>Login belum dikonfigurasi di deployment ini. Isi variabel <code>NEXT_PUBLIC_FIREBASE_*</code> dengan project Firebase yang sama seperti Golden Break Hub.</Empty>;
  return (
    <div className="hub-cta">
      <p>{text}</p>
      <button className="hub-btn primary" disabled={!hub.authReady} onClick={async () => setMsg((await hub.signIn()).message)}>Masuk dengan Google</button>
      {msg && <small>{msg}</small>}
    </div>
  );
}

function EventsTab({ hub }: { hub: Hub }) {
  const order = { active: 0, scheduled: 1, ended: 2 } as Record<string, number>;
  const list = useMemo(() => [...hub.events].sort((a, b) => (order[a.status] ?? 3) - (order[b.status] ?? 3) || String(a.startAt ?? "").localeCompare(String(b.startAt ?? ""))), [hub.events]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!list.length) return <Empty>{hub.publicLoaded ? "Belum ada event." : "Memuat event…"}</Empty>;
  return (
    <ul className="hub-list">
      {list.map((e) => (
        <li key={e.id} className={`hub-card ${e.status}`}>
          <div className="hub-card-top"><b>{e.title}</b><span className={`hub-chip ${e.status}`}>{e.status === "active" ? "Berlangsung" : e.status === "scheduled" ? "Terjadwal" : "Selesai"}</span></div>
          {e.description && <p>{e.description}</p>}
          <small>{fmtDate(e.startAt)} → {fmtDate(e.endAt)} WIB</small>
          {safeUrl(e.link) && <a className="hub-link" href={safeUrl(e.link)!} target="_blank" rel="noopener noreferrer">Buka detail ↗</a>}
        </li>
      ))}
    </ul>
  );
}

function PartnerTab({ hub }: { hub: Hub }) {
  const [copied, setCopied] = useState("");
  const b = hub.banner;
  const copy = async (code: string) => { try { await navigator.clipboard.writeText(code); setCopied(code); window.setTimeout(() => setCopied(""), 1500); } catch { /* abaikan */ } };
  return (
    <>
      {b?.enabled && safeUrl(b.imageUrl) && (
        <a className="hub-banner" href={safeUrl(b.targetUrl) ?? "#"} target="_blank" rel="noopener noreferrer sponsored">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={safeUrl(b.imageUrl)!} alt={b.imageAlt} loading="lazy" referrerPolicy="no-referrer" />
        </a>
      )}
      {hub.partners.length ? (
        <ul className="hub-list">
          {hub.partners.map((p) => (
            <li key={p.id} className="hub-card">
              <div className="hub-card-top"><b>{p.name}</b><span className="hub-chip">{p.kind}</span></div>
              {p.tagline && <p>{p.tagline}</p>}
              {p.instructions && <small>{p.instructions}</small>}
              <div className="hub-row">
                {p.code && <button className="hub-btn" onClick={() => copy(p.code)} aria-label={`Salin kode ${p.code}`}>{copied === p.code ? "Tersalin ✓" : `Kode: ${p.code}`}</button>}
                {safeUrl(p.url) && <a className="hub-link" href={safeUrl(p.url)!} target="_blank" rel="noopener noreferrer sponsored">Buka akun ↗</a>}
              </div>
            </li>
          ))}
        </ul>
      ) : <Empty>{hub.publicLoaded ? "Belum ada partner aktif." : "Memuat partner…"}</Empty>}
    </>
  );
}

function MisiTab({ hub }: { hub: Hub }) {
  if (!hub.challenges.length) return <Empty>{hub.publicLoaded ? "Belum ada misi." : "Memuat misi…"}</Empty>;
  return (
    <ul className="hub-list">
      {hub.challenges.map((c) => {
        const total = Array.isArray(c.tasks) ? c.tasks.length : 0;
        const pct = c.progress && total ? Math.min(100, Math.round((c.progress.done / total) * 100)) : 0;
        return (
          <li key={c.id} className={`hub-card ${c.status}`}>
            <div className="hub-card-top"><b>{c.title}</b><span className={`hub-chip ${c.status}`}>{c.status === "active" ? "Aktif" : c.status === "paused" ? "Dijeda" : "Berakhir"}</span></div>
            {c.description && <p>{c.description}</p>}
            <small>{total} tugas · {c.participantCount}{c.participantLimit ? `/${c.participantLimit}` : ""} peserta{c.rewardLabel ? ` · Hadiah: ${c.rewardLabel}` : ""}</small>
            {c.progress && (
              <div className="pf-limit"><div className="pf-limit-top"><span>Progres kamu</span><b>{c.progress.done}/{total}</b></div>
                <div className="pf-bar ok" role="progressbar" aria-label={`Progres ${c.title}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}><i style={{ width: `${pct}%` }} /></div></div>
            )}
            <a className="hub-link" href={`${MG_SITE}/challenges`} target="_blank" rel="noopener noreferrer">{c.progress ? "Lanjutkan di Golden Break Hub ↗" : "Ikuti di Golden Break Hub ↗"}</a>
          </li>
        );
      })}
    </ul>
  );
}

function GachaTab({ hub }: { hub: Hub }) {
  const [msg, setMsg] = useState<ActionResult | null>(null);
  const credits = hub.member?.credits ?? 0;
  const s = hub.session;
  if (s) {
    return (
      <div className="hub-reveal">
        <h3>Hadiah dari {s.packageName}</h3>
        <ul>
          {s.rewards.map((r, i) => <li key={`${r.id}-${i}`} style={{ borderLeftColor: RARITY_COLOR[r.rarity] }}><b>{r.title}</b><span style={{ color: RARITY_COLOR[r.rarity] }}>{RARITY_ID[r.rarity] ?? r.rarity}</span></li>)}
        </ul>
        <p className="pf-empty">Hadiah tercatat di akunmu. Klaim dan riwayat lengkap ada di Golden Break Hub.</p>
        <button className="hub-btn primary" disabled={hub.busy} onClick={async () => setMsg(await hub.finishSession(s.id))}>Ambil hadiah</button>
        {msg && <div className={`pf-alert ${msg.ok ? "ok" : ""}`} role="status">{msg.message}</div>}
      </div>
    );
  }
  return (
    <>
      {hub.member ? <div className="hub-balance">Kredit kamu <b>{credits.toLocaleString("id-ID")}</b></div> : <LoginCta hub={hub} text="Masuk untuk mengundi dan memakai kreditmu." />}
      {msg && <div className={`pf-alert ${msg.ok ? "ok" : ""}`} role="status">{msg.message}</div>}
      {hub.packages.length ? (
        <ul className="hub-list">
          {hub.packages.map((p) => (
            <li key={p.id} className="hub-card">
              <div className="hub-card-top"><b>{p.name}</b><span className="hub-chip">{p.cost} kredit</span></div>
              {p.description && <p>{p.description}</p>}
              <div className="hub-rates">{Object.entries(p.rates).map(([k, v]) => <span key={k} style={{ borderColor: RARITY_COLOR[k] ?? "#ccc", color: RARITY_COLOR[k] ?? "#666" }}>{RARITY_ID[k] ?? k} {v}%</span>)}</div>
              <small>{p.items.length} hadiah{p.pity ? ` · garansi ${RARITY_ID[p.pity.rarity] ?? p.pity.rarity} tiap ${p.pity.every} undian` : ""}{hub.pity[p.id] != null && p.pity ? ` (progres ${hub.pity[p.id]}/${p.pity.every})` : ""}</small>
              {hub.member && (
                <div className="hub-row">
                  <button className="hub-btn primary" disabled={hub.busy || credits < p.cost} onClick={async () => setMsg(await hub.pull(p.id, 1))}>Undi 1×</button>
                  <button className="hub-btn" disabled={hub.busy || credits < p.cost * 10} onClick={async () => setMsg(await hub.pull(p.id, 10))}>Undi 10×</button>
                </div>
              )}
            </li>
          ))}
        </ul>
      ) : <Empty>{hub.publicLoaded ? "Belum ada paket gacha aktif." : "Memuat paket…"}</Empty>}
    </>
  );
}

function SignalsTab({ hub }: { hub: Hub }) {
  const rank = hub.member ? LEVEL_RANK[hub.member.level] : 0;
  const allowed = rank >= LEVEL_RANK.verified;
  const { loadSignals } = hub;
  useEffect(() => {
    if (!allowed) return;
    void loadSignals();
    const t = window.setInterval(() => { if (!document.hidden) void loadSignals(); }, 15000);
    return () => window.clearInterval(t);
  }, [allowed, loadSignals]);

  if (!hub.member) return <LoginCta hub={hub} text="Signals berjalan khusus member Verified ke atas. Masuk dulu." />;
  if (!allowed || hub.signalsError?.status === 403) {
    return <div className="hub-lock"><b>🔒 Butuh level Verified</b><p>Levelmu saat ini: {LEVEL_LABEL[hub.member.level]}. Naikkan level di Golden Break Hub untuk membuka signals berjalan.</p><a className="hub-link" href={`${MG_SITE}`} target="_blank" rel="noopener noreferrer">Buka Golden Break Hub ↗</a></div>;
  }
  const sg = hub.signals;
  if (!sg) return <Empty>{hub.signalsError ? hub.signalsError.message : "Memuat signals…"}</Empty>;
  const row = (s: (typeof sg.running)[number]) => (
    <li key={s.id} className={`pf-signal ${s.profitUsd != null ? (s.profitUsd >= 0 ? "win" : "loss") : ""}`}>
      <div className="pf-signal-main"><span className="pf-sym">{s.symbol}</span><span className={`pf-side ${s.dir.toLowerCase()}`}>{s.dir}</span><span className="pf-lots">{s.volume} lot</span><span className="pf-status open">{s.orderType}</span></div>
      <div className="pf-signal-meta"><span>Entry {num(s.entry, 5)}{s.currentPrice != null ? ` · Kini ${num(s.currentPrice, 5)}` : ""}</span><span>{s.missingSlTp ? "SL/TP belum diset" : `SL ${num(s.sl, 5)} · TP ${num(s.tp, 5)}`}{s.rr ? ` · RR ${s.rr}` : ""}</span><span>{holding(s.holdingSec)}</span></div>
      <b className="pf-pnl">{s.profitUsd == null ? "—" : `${s.profitUsd > 0 ? "+" : ""}$${num(s.profitUsd)}`}</b>
    </li>
  );
  return (
    <>
      <div className="pf-sync"><span>{sg.accountLabel} · {sg.connectionStatus}{sg.sessionNow ? ` · ${sg.sessionNow}` : ""}</span></div>
      <h4 className="hub-sub">Berjalan ({sg.running.length})</h4>
      {sg.running.length ? <ul className="pf-signals">{sg.running.map(row)}</ul> : <Empty>Tidak ada posisi berjalan.</Empty>}
      <h4 className="hub-sub">Pending ({sg.pending.length})</h4>
      {sg.pending.length ? <ul className="pf-signals">{sg.pending.map(row)}</ul> : <Empty>Tidak ada order pending.</Empty>}
      {!!sg.recentAlerts.length && (<><h4 className="hub-sub">Alert terbaru</h4><ul className="hub-list">{sg.recentAlerts.slice(0, 6).map((a) => <li key={a.id} className="hub-card"><b>{a.title}</b><p>{a.body}</p><small>{fmtDate(a.at)} WIB</small></li>)}</ul></>)}
    </>
  );
}

function NotifTab({ hub }: { hub: Hub }) {
  const { loadNotifs } = hub;
  useEffect(() => { if (hub.member) void loadNotifs(); }, [hub.member, loadNotifs]);
  if (!hub.member) return <LoginCta hub={hub} text="Masuk untuk melihat notifikasi akunmu." />;
  if (!hub.notifs) return <Empty>Memuat notifikasi…</Empty>;
  return (
    <>
      <div className="pf-sync"><span>{hub.notifs.unread} belum dibaca</span><button disabled={!hub.notifs.unread} onClick={() => void hub.markAllRead()}>Tandai semua dibaca</button></div>
      {hub.notifs.items.length ? (
        <ul className="hub-list">{hub.notifs.items.slice(0, 30).map((n) => (
          <li key={n.id} className={`hub-card ${n.read ? "" : "unread"}`}><b>{n.title}</b><p>{n.body}</p><small>{fmtDate(n.createdAt)} WIB</small></li>
        ))}</ul>
      ) : <Empty>Belum ada notifikasi.</Empty>}
    </>
  );
}

function AkunTab({ hub }: { hub: Hub }) {
  const [msg, setMsg] = useState<ActionResult | null>(null);
  if (!hub.member) return <LoginCta hub={hub} text="Masuk dengan akun Google yang sama seperti Golden Break Hub untuk check-in harian, gacha, dan signals." />;
  const m = hub.member;
  const ck = hub.checkin;
  return (
    <>
      <div className="hub-profile"><div><b>{m.name || m.email || "Member"}</b><small>{m.email}</small></div><span className={`hub-level ${m.level}`}>{LEVEL_LABEL[m.level]}</span></div>
      <div className="hub-balance">Kredit <b>{m.credits.toLocaleString("id-ID")}</b></div>
      <div className="hub-card">
        <div className="hub-card-top"><b>Check-in harian ☕</b>{ck && <span className="hub-chip">Streak {ck.streak} hari</span>}</div>
        {ck ? (
          <>
            <div className="hub-days">{ck.rewards.map((r, i) => <span key={i} className={i === ck.streak % ck.rewards.length && !ck.claimedToday ? "next" : i < ck.streak % ck.rewards.length || (ck.claimedToday && i === (ck.streak - 1) % ck.rewards.length) ? "done" : ""}>{r}</span>)}</div>
            <small>Bonus level ×{ck.multiplier}. {ck.claimedToday ? "Kamu sudah check-in hari ini. Kembali besok!" : `Hadiah hari ini: +${ck.nextReward} kredit.`}</small>
            <button className="hub-btn primary" disabled={ck.claimedToday || hub.busy} onClick={async () => setMsg(await hub.claimCheckin())}>{ck.claimedToday ? "Sudah check-in" : "Check-in sekarang"}</button>
          </>
        ) : <Empty>Memuat status check-in…</Empty>}
        {msg && <div className={`pf-alert ${msg.ok ? "ok" : ""}`} role="status">{msg.message}</div>}
      </div>
      <button className="hub-btn" onClick={() => void hub.signOut()}>Keluar</button>
    </>
  );
}

export default function HubPanel({ hub, tab, onTab, onClose }: { hub: Hub; tab: HubTab; onTab: (t: HubTab) => void; onClose: () => void }) {
  return (
    <aside className="portfolio-drawer hub-drawer" aria-label="Golden Break Hub">
      <button className="detail-close" onClick={onClose} aria-label="Tutup panel hub">×</button>
      <div className="detail-kicker">GOLDEN BREAK / HUB</div>
      <div role="tablist" className="hub-tabs" aria-label="Menu hub">
        {TABS.map(([id, label]) => (
          <button key={id} role="tab" aria-selected={tab === id} className={tab === id ? "on" : ""} onClick={() => onTab(id)}>
            {label}{id === "notif" && hub.notifs?.unread ? <i className="hub-dot">{hub.notifs.unread}</i> : null}
          </button>
        ))}
      </div>
      {hub.publicError && <div className="pf-alert" role="status">{hub.publicError}</div>}
      <div role="tabpanel">
        {tab === "events" && <EventsTab hub={hub} />}
        {tab === "partner" && <PartnerTab hub={hub} />}
        {tab === "misi" && <MisiTab hub={hub} />}
        {tab === "gacha" && <GachaTab hub={hub} />}
        {tab === "signals" && <SignalsTab hub={hub} />}
        {tab === "notif" && <NotifTab hub={hub} />}
        {tab === "akun" && <AkunTab hub={hub} />}
      </div>
    </aside>
  );
}
