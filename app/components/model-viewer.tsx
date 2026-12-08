"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer, useGLTF, useProgress } from "@react-three/drei";
import { Suspense, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { Asset } from "@/app/lib/assets";

function Model({ asset, explode }: { asset: Asset; explode: boolean }) {
  // Draco is off (it would fetch a third-party decoder); Meshopt is supported.
  const { scene } = useGLTF(asset.file, false, true);
  const started = useRef<number | null>(null);

  const { model, scale, offset, parts } = useMemo(() => {
    const model = scene.clone(true);
    model.rotation.y = THREE.MathUtils.degToRad(asset.rotationY ?? 0);
    model.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(model);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const largest = Math.max(size.x, size.y, size.z) || 1;
    const scale = 4 / largest;
    // Centre on the origin and rest the lowest point on the ground plane.
    const offset = new THREE.Vector3(-center.x, -box.min.y, -center.z).multiplyScalar(scale);

    const paint = asset.paint;
    model.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;
      object.castShadow = true;
      // Clone geometry/materials so unmounting this preview never disposes the cached GLB.
      object.geometry = object.geometry.clone();
      object.material = Array.isArray(object.material)
        ? object.material.map((material) => material.clone())
        : object.material.clone();
      if (paint) {
        const materials = Array.isArray(object.material) ? object.material : [object.material];
        materials.forEach((material) => {
          if (material.name === paint.material && material instanceof THREE.MeshStandardMaterial) {
            material.color.set(paint.color);
          }
        });
      }
    });

    const parts = (asset.explode ?? []).flatMap(({ node, offset }) => {
      const object = model.getObjectByName(node);
      return object
        ? [{ object, origin: object.position.clone(), delta: new THREE.Vector3(...offset).multiplyScalar(largest) }]
        : [];
    });
    return { model, scale, offset, parts };
  }, [scene, asset]);

  useFrame(({ clock }) => {
    if (!explode) return;
    started.current ??= clock.elapsedTime;
    const amount = THREE.MathUtils.smoothstep(clock.elapsedTime - started.current, 0.8, 3.4);
    parts.forEach(({ object, origin, delta }) => object.position.copy(origin).addScaledVector(delta, amount));
  });

  useEffect(() => () => {
    // Dispose only this clone; useGLTF retains the original cached geometry and textures.
    model.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;
      object.geometry.dispose();
      [object.material].flat().forEach((material: THREE.Material) => material.dispose());
    });
  }, [model]);

  return (
    <group position={offset} scale={scale}>
      <primitive object={model} />
    </group>
  );
}

function CameraRig({ side }: { side: "left" | "right" }) {
  const { width, height } = useThree((state) => state.size);
  const aspect = width / height;
  useFrame(({ camera, clock }) => {
    // Shift the picture away from the headline: sideways when wide, upwards when narrow.
    const x = aspect < 1 ? 0 : (side === "right" ? -0.22 : 0.22) * width;
    const y = aspect < 1 ? 0.2 * height : 0;
    (camera as THREE.PerspectiveCamera).setViewOffset(width, height, x, y, width, height);
    // Pull back on narrow screens so the whole assembly stays in frame.
    const distance = aspect < 1 ? 7.2 / Math.max(aspect, 0.45) : 10;
    const angle = 0.62 + Math.sin(clock.elapsedTime * 0.12) * 0.18;
    camera.position.set(Math.sin(angle) * distance, distance * 0.3, Math.cos(angle) * distance);
    camera.lookAt(0, 1, 0);
  });
  return null;
}

function Progress() {
  const { active, progress } = useProgress();
  return active ? <p className="media-status" role="status">Loading 3D model… {Math.round(progress)}%</p> : null;
}

export default function ModelViewer({ asset, explode, side }: { asset: Asset; explode: boolean; side: "left" | "right" }) {
  const compact = typeof window !== "undefined" && window.matchMedia("(max-width: 700px)").matches;
  return (
    <div className="media-model" role="img" aria-label={asset.alt}>
      <Canvas shadows={!compact} dpr={compact ? 1 : [1, 1.75]} camera={{ fov: 32, near: 0.1, far: 80 }}>
        <ambientLight intensity={0.35} />
        <directionalLight position={[4, 7, 5]} intensity={1.8} castShadow={!compact} />
        <Suspense fallback={null}>
          <Model asset={asset} explode={explode} />
          {/* Studio lighting built locally, so no remote HDR file is needed. */}
          <Environment resolution={256}>
            <Lightformer position={[0, 5, 0]} rotation-x={Math.PI / 2} scale={[9, 3, 1]} intensity={2.4} />
            <Lightformer position={[-6, 2, 2]} rotation-y={Math.PI / 2} scale={[6, 1.2, 1]} intensity={1.3} />
            <Lightformer position={[6, 2, -2]} rotation-y={-Math.PI / 2} scale={[6, 1.2, 1]} intensity={1} color="#ffd2a1" />
          </Environment>
          <ContactShadows position={[0, 0, 0]} opacity={0.6} scale={12} blur={2.2} far={4} />
        </Suspense>
        <CameraRig side={side} />
      </Canvas>
      <Progress />
    </div>
  );
}
