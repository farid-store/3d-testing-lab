"use client";

import { Html } from "@react-three/drei";
import { useEffect, useRef, useState } from "react";
import { useWorld } from "./context";

export function TradingViewEmbed({ attributes, position, width, height, distanceFactor = 1 }: {
  element: "tv-advanced-chart" | "tv-economic-calendar";
  script: string;
  attributes: Record<string, string>;
  position: [number, number, number];
  width: number;
  height: number;
  distanceFactor?: number;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const symbol = attributes.symbol || "OANDA:XAUUSD";
  const interval = attributes.interval || "15";
  const timezone = attributes.timezone || "Asia/Jakarta";
  const theme = attributes.theme || "dark";
  const locale = attributes.locale || "en";

  useEffect(() => {
    const host = containerRef.current;
    if (!host) return;

    host.replaceChildren();

    const root = document.createElement("div");
    root.className = "tradingview-widget-container";
    root.style.cssText = "width:100%;height:100%;overflow:hidden;background:#0b1216;";

    const widget = document.createElement("div");
    widget.className = "tradingview-widget-container__widget";
    widget.style.cssText = "width:100%;height:calc(100% - 18px);";

    const attribution = document.createElement("div");
    attribution.className = "tradingview-widget-copyright";
    attribution.style.cssText = "height:18px;line-height:18px;overflow:hidden;text-align:right;white-space:nowrap;font:10px Arial,sans-serif;color:#8b999c;background:#0b1216;";
    const link = document.createElement("a");
    link.href = "https://www.tradingview.com/symbols/" + encodeURIComponent(symbol.replace(/:/g, "-")) + "/";
    link.target = "_blank";
    link.rel = "noopener nofollow";
    link.style.color = "#8b999c";
    link.textContent = symbol + " chart";
    attribution.append(link, document.createTextNode(" by TradingView"));

    const script = document.createElement("script");
    script.type = "text/javascript";
    script.src = "https://s3.tradingview.com/external-embedding/embed-widget-advanced-chart.js";
    script.async = true;
    script.textContent = JSON.stringify({
      autosize: true,
      symbol,
      interval,
      timezone,
      theme,
      style: "1",
      locale,
      allow_symbol_change: false,
      calendar: false,
      details: false,
      hide_side_toolbar: true,
      hide_top_toolbar: false,
      hotlist: false,
      save_image: false,
      withdateranges: true,
      support_host: "https://www.tradingview.com",
    });
    script.onerror = () => {
      if (!host.isConnected) return;
      widget.textContent = "TradingView gagal dimuat. Periksa koneksi atau pemblokir konten.";
      widget.style.cssText += "display:grid;place-items:center;color:#d2a65f;font:12px Arial,sans-serif;";
    };

    root.append(widget, attribution, script);
    host.replaceChildren(root);

    return () => {
      host.replaceChildren();
    };
  }, [symbol, interval, timezone, theme, locale]);

  return (
    <Html transform occlude position={position} distanceFactor={distanceFactor} zIndexRange={[40, 0]}>
      <div
        ref={containerRef}
        style={{
          width,
          height,
          minWidth: 0,
          minHeight: 0,
          overflow: "hidden",
          background: "#0b1216",
          borderRadius: 2,
          pointerEvents: "auto",
        }}
      />
    </Html>
  );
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

export function MediaScreen({ position }: { position: [number, number, number] }) {
  const { mediaUrl, ui } = useWorld();
  const video = useRef<HTMLVideoElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const [playbackMessage, setPlaybackMessage] = useState("");

  const sources = (() => {
    if (!mediaUrl) return { youtube: "", bili: "", soundcloud: false, directFile: false };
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
      const directFile = /\.(?:mp4|m4v|webm|mov|mp3|m4a|aac|ogg|wav)$/i.test(url.pathname);
      return {
        youtube,
        bili,
        soundcloud: host === "soundcloud.com" || host.endsWith(".soundcloud.com"),
        directFile,
      };
    } catch {
      return { youtube: "", bili: "", soundcloud: false, directFile: false };
    }
  })();

  const isExternalEmbed = !!(sources.youtube || sources.bili || sources.soundcloud);
  const proxy = mediaUrl ? "/api/hls?u=" + encodeURIComponent(mediaUrl) : "";

  useEffect(() => {
    setPlaybackMessage("");
    const el = video.current;
    if (!el || !mediaUrl || isExternalEmbed) return;

    let destroyHls: (() => void) | null = null;
    let cancelled = false;
    const playWhenReady = () => {
      if (cancelled) return;
      el.muted = false;
      el.volume = 1;
      const result = el.play();
      if (result && typeof result.then === "function") {
        void result.then(() => setPlaybackMessage("Stream berjalan · audio aktif."))
          .catch(() => setPlaybackMessage("Browser menahan autoplay. Tekan tombol ▶ pada kontrol video."));
      }
    };
    const onMediaError = () => {
      if (!cancelled && el.error) {
        setPlaybackMessage("Stream tidak dapat diputar. Periksa link, akses, atau format stream.");
      }
    };
    el.addEventListener("canplay", playWhenReady);
    el.addEventListener("error", onMediaError);

    const start = async () => {
      el.autoplay = true;
      el.muted = false;
      el.volume = 1;
      el.preload = "auto";

      if (el.canPlayType("application/vnd.apple.mpegurl") || sources.directFile) {
        el.src = proxy;
        el.load();
        return;
      }

      const { default: Hls } = await import("hls.js");
      if (cancelled) return;
      if (!Hls.isSupported()) {
        setPlaybackMessage("Browser ini tidak mendukung HLS. Coba browser lain atau gunakan link MP4.");
        return;
      }

      const player = new Hls({
        enableWorker: true,
        lowLatencyMode: true,
        backBufferLength: 30,
        maxBufferLength: 30,
        xhrSetup: (xhr) => { xhr.withCredentials = false; },
      });
      destroyHls = () => player.destroy();
      player.on(Hls.Events.MANIFEST_PARSED, playWhenReady);
      player.on(Hls.Events.ERROR, (_event, data) => {
        if (cancelled || !data.fatal) return;
        const detail = data.details || data.type || "HLS error";
        setPlaybackMessage("Gagal memuat stream: " + detail);
        if (data.type === Hls.ErrorTypes.NETWORK_ERROR) player.startLoad();
        else if (data.type === Hls.ErrorTypes.MEDIA_ERROR) player.recoverMediaError();
      });
      player.loadSource(proxy);
      player.attachMedia(el);
    };

    void start().catch((error) => {
      if (!cancelled) setPlaybackMessage(error instanceof Error ? error.message : "Player gagal dimulai.");
    });

    return () => {
      cancelled = true;
      el.removeEventListener("canplay", playWhenReady);
      el.removeEventListener("error", onMediaError);
      destroyHls?.();
      el.pause();
      el.removeAttribute("src");
      el.load();
    };
  }, [mediaUrl, isExternalEmbed, proxy]);

  const youtubeParams = "autoplay=1&mute=0&playsinline=1&rel=0&controls=1&enablejsapi=1&origin=" + encodeURIComponent(typeof window === "undefined" ? "" : window.location.origin);
  const youtubeEmbed = sources.youtube.startsWith("playlist:")
    ? "https://www.youtube-nocookie.com/embed/videoseries?list=" + encodeURIComponent(sources.youtube.slice(9)) + "&" + youtubeParams
    : sources.youtube
      ? "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(sources.youtube) + "?" + youtubeParams
      : "";
  const embed = youtubeEmbed
    || (sources.bili ? "https://player.bilibili.com/player.html?bvid=" + encodeURIComponent(sources.bili) + "&autoplay=1&as_wide=1&high_quality=1" : "")
    || (sources.soundcloud ? "https://w.soundcloud.com/player/?url=" + encodeURIComponent(mediaUrl) + "&auto_play=true&visual=true" : "");

  const enableSound = () => {
    const player = video.current;
    if (player) {
      player.muted = false;
      player.volume = 1;
      const result = player.play();
      if (result && typeof result.then === "function") {
        void result.then(() => setPlaybackMessage("Audio aktif."))
          .catch(() => setPlaybackMessage("Tekan ▶ pada kontrol video untuk memulai stream."));
      }
    }
    const target = frame.current?.contentWindow;
    if (target) {
      target.postMessage(JSON.stringify({ event: "command", func: "unMute", args: [] }), "*");
      target.postMessage(JSON.stringify({ event: "command", func: "setVolume", args: [100] }), "*");
      target.postMessage(JSON.stringify({ event: "command", func: "playVideo", args: [] }), "*");
      setPlaybackMessage("Perintah putar dan audio dikirim ke player.");
    }
  };

  return (
    <Html transform occlude position={position} distanceFactor={1} zIndexRange={[40, 0]}>
      <div style={{ width: 760, height: 432, position: "relative", overflow: "hidden", border: "1px solid #45565b", borderRadius: 3, background: "#080d11", pointerEvents: ui.tv.on && mediaUrl ? "auto" : "none" }}>
        {!ui.tv.on
          ? <div style={{ width: "100%", height: "100%", background: "#030608" }} />
          : embed
            ? <>
                <iframe
                  ref={frame}
                  title="Media room player"
                  src={embed}
                  width="100%"
                  height="100%"
                  style={{ border: 0, display: "block", background: "#000" }}
                  allow="autoplay; encrypted-media; picture-in-picture; fullscreen; web-share"
                  allowFullScreen
                  referrerPolicy="strict-origin-when-cross-origin"
                />
                <button
                  type="button"
                  onClick={enableSound}
                  title="Putar / aktifkan suara"
                  style={{ position: "absolute", right: 8, top: 8, zIndex: 5, border: "1px solid rgba(255,255,255,.22)", borderRadius: 6, background: "rgba(9,14,18,.86)", color: "#f0c878", padding: "6px 9px", font: "700 10px DM Sans,sans-serif", cursor: "pointer" }}
                >🔊 SUARA / PLAY</button>
              </>
            : mediaUrl
              ? <>
                  <video
                    ref={video}
                    controls
                    playsInline
                    autoPlay
                    preload="auto"
                    muted={false}
                    style={{ width: "100%", height: "100%", display: "block", background: "#000", objectFit: "contain" }}
                  />
                  {playbackMessage && (
                    <div style={{ position: "absolute", left: 8, right: 8, bottom: 8, padding: "6px 9px", borderRadius: 6, color: "#e7eee9", background: "rgba(9,14,18,.84)", font: "10px DM Sans,sans-serif", pointerEvents: "none" }}>
                      {playbackMessage}
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={enableSound}
                    title="Putar / aktifkan suara"
                    style={{ position: "absolute", right: 8, top: 8, zIndex: 5, border: "1px solid rgba(255,255,255,.22)", borderRadius: 6, background: "rgba(9,14,18,.86)", color: "#f0c878", padding: "6px 9px", font: "700 10px DM Sans,sans-serif", cursor: "pointer" }}
                  >🔊 SUARA / PLAY</button>
                </>
              : <div style={{ width: "100%", height: "100%", display: "grid", placeItems: "center", color: "#9eafae", textAlign: "center", font: "12px DM Sans,sans-serif", background: "linear-gradient(145deg,#0b1217,#070b0f)" }}>
                  <div>
                    <b style={{ color: "#d9a24f", letterSpacing: ".16em" }}>GBC MEDIA ROOM</b>
                    <p style={{ marginTop: 10 }}>Pilih video dari remote pencarian untuk mulai streaming.</p>
                    <small style={{ color: "#647477" }}>YouTube · Bilibili · HLS / M3U8 · MP4</small>
                  </div>
                </div>
        }
      </div>
    </Html>
  );
}
