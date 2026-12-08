"use client";

import { Component, Suspense, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { ContactShadows, Sparkles, useGLTF } from "@react-three/drei";
import * as THREE from "three";

type SceneProps = { progress: React.MutableRefObject<number> };

const subscribeReducedMotion = (callback: () => void) => {
  const media = window.matchMedia("(prefers-reduced-motion: reduce)");
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
};
const getReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const subscribeCompactScreen = (callback: () => void) => {
  const media = window.matchMedia("(max-width: 700px)");
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
};
const getCompactScreen = () => window.matchMedia("(max-width: 700px)").matches;
const getServerMediaSnapshot = () => false;

let webglSupportCache: boolean | null = null;

function detectWebGLSupport() {
  if (webglSupportCache !== null) return webglSupportCache;
  try {
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("webgl2") || canvas.getContext("webgl");
    if (!context) {
      webglSupportCache = false;
      return false;
    }
    context.getExtension("WEBGL_lose_context")?.loseContext();
    webglSupportCache = true;
    return true;
  } catch {
    webglSupportCache = false;
    return false;
  }
}

const subscribeWebGLSupport = () => () => {};
const getWebGLServerSnapshot = () => false;


type AssetBoundaryProps = {
  children: React.ReactNode;
  fallback: React.ReactNode;
  onError: () => void;
};

class AssetErrorBoundary extends Component<AssetBoundaryProps, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    this.props.onError();
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

function GLBVehicleModel({
  progress,
  onReady,
  assetUrl,
}: {
  progress: React.MutableRefObject<number>;
  onReady: () => void;
  assetUrl: string;
}) {
  const { scene } = useGLTF(assetUrl);
  const model = useMemo(() => scene.clone(true), [scene]);
  const root = useRef<THREE.Group>(null);
  const partOrigins = useMemo(() => {
    const origins = new Map<string, THREE.Vector3>();
    model.traverse((object) => {
      if (object.name) origins.set(object.name.toLowerCase(), object.position.clone());
    });
    return origins;
  }, [model]);

  useEffect(() => {
    onReady();
  }, [onReady]);

  useFrame(() => {
    const p = progress.current;
    const chapter = Math.min(5, Math.floor(p * 6));
    const reveal = chapter === 1 ? THREE.MathUtils.smoothstep(p * 6 - 1, 0.12, 0.7) : 0;
    model.traverse((object) => {
      const name = object.name.toLowerCase();
      const origin = partOrigins.get(name);
      if (!origin) return;
      const isPanel = /bonnet|hood|door|fender|tailgate|bumper/.test(name);
      if (!isPanel) return;
      const side = /left|_l\b|\bl_/.test(name) ? -1 : 1;
      object.position.z = origin.z + side * reveal * 0.52;
      if (/bonnet|hood/.test(name)) object.position.y = origin.y + reveal * 0.28;
      if (/door/.test(name)) object.rotation.y = side * reveal * 0.13;
    });
    if (root.current) {
      root.current.rotation.y = THREE.MathUtils.lerp(0.14, -0.08, THREE.MathUtils.clamp(p / 0.16, 0, 1));
    }
  });

  return <group ref={root} scale={1}><primitive object={model} /></group>;
}

function Metal({ color = "#8d969d", metalness = 0.82, roughness = 0.27 }: { color?: string; metalness?: number; roughness?: number }) {
  return <meshStandardMaterial color={color} metalness={metalness} roughness={roughness} />;
}

function Wheel({ x, z, progress }: { x: number; z: number; progress: React.MutableRefObject<number> }) {
  const wheel = useRef<THREE.Group>(null);
  useFrame(() => {
    if (wheel.current) wheel.current.rotation.z = Math.max(0, progress.current - 0.84) * 18;
  });
  return (
    <group ref={wheel} position={[x, -0.47, z]} rotation={[Math.PI / 2, 0, 0]}>
      <mesh castShadow>
        <cylinderGeometry args={[0.48, 0.48, 0.27, 40]} />
        <meshStandardMaterial color="#101214" roughness={0.82} />
      </mesh>
      <mesh position={[0, 0.145, 0]}>
        <cylinderGeometry args={[0.29, 0.29, 0.018, 32]} />
        <Metal color="#aeb5bb" />
      </mesh>
      <mesh position={[0, -0.145, 0]}>
        <cylinderGeometry args={[0.29, 0.29, 0.018, 32]} />
        <Metal color="#68727a" />
      </mesh>
      {Array.from({ length: 10 }, (_, i) => (
        <mesh key={i} position={[Math.cos((i * Math.PI) / 5) * 0.17, 0.158, Math.sin((i * Math.PI) / 5) * 0.17]} rotation={[0, 0, (i * Math.PI) / 5]}>
          <boxGeometry args={[0.055, 0.018, 0.3]} />
          <Metal color="#d0d5d8" />
        </mesh>
      ))}
      <mesh position={[0, 0.17, 0]}>
        <cylinderGeometry args={[0.09, 0.09, 0.025, 24]} />
        <Metal color="#343b40" />
      </mesh>
    </group>
  );
}

function Vehicle({ progress, xray = false }: { progress: React.MutableRefObject<number>; xray?: boolean }) {
  const body = useRef<THREE.Group>(null);
  const hull = useRef<THREE.Mesh>(null);
  const cabin = useRef<THREE.Mesh>(null);
  const panels = useRef<Array<THREE.Group | null>>([]);
  const alpha = xray ? 0.22 : 1;
  const [assetReady, setAssetReady] = useState(false);
  const [assetFailed, setAssetFailed] = useState(false);
  const markAssetReady = useCallback(() => setAssetReady(true), []);
  const markAssetFailed = useCallback(() => setAssetFailed(true), []);
  const vehicleAssetUrl = process.env.NEXT_PUBLIC_LADRI_SUV_MODEL;
  useFrame(() => {
    if (!body.current) return;
    const p = progress.current;
    const scene = Math.min(5, Math.floor(p * 6));
    const arrival = THREE.MathUtils.clamp(p / 0.16, 0, 1);
    const exit = THREE.MathUtils.clamp((p - 0.84) / 0.16, 0, 1);
    const exploded = scene === 1 ? THREE.MathUtils.clamp((p * 6 - 1) / 0.55, 0, 1) : scene === 2 ? 1 : 0;
    body.current.visible = scene === 0 || scene === 1 || scene === 4 || scene === 5;
    body.current.position.x = p < 0.84 ? THREE.MathUtils.lerp(-5.2, 0, arrival) : THREE.MathUtils.lerp(0, 3.5, exit);
    panels.current.forEach((panel, index) => {
      if (!panel) return;
      const side = index % 2 === 0 ? 1 : -1;
      panel.position.z = side * (0.91 + exploded * 0.62);
      panel.rotation.y = side * exploded * 0.16;
    });
    const shellMaterial = hull.current?.material as THREE.MeshPhysicalMaterial | undefined;
    if (shellMaterial) shellMaterial.opacity = scene === 4 ? 0.17 : 1;
    const cabinMaterial = cabin.current?.material as THREE.MeshPhysicalMaterial | undefined;
    if (cabinMaterial) cabinMaterial.opacity = scene === 4 ? 0.1 : 0.92;
    body.current.rotation.y = THREE.MathUtils.lerp(0.14, -0.08, arrival) + Math.sin(p * Math.PI * 2) * 0.015;
    body.current.scale.setScalar(1);
  });
  return (
    <group ref={body} position={[0, 0, 0]}>
      <group visible={!assetReady || assetFailed}>
        <mesh ref={hull} castShadow receiveShadow position={[0, -0.02, 0]}>
          <boxGeometry args={[4.15, 0.72, 1.78]} />
          <meshPhysicalMaterial color={xray ? "#80a9bd" : "#e97816"} metalness={0.72} roughness={0.22} clearcoat={0.9} clearcoatRoughness={0.16} transparent opacity={alpha} depthWrite={false} />
        </mesh>
        <mesh ref={cabin} castShadow position={[-0.1, 0.59, 0]}>
          <boxGeometry args={[2.25, 0.83, 1.54]} />
          <meshPhysicalMaterial color={xray ? "#8cb5c8" : "#101315"} metalness={0.62} roughness={0.2} transparent opacity={alpha * 0.92} depthWrite={false} />
        </mesh>
        <mesh position={[-0.1, 1.015, 0]}>
          <boxGeometry args={[2.18, 0.055, 1.58]} />
          <meshStandardMaterial color="#080a0b" metalness={0.32} roughness={0.24} />
        </mesh>
        <mesh position={[-0.08, 0.63, 0]}>
          <boxGeometry args={[2.08, 0.68, 1.58]} />
          <meshPhysicalMaterial color="#8fa5b1" metalness={0.35} roughness={0.12} transparent opacity={xray ? 0.12 : 0.48} />
        </mesh>
        <mesh position={[1.25, 0.35, 0]}>
          <boxGeometry args={[1.4, 0.18, 1.62]} />
          <meshPhysicalMaterial color="#e97816" metalness={0.72} roughness={0.22} clearcoat={0.8} />
        </mesh>
        <mesh position={[-1.55, 0.34, 0]}>
          <boxGeometry args={[1.1, 0.16, 1.62]} />
          <Metal color="#e97816" />
        </mesh>
        <mesh position={[2.11, -0.04, 0]}>
          <boxGeometry args={[0.035, 0.28, 0.82]} />
          <meshStandardMaterial color="#090d0f" metalness={0.5} roughness={0.38} />
        </mesh>
        <mesh position={[2.13, 0.12, 0.55]}>
          <boxGeometry args={[0.035, 0.13, 0.28]} />
          <meshStandardMaterial color="#e8e4d8" emissive="#e8e4d8" emissiveIntensity={1.6} />
        </mesh>
        <mesh position={[2.13, 0.12, -0.55]}>
          <boxGeometry args={[0.035, 0.13, 0.28]} />
          <meshStandardMaterial color="#e8e4d8" emissive="#e8e4d8" emissiveIntensity={1.6} />
        </mesh>
        {[-0.95, 0.95].flatMap((z, side) => [
          <group key={z} ref={(node) => { panels.current[side] = node; }} position={[0, 0.02, z]}>
            <mesh castShadow><boxGeometry args={[1.22, 0.5, 0.08]} /><meshPhysicalMaterial color="#e97816" metalness={0.72} roughness={0.22} clearcoat={0.7} /></mesh>
            <mesh position={[0, 0.15, 0.045]}><boxGeometry args={[0.8, 0.035, 0.015]} /><meshStandardMaterial color="#8d989f" metalness={0.7} /></mesh>
          </group>
        ])}
        <mesh position={[1.62, 0.03, 0]}>
          <boxGeometry args={[0.16, 0.3, 1.72]} />
          <meshStandardMaterial color="#b9c1c6" metalness={0.65} roughness={0.3} />
        </mesh>
        <mesh position={[-1.98, 0.08, 0]}>
          <boxGeometry args={[0.08, 0.24, 1.72]} />
          <meshStandardMaterial color="#111619" metalness={0.4} roughness={0.3} />
        </mesh>
        <mesh position={[2.09, 0.02, 0.55]}>
          <boxGeometry args={[0.045, 0.16, 0.28]} />
          <meshStandardMaterial color="#f4eee0" emissive="#f3dfb8" emissiveIntensity={2.4} />
        </mesh>
        <mesh position={[2.09, 0.02, -0.55]}>
          <boxGeometry args={[0.045, 0.16, 0.28]} />
          <meshStandardMaterial color="#f4eee0" emissive="#f3dfb8" emissiveIntensity={2.4} />
        </mesh>
        <mesh position={[-2.1, 0.08, 0.55]}>
          <boxGeometry args={[0.04, 0.14, 0.25]} />
          <meshStandardMaterial color="#d52b32" emissive="#d52b32" emissiveIntensity={1.1} />
        </mesh>
        <mesh position={[-2.1, 0.08, -0.55]}>
          <boxGeometry args={[0.04, 0.14, 0.25]} />
          <meshStandardMaterial color="#d52b32" emissive="#d52b32" emissiveIntensity={1.1} />
        </mesh>
        <mesh position={[0, -0.48, 0]}>
          <boxGeometry args={[3.35, 0.12, 1.2]} />
          <Metal color="#343b40" />
        </mesh>
        {[-1.35, 1.35].flatMap((x) => [-0.91, 0.91].map((z) => <Wheel key={x + ":" + z} x={x} z={z} progress={progress} />))}
      </group>
      {vehicleAssetUrl && (
        <group visible={assetReady && !assetFailed}>
          <AssetErrorBoundary fallback={null} onError={markAssetFailed}>
            <Suspense fallback={null}>
              <GLBVehicleModel progress={progress} onReady={markAssetReady} assetUrl={vehicleAssetUrl} />
            </Suspense>
          </AssetErrorBoundary>
        </group>
      )}
    </group>
  );
}

function ExplodedSystems({ progress }: SceneProps) {
  const root = useRef<THREE.Group>(null);
  const engine = useRef<THREE.Group>(null);
  const radiator = useRef<THREE.Group>(null);
  const frontAxle = useRef<THREE.Group>(null);
  const rearAxle = useRef<THREE.Group>(null);
  const exhaust = useRef<THREE.Group>(null);
  const suspension = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    const p = progress.current;
    const scene = Math.min(5, Math.floor(p * 6));
    const local = p * 6 - scene;
    const reveal = scene === 1 ? THREE.MathUtils.smoothstep(local, 0.12, 0.7) : 0;
    if (root.current) root.current.visible = scene === 1;
    const orbit = clock.elapsedTime * 0.16;
    const place = (ref: React.RefObject<THREE.Group | null>, x: number, y: number, z: number, phase: number) => {
      if (!ref.current) return;
      const angle = orbit + phase;
      ref.current.position.set(
        THREE.MathUtils.lerp(x * 0.22, x + Math.cos(angle) * 0.16, reveal),
        THREE.MathUtils.lerp(y * 0.22, y + Math.sin(angle * 1.2) * 0.12, reveal),
        THREE.MathUtils.lerp(z * 0.22, z + Math.sin(angle) * 0.16, reveal),
      );
      ref.current.rotation.y = Math.sin(angle) * 0.12;
    };
    place(engine, -0.25, 0.45, 0.15, 0.2);
    place(radiator, 2.55, 0.45, 0, 1.2);
    place(frontAxle, 0.9, -0.85, 1.25, 2.1);
    place(rearAxle, -1.65, -0.8, -1.1, 3.1);
    place(exhaust, -0.2, -0.7, -1.75, 4.1);
    place(suspension, 1.75, 0.15, 1.65, 5.1);
  });

  return (
    <group ref={root}>
      <group ref={engine}>
        <mesh castShadow><boxGeometry args={[0.9, 0.62, 0.72]} /><Metal color="#65727a" /></mesh>
        <mesh position={[0, 0.34, 0]}><boxGeometry args={[0.72, 0.12, 0.62]} /><Metal color="#aeb8be" /></mesh>
        {[ -0.25, 0, 0.25 ].map((x) => <mesh key={x} position={[x, -0.36, 0]}><cylinderGeometry args={[0.07, 0.07, 0.28, 16]} /><Metal color="#c4cbd0" /></mesh>)}
      </group>
      <group ref={radiator}>
        <mesh><boxGeometry args={[0.12, 0.9, 1.0]} /><meshStandardMaterial color="#303a40" metalness={0.8} roughness={0.4} /></mesh>
        {Array.from({length: 8}, (_, i) => <mesh key={i} position={[0.07, -0.38 + i * 0.11, 0]}><boxGeometry args={[0.035, 0.025, 0.9]} /><Metal color="#aeb5bb" /></mesh>)}
      </group>
      <group ref={frontAxle}>
        <mesh rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.07, 0.07, 2.1, 18]} /><Metal color="#9ba5ab" /></mesh>
        {[-0.72, 0.72].map((x) => <group key={x} position={[x, 0, 0]}><Gear radius={0.28} color="#77838a" /><mesh position={[0, -0.34, 0]}><cylinderGeometry args={[0.055, 0.055, 0.6, 12]} /><Metal color="#b9c1c6" /></mesh></group>)}
      </group>
      <group ref={rearAxle}>
        <mesh rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.07, 0.07, 2.1, 18]} /><Metal color="#9ba5ab" /></mesh>
        {[-0.72, 0.72].map((x) => <group key={x} position={[x, 0, 0]}><Gear radius={0.28} color="#77838a" /><mesh position={[0, -0.34, 0]}><cylinderGeometry args={[0.055, 0.055, 0.6, 12]} /><Metal color="#b9c1c6" /></mesh></group>)}
      </group>
      <group ref={exhaust}>
        <mesh rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.11, 0.11, 2.6, 20]} /><Metal color="#626d74" /></mesh>
        {[-1.1, 1.1].map((x) => <mesh key={x} position={[x, 0, 0]}><cylinderGeometry args={[0.15, 0.15, 0.32, 20]} /><Metal color="#9da7ad" /></mesh>)}
      </group>
      <group ref={suspension}>
        {[-0.42, 0.42].map((x) => <group key={x} position={[x, 0, 0]}><mesh rotation={[0, 0, 0.35]}><cylinderGeometry args={[0.07, 0.07, 0.9, 12]} /><Metal color="#c0c6ca" /></mesh><mesh position={[0.18, -0.3, 0]}><torusGeometry args={[0.19, 0.035, 8, 20]} /><Metal color="#87929a" /></mesh></group>)}
      </group>
    </group>
  );
}

function Gear({ radius = 0.34, depth = 0.13, color = "#aeb5bb" }: { radius?: number; depth?: number; color?: string }) {
  return (
    <group>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[radius, radius, depth, 24]} />
        <Metal color={color} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[radius * 0.72, 0.035, 8, 24]} />
        <Metal color="#d1d5d8" />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[radius * 0.16, radius * 0.16, depth + 0.02, 16]} />
        <Metal color="#3b444b" />
      </mesh>
    </group>
  );
}

function Gearbox({ progress }: { progress: React.MutableRefObject<number> }) {
  const assembly = useRef<THREE.Group>(null);
  const redPart = useRef<THREE.Group>(null);
  const bluePart = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    const p = progress.current;
    const scene = Math.min(5, Math.floor(p * 6));
    const local = p * 6 - scene;
    const restored = scene === 3 && local > 0.72;
    const spread = restored ? 0 : THREE.MathUtils.clamp((local - 0.28) / 0.45, 0, 1);
    if (assembly.current) {
      assembly.current.visible = scene === 1 || scene === 2 || scene === 3;
      assembly.current.scale.setScalar(scene === 1 ? 0.42 : scene === 2 ? 1.25 : 1.12);
      assembly.current.rotation.y = Math.sin(clock.elapsedTime * 0.24) * 0.18;
      assembly.current.rotation.x = Math.sin(clock.elapsedTime * 0.18) * 0.035;
    }
    if (redPart.current) {
      redPart.current.position.x = THREE.MathUtils.lerp(-0.05, -1.25, spread);
      redPart.current.visible = scene === 2 || (scene === 3 && local < 0.48);
      redPart.current.rotation.z = spread * 0.45;
    }
    if (bluePart.current) {
      bluePart.current.position.x = restored ? 0 : THREE.MathUtils.lerp(1.3, 0.04, THREE.MathUtils.clamp((local - 0.45) / 0.32, 0, 1));
      bluePart.current.visible = scene === 3 && local > 0.45;
    }
  });
  return (
    <group ref={assembly}>
      <mesh castShadow>
        <boxGeometry args={[2.0, 0.82, 0.95]} />
        <meshStandardMaterial color="#303940" metalness={0.86} roughness={0.34} transparent opacity={0.72} />
      </mesh>
      <mesh position={[0, 0.43, 0]}>
        <boxGeometry args={[1.55, 0.08, 0.68]} />
        <Metal color="#89939a" />
      </mesh>
      <mesh position={[0, -0.43, 0]}>
        <boxGeometry args={[1.7, 0.08, 0.72]} />
        <Metal color="#626d75" />
      </mesh>
      {[-0.62, 0, 0.62].map((x, i) => (
        <group key={x} position={[x, 0, 0.53]}>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.055, 0.055, 1.25, 16]} />
            <Metal color="#c0c6ca" />
          </mesh>
          <group position={[0, i === 1 ? 0.2 : -0.18, 0]}>
            <Gear radius={i === 1 ? 0.34 : 0.25} color={i === 1 ? "#b4bdc3" : "#7d888f"} />
          </group>
        </group>
      ))}
      <group ref={redPart} position={[-0.05, 0.04, 0.7]}>
        <Gear radius={0.24} depth={0.16} color="#d52b32" />
      </group>
      <group ref={bluePart} position={[1.3, 0.04, 0.7]} visible={false}>
        <Gear radius={0.24} depth={0.16} color="#1686d9" />
      </group>
      {[-0.8, 0.8].map((x) => (
        <mesh key={x} position={[x, 0.56, 0]}>
          <cylinderGeometry args={[0.08, 0.08, 0.18, 16]} />
          <Metal color="#c2c8cc" />
        </mesh>
      ))}
    </group>
  );
}

function OilFlow() {
  const particle = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (particle.current) {
      const t = clock.elapsedTime * 0.9;
      particle.current.position.set(Math.cos(t) * 0.52, 0.22 + Math.sin(t * 1.4) * 0.12, Math.sin(t) * 0.28);
    }
  });
  return <group ref={particle}><mesh><sphereGeometry args={[0.055, 12, 12]} /><meshStandardMaterial color="#d99b42" emissive="#d99b42" emissiveIntensity={0.75} /></mesh><mesh position={[-0.18, 0.04, 0.05]}><sphereGeometry args={[0.035, 10, 10]} /><meshStandardMaterial color="#d99b42" emissive="#d99b42" emissiveIntensity={0.5} /></mesh></group>;
}

function Piston({ x, phase }: { x: number; phase: number }) {
  const piston = useRef<THREE.Group>(null);
  useFrame(({ clock }) => { if (piston.current) piston.current.position.y = 0.34 + Math.sin(clock.elapsedTime * 2.2 + phase) * 0.1; });
  return <group ref={piston} position={[x, 0.34, 0.28]}><mesh><boxGeometry args={[0.16, 0.18, 0.16]} /><Metal color="#c4cbd0" /></mesh><mesh position={[0, -0.17, 0]}><cylinderGeometry args={[0.025, 0.025, 0.24, 10]} /><Metal color="#9ba5ab" /></mesh></group>;
}

function EngineInternals() {
  const crank = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (crank.current) crank.current.rotation.x = clock.elapsedTime * 1.1;
  });
  return (
    <group position={[-0.15, 0.2, 0]}>
      <mesh>
        <boxGeometry args={[1.15, 0.62, 0.72]} />
        <meshStandardMaterial color="#53616a" metalness={0.8} roughness={0.3} transparent opacity={0.7} />
      </mesh>
      <group ref={crank}>
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.065, 0.065, 1.3, 16]} />
          <Metal color="#d0d5d8" />
        </mesh>
        {[-0.38, 0, 0.38].map((x) => (
          <group key={x} position={[x, 0.24, 0]}>
            <mesh position={[0, 0.1, 0]}>
              <boxGeometry args={[0.13, 0.32, 0.13]} />
              <Metal color="#c4cbd0" />
            </mesh>
            <mesh position={[0, 0.28, 0]}>
              <boxGeometry args={[0.24, 0.13, 0.24]} />
              <meshStandardMaterial color="#d89c45" metalness={0.5} roughness={0.3} />
            </mesh>
          </group>
        ))}
      </group>
      {[-0.38, 0, 0.38].map((x, i) => <Piston key={x} x={x} phase={i * 1.4} />)}
      <OilFlow />
      <mesh position={[0.68, 0.34, 0]}>
        <torusGeometry args={[0.2, 0.025, 8, 32]} />
        <meshStandardMaterial color="#1686d9" emissive="#1686d9" emissiveIntensity={0.7} />
      </mesh>
    </group>
  );
}

function Workshop() {
  return (
    <group>
      <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.1, 0]}>
        <planeGeometry args={[40, 40]} />
        <meshStandardMaterial color="#171b1e" roughness={0.72} metalness={0.18} />
      </mesh>
      {[-5, 5].map((x) => (
        <mesh key={x} position={[x, 2.2, -3.6]}>
          <boxGeometry args={[0.09, 4.4, 0.12]} />
          <meshStandardMaterial color="#333b40" metalness={0.5} roughness={0.5} />
        </mesh>
      ))}
      {[-3.5, 0, 3.5].map((x) => (
        <mesh key={x} position={[x, 4.15, -1.2]}>
          <boxGeometry args={[2.1, 0.035, 0.12]} />
          <meshStandardMaterial color="#dce4e8" emissive="#b9d0dc" emissiveIntensity={1.4} />
        </mesh>
      ))}
      <mesh position={[0, 2.1, -4.3]}>
        <planeGeometry args={[16, 6]} />
        <meshStandardMaterial color="#111518" roughness={0.8} />
      </mesh>
    </group>
  );
}

function HighwayTraffic() {
  const traffic = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!traffic.current) return;
    traffic.current.children.forEach((vehicle, index) => {
      vehicle.position.x = ((clock.elapsedTime * (index === 0 ? 0.72 : 0.48) + index * 13) % 38) - 19;
    });
  });
  return (
    <group ref={traffic}>
      {[0, 1].map((index) => (
        <group key={index} position={[index * 13 - 8, 0.18, index === 0 ? -3.2 : 3.2]} scale={index === 0 ? 0.72 : 0.58}>
          <mesh castShadow><boxGeometry args={[2.5, 0.62, 1.08]} /><meshPhysicalMaterial color={index === 0 ? "#69757c" : "#8d969d"} metalness={0.58} roughness={0.32} clearcoat={0.55} /></mesh>
          <mesh position={[-0.08, 0.42, 0]}><boxGeometry args={[1.25, 0.42, 0.92]} /><meshPhysicalMaterial color="#263139" metalness={0.35} roughness={0.2} /></mesh>
          {[-0.82, 0.82].flatMap((x) => [-0.58, 0.58].map((z) => (
            <mesh key={`${x}-${z}`} position={[x, -0.34, z]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.22, 0.22, 0.14, 16]} /><meshStandardMaterial color="#111416" roughness={0.9} /></mesh>
          )))}
        </group>
      ))}
    </group>
  );
}

function Road() {
  return (
    <group position={[0, -1.08, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[80, 24]} />
        <meshStandardMaterial color="#24292c" roughness={0.92} />
      </mesh>
      {Array.from({ length: 18 }, (_, i) => (
        <mesh key={i} position={[-25 + i * 3, 0.012, 0]}>
          <boxGeometry args={[1.45, 0.018, 0.07]} />
          <meshStandardMaterial color="#d7d2c7" />
        </mesh>
      ))}
      <mesh position={[0, 0.01, -10]}>
        <boxGeometry args={[80, 0.02, 0.2]} />
        <meshStandardMaterial color="#6b777d" />
      </mesh>
      <HighwayTraffic />
      {[-1, 1].map((side) => <mesh key={side} position={[0, 0.8, side * 15]} rotation={[0, 0, 0]}><boxGeometry args={[80, 1.6, 0.3]} /><meshStandardMaterial color="#303a3e" roughness={1} /></mesh>)}
    </group>
  );
}

function CinematicWorld({ progress }: SceneProps) {
  const cameraTarget = useMemo(() => new THREE.Vector3(), []);
  const cameraPosition = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ camera, clock }) => {
    const p = progress.current;
    const scene = Math.min(5, Math.floor(p * 6));
    const views = [
      { pos: [6.8, 3.0, 8.6], target: [0, 0, 0] },
      { pos: [7.5, 4.8, 8.2], target: [0, 0, 0] },
      { pos: [3.2, 1.9, 5.3], target: [0, 0, 0] },
      { pos: [3.0, 1.7, 4.8], target: [0, 0, 0] },
      { pos: [6.0, 3.1, 7.4], target: [0, 0, 0] },
      { pos: [7.5, 2.4, 7.0], target: [0, 0, 0] },
    ];
    const segment = Math.min(4, Math.floor(p * 6));
    const segmentProgress = THREE.MathUtils.smoothstep(p * 6 - segment, 0, 1);
    const from = views[segment];
    const to = views[segment + 1];
    const highwayFollow = scene === 5 ? THREE.MathUtils.clamp((p - 0.84) / 0.16, 0, 1) * 3.5 : 0;
    cameraPosition.set(
      THREE.MathUtils.lerp(from.pos[0], to.pos[0], segmentProgress) + highwayFollow,
      THREE.MathUtils.lerp(from.pos[1], to.pos[1], segmentProgress),
      THREE.MathUtils.lerp(from.pos[2], to.pos[2], segmentProgress),
    );
    cameraTarget.set(from.target[0] + highwayFollow, from.target[1], from.target[2]);
    camera.position.lerp(cameraPosition, 0.045);
    camera.lookAt(cameraTarget);
    if (scene === 1 || scene === 4) {
      camera.position.x += Math.sin(clock.elapsedTime * 0.15) * 0.12;
    }
  });

  const garage = useRef<THREE.Group>(null);
  const road = useRef<THREE.Group>(null);
  const engine = useRef<THREE.Group>(null);
  useFrame(() => {
    const p = progress.current;
    const scene = Math.min(5, Math.floor(p * 6));
    if (garage.current) garage.current.visible = scene < 5;
    if (road.current) road.current.visible = scene === 5;
    if (engine.current) engine.current.visible = scene === 4;
  });

  return (
    <>
      <color attach="background" args={["#090c0e"]} />
      <fog attach="fog" args={["#090c0e", 10, 27]} />
      <ambientLight intensity={0.65} />
      <directionalLight position={[5, 8, 5]} intensity={2.1} castShadow shadow-mapSize={[1024, 1024]} />
      <spotLight position={[-5, 5, 4]} intensity={2.4} color="#d4e0e7" angle={0.55} penumbra={0.8} />
      <pointLight position={[0, 1, -2]} intensity={1.2} color="#d52b32" />
      <group ref={garage}><Workshop /></group>
      <group ref={road}><Road /></group>
      <Vehicle progress={progress} />
      <ExplodedSystems progress={progress} />
      <Gearbox progress={progress} />
      <group ref={engine} position={[1.15, 0.12, 0]} scale={1.05}>
        <EngineInternals />
        <Sparkles count={22} scale={[2.5, 1.4, 1.6]} size={1.8} speed={0.18} color="#8dc9e8" />
      </group>
      <ContactShadows position={[0, -1.08, 0]} opacity={0.45} scale={18} blur={2.6} far={5} />
    </>
  );
}

export default function VehicleScene({ progress }: SceneProps) {
  const reducedMotion = useSyncExternalStore(subscribeReducedMotion, getReducedMotion, getServerMediaSnapshot);
  const compactScreen = useSyncExternalStore(subscribeCompactScreen, getCompactScreen, getServerMediaSnapshot);
  const webglSupported = useSyncExternalStore(subscribeWebGLSupport, detectWebGLSupport, getWebGLServerSnapshot);
  const [webglFailed, setWebglFailed] = useState(false);
  const markWebGLFailed = useCallback(() => setWebglFailed(true), []);
  const pixelRatio = compactScreen ? 1 : 1.6;

  return (
    <div className="scene-canvas" aria-hidden="true">
      {reducedMotion || !webglSupported || webglFailed ? (
        <div className="scene-fallback scene-static" />
      ) : (
        <AssetErrorBoundary
          fallback={<div className="scene-fallback scene-static" />}
          onError={markWebGLFailed}
        >
          <Canvas
            shadows
            dpr={pixelRatio}
            camera={{ position: [7, 3, 8], fov: 37, near: 0.1, far: 100 }}
            gl={{ antialias: true, alpha: false, powerPreference: "high-performance" }}
          >
            <CinematicWorld progress={progress} />
          </Canvas>
        </AssetErrorBoundary>
      )}
    </div>
  );
}
