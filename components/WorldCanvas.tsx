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
    {[-1.18,1.18].map((x)=> <group key={x} position={[x,0,0]}>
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
  const workstations: { id: AgentId; z: number; tint: string }[] = [
    {id:"market",z:-5.2,tint:"#77a8a4"},
    {id:"research",z:-2.8,tint:"#e5b36f"},
    {id:"strategy",z:-.4,tint:"#86b7c2"},
    {id:"risk",z:2,tint:"#d99b6b"},
    {id:"education",z:4.4,tint:"#8cae91"},
  ];
  return <group>
    {/* Expanded office floor; only rear and left perimeter walls remain (L-shaped). */}
    <Box position={[0,-.22,0]} size={[25,.42,18]} color="#c99c69" roughness={.92}/>
    <Box position={[0,.01,0]} size={[24.65,.08,17.65]} color="#e8d2ae" roughness={.88}/>
    {Array.from({length:22},(_,i)=><Box key={i} position={[0,.055,-8.2+i*.78]} size={[24.35,.012,.018]} color={i%2 ? "#d7bd98" : "#d1b48a"} roughness={1}/>)}
    <Box position={[0,2.2,-8.85]} size={[25,4.4,.22]} color="#e8e0d1" roughness={.94}/>
    <Box position={[-12.35,2.2,0]} size={[.22,4.4,17.8]} color="#e7dfd0" roughness={.94}/>
    {[-10,-6,-2,2,6,10].map(x=><Window key={x} position={[x,2.35,-8.69]} width={1.75}/>)}
    <Box position={[0,3.5,-8.68]} size={[3.2,.75,.12]} color="#815334"/>
    <Box position={[0,3.5,-8.59]} size={[2.8,.5,.035]} color="#f3c36e"/>
    <Plant position={[-11.2,.05,-7.5]}/><Plant position={[11.2,.05,-7.4]}/>
    <Plant position={[-11.1,.05,7.2]}/><Plant position={[11.1,.05,7.2]}/>

    {/* Five paired computer rows: two seats/screens facing one another per row. */}
    {workstations.map((w)=><group key={w.id}>
      <mesh position={[0,.045,w.z]} onClick={(e)=>{e.stopPropagation();onSelect(w.id);}}>
        <boxGeometry args={[5.3,.04,1.9]}/><meshStandardMaterial color="#d7e4dc" roughness={1}/>
      </mesh>
      <WorkstationPair position={[0,0,w.z]} agentId={w.id} onSelect={onSelect} tint={w.tint}/>
    </group>)}

    {/* Meeting / briefing area */}
    <MeetingTable position={[-8.1,0,1.3]}/>
    <Box position={[-8.1,.28,1.3]} size={[1.2,.08,.72]} color="#d5ad78" roughness={.6}/>
    <Plant position={[-10.8,.05,3.3]}/>

    {/* Entertainment room with arcade machines */}
    <Box position={[-9.2,.07,5.7]} size={[5.2,.06,4.1]} color="#d9e8df"/>
    <Box position={[-6.55,1.25,5.7]} size={[.12,2.5,4.2]} color="#c9d7ce"/>
    <Arcade position={[-10.7,.08,4.5]} color="#e78caa"/>
    <Arcade position={[-9.8,.08,4.5]} color="#8e79c6"/>
    <Arcade position={[-8.9,.08,4.5]} color="#6da7d0"/>

    {/* Toilet / washroom enclosure */}
    <Box position={[10.3,1.25,-6.1]} size={[3.8,2.5,.14]} color="#d8e2dd"/>
    <Box position={[8.45,1.25,-4.25]} size={[.14,2.5,3.7]} color="#d8e2dd"/>
    <Box position={[12.15,1.25,-4.25]} size={[.14,2.5,3.7]} color="#d8e2dd"/>
    <Box position={[10.3,.1,-6.75]} size={[3.65,.08,1.1]} color="#c9d8d5"/>
    <Box position={[9.2,.42,-5.1]} size={[.55,.65,.7]} color="#f4f4ee" roughness={.3}/>
    <Box position={[11.25,.42,-5.1]} size={[.62,.08,.48]} color="#e9f2f0" roughness={.25}/>
    <Box position={[11.25,.78,-5.1]} size={[.62,.08,.48]} color="#f8faf8" roughness={.2}/>
    <Box position={[10.3,1.5,-8.05]} size={[1.1,.65,.06]} color="#a9d3d8" roughness={.25}/>

    {/* Dining room */}
    <Box position={[0,.07,7.1]} size={[6.2,.06,3.2]} color="#d9e8df"/>
    <Box position={[0,.75,7.1]} size={[2.8,.14,1.15]} color="#b98c61" roughness={.65}/>
    {[-1.8,1.8].map(x=><group key={x} position={[x,0,7.1]}>
      <Box position={[0,.42,0]} size={[.65,.12,.68]} color="#83a98d"/>
      <Box position={[0,.22,0]} size={[.1,.42,.1]} color="#b18b62"/>
    </group>)}
    <Box position={[-1.9,.95,7.1]} size={[.32,.12,.32]} color="#d5a36e"/>
    <Box position={[1.9,.95,7.1]} size={[.32,.12,.32]} color="#d5a36e"/>

    {/* TV / relaxation room */}
    <Box position={[7.9,.07,6.6]} size={[7,.06,4.2]} color="#d9e8df"/>
    <LoungeSofa position={[7.7,.05,5.6]}/>
    <LoungeSofa position={[7.7,.05,7.5]}/>
    <Box position={[10.8,1.5,6.55]} size={[.12,2.8,3.6]} color="#d8e2dd"/>
    <Box position={[10.68,1.8,6.55]} size={[.04,1.35,2.35]} color="#35424a" roughness={.3}/>
    <Box position={[10.64,1.8,6.55]} size={[.025,1.17,2.12]} color="#7ba9b4" roughness={.25}/>
    <Box position={[7.7,.42,6.55]} size={[1.1,.12,.8]} color="#d5ad78"/>

    {/* Lounge employee zone */}
    <LoungeSofa position={[3.9,.05,6.5]}/>
    <Box position={[3.9,.45,7.25]} size={[.85,.12,.65]} color="#d5ad78"/>
  </group>;
}use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { Vector3 } from "three";
import type { Group, Mesh } from "three";

export type AgentId = "market" | "research" | "strategy" | "risk" | "education" | "lounge";

const targets: Record<AgentId, [number, number, number]> = {
  market: [-7.4, 0.7, -4.8], research: [-3.7, 0.7, -4.8], strategy: [0, 0.7, -4.8],
  risk: [3.7, 0.7, -4.8], education: [7.4, 0.7, -4.8], lounge: [8.2, 0.7, 4.8],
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
    {[-1.18,1.18].map((x)=> <group key={x} position={[x,0,0]}>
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
  const zones: { id: AgentId; pos: [number,number,number]; tint: string }[] = [
    {id:"market",pos:[-5.2,0,-3.5],tint:"#77a8a4"},
    {id:"research",pos:[0,0,-4.4],tint:"#e5b36f"},
    {id:"strategy",pos:[5.1,0,-3.3],tint:"#86b7c2"},
    {id:"risk",pos:[-4.9,0,2.5],tint:"#d99b6b"},
    {id:"education",pos:[0,0,2.8],tint:"#8cae91"},
    {id:"lounge",pos:[5,0,2.4],tint:"#a99ac6"},
  ];
  return <group>
    <Box position={[0,-.22,0]} size={[19,.42,14]} color="#d9b47e"/>
    <Box position={[0,.01,0]} size={[18.65,.08,13.65]} color="#ecd5ad"/>
    <Box position={[0,2.2,-6.85]} size={[19,4.4,.22]} color="#e8e0d1"/>
    <Box position={[-9.35,2.2,0]} size={[.22,4.4,13.8]} color="#e7dfd0"/>
    <Box position={[9.35,2.2,0]} size={[.22,4.4,13.8]} color="#d9e7df"/>
    {[-7,-3.5,0,3.5,7].map(x=><Window key={x} position={[x,2.35,-6.69]} width={1.55}/>)}
    <Box position={[0,3.5,-6.68]} size={[2.6,.75,.12]} color="#815334"/>
    <Box position={[0,3.5,-6.59]} size={[2.25,.5,.035]} color="#f3c36e"/>
    <Plant position={[-8.2,.05,-5.6]}/><Plant position={[8.3,.05,-5.5]}/><Plant position={[-8.1,.05,5.5]}/><Plant position={[8.25,.05,5.4]}/>
    {zones.map(z=><group key={z.id}>
      <mesh position={[z.pos[0],.035,z.pos[2]]} onClick={(e)=>{e.stopPropagation();onSelect(z.id);}}>
        <boxGeometry args={[3.3,.035,2.7]}/><meshStandardMaterial color="#d7e4dc" roughness={1}/>
      </mesh>
      <Desk position={z.pos} agentId={z.id} onSelect={onSelect} tint={z.tint}/>
    </group>)}
    <MeetingTable position={[0,0,-.5]}/>
    <Arcade position={[-7.3,.05,-2.2]} color="#e78caa"/>
    <Arcade position={[-8.1,.05,-2.2]} color="#8e79c6"/>
    <LoungeSofa position={[6.8,.05,2.4]}/>
    <LoungeSofa position={[6.8,.05,4.1]}/>
    <Box position={[6.8,.45,3.25]} size={[.8,.12,.65]} color="#d5ad78"/>
    <Box position={[0,.28,5.8]} size={[2.2,.12,1.2]} color="#6da7d0"/>
    {[-.9,.9].map(x=><Box key={x} position={[x,.12,5.8]} size={[.07,.25,1]} color="#586f83"/>)}
    <Box position={[0,1.8,6.72]} size={[4,.12,.18]} color="#b18b62"/>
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
