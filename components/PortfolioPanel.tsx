"use client";

import { useEffect, useMemo, useState } from "react";
import type { PortfolioSnapshot, SignalEntry } from "./world/context";

type Filter = "all" | "open" | "closed" | "win" | "loss";
const FILTERS: [Filter, string][] = [["all", "Semua"], ["open", "Open"], ["closed", "Closed"], ["win", "Profit"], ["loss", "Loss"]];

const money = (v: number, cur = "USD") => new Intl.NumberFormat("en-US", { style: "currency", currency: cur, maximumFractionDigits: 2 }).format(v || 0);
const signed = (v: number, cur = "USD") => `${v > 0 ? "+" : ""}${money(v, cur)}`;
const price = (v: number | null) => (v == null ? "—" : v.toLocaleString("en-US", { maximumFractionDigits: 5 }));

function ago(ms: number | null, now: number): string {
  if (!ms) return "—";
  const s = Math.max(0, Math.round((now - ms) / 1000));
  if (s < 60) return `${s} dtk lalu`;
  if (s < 3600) return `${Math.floor(s / 60)} mnt lalu`;
  if (s < 86400) return `${Math.floor(s / 3600)} jam lalu`;
  return new Date(ms).toLocaleDateString("id-ID", { day: "2-digit", month: "short", timeZone: "Asia/Jakarta" });
}

const dur = (sec: number | null) => {
  if (sec == null || sec <= 0) return null;
  if (sec < 60) return `${Math.round(sec)} dtk`;
  if (sec < 3600) return `${Math.round(sec / 60)} mnt`;
  return `${(sec / 3600).toFixed(1)} jam`;
};
const dirLabel = (d: number) => (d > 0 ? "↑" : d < 0 ? "↓" : "→");

function LimitBar({ label, value, limit }: { label: string; value: number; limit: number }) {
  const ratio = limit > 0 ? Math.min(1, Math.max(0, value / limit)) : 0;
  const tone = ratio >= 0.8 ? "danger" : ratio >= 0.5 ? "warn" : "ok";
  return (
    <div className="pf-limit">
      <div className="pf-limit-top"><span>{label}</span><b>{value.toFixed(2)}% <small>/ {limit.toFixed(2)}%</small></b></div>
      <div className={`pf-bar ${tone}`} role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(ratio * 100)}>
        <i style={{ width: `${ratio * 100}%` }} />
      </div>
    </div>
  );
}

function SignalRow({ s, cur, now }: { s: SignalEntry; cur: string; now: number }) {
  const when = s.status === "CLOSED" ? s.closedMs ?? s.openedMs : s.openedMs;
  return (
    <li className={`pf-signal ${s.profit != null ? (s.profit >= 0 ? "win" : "loss") : ""}`}>
      <div className="pf-signal-main">
        <span className="pf-sym">{s.symbol}</span>
        <span className={`pf-side ${s.side.toLowerCase()}`}>{s.side}</span>
        {s.lots != null && <span className="pf-lots">{s.lots} lot</span>}
        <span className={`pf-status ${s.status.toLowerCase()}`}>{s.status}</span>
      </div>
      <div className="pf-signal-meta">
        {s.openPrice != null || s.closePrice != null
          ? <span>{price(s.openPrice)} → {price(s.closePrice)}</span>
          : s.move != null && <span className={s.move >= 0 ? "pos" : "neg"}>{s.move > 0 ? "+" : ""}{s.move} {s.moveUnit ?? ""}</span>}
        {dur(s.durationSec) && <span>⏱ {dur(s.durationSec)}</span>}
        {s.returnPct != null && <span>{s.returnPct > 0 ? "+" : ""}{s.returnPct}%</span>}
        {(s.sl != null || s.tp != null) && <span>SL {price(s.sl)} · TP {price(s.tp)}</span>}
        <span>{ago(when, now)}</span>
      </div>
      <b className="pf-pnl">{s.profit == null ? "—" : signed(s.profit, cur)}</b>
    </li>
  );
}

export default function PortfolioPanel({ portfolio, error, loading, fetchedAt, onRefresh, onClose }: {
  portfolio: PortfolioSnapshot | null; error: string | null; loading: boolean; fetchedAt: number | null;
  onRefresh: () => void; onClose: () => void;
}) {
  const [filter, setFilter] = useState<Filter>("all");
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const t = window.setInterval(() => setNow(Date.now()), 1000); return () => window.clearInterval(t); }, []);

  const cur = portfolio?.currency || "USD";
  const signals = portfolio?.signals;
  const view = useMemo(() => {
    const list = signals ?? [];
    switch (filter) {
      case "open": return list.filter((s) => s.status === "OPEN" || s.status === "PENDING");
      case "closed": return list.filter((s) => s.status === "CLOSED");
      case "win": return list.filter((s) => (s.profit ?? 0) > 0);
      case "loss": return list.filter((s) => (s.profit ?? 0) < 0);
      default: return list;
    }
  }, [signals, filter]);

  const stats = useMemo(() => {
    const closed = (signals ?? []).filter((s) => s.status === "CLOSED" && s.profit != null);
    const wins = closed.filter((s) => (s.profit ?? 0) > 0).length;
    const net = closed.reduce((a, s) => a + (s.profit ?? 0), 0);
    return { closed: closed.length, wins, net, rate: closed.length ? (wins / closed.length) * 100 : null };
  }, [signals]);

  const status = portfolio?.connectionStatus ?? "OFFLINE";
  const secs = fetchedAt ? Math.max(0, Math.round((now - fetchedAt) / 1000)) : null;

  return (
    <aside className="portfolio-drawer" aria-label="Live portfolio">
      <button className="detail-close" onClick={onClose} aria-label="Tutup panel portfolio">×</button>
      <div className="detail-kicker">GOLDEN BREAK / LIVE PORTFOLIO</div>
      <div className="pf-head">
        <div>
          <h2>{portfolio?.label || "Account Overview"}</h2>
          <p>{portfolio ? `${portfolio.broker} · ${cur}` : "MT5 account monitor"}</p>
        </div>
        <span className={`pf-chip ${status.toLowerCase()}`}>● {status}</span>
      </div>
      <div className="pf-sync">
        <span>{loading ? "Memperbarui…" : secs != null ? `Diperbarui ${secs} dtk lalu` : "Belum tersinkron"}</span>
        <button onClick={onRefresh} disabled={loading} aria-label="Segarkan data portfolio">↻ Segarkan</button>
      </div>
      {error && <div className="pf-alert" role="status">{portfolio ? "Sinkronisasi gagal — menampilkan data terakhir. " : ""}{error}</div>}

      {portfolio ? (
        <>
          <div className="pf-kpis">
            <div><small>Balance</small><b>{money(portfolio.balance, cur)}</b></div>
            <div><small>Equity</small><b>{money(portfolio.equity, cur)}</b></div>
            <div><small>Floating P/L</small><b className={portfolio.floatingProfitUsd >= 0 ? "pos" : "neg"}>{signed(portfolio.floatingProfitUsd, cur)}</b></div>
            <div><small>Open positions</small><b>{portfolio.openPositionsCount}</b></div>
          </div>
          <LimitBar label="Daily loss" value={portfolio.dailyLossPct} limit={portfolio.dailyLossLimitPct} />
          <LimitBar label="Overall loss" value={portfolio.overallLossPct} limit={portfolio.overallLossLimitPct} />
          <div className="pf-guard">
            GUARD <b className={portfolio.guardStatus === "SAFE" ? "pos" : "warn"}>{portfolio.guardStatus}</b>
            <span>EA {portfolio.eaEnabled ? "ACTIVE" : "INACTIVE"} {portfolio.eaVersion}</span>
          </div>
          {portfolio.sessionNow && <div className="pf-session">Sesi: <b>{portfolio.sessionNow}</b>{portfolio.leverage ? ` · ${portfolio.leverage}` : ""}</div>}
          {portfolio.stats && (
            <div className="pf-section">
              <h3>Statistik akun</h3>
              <div className="pf-stats">
                {portfolio.stats.winRatePct != null && <div><small>Win rate</small><b>{portfolio.stats.winRatePct.toFixed(1)}%</b></div>}
                {portfolio.stats.profitFactor != null && <div><small>Profit factor</small><b>{portfolio.stats.profitFactor.toFixed(2)}</b></div>}
                {portfolio.stats.totalTrades != null && <div><small>Total trade</small><b>{portfolio.stats.totalTrades}</b></div>}
                {portfolio.stats.tradingDays != null && portfolio.stats.tradingDays > 0 && <div><small>Hari trading</small><b>{portfolio.stats.tradingDays}</b></div>}
                {portfolio.stats.netProfitUsd != null && <div><small>Net profit</small><b className={portfolio.stats.netProfitUsd >= 0 ? "pos" : "neg"}>{signed(portfolio.stats.netProfitUsd, cur)}</b></div>}
                {portfolio.stats.totalVolume != null && portfolio.stats.totalVolume > 0 && <div><small>Total lot</small><b>{portfolio.stats.totalVolume}</b></div>}
              </div>
              {portfolio.stats.targetProgressPct != null && portfolio.stats.profitTargetPct != null && (
                <div className="pf-limit">
                  <div className="pf-limit-top"><span>Progres target profit</span><b>{portfolio.stats.targetProgressPct.toFixed(0)}% <small>/ target {portfolio.stats.profitTargetPct}%</small></b></div>
                  <div className="pf-bar ok" role="progressbar" aria-label="Progres target profit" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(portfolio.stats.targetProgressPct)}><i style={{ width: `${portfolio.stats.targetProgressPct}%` }} /></div>
                </div>
              )}
            </div>
          )}
          {!!portfolio.topPairs?.length && (
            <div className="pf-section">
              <h3>Pair teratas</h3>
              <ul className="pf-pairs">
                {portfolio.topPairs.map((p) => (
                  <li key={p.symbol}><b>{p.symbol}</b><span>{p.trades} trade · WR {p.winRatePct.toFixed(0)}%</span><em className={p.netProfitUsd >= 0 ? "pos" : "neg"}>{signed(p.netProfitUsd, cur)}</em></li>
                ))}
              </ul>
            </div>
          )}
          {!!portfolio.mtf?.length && (
            <div className="pf-section">
              <h3>Tren multi-timeframe</h3>
              <div className="pf-mtf">
                {portfolio.mtf.map((m) => (
                  <span key={m.tf} className={`${m.dir > 0 ? "up" : m.dir < 0 ? "down" : "flat"} ${m.valid ? "" : "invalid"}`}>{m.tf} {dirLabel(m.dir)}</span>
                ))}
              </div>
            </div>
          )}
        </>
      ) : (
        <p className="pf-empty">{loading ? "Memuat data akun…" : "Data akun belum tersedia. Angka simulasi tidak ditampilkan."}</p>
      )}

      <div className="pf-section">
        <h3>Riwayat signal</h3>
        {signals ? (
          <>
            <div className="pf-summary">
              <span><b>{signals.length}</b> entri</span>
              <span>Win rate <b>{stats.rate == null ? "—" : `${stats.rate.toFixed(0)}%`}</b>{stats.closed ? <small> ({stats.wins}/{stats.closed})</small> : null}</span>
              <span>Net closed <b className={stats.net >= 0 ? "pos" : "neg"}>{signed(stats.net, cur)}</b></span>
            </div>
            <div className="pf-filters" role="group" aria-label="Filter signal">
              {FILTERS.map(([id, label]) => (
                <button key={id} aria-pressed={filter === id} className={filter === id ? "on" : ""} onClick={() => setFilter(id)}>{label}</button>
              ))}
            </div>
            {view.length ? (
              <ul className="pf-signals">{view.map((s) => <SignalRow key={s.id} s={s} cur={cur} now={now} />)}</ul>
            ) : (
              <p className="pf-empty">{signals.length ? "Tidak ada signal yang cocok dengan filter." : "Belum ada signal tercatat."}</p>
            )}
          </>
        ) : (
          <p className="pf-empty">Sumber data belum mengirim riwayat signal. Panel ini akan terisi otomatis begitu endpoint portfolio menyertakan daftar signal / trade.</p>
        )}
      </div>
    </aside>
  );
}
