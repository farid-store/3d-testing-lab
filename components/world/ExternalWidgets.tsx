"use client";

import { Html } from "@react-three/drei";
import { useEffect, useRef } from "react";
import { useWorld } from "./context";

const loaded = new Map<string, Promise<void>>();
function loadWidget(src: string) {
  if (loaded.has(src)) return loaded.get(src)!;
  const promise = new Promise<void>((resolve,reject) => {
    const old = document.querySelector<HTMLScriptElement>(`script[src="${src}"]`);
    if (old?.dataset.loaded === "true") return resolve();
    const tag = old || document.createElement("script");
    tag.type = "module"; tag.src = src;
    tag.addEventListener("load",()=>{tag.dataset.loaded="true";resolve();},{once:true});
    tag.addEventListener("error",()=>reject(new Error("TradingView widget gagal dimuat.")),{once:true});
    if(!old) document.head.appendChild(tag);
  });
  loaded.set(src,promise);
  return promise;
}

export function TradingViewEmbed({ element, script, attributes, position, width, height, distanceFactor = 1 }: {
  element: "tv-advanced-chart" | "tv-economic-calendar";
  script: string; attributes: Record<string,string>;
  position: [number,number,number]; width: number; height: number; distanceFactor?: number;
}) {
  const host=useRef<HTMLDivElement>(null);
  const config=JSON.stringify(attributes);
  useEffect(()=>{
    const node=document.createElement(element);
    Object.entries(JSON.parse(config) as Record<string,string>).forEach(([k,v])=>node.setAttribute(k,v));
    Object.assign(node.style,{display:"block",width:"100%",height:"100%"});
    host.current?.replaceChildren(node);
    void loadWidget(script).catch(()=>{if(host.current)host.current.textContent="TradingView tidak dapat dimuat. Periksa koneksi.";});
    return ()=>{host.current?.replaceChildren();};
  },[element,script,config]);
  return <Html transform occlude position={position} distanceFactor={distanceFactor} zIndexRange={[40,0]}>
    <div ref={host} style={{width,height,overflow:"hidden",background:"#0b1216",borderRadius:5,pointerEvents:"auto"}} />
  </Html>;
}

export function PortfolioWallScreen({ position }: { position: [number,number,number] }) {
  const {portfolio,portfolioError}=useWorld();
  const money=(v:number)=>new Intl.NumberFormat("en-US",{style:"currency",currency:portfolio?.currency||"USD",maximumFractionDigits:2}).format(v||0);
  const pct=(v:number)=>`${Number(v||0).toFixed(2)}%`;
  const live=portfolio?.connectionStatus==="LIVE";
  const tile={background:"rgba(255,255,255,.055)",border:"1px solid rgba(255,255,255,.09)",borderRadius:10,padding:"15px 18px"};
  const small={color:"#94a6a3",fontSize:10,letterSpacing:".12em",textTransform:"uppercase" as const};
  const big={color:"#f5f7f4",fontSize:26,fontWeight:700,fontFamily:"Manrope,sans-serif"};
  return <Html transform occlude position={position} distanceFactor={1.02} zIndexRange={[40,0]}>
    <div style={{width:1000,height:549,padding:22,boxSizing:"border-box",position:"relative",overflow:"hidden",color:"#f4f5f1",borderRadius:10,border:"2px solid #405159",background:"linear-gradient(135deg,#101b20,#0b1115 60%,#14221e)",fontFamily:"DM Sans,sans-serif",pointerEvents:"none"}}>
      <header style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:15}}>
        <div><div style={{color:"#d9a24f",fontSize:11,fontWeight:800,letterSpacing:".18em"}}>GOLDEN BREAK CAPITAL</div><div style={{fontSize:19,fontWeight:700,marginTop:4}}>{portfolio?.label||"ACCOUNT OVERVIEW"}</div><div style={{color:"#93a29f",fontSize:10}}>{portfolio?`${portfolio.broker} · ${portfolio.currency}`:"MT5 account monitor"}</div></div>
        <div style={{color:live?"#58d5a1":portfolio?.connectionStatus==="STALE"?"#efc06c":"#ee8585",fontSize:12,fontWeight:800}}>● {portfolio?.connectionStatus||"OFFLINE"}</div>
      </header>
      {portfolio?<>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:11}}>
          <div style={tile}><div style={small}>Balance</div><div style={big}>{money(portfolio.balance)}</div></div>
          <div style={{...tile,borderColor:"rgba(217,162,79,.4)"}}><div style={small}>Equity</div><div style={big}>{money(portfolio.equity)}</div></div>
          <div style={tile}><div style={small}>Floating P/L</div><div style={{...big,color:portfolio.floatingProfitUsd>=0?"#58d5a1":"#f08b87"}}>{money(portfolio.floatingProfitUsd)}</div></div>
        </div>
        <div style={{display:"grid",gridTemplateColumns:"1.1fr 1fr 1fr",gap:11,marginTop:11}}>
          <div style={tile}><div style={small}>Open positions</div><div style={big}>{portfolio.openPositionsCount}</div></div>
          <div style={tile}><div style={small}>Daily loss / limit</div><div style={{...big,fontSize:23}}>{pct(portfolio.dailyLossPct)} <small style={{color:"#93a29f",fontSize:12}}>/ {pct(portfolio.dailyLossLimitPct)}</small></div></div>
          <div style={tile}><div style={small}>Overall loss / limit</div><div style={{...big,fontSize:23}}>{pct(portfolio.overallLossPct)} <small style={{color:"#93a29f",fontSize:12}}>/ {pct(portfolio.overallLossLimitPct)}</small></div></div>
        </div>
        <footer style={{marginTop:15,display:"flex",justifyContent:"space-between",fontSize:10,color:"#9aaba7"}}>
          <span>GUARD · <b style={{color:portfolio.guardStatus==="SAFE"?"#58d5a1":"#efc06c"}}>{portfolio.guardStatus}</b> · EA {portfolio.eaEnabled?"ACTIVE":"INACTIVE"} {portfolio.eaVersion}</span>
          <span>{portfolio.lastUpdatedMs?`Updated ${new Date(portfolio.lastUpdatedMs).toLocaleTimeString("id-ID",{timeZone:"Asia/Jakarta"})} WIB`:"Waiting for sync"}</span>
        </footer>
      </>:<div style={{height:400,display:"grid",placeItems:"center",textAlign:"center",color:"#92a5a2"}}><div><b style={{color:"#d9a24f",fontSize:23}}>ACCOUNT FEED UNAVAILABLE</b><p style={{marginTop:12,fontSize:13}}>{portfolioError||"Menunggu data Golden Break Capital."}</p><p style={{fontSize:10,marginTop:7}}>Tidak ada angka akun simulasi yang ditampilkan.</p></div></div>}
      <div style={{position:"absolute",bottom:9,right:17,color:"#647775",fontSize:8,letterSpacing:".16em"}}>GBC · PORTFOLIO SUMMARY</div>
    </div>
  </Html>;
}

export function MediaScreen({ position }: { position: [number,number,number] }) {
  const { mediaUrl, ui } = useWorld();
  const video = useRef<HTMLVideoElement>(null);

  const sources = (() => {
    if (!mediaUrl) return { youtube: "", bili: "", soundcloud: false };
    try {
      const url = new URL(mediaUrl);
      const host = url.hostname.replace(/^www\./, "").toLowerCase();
      let youtube = "";
      if (host === "youtu.be") youtube = url.pathname.slice(1).split("/")[0];
      else if (host === "youtube.com" || host.endsWith(".youtube.com") || host === "youtube-nocookie.com") {
        if (url.searchParams.get("list")) youtube = "playlist:" + url.searchParams.get("list");
        else youtube = url.searchParams.get("v") || url.pathname.match(/\/(?:embed|shorts)\/([^/?]+)/)?.[1] || "";
      }
      const bili = host === "bilibili.com" || host.endsWith(".bilibili.com")
        ? url.pathname.match(/\/video\/(BV[0-9A-Za-z]+)/i)?.[1] || ""
        : "";
      return { youtube, bili, soundcloud: host === "soundcloud.com" || host.endsWith(".soundcloud.com") };
    } catch {
      return { youtube: "", bili: "", soundcloud: false };
    }
  })();

  const proxy = mediaUrl ? "/api/hls?u=" + encodeURIComponent(mediaUrl) : "";
  useEffect(() => {
    const el = video.current;
    if (!el || !mediaUrl || sources.youtube || sources.bili || sources.soundcloud) return;
    let destroyHls: (() => void) | null = null;
    let cancelled = false;
    const start = async () => {
      if (el.canPlayType("application/vnd.apple.mpegurl")) {
        el.src = proxy;
        return;
      }
      const { default: Hls } = await import("hls.js");
      if (cancelled || !Hls.isSupported()) return;
      const player = new Hls({ enableWorker: true, lowLatencyMode: true, backBufferLength: 30 });
      destroyHls = () => player.destroy();
      player.loadSource(proxy);
      player.attachMedia(el);
    };
    void start().catch(() => undefined);
    return () => {
      cancelled = true;
      destroyHls?.();
      el.pause();
      el.removeAttribute("src");
      el.load();
    };
  }, [mediaUrl, sources.youtube, sources.bili, sources.soundcloud, proxy]);

  const youtubeEmbed = sources.youtube.startsWith("playlist:")
    ? "https://www.youtube-nocookie.com/embed/videoseries?list=" + encodeURIComponent(sources.youtube.slice(9)) + "&autoplay=1"
    : sources.youtube
      ? "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(sources.youtube) + "?autoplay=1&playsinline=1&rel=0"
      : "";
  const embed = youtubeEmbed
    || (sources.bili ? "https://player.bilibili.com/player.html?bvid=" + encodeURIComponent(sources.bili) + "&autoplay=1&as_wide=1&high_quality=1" : "")
    || (sources.soundcloud ? "https://w.soundcloud.com/player/?url=" + encodeURIComponent(mediaUrl) + "&auto_play=true&visual=true" : "");

  return (
    <Html transform occlude position={position} distanceFactor={0.95} zIndexRange={[40,0]}>
      <div style={{ width: 800, height: 455, overflow: "hidden", border: "1px solid #45565b", borderRadius: 3, background: "#080d11", pointerEvents: "auto" }}>
        {!ui.tv.on
          ? <div style={{ width: "100%", height: "100%", background: "#030608" }} />
          : embed
            ? <iframe title="Media room player" src={embed} width="100%" height="100%" style={{ border: 0, display: "block" }} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
            : mediaUrl
              ? <video ref={video} controls playsInline style={{ width: "100%", height: "100%", background: "#000", objectFit: "contain" }} />
              : <div style={{ width: "100%", height: "100%", display: "grid", placeItems: "center", color: "#9eafae", textAlign: "center", font: "12px DM Sans,sans-serif", background: "linear-gradient(145deg,#0b1217,#070b0f)" }}>
                  <div>
                    <b style={{ color: "#d9a24f", letterSpacing: ".16em" }}>GBC MEDIA ROOM</b>
                    <p style={{ marginTop: 10 }}>Cari video dari remote atau masukkan link stream.</p>
                    <small style={{ color: "#647477" }}>YouTube · Bilibili · HLS / M3U8</small>
                  </div>
                </div>
        }
      </div>
    </Html>
  );
}
