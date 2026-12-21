"use client";

import { Component } from "react";
import type { ErrorInfo, ReactNode } from "react";
import type { PortfolioSnapshot } from "./context";

/** Error boundary: render error di dalam dashboard tidak boleh membuat layar menjadi hitam. */
class Boundary extends Component<{ children: ReactNode }, { failed: string | null }> {
  state = { failed: null as string | null };
  static getDerivedStateFromError(error: unknown) { return { failed: error instanceof Error ? error.message : "Render error" }; }
  componentDidCatch(error: unknown, info: ErrorInfo) { console.error("[PortfolioWallScreen]", error, info.componentStack); }
  render() {
    if (this.state.failed) {
      return (
        <div style={{ width: "100%", height: "100%", display: "grid", placeItems: "center", background: "#0b1115", color: "#d9a24f", fontFamily: "DM Sans,sans-serif", textAlign: "center" }}>
          <div><b style={{ fontSize: 22 }}>DASHBOARD ERROR</b><p style={{ marginTop: 10, fontSize: 12, color: "#92a5a2" }}>{this.state.failed}</p></div>
        </div>
      );
    }
    return this.props.children;
  }
}

function Dashboard({ portfolio, portfolioError }: { portfolio: PortfolioSnapshot | null; portfolioError: string | null }) {
  const money = (v: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: portfolio?.currency || "USD", maximumFractionDigits: 2 }).format(v || 0);
  const pct = (v: number) => `${Number(v || 0).toFixed(2)}%`;
  const status = portfolio?.connectionStatus || "OFFLINE";
  const statusColor = status === "LIVE" ? "#58d5a1" : status === "STALE" ? "#efc06c" : "#ee8585";
  const tile = { background: "rgba(255,255,255,.055)", border: "1px solid rgba(255,255,255,.09)", borderRadius: 10, padding: "15px 18px" };
  const small = { color: "#94a6a3", fontSize: 10, letterSpacing: ".12em", textTransform: "uppercase" as const };
  const big = { color: "#f5f7f4", fontSize: 26, fontWeight: 700, fontFamily: "Manrope,sans-serif" };
  const limitColor = (v: number, limit: number) => (limit > 0 && v >= limit * 0.8 ? "#f08b87" : "#f5f7f4");
  return (
    <div style={{ width: "100%", height: "100%", padding: 22, boxSizing: "border-box", position: "relative", overflow: "hidden", color: "#f4f5f1", borderRadius: 10, border: "2px solid #405159", background: "linear-gradient(135deg,#101b20,#0b1115 60%,#14221e)", fontFamily: "DM Sans,sans-serif", pointerEvents: "auto" }}>
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 15 }}>
        <div>
          <div style={{ color: "#d9a24f", fontSize: 11, fontWeight: 800, letterSpacing: ".18em" }}>GOLDEN BREAK CAPITAL</div>
          <div style={{ fontSize: 19, fontWeight: 700, marginTop: 4 }}>{portfolio?.label || "ACCOUNT OVERVIEW"}</div>
          <div style={{ color: "#93a29f", fontSize: 10 }}>{portfolio ? `${portfolio.broker} · ${portfolio.currency}` : "MT5 account monitor"}</div>
        </div>
        <div style={{ color: statusColor, fontSize: 12, fontWeight: 800 }}>● {status}</div>
      </header>
      {portfolio ? (
        <>
          {portfolioError && (
            <div style={{ marginBottom: 10, padding: "6px 10px", borderRadius: 8, background: "rgba(239,192,108,.12)", border: "1px solid rgba(239,192,108,.35)", color: "#efc06c", fontSize: 10 }}>
              Sinkronisasi terakhir gagal — menampilkan data terakhir yang diterima. {portfolioError}
            </div>
          )}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 11 }}>
            <div style={tile}><div style={small}>Balance</div><div style={big}>{money(portfolio.balance)}</div></div>
            <div style={{ ...tile, borderColor: "rgba(217,162,79,.4)" }}><div style={small}>Equity</div><div style={big}>{money(portfolio.equity)}</div></div>
            <div style={tile}><div style={small}>Floating P/L</div><div style={{ ...big, color: portfolio.floatingProfitUsd >= 0 ? "#58d5a1" : "#f08b87" }}>{money(portfolio.floatingProfitUsd)}</div></div>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1.1fr 1fr 1fr", gap: 11, marginTop: 11 }}>
            <div style={tile}><div style={small}>Open positions</div><div style={big}>{portfolio.openPositionsCount}</div></div>
            <div style={tile}><div style={small}>Daily loss / limit</div><div style={{ ...big, fontSize: 23, color: limitColor(portfolio.dailyLossPct, portfolio.dailyLossLimitPct) }}>{pct(portfolio.dailyLossPct)} <small style={{ color: "#93a29f", fontSize: 12 }}>/ {pct(portfolio.dailyLossLimitPct)}</small></div></div>
            <div style={tile}><div style={small}>Overall loss / limit</div><div style={{ ...big, fontSize: 23, color: limitColor(portfolio.overallLossPct, portfolio.overallLossLimitPct) }}>{pct(portfolio.overallLossPct)} <small style={{ color: "#93a29f", fontSize: 12 }}>/ {pct(portfolio.overallLossLimitPct)}</small></div></div>
          </div>
          <div style={{ marginTop: 13 }}>
            <div style={{ ...small, marginBottom: 6 }}>Signal terbaru</div>
            {portfolio.signals && portfolio.signals.length > 0 ? (
              portfolio.signals.slice(0, 3).map((sg) => (
                <div key={sg.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "5px 10px", marginBottom: 4, borderRadius: 7, background: "rgba(255,255,255,.04)", fontSize: 12 }}>
                  <span><b>{sg.symbol}</b> <span style={{ color: sg.side === "BUY" ? "#58d5a1" : sg.side === "SELL" ? "#f08b87" : "#93a29f", fontWeight: 800, fontSize: 10, letterSpacing: ".08em" }}>{sg.side}</span> <span style={{ color: "#93a29f", fontSize: 10 }}>{sg.status}</span></span>
                  <b style={{ color: sg.profit == null ? "#93a29f" : sg.profit >= 0 ? "#58d5a1" : "#f08b87" }}>{sg.profit == null ? "—" : money(sg.profit)}</b>
                </div>
              ))
            ) : (
              <div style={{ color: "#6f8380", fontSize: 11 }}>{portfolio.signals ? "Belum ada signal tercatat." : "Riwayat signal belum dikirim oleh sumber data."}</div>
            )}
          </div>
          <footer style={{ marginTop: 13, display: "flex", justifyContent: "space-between", fontSize: 10, color: "#9aaba7" }}>
            <span>GUARD · <b style={{ color: portfolio.guardStatus === "SAFE" ? "#58d5a1" : "#efc06c" }}>{portfolio.guardStatus}</b> · EA {portfolio.eaEnabled ? "ACTIVE" : "INACTIVE"} {portfolio.eaVersion}</span>
            <span>{portfolio.lastUpdatedMs ? `Updated ${new Date(portfolio.lastUpdatedMs).toLocaleTimeString("id-ID", { timeZone: "Asia/Jakarta" })} WIB` : "Waiting for sync"}</span>
          </footer>
        </>
      ) : (
        <div style={{ height: "calc(100% - 90px)", display: "grid", placeItems: "center", textAlign: "center", color: "#92a5a2" }}>
          <div>
            <b style={{ color: "#d9a24f", fontSize: 23 }}>ACCOUNT FEED UNAVAILABLE</b>
            <p style={{ marginTop: 12, fontSize: 13 }}>{portfolioError || "Menunggu data Golden Break Capital."}</p>
            <p style={{ fontSize: 10, marginTop: 7 }}>Tidak ada angka akun simulasi yang ditampilkan.</p>
          </div>
        </div>
      )}
      <div style={{ position: "absolute", bottom: 9, right: 17, color: "#647775", fontSize: 8, letterSpacing: ".16em" }}>GBC · PORTFOLIO SUMMARY</div>
    </div>
  );
}

export function PortfolioWallScreen(props: { portfolio: PortfolioSnapshot | null; portfolioError: string | null }) {
  return <Boundary><Dashboard {...props} /></Boundary>;
}
