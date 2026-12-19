"use client";

import { useState } from "react";
import WorldCanvas, { type AgentId } from "@/components/WorldCanvas";
import AgentChatDemo from "@/components/AgentChatDemo";

const agents = [
  { id: "market", number: "01", name: "Market Intelligence", short: "Market", role: "Market Analyst", detail: "Market context, price action, and key levels.", brief: "Monitors market conditions and turns price behaviour into a clear daily briefing.", status: "READY", color: "#57a6b2" },
  { id: "research", number: "02", name: "Research", short: "Research", role: "Research Analyst", detail: "Macro themes, assets, and market structure.", brief: "Connects macro events, cross-asset themes, and structural market changes.", status: "READY", color: "#54b998" },
  { id: "strategy", number: "03", name: "Strategy", short: "Strategy", role: "Strategy Assistant", detail: "Trading systems, setups, and execution.", brief: "Helps organise a trading plan, scenario map, and execution checklist.", status: "PROTOTYPE", color: "#53bfd1" },
  { id: "risk", number: "04", name: "Risk Management", short: "Risk", role: "Risk Manager", detail: "Capital protection and trading discipline.", brief: "Reviews position risk, exposure, and process discipline before execution.", status: "PROTOTYPE", color: "#e6ae54" },
  { id: "education", number: "05", name: "Education", short: "Education", role: "Trading Educator", detail: "Learn, analyze, grow.", brief: "Explains trading concepts and helps structure a learning path.", status: "PROTOTYPE", color: "#a77bd5" },
  { id: "lounge", number: "06", name: "Trading Lounge", short: "Lounge", role: "Community Host", detail: "Ideas, discussion, and community.", brief: "A future meeting point for member discussions and shared ideas.", status: "PLANNED", color: "#e17e91" },
] as const;

const areas = ["Overview", "Market", "Research", "Strategy", "Risk", "Meeting", "Lounge"];

export default function HomePage() {
  const [activeAgent, setActiveAgent] = useState<(typeof agents)[number] | null>(null);
  const [panelOpen, setPanelOpen] = useState(true);
  const [activeArea, setActiveArea] = useState("Overview");

  function selectAgent(id: AgentId) {
    const next = agents.find((agent) => agent.id === id) ?? null;
    setActiveAgent(next);
    setPanelOpen(true);
  }

  return (
    <main className="virtual-app">
      <div className="world-stage">
        <div className="world-wash" />
        <WorldCanvas focusAgent={activeAgent?.id ?? null} onSelect={selectAgent} showHud={false} />
        <header className="brand-card">
          <div className="brand-symbol">GB</div>
          <div><strong>GOLDEN BREAK CAPITAL</strong><small>TRADING WORLD <i /> ONLINE</small></div>
        </header>
        <button className="panel-toggle" onClick={() => setPanelOpen((v) => !v)}>{panelOpen ? "Tutup panel" : "Buka panel"}</button>

        <aside className={`agent-rail ${panelOpen ? "visible" : "hidden"}`} aria-label="Daftar agent">
          <div className="rail-title"><span>WORKSPACES</span><span>06</span></div>
          {agents.map((agent) => (
            <button key={agent.id} className={`agent-choice ${activeAgent?.id === agent.id ? "selected" : ""}`} onClick={() => selectAgent(agent.id)}>
              <span className="agent-orb" style={{ "--orb": agent.color } as React.CSSProperties}><i /><i /></span>
              <span className="agent-choice-copy"><strong>{agent.name}</strong><small>{agent.role}</small></span>
              <span className="agent-index">{agent.number}</span>
            </button>
          ))}
        </aside>

        <div className="workspace-dock" aria-label="Pilih workspace">
          {agents.map((agent) => (
            <button key={agent.id} className={`workspace-dock-item ${activeAgent?.id === agent.id ? "selected" : ""}`} onClick={() => selectAgent(agent.id)} aria-label={agent.name} title={agent.name}>
              <span className="workspace-dock-orb" style={{ "--orb": agent.color } as React.CSSProperties}><i /><i /></span>
              <small>{agent.short}</small>
            </button>
          ))}
        </div>

        {activeAgent && panelOpen && (
          <aside className="detail-panel" aria-live="polite">
            <button className="detail-close" onClick={() => setActiveAgent(null)} aria-label="Close agent panel">×</button>
            <div className="detail-kicker">GOLDEN BREAK / AGENT {activeAgent.number}</div>
            <div className="detail-heading"><span className="detail-orb" style={{background:activeAgent.color}}/><div><h2>{activeAgent.name}</h2><p>{activeAgent.role}</p></div></div>
            <span className="detail-status">● {activeAgent.status}</span>
            <p className="detail-brief">{activeAgent.brief}</p>
            <AgentChatDemo key={activeAgent.id} agentName={activeAgent.name}/>
            <p className="detail-note">LOCAL PREVIEW · AI CONNECTION NOT ENABLED</p>
          </aside>
        )}

        <nav className="world-nav" aria-label="Area virtual">
          {areas.map((area) => <button key={area} className={activeArea === area ? "active" : ""} onClick={() => {
            setActiveArea(area);
            const map: Record<string, AgentId> = {Market:"market",Research:"research",Strategy:"strategy",Risk:"risk",Lounge:"lounge"};
            if (map[area]) selectAgent(map[area]);
            else if (area === "Overview" || area === "Meeting") { setActiveAgent(null); }
          }}>{area}</button>)}
        </nav>
        <div className="stage-hint"><span>DRAG</span> ROTATE <b>·</b> SCROLL ZOOM <b>·</b> SELECT A WORKSPACE</div>
      </div>
    </main>
  );
}
