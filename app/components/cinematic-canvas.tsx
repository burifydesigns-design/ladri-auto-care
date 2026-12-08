"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { 
  Environment, 
  ContactShadows, 
  useProgress,
  Html,
  Lightformer,
} from "@react-three/drei";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { 
  SceneArrival, 
  SceneExploded, 
  SceneGearboxDiagnosis, 
  SceneRepair, 
  SceneXRay, 
  SceneHighway 
} from "./cinematic-scenes";

gsap.registerPlugin(ScrollTrigger);

const SCENES = {
  ARRIVAL: 0,
  EXPLODED: 1,
  GEARBOX_DIAGNOSIS: 2,
  REPAIR: 3,
  XRAY: 4,
  HIGHWAY: 5,
} as const;

interface CinematicState {
  currentScene: number;
  sceneProgress: number;
  overallProgress: number;
}

const sceneConfigs = [
  { name: "ARRIVAL", start: 0, end: 1/6 },
  { name: "EXPLODED", start: 1/6, end: 2/6 },
  { name: "GEARBOX_DIAGNOSIS", start: 2/6, end: 3/6 },
  { name: "REPAIR", start: 3/6, end: 4/6 },
  { name: "XRAY", start: 4/6, end: 5/6 },
  { name: "HIGHWAY", start: 5/6, end: 1 },
];

function getSceneAtProgress(progress: number): { index: number; localProgress: number } {
  const clamped = Math.max(0, Math.min(1, progress));
  for (let i = 0; i < sceneConfigs.length; i++) {
    const { start, end } = sceneConfigs[i];
    if (clamped >= start && clamped <= end) {
      const localProgress = (clamped - start) / (end - start);
      return { index: i, localProgress: Math.max(0, Math.min(1, localProgress)) };
    }
  }
  return { index: sceneConfigs.length - 1, localProgress: 1 };
}

export function CinematicCanvas() {
  const [cinematicState, setCinematicState] = useState<CinematicState>({
    currentScene: 0,
    sceneProgress: 0,
    overallProgress: 0,
  });
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef(0);

  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container) return;

    const trigger = ScrollTrigger.create({
      trigger: container,
      start: "top top",
      end: "bottom bottom",
      scrub: 0.8,
      onUpdate: (self) => {
        const progress = self.progress;
        progressRef.current = progress;
        const { index, localProgress } = getSceneAtProgress(progress);
        setCinematicState({
          currentScene: index,
          sceneProgress: localProgress,
          overallProgress: progress,
        });
      },
    });

    return () => trigger.kill();
  }, []);

  return (
    <div ref={scrollContainerRef} className="cinematic-container" style={{ height: "600vh", position: "relative" }}>
      <CinematicSceneWrapper state={cinematicState} />
      <ScrollProgressIndicator progress={cinematicState.overallProgress} />
    </div>
  );
}

function ScrollProgressIndicator({ progress }: { progress: number }) {
  return (
    <div className="cinematic-progress" aria-hidden="true">
      <span style={{ transform: `scaleX(${progress})` }} />
    </div>
  );
}

function CinematicSceneWrapper({ state }: { state: CinematicState }) {
  const compact = typeof window !== "undefined" && window.matchMedia("(max-width: 700px)").matches;
  
  return (
    <div className="cinematic-canvas-wrapper">
      <Canvas
        shadows={!compact}
        dpr={compact ? 1 : [1, 1.75]}
        camera={{ fov: 35, near: 0.1, far: 200 }}
        gl={{ preserveDrawingBuffer: true, antialias: true }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.0;
        }}
      >
        <Suspense fallback={null}>
          <ambientLight intensity={0.3} />
          <CinematicLighting scene={state.currentScene} progress={state.sceneProgress} />
          <CinematicEnvironment scene={state.currentScene} />
          
          <SceneArrival 
            progress={state.currentScene === SCENES.ARRIVAL ? state.sceneProgress : state.currentScene > SCENES.ARRIVAL ? 1 : 0}
            active={state.currentScene === SCENES.ARRIVAL}
          />
          <SceneExploded 
            progress={state.currentScene === SCENES.EXPLODED ? state.sceneProgress : state.currentScene > SCENES.EXPLODED ? 1 : 0}
            active={state.currentScene === SCENES.EXPLODED}
          />
          <SceneGearboxDiagnosis 
            progress={state.currentScene === SCENES.GEARBOX_DIAGNOSIS ? state.sceneProgress : state.currentScene > SCENES.GEARBOX_DIAGNOSIS ? 1 : 0}
            active={state.currentScene === SCENES.GEARBOX_DIAGNOSIS}
          />
          <SceneRepair 
            progress={state.currentScene === SCENES.REPAIR ? state.sceneProgress : state.currentScene > SCENES.REPAIR ? 1 : 0}
            active={state.currentScene === SCENES.REPAIR}
          />
          <SceneXRay 
            progress={state.currentScene === SCENES.XRAY ? state.sceneProgress : state.currentScene > SCENES.XRAY ? 1 : 0}
            active={state.currentScene === SCENES.XRAY}
          />
          <SceneHighway 
            progress={state.currentScene === SCENES.HIGHWAY ? state.sceneProgress : state.currentScene > SCENES.HIGHWAY ? 1 : 0}
            active={state.currentScene === SCENES.HIGHWAY}
          />

          <ContactShadows 
            position={[0, 0, 0]} 
            opacity={0.5} 
            scale={20} 
            blur={3} 
            far={10} 
          />
        </Suspense>
        <CinematicCameraRig 
          scene={state.currentScene} 
          progress={state.sceneProgress} 
        />
      </Canvas>
      <LoadingOverlay />
    </div>
  );
}

function LoadingOverlay() {
  const { active, progress } = useProgress();
  if (!active) return null;
  return (
    <Html className="loading-overlay" style={{ 
      position: "fixed", 
      inset: 0, 
      zIndex: 100, 
      display: "flex", 
      alignItems: "center", 
      justifyContent: "center",
      background: "#080A0B",
      color: "#F4F3EF",
      fontFamily: "'DM Mono', monospace",
      fontSize: "12px",
      letterSpacing: "0.15em"
    }}>
      <div style={{ textAlign: "center" }}>
        <div style={{ marginBottom: "24px", fontSize: "14px", fontWeight: 600, letterSpacing: "0.2em" }}>
          LADRI AUTO CARE
        </div>
        <div style={{ marginBottom: "16px" }}>PREPARING THE EXPERIENCE...</div>
        <div style={{ 
          width: "200px", 
          height: "2px", 
          background: "rgba(255,255,255,0.1)", 
          margin: "0 auto",
          overflow: "hidden"
        }}>
          <div style={{ 
            width: `${progress}%`, 
            height: "100%", 
            background: "#E8901C",
            transition: "width 0.3s ease"
          }} />
        </div>
        <div style={{ marginTop: "16px", color: "#8D989F", fontSize: "11px" }}>
          {Math.round(progress)}%
        </div>
      </div>
    </Html>
  );
}

function CinematicLighting({ scene, progress }: { scene: number; progress: number }) {
  const arrivalLight = useMemo(() => {
    if (scene !== SCENES.ARRIVAL && scene !== SCENES.EXPLODED) return null;
    
    const intensity = scene === SCENES.ARRIVAL ? 2.5 : 1.5;
    const angle = progress * Math.PI * 0.5;
    
    return (
      <>
        <directionalLight 
          position={[Math.sin(angle) * 15, 12, Math.cos(angle) * 15]} 
          intensity={intensity} 
          castShadow 
          shadow-mapSize-width={2048}
          shadow-mapSize-height={2048}
          shadow-camera-near={1}
          shadow-camera-far={40}
          shadow-camera-left={-15}
          shadow-camera-right={15}
          shadow-camera-top={15}
          shadow-camera-bottom={-15}
          shadow-bias={-0.0005}
        />
        <ambientLight intensity={0.4} color="#ffebe0" />
      </>
    );
  }, [scene, progress]);

  const garageLight = useMemo(() => {
    if (scene < SCENES.EXPLODED || scene > SCENES.REPAIR) return null;
    
    return (
      <>
        <directionalLight 
          position={[-8, 15, 5]} 
          intensity={2.0} 
          castShadow 
          color="#fff5eb"
          shadow-mapSize-width={2048}
          shadow-mapSize-height={2048}
          shadow-camera-near={1}
          shadow-camera-far={50}
          shadow-camera-left={-20}
          shadow-camera-right={20}
          shadow-camera-top={20}
          shadow-camera-bottom={-20}
        />
        <directionalLight 
          position={[8, 10, -8]} 
          intensity={1.2} 
          color="#ffd4b8"
        />
        <ambientLight intensity={0.35} color="#ffe8dc" />
      </>
    );
  }, [scene]);

  const diagnosisLight = useMemo(() => {
    if (scene !== SCENES.GEARBOX_DIAGNOSIS && scene !== SCENES.REPAIR) return null;
    
    return (
      <>
        <directionalLight 
          position={[0, 8, 5]} 
          intensity={3.0} 
          castShadow 
          color="#ffffff"
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
          shadow-camera-near={0.5}
          shadow-camera-far={15}
          shadow-camera-left={-6}
          shadow-camera-right={6}
          shadow-camera-top={6}
          shadow-camera-bottom={-6}
        />
        <directionalLight 
          position={[-4, 4, -4]} 
          intensity={1.5} 
          color="#ff6b6b"
        />
        <directionalLight 
          position={[4, 4, -4]} 
          intensity={1.0} 
          color="#4da6ff"
        />
        <ambientLight intensity={0.25} color="#fff8f0" />
      </>
    );
  }, [scene]);

  const xrayLight = useMemo(() => {
    if (scene !== SCENES.XRAY) return null;
    
    return (
      <>
        <directionalLight 
          position={[5, 10, 5]} 
          intensity={2.0} 
          color="#e8f4ff"
        />
        <directionalLight 
          position={[-5, 8, -5]} 
          intensity={1.2} 
          color="#ffe8d0"
        />
        <ambientLight intensity={0.6} color="#e8f0ff" />
      </>
    );
  }, [scene]);

  const highwayLight = useMemo(() => {
    if (scene !== SCENES.HIGHWAY) return null;
    
    const sunAngle = progress * Math.PI * 0.3;
    
    return (
      <>
        <directionalLight 
          position={[Math.sin(sunAngle) * 50, 40, Math.cos(sunAngle) * 30]} 
          intensity={3.0} 
          castShadow 
          color="#fff8e8"
          shadow-mapSize-width={2048}
          shadow-mapSize-height={2048}
          shadow-camera-near={10}
          shadow-camera-far={100}
          shadow-camera-left={-40}
          shadow-camera-right={40}
          shadow-camera-top={40}
          shadow-camera-bottom={-10}
        />
        <directionalLight 
          position={[-20, 15, 10]} 
          intensity={0.8} 
          color="#e8e0d8"
        />
        <ambientLight intensity={0.5} color="#f0ebe0" />
      </>
    );
  }, [scene, progress]);

  return (
    <>
      {arrivalLight}
      {garageLight}
      {diagnosisLight}
      {xrayLight}
      {highwayLight}
    </>
  );
}

function CinematicEnvironment({ scene }: { scene: number }) {
  if (scene === SCENES.ARRIVAL || scene === SCENES.EXPLODED) {
    return (
      <Environment resolution={256} background={false}>
        <Lightformer position={[0, 8, 0]} rotation-x={-Math.PI / 2} scale={[15, 6, 1]} intensity={2.0} color="#fff5eb" />
        <Lightformer position={[-10, 4, 3]} rotation-y={Math.PI / 2} scale={[10, 3, 1]} intensity={1.2} color="#ffd8b8" />
        <Lightformer position={[10, 4, -3]} rotation-y={-Math.PI / 2} scale={[10, 3, 1]} intensity={0.8} color="#ffb888" />
      </Environment>
    );
  }

  if (scene >= SCENES.EXPLODED && scene <= SCENES.REPAIR) {
    return (
      <Environment resolution={256} background={false}>
        <Lightformer position={[0, 6, 0]} rotation-x={-Math.PI / 2} scale={[12, 4, 1]} intensity={2.5} color="#ffffff" />
        <Lightformer position={[-8, 3, 2]} rotation-y={Math.PI / 2} scale={[8, 2, 1]} intensity={1.5} color="#ff6b6b" />
        <Lightformer position={[8, 3, -2]} rotation-y={-Math.PI / 2} scale={[8, 2, 1]} intensity={1.0} color="#4da6ff" />
      </Environment>
    );
  }

  if (scene === SCENES.XRAY) {
    return (
      <Environment resolution={256} background={false}>
        <Lightformer position={[0, 8, 0]} rotation-x={-Math.PI / 2} scale={[15, 5, 1]} intensity={1.8} color="#e8f4ff" />
        <Lightformer position={[-10, 4, 0]} rotation-y={Math.PI / 2} scale={[10, 3, 1]} intensity={1.0} color="#b8d8ff" />
        <Lightformer position={[10, 4, 0]} rotation-y={-Math.PI / 2} scale={[10, 3, 1]} intensity={0.8} color="#ffd8b8" />
      </Environment>
    );
  }

  if (scene === SCENES.HIGHWAY) {
    return (
      <Environment resolution={256} background={false}>
        <Lightformer position={[0, 20, 0]} rotation-x={-Math.PI / 2} scale={[40, 15, 1]} intensity={1.5} color="#fff8e8" />
        <Lightformer position={[-30, 10, 10]} rotation-y={Math.PI / 2} scale={[20, 5, 1]} intensity={0.8} color="#e8e0d8" />
        <Lightformer position={[30, 10, -10]} rotation-y={-Math.PI / 2} scale={[20, 5, 1]} intensity={0.6} color="#d8d0c8" />
      </Environment>
    );
  }

  return <Environment resolution={256} background={false} />;
}

function CinematicCameraRig({ 
  scene, 
  progress 
}: { 
  scene: number; 
  progress: number; 
}) {
  const { camera } = useThree();
  const perspCamera = camera as THREE.PerspectiveCamera;
  
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    
    switch (scene) {
      case SCENES.ARRIVAL: {
        const p = progress;
        const distance = THREE.MathUtils.lerp(35, 12, p);
        const height = THREE.MathUtils.lerp(8, 4, p);
        const angle = THREE.MathUtils.lerp(-Math.PI * 0.3, -Math.PI * 0.15, p);
        
        perspCamera.position.set(
          Math.sin(angle) * distance,
          height,
          Math.cos(angle) * distance
        );
        perspCamera.lookAt(0, 1.5, 0);
        perspCamera.fov = THREE.MathUtils.lerp(45, 35, p);
        perspCamera.updateProjectionMatrix();
        break;
      }
      
      case SCENES.EXPLODED: {
        const p = progress;
        const distance = THREE.MathUtils.lerp(12, 10, p);
        const height = THREE.MathUtils.lerp(4, 3.5, p);
        const angle = -Math.PI * 0.15 + t * 0.08;
        
        perspCamera.position.set(
          Math.sin(angle) * distance,
          height + Math.sin(t * 0.5) * 0.3,
          Math.cos(angle) * distance
        );
        perspCamera.lookAt(0, 1.5, 0);
        perspCamera.fov = 35;
        perspCamera.updateProjectionMatrix();
        break;
      }
      
      case SCENES.GEARBOX_DIAGNOSIS: {
        const p = progress;
        const distance = THREE.MathUtils.lerp(10, 4, p);
        const height = THREE.MathUtils.lerp(3.5, 1.5, p);
        const angle = -Math.PI * 0.1 + t * 0.12;
        
        perspCamera.position.set(
          Math.sin(angle) * distance,
          height,
          Math.cos(angle) * distance
        );
        perspCamera.lookAt(0, 0.5, 0);
        perspCamera.fov = THREE.MathUtils.lerp(35, 25, p);
        perspCamera.updateProjectionMatrix();
        break;
      }
      
      case SCENES.REPAIR: {
        const distance = 4;
        const height = 1.5;
        const angle = -Math.PI * 0.1 + t * 0.1;
        
        perspCamera.position.set(
          Math.sin(angle) * distance,
          height + Math.sin(t * 0.7) * 0.2,
          Math.cos(angle) * distance
        );
        perspCamera.lookAt(0, 0.5, 0);
        perspCamera.fov = 25;
        perspCamera.updateProjectionMatrix();
        break;
      }
      
      case SCENES.XRAY: {
        const p = progress;
        const distance = THREE.MathUtils.lerp(4, 14, p);
        const height = THREE.MathUtils.lerp(1.5, 5, p);
        const angle = -Math.PI * 0.1 + t * 0.06;
        
        perspCamera.position.set(
          Math.sin(angle) * distance,
          height + Math.sin(t * 0.4) * 0.5,
          Math.cos(angle) * distance
        );
        perspCamera.lookAt(0, 1.5, 0);
        perspCamera.fov = THREE.MathUtils.lerp(25, 35, p);
        perspCamera.updateProjectionMatrix();
        break;
      }
      
      case SCENES.HIGHWAY: {
        const p = progress;
        const speed = 80 * p;
        const distance = THREE.MathUtils.lerp(14, 20, Math.sin(p * Math.PI));
        const height = THREE.MathUtils.lerp(5, 3, p);
        const angle = t * 0.05;
        
        perspCamera.position.set(
          Math.sin(angle) * distance,
          height,
          Math.cos(angle) * distance - speed
        );
        perspCamera.lookAt(
          Math.sin(angle) * 5,
          1.5,
          -speed
        );
        perspCamera.fov = THREE.MathUtils.lerp(35, 45, p);
        perspCamera.updateProjectionMatrix();
        break;
      }
    }
  });
  
  return null;
}