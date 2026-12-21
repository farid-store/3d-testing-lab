"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import type { ThreeEvent } from "@react-three/fiber";
import type { Group, Material, PointLight } from "three";
import { M, basic, labelMat, solid } from "./materials";
import { CssScreen } from "./cssLayer";
import { PortfolioWallScreen } from "./PortfolioWallScreen";
import { useWorld } from "./context";
import { AGENTS, DESK_X, DOORS, ROW_AGENT, ROW_Z, WALLS, roomAt } from "./layout";
import type { RoomId } from "./layout";
import {
  Ball, Blinkers, Box, Cabinet, Chair, Cyl, DiningChair, DoorLeaf, FloorLamp, Interactive, Monitor, Plant, Sofa, Wall,
} from "./parts";
import { HubBoard, challengeLines, eventLines, partnerLines } from "./boards";
import { LEVEL_RANK } from "../hub/types";
import type { V3 } from "./parts";

const H = Math.PI / 2;

/* ───────────── Lantai (klik = pilih ruangan) ───────────── */
type Zone = { rect: [number, number, number, number]; top: number; mat: () => Material; tile: number };
const ZONES: Zone[] = [
  { rect: [-6.0, 1.9, -9.26, 9.34], top: 0.04, mat: () => M.woodFloor, tile: 2.4 },
  { rect: [-12.26, -6.0, -9.26, 9.34], top: 0.04, mat: () => M.carpetWork, tile: 1.6 },
  { rect: [1.9, 4.0, -9.26, 9.34], top: 0.04, mat: () => M.concrete, tile: 2.4 },
  { rect: [-2, 1.9, -9.26, -5.6], top: 0.06, mat: () => M.carpetMeet, tile: 1.6 },
  { rect: [-3.6, 1.7, -4.3, 0.3], top: 0.06, mat: () => M.rug, tile: 1.6 },
  { rect: [-3.2, 1.9, 2.6, 9.34], top: 0.06, mat: () => M.tileStone, tile: 2.4 },
  { rect: [4, 12.5, -4.9, 0.3], top: 0.05, mat: () => M.carpetMedia, tile: 1.6 },
  { rect: [6.8, 10.4, -3.6, -0.9], top: 0.065, mat: () => M.rug, tile: 1.6 },
  { rect: [4, 12.5, -9.26, -4.9], top: 0.05, mat: () => M.rubber, tile: 2.4 },
  { rect: [4, 12.5, 0.3, 5.7], top: 0.05, mat: () => M.woodLight, tile: 2.4 },
  { rect: [4, 12.5, 0.3, 1.5], top: 0.06, mat: () => M.tileKitchen, tile: 2.4 },
  { rect: [4, 8, 5.7, 9.34], top: 0.05, mat: () => M.tileBath, tile: 1.8 },
  { rect: [8, 12.5, 5.7, 9.34], top: 0.05, mat: () => M.concrete, tile: 2.4 },
];

function Floors() {
  const api = useWorld();
  return (
    <group
      onClick={(e: ThreeEvent<MouseEvent>) => {
        if (e.delta > 6) return;
        e.stopPropagation();
        api.pickRoom(roomAt(e.point.x, e.point.z));
      }}
    >
      <Box position={[0, -0.74, 0]} size={[26.2, 0.52, 20]} color="#d8d0c0" rough={0.9} cast={false} />
      <Box position={[0, -0.24, 0]} size={[25, 0.48, 19.2]} color="#c9bfae" rough={0.9} cast={false} />
      {ZONES.map((z, i) => {
        const [x0, x1, z0, z1] = z.rect;
        return <Box key={i} position={[(x0 + x1) / 2, z.top / 2, (z0 + z1) / 2]} size={[x1 - x0, z.top, z1 - z0]} mat={z.mat()} tile={z.tile} cast={false} />;
      })}
    </group>
  );
}

/* ───────────── Lampu ruangan ───────────── */
const RL: { room: RoomId; pos: V3; I: number; dist: number }[] = [
  { room: "trading", pos: [-7.5, 2.9, 0], I: 38, dist: 22 },
  { room: "meeting", pos: [-0.05, 2.5, -7.4], I: 12, dist: 9 },
  { room: "lounge", pos: [-0.6, 2.7, -1.5], I: 18, dist: 12 },
  { room: "reception", pos: [-0.6, 2.7, 6.3], I: 16, dist: 12 },
  { room: "corridor", pos: [3, 2.7, 0], I: 12, dist: 12 },
  { room: "media", pos: [8.2, 2.5, -2.3], I: 14, dist: 10 },
  { room: "games", pos: [8.2, 2.5, -7], I: 14, dist: 10 },
  { room: "pantry", pos: [8.2, 2.5, 3], I: 15, dist: 10 },
  { room: "restroom", pos: [6, 2.4, 7.5], I: 9, dist: 7 },
  { room: "server", pos: [10.2, 2.4, 7.5], I: 7, dist: 7 },
];
function RoomLight({ r }: { r: (typeof RL)[number] }) {
  const { ui } = useWorld();
  const ref = useRef<PointLight>(null);
  useFrame((_, dt) => {
    if (!ref.current) return;
    const target = ui.lights[r.room] ? r.I : 0;
    ref.current.intensity += (target - ref.current.intensity) * (1 - Math.exp(-Math.min(dt, 0.1) * 5));
  });
  return <pointLight ref={ref} position={r.pos} intensity={0} distance={r.dist} decay={2} color="#fff1da" />;
}

/* ───────────── Trading floor ───────────── */
function BenchRow({ r }: { r: number }) {
  const { ui } = useWorld();
  const agent = ROW_AGENT[r], A = AGENTS[agent], z = ROW_Z[r];
  const sign = labelMat(`dept_${agent}`, A.dept, A.role, "#1f2a2e", "#f3efe4", A.shirt);
  return (
    <group position={[DESK_X, 0, z]}>
      <Box position={[0, 0.745, 0]} size={[2.6, 0.05, 1.3]} mat={M.deskWood} tile={1.3} />
      {[-1.2, 1.2].map((x) => <Box key={x} position={[x, 0.36, 0]} size={[0.05, 0.72, 1.1]} color="#e7e1d3" />)}
      <Box position={[0, 0.58, 0]} size={[2.2, 0.05, 0.16]} mat={M.dark} cast={false} />
      <Box position={[0, 0.96, 0]} size={[2.3, 0.3, 0.025]} color="#8fb0a0" rough={0.95} cast={false} />
      {[-1, 1].map((s) => {
        const id = `${r}_${s < 0 ? "a" : "b"}`;
        return (
          <group key={s}>
            <Monitor position={[0, 0.77, s * 0.3]} yaw={s < 0 ? Math.PI : 0} id={id} pair />
            <Box position={[0, 0.78, s * 0.56]} size={[0.42, 0.018, 0.14]} color="#d7d3c8" cast={false} />
            <Box position={[0.34, 0.782, s * 0.56]} size={[0.065, 0.02, 0.105]} color="#d7d3c8" cast={false} />
            <Cyl position={[-0.9, 0.8, s * 0.4]} r={0.04} h={0.09} color="#f2eee6" seg={10} />
            <group position={[1.0, 0.77, s * 0.42]}>
              <Cyl position={[0, 0.01, 0]} r={0.07} h={0.02} mat={M.dark} />
              <Cyl position={[0, 0.2, 0]} r={0.01} h={0.4} mat={M.metal} seg={6} />
              <Box position={[0, 0.4, s * 0.06]} size={[0.14, 0.04, 0.12]} mat={ui.lights.trading ? M.lampOn : M.lampOff} cast={false} />
            </group>
            <Chair position={[0, 0, s * 1.05]} yaw={s < 0 ? 0 : Math.PI} />
          </group>
        );
      })}
      <Plant position={[-1.05, 0.77, 0.0]} scale={0.28} />
      {[0, Math.PI].map((yaw) => (
        <mesh key={yaw} position={[-0.55, 0.88, 0]} rotation={[-0.22, yaw, 0]} material={sign}>
          <planeGeometry args={[0.6, 0.15]} />
        </mesh>
      ))}
    </group>
  );
}

function Ticker() {
  return (
    <group position={[-7.6, 2.76, -9.235]}>
      <Box position={[0, 0, -0.02]} size={[6.2, 0.64, 0.04]} mat={M.dark} cast={false} />
      <Interactive id="ticker" label="Live ticker harga" hint="klik untuk detail & fokus layar" onActivate={() => {}} box={{ size: [6.1, 0.58, 0.08] }}>
        <CssScreen worldW={6} worldH={0.52} px={[900, 78]} content={{ kind: "ticker", key: "ticker" }}>
          <mesh material={labelMat("ticker_wait", "Live ticker harga (TradingView)", "memuat…", "#0f171a", "#f3efe4", "#43c595", 900, 78)}>
            <planeGeometry args={[6, 0.52]} />
          </mesh>
        </CssScreen>
      </Interactive>
    </group>
  );
}

function TradingFloor() {
  const api = useWorld();
  return (
    <group>
      {ROW_Z.map((_, r) => <BenchRow key={r} r={r} />)}
      {[-5.1, -1.7, 1.7, 5.1].map((z) => (
        <group key={z}>
          <Cabinet position={[-12.0, 0, z]} yaw={H} w={1.3} h={1.5} />
          <Plant position={[-12.0, 1.5, z - 0.35]} scale={0.45} kind={1} />
        </group>
      ))}
      <Plant position={[-11.4, 0, -8.6]} scale={1.1} kind={1} />
      <Plant position={[-11.4, 0, 8.6]} scale={1.1} />
      <Plant position={[-3.8, 0, 8.7]} scale={0.9} kind={1} />
      {/* water cooler */}
      <Box position={[-5.9, 0.55, -8.9]} size={[0.38, 1.1, 0.38]} color="#e9ecec" />
      <Cyl position={[-5.9, 1.3, -8.9]} r={0.15} h={0.3} color="#9ccfe0" seg={14} />
      {/* wall art */}
      <Box position={[-2.7, 1.9, -9.25]} size={[1.0, 0.7, 0.04]} color="#2f373d" />
      <Box position={[-2.7, 1.9, -9.225]} size={[0.9, 0.6, 0.01]} color="#d9b36a" cast={false} />
      <Ticker />
      {/* Portfolio overview: berada di bawah ticker agar kedua layar tidak bertumpuk.
          PENTING: seluruh bezel/rangka harus berada DI BELAKANG bidang layar (z <= 0 pada grup ini).
          Bidang layar CSS3D adalah "lubang" transparan; benda opaque yang lebih dekat ke kamera
          daripada lubang akan menutupinya (itulah penyebab Portfolio Wall tampak hitam sebelumnya). */}
      <group position={[-7.8, 1.55, -9.2]}>
        <Box position={[0, 0, -0.085]} size={[2.65, 1.5, 0.13]} mat={M.dark} />
        <Box position={[0, 0, -0.025]} size={[2.55, 1.4, 0.01]} color="#263238" cast={false} />
        <CssScreen worldW={2.48} worldH={1.36} px={[1000, 549]} content={null} portal={<PortfolioWallScreen portfolio={api.portfolio} portfolioError={api.portfolioError} />}>
          <mesh material={M.screenOff}><planeGeometry args={[2.48, 1.36]} /></mesh>
        </CssScreen>
      </group>
    </group>
  );
}

/* ───────────── Meeting ───────────── */
function MeetingRoom() {
  const api = useWorld();
  const scr = api.sim.screens!;
  const { ui } = api;
  const names = ["Market Demo", "Presentasi", "Heatmap"];
  return (
    <group>
      <Box position={[-0.1, 0.72, -7.8]} size={[1.0, 0.05, 2.2]} mat={M.deskWood} tile={1.2} />
      {[-0.4, 0.4].flatMap((x) => [-8.6, -7.0].map((z) => <Box key={`${x}${z}`} position={[x, 0.36, z]} size={[0.05, 0.72, 0.05]} mat={M.metal} cast={false} />))}
      {[-8.45, -7.8, -7.15].map((z) => (
        <group key={z}>
          <Chair position={[-0.95, 0, z]} yaw={H} mat={M.sofaNavy} />
          <Chair position={[0.75, 0, z]} yaw={-H} mat={M.sofaNavy} />
        </group>
      ))}
      <Box position={[-0.1, 0.78, -7.8]} size={[0.3, 0.03, 0.2]} color="#2f373d" cast={false} />
      <Box position={[0.1, 0.78, -8.3]} size={[0.28, 0.02, 0.2]} color="#f2eee6" cast={false} />
      {/* display presentasi */}
      <group position={[1.8, 1.5, -7.5]} rotation={[0, -H, 0]}>
        <Interactive
          id="disp" label="Display meeting" hint={ui.disp.on ? `mode ${names[ui.disp.mode]} — klik untuk mati` : "klik untuk nyalakan"}
          onActivate={() => api.setUI((u) => ({ ...u, disp: { ...u.disp, on: !u.disp.on } }))}
          box={{ size: [1.75, 1.02, 0.1], pos: [0, 0, 0.02] }}
        >
          <Box position={[0, 0, 0]} size={[1.7, 0.98, 0.05]} mat={M.dark} cast={false} />
          <group position={[0, 0, 0.0275]}>
            <CssScreen
              worldW={1.62} worldH={0.9} px={[960, 540]} near={12}
              content={ui.disp.on ? { kind: "calendar", key: "economic-calendar" } : null}
            >
              <mesh material={scr.disp.mat}><planeGeometry args={[1.62, 0.9]} /></mesh>
            </CssScreen>
          </group>
        </Interactive>
      </group>
      <HubBoard
        id="board_events" label="Papan event" hint="klik untuk lihat jadwal event Golden Break Hub"
        position={[1.83, 1.45, -6.15]} rotation={[0, -H, 0]} w={1.0} h={0.75}
        title="Event & Jadwal" sub="Golden Break Hub" lines={eventLines(api.hub.events)} empty="Belum ada event terjadwal."
        onActivate={() => api.openPanel("events")}
      />
      <Plant position={[-1.6, 0, -9.0]} scale={0.9} kind={1} />
    </group>
  );
}

/* ───────────── Lounge ───────────── */
function Lounge() {
  const api = useWorld();
  return (
    <group>
      <HubBoard
        id="board_misi" label="Papan misi" hint="klik untuk lihat misi & progresmu" mode="easel"
        position={[-2.55, 0, -3.7]} rotation={[0, 0.8, 0]} w={0.9} h={0.7}
        title="Misi Komunitas" sub="Selesaikan tugas, raih hadiah" lines={challengeLines(api.hub.challenges)} empty="Belum ada misi aktif." accent="#6fa37c"
        onActivate={() => api.openPanel("misi")}
      />
      <Sofa position={[-0.6, 0, -3.6]} w={2.2} mat={M.sofaSage} />
      <Sofa position={[-2.7, 0, -1.8]} yaw={H} w={1.8} mat={M.sofaSand} pillow="#6fa37c" />
      <group position={[1.3, 0, -1.8]} rotation={[0, -H, 0]}>
        <Sofa position={[0, 0, 0]} w={0.9} mat={M.sofaNavy} pillow="#d9a24f" />
      </group>
      <group position={[-0.6, 0, -1.8]}>
        <Box position={[0, 0.38, 0]} size={[1.3, 0.05, 0.7]} mat={M.deskWood} tile={1.0} />
        {[-0.55, 0.55].flatMap((x) => [-0.28, 0.28].map((z) => <Box key={`${x}${z}`} position={[x, 0.18, z]} size={[0.04, 0.36, 0.04]} mat={M.metal} cast={false} />))}
        <Box position={[-0.3, 0.43, 0]} size={[0.3, 0.05, 0.22]} color="#2f373d" cast={false} />
        <Box position={[-0.28, 0.47, 0.02]} size={[0.26, 0.03, 0.18]} color="#d6a24c" cast={false} />
        <Plant position={[0.3, 0.4, 0]} scale={0.3} />
      </group>
      <FloorLamp position={[-3.1, 0, -4.2]} room="lounge" />
      <Plant position={[1.6, 0, 0.5]} scale={1.1} kind={1} />
      <Plant position={[1.5, 0, -4.2]} scale={0.9} />
    </group>
  );
}

/* ───────────── Resepsionis ───────────── */
function Reception() {
  const api = useWorld();
  const { ui } = api;
  const member = api.hub.member;
  const signalsOpen = !!member && LEVEL_RANK[member.level] >= LEVEL_RANK.verified;
  const front = labelMat("reception_front", "Golden Break Capital", "Resepsionis", "#1f2a2e", "#f3efe4", "#d6a24c", 1024, 200);
  return (
    <group>
      <Box position={[0, 0.5, 6.6]} size={[2.8, 1.0, 0.6]} mat={M.deskWood} tile={1.2} />
      <Box position={[0, 1.03, 6.6]} size={[2.9, 0.06, 0.7]} color="#efe9dd" rough={0.3} />
      <mesh position={[0, 0.5, 6.905]} material={front}><planeGeometry args={[2.4, 0.46]} /></mesh>
      <Monitor position={[0.7, 1.06, 6.5]} yaw={Math.PI} id="reception" />
      <Cyl position={[-0.8, 1.08, 6.6]} r={0.05} h={0.04} color="#d6a24c" seg={12} />
      <Plant position={[-1.15, 1.06, 6.5]} scale={0.35} />
      <HubBoard
        id="board_partner" label="Partner & promo" hint="klik untuk lihat partner & kode promo" mode="easel"
        position={[0.8, 0, 5.2]} w={0.9} h={0.7}
        title="Partner & Promo" sub="Buka akun lewat partner resmi" lines={partnerLines(api.hub.partners)} empty="Belum ada partner aktif." accent="#78a9c6"
        onActivate={() => api.openPanel("partner")}
      />
      <HubBoard
        id="board_signals" label="Live signals" hint={signalsOpen ? "klik untuk buka signals berjalan" : "terkunci — butuh level Verified"} mode="easel"
        position={[-0.9, 0, 5.2]} w={0.9} h={0.7}
        title="Live Signals" sub={member ? `Level kamu: ${member.level.toUpperCase()}` : "Masuk untuk membuka"}
        lines={[{ text: "Posisi berjalan & pending", tag: signalsOpen ? "TERBUKA" : "🔒 VERIFIED", tagColor: signalsOpen ? "#58d5a1" : "#ee8585" }, { text: "Alert & riwayat hari ini" }]}
        empty="" accent="#e6ae54" onActivate={() => api.openPanel(member ? "signals" : "akun")}
      />
      {/* kursi tunggu */}
      <group position={[-2.5, 0, 5.0]} rotation={[0, H, 0]}>
        <Sofa position={[0, 0, -0.55]} w={0.95} mat={M.sofaSand} />
        <Sofa position={[0, 0, 0.55]} w={0.95} mat={M.sofaSand} />
      </group>
      <Box position={[-2.9, 0.3, 5.0]} size={[0.4, 0.04, 0.4]} mat={M.deskWood} tile={0.5} cast={false} />
      <Cyl position={[-2.9, 0.15, 5.0]} r={0.02} h={0.3} mat={M.metal} seg={6} />
      <FloorLamp position={[-2.9, 0, 3.6]} room="reception" />
      <Plant position={[1.5, 0, 4.0]} scale={1.1} kind={1} />
      <Plant position={[-2.9, 0, 8.8]} scale={0.9} />
      <Plant position={[1.5, 0, 8.8]} scale={0.9} kind={1} />
      {/* papan nama di atas pintu utama (tampak dari luar) */}
      <Box position={[0.2, 2.95, 9.44]} size={[2.6, 0.5, 0.05]} color="#1f2a2e" cast={false} />
      <mesh position={[0.2, 2.95, 9.47]} material={labelMat("door_sign", "Golden Break Capital", "", "#1f2a2e", "#f3efe4", "#d6a24c", 1024, 160)}>
        <planeGeometry args={[2.5, 0.42]} />
      </mesh>
      <Box position={[-2.0, 0.02, 9.1]} size={[1.2, 0.01, 0.6]} mat={ui.lights.reception ? M.carpetMeet : M.carpetMeet} cast={false} />
    </group>
  );
}

/* ───────────── Media ───────────── */
function MediaRoom() {
  const api = useWorld();
  const { ui } = api;
  const scr = api.sim.screens!;
  return (
    <group>
      <group position={[8.6, 1.35, -4.77]}>
        <Interactive
          id="tv" label="TV ruang media" hint={ui.tv.video && ui.tv.on ? "memutar YouTube — klik untuk cari video lain" : "klik untuk cari & putar YouTube"}
          onActivate={() => api.setUI((u) => (u.tv.on ? u : { ...u, tv: { ...u.tv, on: true } }))}
          box={{ size: [1.95, 1.12, 0.1], pos: [0, 0, 0.02] }}
        >
          <Box position={[0, 0, 0]} size={[1.9, 1.08, 0.06]} mat={M.dark} cast={false} />
          <group position={[0, 0, 0.0325]}>
            <CssScreen
              worldW={1.8} worldH={1.0} px={[1280, 720]}
              content={ui.tv.on && ui.tv.video ? (
                ui.tv.video.source === "hls"
                  ? { kind: "hls", url: ui.tv.video.url || ui.tv.video.id, key: `hls:${ui.tv.video.url || ui.tv.video.id}` }
                  : ui.tv.video.source === "bilibili"
                    ? { kind: "bilibili", id: ui.tv.video.id, key: `bili:${ui.tv.video.id}` }
                    : { kind: "youtube", id: ui.tv.video.id, muted: ui.tv.muted, key: `yt:${ui.tv.video.id}|${ui.tv.muted}` }
              ) : null}
            >
              <mesh material={scr.tv.mat}><planeGeometry args={[1.8, 1.0]} /></mesh>
            </CssScreen>
          </group>
        </Interactive>
      </group>
      <Box position={[8.6, 0.24, -4.62]} size={[2.4, 0.48, 0.4]} mat={M.deskWood} tile={1.0} />
      <Box position={[8.6, 0.52, -4.62]} size={[1.2, 0.06, 0.1]} mat={M.dark} cast={false} />
      <Box position={[7.7, 0.52, -4.62]} size={[0.3, 0.06, 0.2]} color="#d6a24c" cast={false} />
      <Sofa position={[8.6, 0, -1.0]} yaw={Math.PI} w={2.4} mat={M.sofaNavy} pillow="#d9a24f" />
      <group position={[8.6, 0, -2.9]}>
        <Box position={[0, 0.36, 0]} size={[1.4, 0.06, 0.7]} mat={M.deskWood} tile={1.0} />
        {[-0.6, 0.6].flatMap((x) => [-0.28, 0.28].map((z) => <Box key={`${x}${z}`} position={[x, 0.17, z]} size={[0.05, 0.34, 0.05]} mat={M.dark} cast={false} />))}
        <Box position={[0.2, 0.41, 0]} size={[0.26, 0.04, 0.2]} color="#f2eee6" cast={false} />
      </group>
      <Cyl position={[10.5, 0.27, -1.0]} r={0.28} h={0.54} mat={M.woodLight} seg={20} cast />
      <FloorLamp position={[10.5, 0.54, -1.0]} room="media" />
      <Plant position={[11.6, 0, -4.4]} scale={1.2} kind={1} />
      <Plant position={[4.7, 0, -0.2]} scale={0.9} />
    </group>
  );
}

/* ───────────── Game ───────────── */
function Arcade({ x, id, idx, color }: { x: number; id: string; idx: number; color: string }) {
  const api = useWorld();
  const on = !!api.ui.arcade[id];
  const scr = api.sim.screens!;
  return (
    <group position={[x, 0, -8.9]}>
      <Interactive
        id={id} label={id === "arc1" ? "Mesin Gacha Mystery" : "Mesin arcade"}
        hint={id === "arc1" ? "klik untuk mengundi hadiah (kredit Golden Break Hub)" : on ? "sedang main — klik untuk berhenti" : "klik untuk mulai demo"}
        onActivate={() => { api.setUI((u) => ({ ...u, arcade: { ...u.arcade, [id]: !u.arcade[id] } })); if (id === "arc1") api.openPanel("gacha"); }}
        box={{ size: [0.76, 1.75, 0.68], pos: [0, 0.875, 0] }}
      >
        <Box position={[0, 0.475, 0]} size={[0.72, 0.95, 0.64]} color={color} rough={0.5} />
        <Box position={[0, 1.2, -0.07]} size={[0.72, 0.55, 0.5]} color={color} rough={0.5} />
        <Box position={[0, 1.58, -0.07]} size={[0.72, 0.18, 0.5]} mat={on ? basic("#ffe7b0") : solid("#cfc8b8", 0.6)} cast={false} />
        <mesh position={[0, 1.2, 0.19]} rotation={[-0.12, 0, 0]} material={scr.arc[idx].mat}><planeGeometry args={[0.54, 0.4]} /></mesh>
        <Box position={[0, 0.98, 0.3]} size={[0.72, 0.07, 0.36]} mat={M.dark} rotation={[0.12, 0, 0]} cast={false} />
        <Cyl position={[-0.15, 1.05, 0.3]} r={0.012} h={0.1} mat={M.metal} seg={6} />
        <Ball position={[-0.15, 1.11, 0.3]} r={0.03} color="#d94a4a" />
        {[0.08, 0.17, 0.26].map((bx, i) => <Cyl key={bx} position={[bx, 1.025, 0.3]} r={0.025} h={0.02} color={["#e5c57c", "#78a9c6", "#e78caa"][i]} seg={10} />)}
        <Box position={[0, 0.58, 0.325]} size={[0.2, 0.18, 0.02]} mat={M.metal} cast={false} />
      </Interactive>
    </group>
  );
}

function Hockey() {
  const api = useWorld();
  const on = api.ui.hockey;
  const puck = useRef<Group>(null), s1 = useRef<Group>(null), s2 = useRef<Group>(null);
  useFrame((st) => {
    const t = st.clock.elapsedTime;
    if (!puck.current || !s1.current || !s2.current) return;
    if (on) {
      puck.current.position.set(Math.sin(t * 2.3) * 0.75, 0.84, Math.sin(t * 3.1 + 1) * 0.38);
      s1.current.position.set(-0.6 + Math.sin(t * 2.3 + 0.5) * 0.15, 0.85, Math.sin(t * 3.1) * 0.32);
      s2.current.position.set(0.6 + Math.sin(t * 2.3 - 0.5) * 0.15, 0.85, Math.sin(t * 3.1 + 2) * 0.32);
    } else {
      puck.current.position.set(0.3, 0.84, 0.1); s1.current.position.set(-0.5, 0.85, 0); s2.current.position.set(0.6, 0.85, -0.2);
    }
  });
  return (
    <group position={[10.7, 0, -7.1]}>
      <Interactive
        id="hockey" label="Meja air hockey" hint={on ? "sedang main — klik untuk berhenti" : "klik untuk mulai main"}
        onActivate={() => api.setUI((u) => ({ ...u, hockey: !u.hockey }))}
        box={{ size: [2.05, 0.2, 1.25], pos: [0, 0.82, 0] }}
      >
        {[-0.85, 0.85].flatMap((x) => [-0.45, 0.45].map((z) => <Box key={`${x}${z}`} position={[x, 0.36, z]} size={[0.08, 0.72, 0.08]} mat={M.dark} cast={false} />))}
        <Box position={[0, 0.76, 0]} size={[2.0, 0.1, 1.2]} mat={M.dark} />
        <Box position={[0, 0.815, 0]} size={[1.84, 0.02, 1.04]} color="#bfe0ec" rough={0.25} cast={false} />
        {[-0.55, 0.55].map((z) => <Box key={z} position={[0, 0.85, z]} size={[1.96, 0.07, 0.06]} color="#f2eee6" cast={false} />)}
        {[-0.95, 0.95].map((x) => <Box key={x} position={[x, 0.85, 0]} size={[0.06, 0.07, 1.04]} color="#f2eee6" cast={false} />)}
        <Box position={[0, 0.827, 0]} size={[0.012, 0.004, 1.0]} color="#d94a4a" cast={false} />
        <group ref={puck}><Cyl position={[0, 0, 0]} r={0.05} h={0.015} color="#2f373d" seg={14} /></group>
        <group ref={s1}><Cyl position={[0, 0, 0]} r={0.06} h={0.03} color="#d94a4a" seg={14} /></group>
        <group ref={s2}><Cyl position={[0, 0, 0]} r={0.06} h={0.03} color="#4a7fd9" seg={14} /></group>
      </Interactive>
    </group>
  );
}

function GamesRoom() {
  return (
    <group>
      <Arcade x={6.2} id="arc1" idx={0} color="#d9789a" />
      <Arcade x={7.4} id="arc2" idx={1} color="#8271b8" />
      <Arcade x={8.6} id="arc3" idx={2} color="#6a9fbe" />
      <Hockey />
      <Ball position={[11.4, 0.28, -5.5]} r={0.5} scale={[1, 0.6, 1]} color="#d9a24f" rough={0.95} />
      <Ball position={[10.5, 0.26, -5.35]} r={0.46} scale={[1, 0.6, 1]} color="#6fa37c" rough={0.95} />
      <Box position={[10.6, 2.1, -9.25]} size={[2.0, 0.5, 0.04]} color="#1f2a2e" cast={false} />
      <mesh position={[10.6, 2.1, -9.225]} material={labelMat("game_sign", "Game Zone", "", "#1f2a2e", "#f3efe4", "#78a9c6", 512, 100)}>
        <planeGeometry args={[1.9, 0.4]} />
      </mesh>
      <Plant position={[4.7, 0, -9.0]} scale={0.9} kind={1} />
    </group>
  );
}

/* ───────────── Pantry ───────────── */
function Steam({ on }: { on: boolean }) {
  const refs = useRef<(Group | null)[]>([]);
  useFrame((s) => {
    const t = s.clock.elapsedTime;
    refs.current.forEach((g, i) => {
      if (!g) return;
      g.visible = on;
      const p = (t * 0.35 + i / 3) % 1;
      g.position.y = 0.05 + p * 0.45;
      g.scale.setScalar(0.5 + p * 1.2 * (1 - p) * 1.6);
    });
  });
  return (
    <>
      {[0, 1, 2].map((i) => (
        <group key={i} ref={(g) => { refs.current[i] = g; }}>
          <mesh>
            <sphereGeometry args={[0.04, 8, 8]} />
            <meshBasicMaterial color="#ffffff" transparent opacity={0.35} depthWrite={false} />
          </mesh>
        </group>
      ))}
    </>
  );
}

function Pantry() {
  const api = useWorld();
  const { ui } = api;
  const door = useRef<Group>(null);
  useFrame((_, dt) => {
    if (!door.current) return;
    const target = ui.fridge ? -1.7 : 0;
    door.current.rotation.y += (target - door.current.rotation.y) * (1 - Math.exp(-Math.min(dt, 0.1) * 6));
  });
  return (
    <group>
      {/* konter */}
      <Box position={[7.9, 0.44, 0.68]} size={[5.0, 0.88, 0.62]} color="#e4dccb" />
      <Box position={[7.9, 0.905, 0.68]} size={[5.1, 0.05, 0.66]} color="#f1ece1" rough={0.25} />
      {Array.from({ length: 8 }, (_, i) => <Box key={i} position={[5.65 + i * 0.62, 0.42, 1.0]} size={[0.01, 0.7, 0.01]} mat={M.metal} cast={false} />)}
      <Box position={[9.2, 0.93, 0.68]} size={[0.55, 0.02, 0.4]} color="#9aa7ab" metal={0.6} rough={0.3} cast={false} />
      <Cyl position={[9.2, 1.08, 0.5]} r={0.015} h={0.28} mat={M.metal} seg={6} />
      <Box position={[9.2, 1.21, 0.58]} size={[0.03, 0.03, 0.2]} mat={M.metal} cast={false} />
      <Box position={[6.2, 1.07, 0.7]} size={[0.5, 0.3, 0.38]} mat={M.dark} />
      <Box position={[6.17, 1.07, 0.9]} size={[0.34, 0.2, 0.01]} color="#6e7f86" rough={0.2} cast={false} />
      <Plant position={[10.0, 0.93, 0.6]} scale={0.3} />
      {/* mesin kopi */}
      <group position={[7.5, 0.93, 0.62]}>
        <Interactive
          id="coffee" label="Mesin kopi · check-in harian" hint={ui.coffee ? "menyala — klik untuk matikan" : "klik: seduh kopi & check-in harian"}
          onActivate={() => { api.setUI((u) => ({ ...u, coffee: !u.coffee })); if (!ui.coffee) api.openPanel("akun"); }}
          box={{ size: [0.4, 0.5, 0.36], pos: [0, 0.25, 0] }}
        >
          <Box position={[0, 0.22, -0.02]} size={[0.34, 0.44, 0.28]} color="#2f373d" rough={0.4} metal={0.2} />
          <Box position={[0, 0.4, 0.1]} size={[0.3, 0.1, 0.1]} mat={M.metal} cast={false} />
          <Box position={[0, 0.06, 0.1]} size={[0.26, 0.02, 0.12]} mat={M.metal} cast={false} />
          <Cyl position={[0, 0.1, 0.1]} r={0.035} r2={0.03} h={0.07} color="#f2eee6" seg={10} />
          <Box position={[0.1, 0.3, 0.125]} size={[0.04, 0.03, 0.01]} mat={ui.coffee ? M.ledGreen : M.ledRed} cast={false} />
        </Interactive>
        <group position={[0, 0.12, 0.1]}><Steam on={ui.coffee} /></group>
      </group>
      {/* kulkas */}
      <group position={[11.2, 0, 0.72]}>
        <Interactive
          id="fridge" label="Kulkas" hint={ui.fridge ? "terbuka — klik untuk tutup" : "klik untuk buka"}
          onActivate={() => api.setUI((u) => ({ ...u, fridge: !u.fridge }))}
          box={{ size: [0.84, 1.9, 0.74], pos: [0, 0.95, 0] }}
        >
          <Box position={[0, 0.925, -0.3]} size={[0.8, 1.85, 0.05]} color="#dfe5e6" metal={0.3} rough={0.4} />
          <Box position={[-0.375, 0.925, 0]} size={[0.05, 1.85, 0.7]} color="#dfe5e6" metal={0.3} rough={0.4} />
          <Box position={[0.375, 0.925, 0]} size={[0.05, 1.85, 0.7]} color="#dfe5e6" metal={0.3} rough={0.4} />
          <Box position={[0, 1.825, 0]} size={[0.8, 0.05, 0.7]} color="#dfe5e6" metal={0.3} rough={0.4} />
          <Box position={[0, 0.025, 0]} size={[0.8, 0.05, 0.7]} color="#dfe5e6" metal={0.3} rough={0.4} />
          {[0.55, 0.95, 1.35].map((y) => <Box key={y} position={[0, y, -0.02]} size={[0.7, 0.02, 0.58]} color="#c8d6da" rough={0.2} cast={false} />)}
          <Box position={[-0.18, 0.67, -0.1]} size={[0.16, 0.2, 0.16]} color="#d9a24f" cast={false} />
          <Box position={[0.1, 1.07, -0.1]} size={[0.2, 0.2, 0.2]} color="#6fa37c" cast={false} />
          <Box position={[0.0, 1.47, 0.0]} size={[0.3, 0.2, 0.3]} color="#78a9c6" cast={false} />
          <Box position={[0, 1.78, -0.15]} size={[0.5, 0.02, 0.2]} mat={ui.fridge ? M.lampOn : M.lampOff} cast={false} />
          <group position={[-0.4, 0, 0.35]}>
            <group ref={door}>
              <Box position={[0.4, 0.925, 0.0]} size={[0.8, 1.85, 0.05]} color="#e9eeef" metal={0.3} rough={0.35} />
              <Box position={[0.7, 1.1, 0.05]} size={[0.025, 0.5, 0.03]} mat={M.metal} cast={false} />
            </group>
          </group>
        </Interactive>
      </group>
      {/* meja makan */}
      <group position={[8.4, 0, 3.6]}>
        <Box position={[0, 0.75, 0]} size={[2.6, 0.05, 1.2]} mat={M.woodLight} tile={1.2} />
        {[-1.15, 1.15].map((x) => <Box key={x} position={[x, 0.37, 0]} size={[0.06, 0.74, 1.0]} mat={M.trim} cast={false} />)}
        <Cyl position={[0, 0.82, 0]} r={0.07} r2={0.05} h={0.14} color="#9ccfe0" seg={12} />
        <Plant position={[0.5, 0.78, 0.1]} scale={0.25} />
      </group>
      {[7.6, 9.2].map((x) => (
        <group key={x}>
          <DiningChair position={[x, 0, 2.5]} yaw={0} />
          <DiningChair position={[x, 0, 4.7]} yaw={Math.PI} />
        </group>
      ))}
      <Cyl position={[5.5, 0.22, 1.05]} r={0.14} h={0.44} color="#8c979b" seg={14} cast />
      <Plant position={[11.6, 0, 5.1]} scale={1.1} kind={1} />
    </group>
  );
}

/* ───────────── Toilet ───────────── */
function Restroom() {
  return (
    <group>
      <Box position={[6.8, 0.41, 6.06]} size={[1.6, 0.82, 0.58]} color="#e8e2d3" />
      <Box position={[6.8, 0.84, 6.06]} size={[1.7, 0.04, 0.62]} color="#f4f1ea" rough={0.2} />
      {[6.45, 7.15].map((x) => <Cyl key={x} position={[x, 0.86, 6.1]} r={0.17} r2={0.13} h={0.05} color="#fbfaf6" seg={20} />)}
      {[6.45, 7.15].map((x) => <Cyl key={x} position={[x, 0.98, 5.92]} r={0.012} h={0.22} mat={M.metal} seg={6} />)}
      <Box position={[6.8, 1.55, 5.78]} size={[1.3, 0.9, 0.03]} color="#cfe3ea" metal={0.6} rough={0.08} cast={false} />
      <Box position={[6.8, 1.55, 5.765]} size={[1.36, 0.96, 0.02]} mat={M.dark} cast={false} />
      <Box position={[5.4, 1.35, 5.8]} size={[0.18, 0.32, 0.1]} color="#f2eee6" cast={false} />
      {/* bilik */}
      <Box position={[6.6, 0.95, 8.6]} size={[0.05, 1.9, 1.4]} color="#dfd9c9" />
      <Box position={[7.3, 0.95, 7.9]} size={[1.3, 1.7, 0.04]} mat={M.doorWood} tile={1.0} />
      <group position={[7.55, 0, 8.4]} rotation={[0, -H, 0]}>
        <Box position={[0, 0.36, -0.2]} size={[0.36, 0.72, 0.18]} color="#f7f7f1" rough={0.3} />
        <Cyl position={[0, 0.2, 0.15]} r={0.19} r2={0.15} h={0.4} color="#f7f7f1" seg={18} scale={[1, 1, 1.25]} />
        <Cyl position={[0, 0.43, 0.15]} r={0.2} h={0.04} color="#e9ecec" seg={18} scale={[1, 1, 1.25]} />
      </group>
      <Plant position={[4.7, 0, 9.0]} scale={0.8} />
    </group>
  );
}

/* ───────────── Server / gudang ───────────── */
function ServerRoom() {
  const api = useWorld();
  const conn = api.portfolio?.connectionStatus ?? "OFFLINE";
  const guard = api.portfolio?.guardStatus ?? "SAFE";
  const statusMat = conn === "LIVE" && guard === "SAFE" ? M.ledGreen : conn === "OFFLINE" ? M.ledRed : M.ledAmber;
  const leds = [];
  for (let rack = 0; rack < 2; rack++)
    for (let row = 0; row < 8; row++)
      leds.push({ pos: [9.0 + rack * 0.75 - 0.18, 0.35 + row * 0.2, 6.75] as V3, kind: (row % 5 === 0 ? "amber" : "green") as "amber" | "green", speed: 2 + ((row * 7 + rack * 3) % 5) });
  return (
    <group>
      <Interactive
        id="server_status" label="Rak server · status EA"
        hint={`EA ${conn}${guard !== "SAFE" ? ` · ${guard}` : ""} — klik untuk buka portfolio`}
        onActivate={() => api.openPanel("portfolio")} panel={false} box={{ size: [1.45, 2.1, 0.85], pos: [9.375, 1.05, 6.35] }}
      >
        {[0, 1].map((rack) => (
          <group key={rack} position={[9.0 + rack * 0.75, 0, 6.35]}>
            <Box position={[0, 0.98, 0]} size={[0.65, 1.96, 0.8]} mat={M.dark} />
            <Box position={[0, 0.98, 0.395]} size={[0.58, 1.84, 0.015]} color="#1b2226" metal={0.3} rough={0.3} cast={false} />
            {Array.from({ length: 8 }, (_, i) => <Box key={i} position={[0, 0.3 + i * 0.2, 0.41]} size={[0.54, 0.14, 0.01]} color="#3b464c" cast={false} />)}
          </group>
        ))}
        <Box position={[9.375, 2.0, 6.76]} size={[1.0, 0.05, 0.03]} mat={statusMat} cast={false} />
      </Interactive>
      <Blinkers leds={leds} />
      <group position={[11.5, 0, 6.5]}>
        {[0.4, 0.95, 1.5].map((y) => <Box key={y} position={[0, y, 0]} size={[1.0, 0.04, 0.5]} color="#c9c3b4" metal={0.4} cast={false} />)}
        {[-0.5, 0.5].map((x) => <Box key={x} position={[x, 0.8, 0]} size={[0.04, 1.6, 0.5]} color="#8d9aa0" metal={0.5} cast={false} />)}
        {[0.4, 0.95, 1.5].map((y, i) => <Box key={y} position={[-0.2 + (i % 2) * 0.1, y + 0.13, 0]} size={[0.36, 0.22, 0.34]} color={["#c8a477", "#d4b98f", "#b99468"][i]} cast={false} />)}
      </group>
      <mesh position={[10.2, 1.85, 5.78]} material={labelMat("server_sign", "Server & Gudang", "", "#1f2a2e", "#f3efe4", "#6fa37c", 512, 100)}>
        <planeGeometry args={[1.5, 0.3]} />
      </mesh>
    </group>
  );
}

/* ───────────── Rakitan utama ───────────── */
export function Office() {
  const api = useWorld();
  return (
    <group>
      <Floors />
      {WALLS.map((w) => <Wall key={w.id} w={w} />)}
      {DOORS.map((d) => <DoorLeaf key={d.id} d={d} />)}
      <TradingFloor />
      <MeetingRoom />
      <Lounge />
      <Reception />
      <MediaRoom />
      <GamesRoom />
      <Pantry />
      <Restroom />
      <ServerRoom />
      {RL.map((r) => <RoomLight key={r.room} r={r} />)}
    </group>
  );
}