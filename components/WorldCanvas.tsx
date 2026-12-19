"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { Vector3 } from "three";
import type { Group, Mesh } from "three";

export type AgentId = "market" | "research" | "strategy" | "risk" | "education" | "lounge";

const targets: Record<AgentId, [number, number, number]> = {
  market: [0, 0.7, -5.2], research: [0, 0.7, -2.8], strategy: [0, 0.7, -0.4],
  risk: [0, 0.7, 2], education: [0, 0.7, 4.4], lounge: [8.2, 0.7, 4.8],
};

function Controls({ focusAgent }: { focusAgent: AgentId | null }) {
  const { camera, gl } = useThree();
  const controls = useRef<OrbitControls | null>(null);
  const desired = useRef(new Vector3(0, 0.6, 0));
  useEffect(() => {
    const c = new OrbitControls(camera, gl.domElement);
    c.target.set(0, 0.6, 0);
    c.enableDamping = true;
    c.dampingFactor = 0.085;
    c.minDistance = 7;
    c.maxDistance = 42;
    c.minZoom = 0.45;
    c.maxZoom = 2.2;
    c.minPolarAngle = 0.12;
    c.maxPolarAngle = Math.PI - 0.12;
    c.enableRotate = true;
    c.rotateSpeed = 0.9;
    c.enableZoom = true;
    c.zoomSpeed = 1.15;
    c.enablePan = true;
    c.screenSpacePanning = true;
    c.panSpeed = 1.0;
    controls.current = c;
    return () => { c.dispose(); controls.current = null; };
  }, [camera, gl]);
  useEffect(() => {
    const p = focusAgent ? targets[focusAgent] : [0, 0.6, 0];
    desired.current.set(p[0], p[1], p[2]);
  }, [focusAgent]);
  useFrame(() => {
    const c = controls.current;
    if (!c) return;
    c.target.lerp(desired.current, 0.045);
    c.update();
  });
  return null;
}

function Box({ position, size, color, roughness = 0.82, metalness = 0 }: {
  position: [number, number, number]; size: [number, number, number]; color: string; roughness?: number; metalness?: number;
}) {
  return <mesh position={position} castShadow receiveShadow><boxGeometry args={size}/><meshStandardMaterial color={color} roughness={roughness} metalness={metalness}/></mesh>;
}

function Plant({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  return <group position={position} scale={scale}>
    <mesh position={[0, .18, 0]}><cylinderGeometry args={[.19, .25, .36, 12]}/><meshStandardMaterial color="#c77e55" roughness={.9}/></mesh>
    <mesh position={[0, .4, 0]}><cylinderGeometry args={[.14, .18, .08, 12]}/><meshStandardMaterial color="#a85f42"/></mesh>
    {[0,1,2,3,4].map((n) => <mesh key={n} position={[Math.cos(n*1.25)*.13,.72+(n%2)*.1,Math.sin(n*1.25)*.13]} rotation={[.25, n*1.25, -.35+ n*.12]}>
      <capsuleGeometry args={[.075,.42,4,7]}/><meshStandardMaterial color={n%2 ? "#4d9b72" : "#68ad7d"} roughness={.8}/>
    </mesh>)}
  </group>;
}

function Window({ position, width = 1.65 }: { position: [number,number,number]; width?: number }) {
  return <group position={position}>
    <Box position={[0,0,0]} size={[width,.06,.08]} color="#a66b42"/>
    <Box position={[0,1.05,0]} size={[width,.06,.08]} color="#a66b42"/>
    <Box position={[-width/2, .52, 0]} size={[.06,1.1,.08]} color="#a66b42"/>
    <Box position={[width/2, .52, 0]} size={[.06,1.1,.08]} color="#a66b42"/>
    <Box position={[0,.52,-.025]} size={[width-.1,1,.025]} color="#b8dce5" roughness={.3}/>
    <Box position={[0,.52,.035]} size={[.045,1,.04]} color="#a66b42"/>
    <Box position={[0,.52,.04]} size={[width-.1,.045,.04]} color="#a66b42"/>
  </group>;
}

function Desk({ position, agentId, onSelect, tint }: {
  position: [number,number,number]; agentId: AgentId; onSelect: (id: AgentId) => void; tint: string;
}) {
  return <group position={position} onClick={(e) => { e.stopPropagation(); onSelect(agentId); }}>
    <Box position={[0,.82,0]} size={[1.8,.13,1.05]} color={tint}/>
    {[-.72,.72].map(x => <Box key={x} position={[x,.4,0]} size={[.09,.78,.88]} color="#e9e4d8"/> )}
    <Box position={[0,1.36,-.27]} size={[.72,.52,.07]} color="#454d55" roughness={.4}/>
    <Box position={[0,1.36,-.225]} size={[.61,.39,.015]} color="#8bbbc3" roughness={.3}/>
    <Box position={[0,1.1,.28]} size={[.38,.025,.24]} color="#d4b77d"/>
    <group position={[0,.02,.78]}>
      <mesh position={[0,.35,0]}><cylinderGeometry args={[.22,.24,.58,12]}/><meshStandardMaterial color={tint}/></mesh>
      <mesh position={[0,.73,0]}><sphereGeometry args={[.19,16,12]}/><meshStandardMaterial color="#f0c9a4" roughness={.8}/></mesh>
      <mesh position={[-.065,.76,.16]}><sphereGeometry args={[.025,8,8]}/><meshBasicMaterial color="#27313a"/></mesh>
      <mesh position={[.065,.76,.16]}><sphereGeometry args={[.025,8,8]}/><meshBasicMaterial color="#27313a"/></mesh>
    </group>
    <mesh position={[0,1.55,-.2]}><sphereGeometry args={[.055,12,12]}/><meshBasicMaterial color="#e4a64b"/></mesh>
  </group>;
}

function WorkstationPair({ position, agentId, onSelect, tint }: {
  position: [number,number,number]; agentId: AgentId; onSelect: (id: AgentId) => void; tint: string;
}) {
  return <group position={position} onClick={(e)=>{e.stopPropagation();onSelect(agentId);}}>
    <Box position={[0,.78,0]} size={[4.15,.14,1.05]} color="#b98c61" roughness={.62}/>
    <Box position={[0,.38,0]} size={[.12,.72,.82]} color="#e7dfd2" />
    {[-1.18,1.18].map((x)=> <group key={x} position={[x,0,0]} rotation={[0, x < 0 ? -Math.PI/2 : Math.PI/2, 0]}>
      <Box position={[0,1.28,-.25]} size={[.72,.48,.08]} color="#35434a" roughness={.36} metalness={.18}/>
      <Box position={[0,1.28,-.202]} size={[.61,.35,.012]} color="#8bbbc3" roughness={.28} metalness={.12}/>
      <Box position={[0,1.02,-.24]} size={[.09,.12,.1]} color="#64777a" metalness={.3}/>
      <Box position={[0,.9,.2]} size={[.62,.035,.3]} color="#d7c39e"/>
      <group position={[0,0,.92]}>
        <Box position={[0,.52,0]} size={[.62,.1,.62]} color={tint}/>
        <Box position={[0,.28,-.22]} size={[.58,.5,.1]} color="#789b8d"/>
        <Box position={[0,.26,.12]} size={[.09,.48,.09]} color="#b28c64"/>
      </group>
    </group>)}
    <Box position={[0,.9,-.02]} size={[.16,.2,.16]} color="#d6aa68" metalness={.35}/>
  </group>;
}

function MeetingTable({ position }: { position: [number,number,number] }) {
  return <group position={position}>
    <mesh position={[0,.68,0]}><cylinderGeometry args={[1.15,1.15,.13,32]}/><meshStandardMaterial color="#f1e8d6"/></mesh>
    <mesh position={[0,.32,0]}><cylinderGeometry args={[.12,.18,.62,12]}/><meshStandardMaterial color="#b58a5b"/></mesh>
    {Array.from({length:6},(_,i)=><group key={i} rotation={[0,i*Math.PI/3,0]} position={[Math.cos(i*Math.PI/3)*1.45,.0,Math.sin(i*Math.PI/3)*1.45]}>
      <Box position={[0,.42,0]} size={[.55,.12,.55]} color="#83a98d"/>
      <Box position={[0,.22,0]} size={[.08,.42,.08]} color="#b18b62"/>
    </group>)}
  </group>;
}

function Arcade({ position, color }: { position: [number,number,number]; color: string }) {
  return <group position={position}>
    <Box position={[0,.8,0]} size={[.72,1.5,.65]} color={color}/>
    <Box position={[0,1.05,.34]} size={[.52,.5,.035]} color="#2c3851"/>
    <Box position={[0,.57,.35]} size={[.25,.08,.04]} color="#e5c57c"/>
    <Box position={[0,1.62,0]} size={[.78,.08,.72]} color="#f2cf86"/>
  </group>;
}

function LoungeSofa({ position }: { position: [number,number,number] }) {
  return <group position={position}>
    <Box position={[0,.28,0]} size={[1.8,.45,.72]} color="#79a99a"/>
    <Box position={[0,.62,-.27]} size={[1.8,.65,.18]} color="#5c9486"/>
    {[-.78,.78].map(x=><Box key={x} position={[x,.48,0]} size={[.22,.65,.75]} color="#5c9486"/>)}
    <Box position={[0,.53,.04]} size={[.55,.07,.46]} color="#e7d7b9"/>
  </group>;
}

function Room({ onSelect }: { onSelect: (id: AgentId) => void }) {
  const rows: { id: AgentId; z: number; tint: string }[] = [
    { id: "market", z: -6.1, tint: "#77a8a4" },
    { id: "research", z: -3.05, tint: "#e5b36f" },
    { id: "strategy", z: 0, tint: "#86b7c2" },
    { id: "risk", z: 3.05, tint: "#d99b6b" },
    { id: "education", z: 6.1, tint: "#8cae91" },
  ];
  return <group>
    {/* One continuous office floor with an open-front/open-right L-shaped shell */}
    <Box position={[0,-.24,0]} size={[25,.46,19]} color="#c9a77b"/>
    <Box position={[0,.015,0]} size={[24.65,.08,18.65]} color="#eee5d5" roughness={.96}/>
    <Box position={[0,2.35,-9.38]} size={[25,4.7,.24]} color="#e8e0d1"/>
    <Box position={[-12.38,2.35,0]} size={[.24,4.7,19]} color="#e7dfd0"/>
    {/* Glazed rear elevation */}
    {[-10,-6,-2,2,6,10].map(x=><Window key={x} position={[x,2.35,-9.22]} width={2.2}/>)}
    <Box position={[0,3.75,-9.2]} size={[3.1,.7,.12]} color="#815334"/>
    <Box position={[0,3.75,-9.12]} size={[2.75,.46,.035]} color="#f3c36e"/>
    <Plant position={[-11,.05,-8.2]}/><Plant position={[-11,.05,8.1]}/>
    {/* Five paired workbench rows: two complete computer seats per department */}
    {rows.map((r)=><group key={r.id}>
      <mesh position={[-5.2,.065,r.z]} onClick={(e)=>{e.stopPropagation();onSelect(r.id);}}>
        <boxGeometry args={[5.2,.035,2.65]}/><meshStandardMaterial color="#dce8df" roughness={1}/>
      </mesh>
      <WorkstationPair position={[-5.2,0,r.z]} agentId={r.id} onSelect={onSelect} tint={r.tint}/>
    </group>)}
    {/* Central collaboration hub */}
    <MeetingTable position={[1.1,0,-1.7]}/>
    <Box position={[1.1,.9,-1.7]} size={[.9,.08,.12]} color="#d9bd8d"/>
    {/* Entertainment room: arcade cabinets and soft seating */}
    <Box position={[7.8,.045,-6.3]} size={[7.8,.07,5.1]} color="#d9e8df"/>
    <Box position={[4.0,1.35,-6.3]} size={[.12,2.7,5.2]} color="#c4d5ca"/>
    <Box position={[7.8,1.35,-8.82]} size={[7.8,2.7,.12]} color="#c4d5ca"/>
    <Arcade position={[5.0,.08,-7.4]} color="#e78caa"/>
    <Arcade position={[6.0,.08,-7.4]} color="#8e79c6"/>
    <Arcade position={[7.0,.08,-7.4]} color="#78a9c6"/>
    <LoungeSofa position={[9.2,.08,-6.7]}/>
    <LoungeSofa position={[9.2,.08,-5.2]}/>
    {/* TV / relaxation room */}
    <Box position={[7.8,.05,-.2]} size={[7.8,.07,5.5]} color="#e5e9e5"/>
    <Box position={[4.0,1.3,-.2]} size={[.12,2.6,5.5]} color="#d2d9d2"/>
    <Box position={[7.8,1.3,2.52]} size={[7.8,2.6,.12]} color="#d2d9d2"/>
    <Box position={[10.9,1.55,-2.72]} size={[2.4,1.45,.14]} color="#35434a" roughness={.35}/>
    <Box position={[10.9,1.55,-2.63]} size={[2.15,1.2,.025]} color="#83b8c3" roughness={.25}/>
    <LoungeSofa position={[7.0,.08,-.1]}/>
    <LoungeSofa position={[9.2,.08,1.1]}/>
    <Box position={[8.4,.48,.5]} size={[.9,.12,.7]} color="#c8a477"/>
    {/* Dining room with communal table and chairs */}
    <Box position={[7.8,.05,5.8]} size={[7.8,.07,5.5]} color="#eee1c9"/>
    <Box position={[4.0,1.3,5.8]} size={[.12,2.6,5.5]} color="#d6c8b2"/>
    <Box position={[7.8,1.3,8.52]} size={[7.8,2.6,.12]} color="#d6c8b2"/>
    <Box position={[8.5,.85,5.8]} size={[3.2,.14,1.35]} color="#b98c61"/>
    {[-1.1,1.1].map(x=><group key={x} position={[8.5+x,0,5.8]}>
      <Box position={[0,.43,-1.05]} size={[.55,.12,.55]} color="#86a997"/>
      <Box position={[0,.23,-1.05]} size={[.07,.42,.07]} color="#b18b62"/>
      <Box position={[0,.43,1.05]} size={[.55,.12,.55]} color="#86a997"/>
      <Box position={[0,.23,1.05]} size={[.07,.42,.07]} color="#b18b62"/>
    </group>)}
    <Box position={[11.2,.55,5.8]} size={[.9,1.05,.8]} color="#e2d3bc"/>
    <Box position={[11.2,1.12,5.8]} size={[.95,.08,.85]} color="#9b7958"/>
    {/* Restroom cubicle, clearly separated from dining */}
    <Box position={[7.8,.05,9.0]} size={[7.8,.07,0.2]} color="#dce8e3"/>
    <Box position={[4.0,1.2,8.95]} size={[.12,2.4,.25]} color="#d5e0da"/>
    <Box position={[11.65,1.2,8.95]} size={[.12,2.4,.25]} color="#d5e0da"/>
    <Box position={[8.1,1.2,8.85]} size={[.12,2.4,.2]} color="#d5e0da"/>
    <Box position={[10.0,.48,8.55]} size={[.7,.9,.7]} color="#f7f7f1" roughness={.35}/>
    <Box position={[10.0,.95,8.55]} size={[.76,.12,.76]} color="#b8d2cc" roughness={.3}/>
    <Box position={[11.0,.55,8.55]} size={[.55,1.0,.55]} color="#f3f0e8" roughness={.4}/>
    <Plant position={[11.5,.05,-8.0]} scale={.8}/>
  </group>;
}

export default function WorldCanvas({ onSelect, focusAgent }: { onSelect: (id: AgentId) => void; focusAgent: AgentId | null }) {
  return <Canvas shadows dpr={[1,1.5]} camera={{position:[16,17,19],fov:34}} gl={{antialias:true,alpha:true}} onCreated={({gl})=>{gl.setClearColor("#e9f0ed",0);}}>
    <ambientLight intensity={1.35}/>
    <hemisphereLight args={["#ffffff","#b7a58a",1.1]}/>
    <directionalLight position={[7,13,8]} intensity={2.2} castShadow shadow-mapSize-width={1024} shadow-mapSize-height={1024}/>
    <directionalLight position={[-8,8,-5]} intensity={.8} color="#fff0d9"/>
    <Room onSelect={onSelect}/>
    <Controls focusAgent={focusAgent}/>
  </Canvas>;
}
