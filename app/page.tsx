"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import WorldCanvas, { type AgentId } from "@/components/WorldCanvas";
import AgentChatDemo from "@/components/AgentChatDemo";
import PortfolioPanel from "@/components/PortfolioPanel";
import HubPanel, { type HubTab } from "@/components/hub/HubPanel";
import { useHub } from "@/components/hub/useHub";
import type { PanelId } from "@/components/hub/types";
import type { HubLite } from "@/components/world/context";
import { usePortfolio } from "@/components/usePortfolio";
import type { RoomId } from "@/components/world/layout";

const agents = [
  { id: "market", number: "01", name: "Market Intelligence", short: "Market", role: "Market Analyst", detail: "Market context, price action, and key levels.", brief: "Monitors market conditions and turns price behaviour into a clear daily briefing.", status: "READY", color: "#57a6b2" },
  { id: "research", number: "02", name: "Research", short: "Research", role: "Research Analyst", detail: "Macro themes, assets, and market structure.", brief: "Connects macro events, cross-asset themes, and structural market changes.", status: "READY", color: "#54b998" },
  { id: "strategy", number: "03", name: "Strategy", short: "Strategy", role: "Strategy Assistant", detail: "Trading systems, setups, and execution.", brief: "Helps organise a trading plan, scenario map, and execution checklist.", status: "PROTOTYPE", color: "#53bfd1" },
  { id: "risk", number: "04", name: "Risk Management", short: "Risk", role: "Risk Manager", detail: "Capital protection and trading discipline.", brief: "Reviews position risk, exposure, and process discipline before execution.", status: "PROTOTYPE", color: "#e6ae54" },
  { id: "education", number: "05", name: "Education", short: "Education", role: "Trading Educator", detail: "Learn, analyze, grow.", brief: "Explains trading concepts and helps structure a learning path.", status: "PROTOTYPE", color: "#a77bd5" },
  { id: "lounge", number: "06", name: "Trading Lounge", short: "Lounge", role: "Community Host", detail: "Ideas, discussion, and community.", brief: "A future meeting point for member discussions and shared ideas.", status: "PLANNED", color: "#e17e91" },
] as const;

const areas = ["Overview", "Market", "Research", "Strategy", "Risk", "Meeting", "Lounge", "Portfolio", "Hub"];
const SHORTCUTS: [string, string][] = [["1 – 6", "Pilih workspace"], ["0", "Kembali ke overview"], ["M", "Ruang meeting"], ["P", "Buka / tutup portfolio"], ["H", "Buka / tutup Golden Break Hub"], ["Esc", "Tutup panel / keluar fokus layar"], ["?", "Tampilkan bantuan ini"]];

export default function HomePage() {
  const [activeAgent, setActiveAgent] = useState<(typeof agents)[number] | null>(null);
  const [panelOpen, setPanelOpen] = useState(true);
  const [activeArea, setActiveArea] = useState("Overview");
  const [focusRoom, setFocusRoom] = useState<RoomId | null>(null);
  const [panel, setPanel] = useState<PanelId | null>(null);
  const [helpOpen, setHelpOpen] = useState(false);
  const pf = usePortfolio();
  const hub = useHub();
  const hubLite = useMemo<HubLite>(() => ({ events: hub.events, partners: hub.partners, challenges: hub.challenges, packages: hub.packages, member: hub.member }), [hub.events, hub.partners, hub.challenges, hub.packages, hub.member]);

  function selectAgent(id: AgentId) {
    const next = agents.find((agent) => agent.id === id) ?? null;
    setActiveAgent(next);
    setFocusRoom(null);
    setPanelOpen(true);
    setPanel(null);
    setActiveArea(next ? next.short : "Overview");
  }
  function overview() { setActiveAgent(null); setFocusRoom(null); setPanel(null); setActiveArea("Overview"); }
  function meeting() { setActiveAgent(null); setFocusRoom("meeting"); setPanel(null); setActiveArea("Meeting"); }
  /** Buka panel 2D (dari tombol, shortcut, atau klik objek 3D). Memanggil ulang dengan panel yang sama menutupnya hanya bila `toggle`. */
  function openPanel(id: PanelId, toggle = false) {
    if (toggle && panel === id) { setPanel(null); setActiveArea("Overview"); return; }
    setPanel(id);
    setActiveAgent(null);
    setActiveArea(id === "portfolio" ? "Portfolio" : "Hub");
  }
  const togglePortfolio = () => openPanel("portfolio", true);
  const toggleHub = () => { if (panel && panel !== "portfolio") { setPanel(null); setActiveArea("Overview"); } else openPanel("events"); };

  // handler terbaru untuk shortcut keyboard tanpa re-bind listener setiap render
  const actions = useRef({ selectAgent, overview, meeting, togglePortfolio, toggleHub });
  actions.current = { selectAgent, overview, meeting, togglePortfolio, toggleHub };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const a = actions.current;
      if (e.key >= "1" && e.key <= "6") a.selectAgent(agents[Number(e.key) - 1].id);
      else if (e.key === "0") a.overview();
      else if (e.key === "m" || e.key === "M") a.meeting();
      else if (e.key === "p" || e.key === "P") a.togglePortfolio();
      else if (e.key === "h" || e.key === "H") a.toggleHub();
      else if (e.key === "?") setHelpOpen((v) => !v);
      else if (e.key === "Escape") { setHelpOpen(false); setPanel(null); setActiveAgent(null); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const status = pf.portfolio?.connectionStatus;

  return (
    <main className="virtual-app">
      <div className="world-stage">
        <div className="world-wash" />
        <WorldCanvas
          focusAgent={activeAgent?.id ?? null} focusRoom={focusRoom} onSelect={selectAgent} showHud={false}
          portfolio={pf.portfolio} portfolioError={pf.error}
          hub={hubLite} onOpenPanel={(id) => openPanel(id)}
        />
        <header className="brand-card">
          <div className="brand-symbol">GB</div>
          <div><strong>GOLDEN BREAK CAPITAL</strong><small>TRADING WORLD <i className={status === "LIVE" ? "" : "off"} /> {status === "LIVE" ? "ONLINE" : status === "STALE" ? "DATA LAMA" : "OFFLINE"}</small></div>
        </header>
        <button className="panel-toggle" aria-expanded={panelOpen} onClick={() => setPanelOpen((v) => !v)}>{panelOpen ? "Tutup panel" : "Buka panel"}</button>
        <button className="help-btn" aria-label="Bantuan shortcut keyboard" aria-expanded={helpOpen} onClick={() => setHelpOpen((v) => !v)}>?</button>

        <aside className={`agent-rail ${panelOpen ? "visible" : "hidden"}`} aria-label="Daftar agent">
          <div className="rail-title"><span>WORKSPACES</span><span>06</span></div>
          {agents.map((agent) => (
            <button key={agent.id} aria-pressed={activeAgent?.id === agent.id} className={`agent-choice ${activeAgent?.id === agent.id ? "selected" : ""}`} onClick={() => selectAgent(agent.id)}>
              <span className="agent-orb" style={{ "--orb": agent.color } as React.CSSProperties}><i /><i /></span>
              <span className="agent-choice-copy"><strong>{agent.name}</strong><small>{agent.role}</small></span>
              <span className="agent-index">{agent.number}</span>
            </button>
          ))}
        </aside>

        <div className="workspace-dock" aria-label="Pilih workspace">
          {agents.map((agent) => (
            <button key={agent.id} aria-pressed={activeAgent?.id === agent.id} className={`workspace-dock-item ${activeAgent?.id === agent.id ? "selected" : ""}`} onClick={() => selectAgent(agent.id)} aria-label={agent.name} title={agent.name}>
              <span className="workspace-dock-orb" style={{ "--orb": agent.color } as React.CSSProperties}><i /><i /></span>
              <small>{agent.short}</small>
            </button>
          ))}
        </div>

        {activeAgent && panelOpen && (
          <aside className="detail-panel" aria-live="polite">
            <button className="detail-close" onClick={() => setActiveAgent(null)} aria-label="Close agent panel">×</button>
            <div className="detail-kicker">GOLDEN BREAK / AGENT {activeAgent.number}</div>
            <div className="detail-heading"><span className="detail-orb" style={{ background: activeAgent.color }} /><div><h2>{activeAgent.name}</h2><p>{activeAgent.role}</p></div></div>
            <span className="detail-status">● {activeAgent.status}</span>
            <p className="detail-brief">{activeAgent.brief}</p>
            <AgentChatDemo key={activeAgent.id} agentName={activeAgent.name} />
            <p className="detail-note">LOCAL PREVIEW · AI CONNECTION NOT ENABLED</p>
          </aside>
        )}

        {panel === "portfolio" && (
          <PortfolioPanel
            portfolio={pf.portfolio} error={pf.error} loading={pf.loading} fetchedAt={pf.fetchedAt}
            onRefresh={() => void pf.refresh()} onClose={() => { setPanel(null); setActiveArea("Overview"); }}
          />
        )}
        {panel && panel !== "portfolio" && (
          <HubPanel hub={hub} tab={panel as HubTab} onTab={(t) => setPanel(t)} onClose={() => { setPanel(null); setActiveArea("Overview"); }} />
        )}

        {helpOpen && (
          <div className="help-card" role="dialog" aria-label="Shortcut keyboard">
            <button className="detail-close" onClick={() => setHelpOpen(false)} aria-label="Tutup bantuan">×</button>
            <div className="detail-kicker">SHORTCUT KEYBOARD</div>
            <dl>{SHORTCUTS.map(([k, d]) => <div key={k}><dt><kbd>{k}</kbd></dt><dd>{d}</dd></div>)}</dl>
            <p>Drag untuk memutar, scroll untuk zoom, klik objek untuk berinteraksi.</p>
          </div>
        )}

        <nav className="world-nav" aria-label="Area virtual">
          {areas.map((area) => (
            <button key={area} aria-current={activeArea === area ? "true" : undefined} className={activeArea === area ? "active" : ""} onClick={() => {
              const map: Record<string, AgentId> = { Market: "market", Research: "research", Strategy: "strategy", Risk: "risk", Lounge: "lounge" };
              if (map[area]) selectAgent(map[area]);
              else if (area === "Meeting") meeting();
              else if (area === "Portfolio") togglePortfolio();
              else if (area === "Hub") toggleHub();
              else overview();
            }}>{area}</button>
          ))}
        </nav>
        <div className="stage-hint"><span>DRAG</span> ROTATE <b>·</b> SCROLL ZOOM <b>·</b> <span>1–6</span> WORKSPACE <b>·</b> <span>P</span> PORTFOLIO <b>·</b> <span>H</span> HUB <b>·</b> <span>?</span> HELP</div>
      </div>
    </main>
  );
}
