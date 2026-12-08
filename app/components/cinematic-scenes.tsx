"use client";

import { useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import { useMemo, useRef } from "react";
import * as THREE from "three";

const VEHICLE_PATH = "/assets/vehicles/range-rover/silver-luxury-suv.glb";
const WORKSHOP_PATH = "/assets/workshop/workshop-building.glb";
const ENGINE_PATH = "/assets/mechanical/3d-models/four-cylinder-automotive-engine.glb";
const GEARBOX_PATH = "/assets/mechanical/3d-models/automotive-gearbox-transmission.glb";
const SUSPENSION_PATH = "/assets/mechanical/3d-models/front-suspension-assembly-with-brake-and-coilover.glb";
const WHEEL_PATH = "/assets/mechanical/3d-models/automotive-wheel-and-tyre-assembly.glb";
const RADIATOR_PATH = "/assets/mechanical/3d-models/automotive-radiator-assembly.glb";
const TURBO_PATH = "/assets/mechanical/3d-models/automotive-turbocharger-assembly.glb";
const DIFFERENTIAL_PATH = "/assets/mechanical/3d-models/automotive-differential-gear-assembly.glb";
const PISTON_PATH = "/assets/mechanical/3d-models/engine-piston-and-connecting-rod-assembly.glb";

function useModel(path: string) {
  return useGLTF(path);
}

function createOrangeMaterial() {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color("#E85D04"),
    metalness: 0.85,
    roughness: 0.15,
    clearcoat: 0.8,
    clearcoatRoughness: 0.1,
  });
}

function createDarkMaterial() {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color("#0A0A0A"),
    metalness: 0.9,
    roughness: 0.2,
  });
}

function createRedFaultMaterial() {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color("#D52B32"),
    metalness: 0.7,
    roughness: 0.3,
    emissive: new THREE.Color("#D52B32"),
    emissiveIntensity: 0.3,
  });
}

function createBlueRepairMaterial() {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color("#1686D9"),
    metalness: 0.8,
    roughness: 0.15,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    emissive: new THREE.Color("#1686D9"),
    emissiveIntensity: 0.15,
  });
}

function createXRayMaterial(baseColor: string, opacity: number = 0.15) {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(baseColor),
    metalness: 0.3,
    roughness: 0.7,
    transparent: true,
    opacity,
    transmission: 0.85,
    thickness: 1.0,
    ior: 1.33,
  });
}

function applyPaintToModel(model: THREE.Object3D, paintColor: string, targetMaterialName?: string) {
  const material = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(paintColor),
    metalness: 0.85,
    roughness: 0.15,
    clearcoat: 0.8,
    clearcoatRoughness: 0.1,
  });
  
  model.traverse((object: THREE.Object3D) => {
    if (object instanceof THREE.Mesh) {
      if (!targetMaterialName || object.material.name === targetMaterialName || object.name.includes("body")) {
        object.material = material.clone();
      }
    }
  });
}

function centerAndScaleModel(model: THREE.Object3D, targetSize: number = 4) {
  model.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(model);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  const largest = Math.max(size.x, size.y, size.z) || 1;
  const scale = targetSize / largest;
  
  model.scale.setScalar(scale);
  model.position.sub(center.clone().multiplyScalar(scale));
  model.position.y -= box.min.y * scale;
  
  return { scale, size: size.clone().multiplyScalar(scale) };
}

export function SceneArrival({ progress, active }: { progress: number; active: boolean }) {
  const vehicleGLTF = useModel(VEHICLE_PATH);
  const workshopGLTF = useModel(WORKSHOP_PATH);
  
  useMemo(() => {
    const group = new THREE.Group();
    
    if (vehicleGLTF) {
      const vehicle = vehicleGLTF.scene.clone(true);
      applyPaintToModel(vehicle, "#E85D04");
      centerAndScaleModel(vehicle, 3.5);
      vehicle.position.set(0, 0, 25);
      vehicle.rotation.y = Math.PI;
      group.add(vehicle);
    }
    
    if (workshopGLTF) {
      const workshop = workshopGLTF.scene.clone(true);
      centerAndScaleModel(workshop, 25);
      workshop.position.set(0, 0, 0);
      group.add(workshop);
    }
    
    return { vehicleModel: vehicleGLTF?.scene, workshopModel: workshopGLTF?.scene, vehicleGroup: group };
  }, [vehicleGLTF, workshopGLTF]);

  const vehicleRef = useRef<THREE.Group | null>(null);
  const progressRef = useRef(progress);
  progressRef.current = progress;

  useFrame(() => {
    if (!active || !vehicleGLTF) return;
    
    const p = progressRef.current;
    const vehicle = vehicleGLTF.scene;
    
    const startZ = 25;
    const endZ = -2;
    const currentZ = THREE.MathUtils.lerp(startZ, endZ, p);
    
    const suspensionAmount = Math.sin(p * Math.PI * 4) * 0.05 * (1 - p);
    const steeringAmount = THREE.MathUtils.lerp(0.15, 0, p);
    
    vehicle.position.z = currentZ;
    vehicle.position.y = suspensionAmount;
    vehicle.rotation.y = Math.PI + steeringAmount * Math.sin(p * Math.PI);
    
    if (vehicleRef.current) {
      vehicleRef.current.position.copy(vehicle.position);
      vehicleRef.current.rotation.copy(vehicle.rotation);
    }
  });

  if (!active) return null;

  return (
    <group ref={vehicleRef}>
      <primitive object={vehicleGLTF?.scene} />
    </group>
  );
}

export function SceneExploded({ progress, active }: { progress: number; active: boolean }) {
  const vehicleGLTF = useModel(VEHICLE_PATH);
  const engineGLTF = useModel(ENGINE_PATH);
  const gearboxGLTF = useModel(GEARBOX_PATH);
  const suspensionGLTF = useModel(SUSPENSION_PATH);
  const wheelGLTF = useModel(WHEEL_PATH);
  const radiatorGLTF = useModel(RADIATOR_PATH);
  const turboGLTF = useModel(TURBO_PATH);
  const differentialGLTF = useModel(DIFFERENTIAL_PATH);
  
  const components = useMemo(() => {
    const comps: Array<{ 
      mesh: THREE.Group; 
      name: string; 
      originalPos: THREE.Vector3; 
      explodedPos: THREE.Vector3;
      color: string;
    }> = [];
    
    if (vehicleGLTF) {
      const body = vehicleGLTF.scene.clone(true);
      centerAndScaleModel(body, 3.5);
      body.traverse((obj: THREE.Object3D) => {
        if (obj instanceof THREE.Mesh) {
          obj.material = createOrangeMaterial();
        }
      });
      comps.push({
        mesh: body,
        name: "body",
        originalPos: new THREE.Vector3(0, 0, 0),
        explodedPos: new THREE.Vector3(0, 0, 0),
        color: "#E85D04",
      });
    }
    
    if (engineGLTF) {
      const engine = engineGLTF.scene.clone(true);
      centerAndScaleModel(engine, 2.0);
      engine.position.set(-1.5, 0.5, -0.5);
      engine.traverse((obj: THREE.Object3D) => {
        if (obj instanceof THREE.Mesh) obj.material = createDarkMaterial();
      });
      comps.push({
        mesh: engine,
        name: "engine",
        originalPos: new THREE.Vector3(-1.5, 0.5, -0.5),
        explodedPos: new THREE.Vector3(-4, 2, -2),
        color: "#1A1A1A",
      });
    }
    
    if (gearboxGLTF) {
      const gearbox = gearboxGLTF.scene.clone(true);
      centerAndScaleModel(gearbox, 1.5);
      gearbox.position.set(-1.5, 0.2, 1.2);
      gearbox.traverse((obj: THREE.Object3D) => {
        if (obj instanceof THREE.Mesh) obj.material = createDarkMaterial();
      });
      comps.push({
        mesh: gearbox,
        name: "gearbox",
        originalPos: new THREE.Vector3(-1.5, 0.2, 1.2),
        explodedPos: new THREE.Vector3(-3, 1.5, 3),
        color: "#1A1A1A",
      });
    }
    
    if (suspensionGLTF) {
      const suspension = suspensionGLTF.scene.clone(true);
      centerAndScaleModel(suspension, 1.2);
      suspension.position.set(-1.8, -0.5, -1.2);
      comps.push({
        mesh: suspension,
        name: "front-suspension",
        originalPos: new THREE.Vector3(-1.8, -0.5, -1.2),
        explodedPos: new THREE.Vector3(-5, 0, -3),
        color: "#333333",
      });
      
      const suspensionR = suspension.clone();
      suspensionR.position.set(1.8, -0.5, -1.2);
      comps.push({
        mesh: suspensionR,
        name: "front-suspension-r",
        originalPos: new THREE.Vector3(1.8, -0.5, -1.2),
        explodedPos: new THREE.Vector3(5, 0, -3),
        color: "#333333",
      });
    }
    
    if (wheelGLTF) {
      const positions = [
        [-1.8, -0.5, -1.2], [1.8, -0.5, -1.2],
        [-1.8, -0.5, 1.5], [1.8, -0.5, 1.5]
      ];
      const explodedPositions = [
        [-6, 0, -4], [6, 0, -4],
        [-5, 0, 4], [5, 0, 4]
      ];
      
      positions.forEach((pos, i) => {
        const wheel = wheelGLTF.scene.clone(true);
        centerAndScaleModel(wheel, 0.9);
        wheel.position.set(pos[0], pos[1], pos[2]);
        comps.push({
          mesh: wheel,
          name: `wheel-${i}`,
          originalPos: new THREE.Vector3(pos[0], pos[1], pos[2]),
          explodedPos: new THREE.Vector3(explodedPositions[i][0], explodedPositions[i][1], explodedPositions[i][2]),
          color: "#0A0A0A",
        });
      });
    }
    
    if (radiatorGLTF) {
      const radiator = radiatorGLTF.scene.clone(true);
      centerAndScaleModel(radiator, 1.0);
      radiator.position.set(0, 0.8, -1.8);
      radiator.traverse((obj: THREE.Object3D) => {
        if (obj instanceof THREE.Mesh) obj.material = createDarkMaterial();
      });
      comps.push({
        mesh: radiator,
        name: "radiator",
        originalPos: new THREE.Vector3(0, 0.8, -1.8),
        explodedPos: new THREE.Vector3(0, 3, -5),
        color: "#1A1A1A",
      });
    }
    
    if (turboGLTF) {
      const turbo = turboGLTF.scene.clone(true);
      centerAndScaleModel(turbo, 0.6);
      turbo.position.set(-1.8, 0.5, 0);
      turbo.traverse((obj: THREE.Object3D) => {
        if (obj instanceof THREE.Mesh) obj.material = createDarkMaterial();
      });
      comps.push({
        mesh: turbo,
        name: "turbo",
        originalPos: new THREE.Vector3(-1.8, 0.5, 0),
        explodedPos: new THREE.Vector3(-4, 2.5, 0),
        color: "#1A1A1A",
      });
    }
    
    if (differentialGLTF) {
      const diff = differentialGLTF.scene.clone(true);
      centerAndScaleModel(diff, 0.8);
      diff.position.set(0, 0.1, 1.8);
      diff.traverse((obj: THREE.Object3D) => {
        if (obj instanceof THREE.Mesh) obj.material = createDarkMaterial();
      });
      comps.push({
        mesh: diff,
        name: "differential",
        originalPos: new THREE.Vector3(0, 0.1, 1.8),
        explodedPos: new THREE.Vector3(0, 2, 5),
        color: "#1A1A1A",
      });
    }
    
    return comps;
  }, [vehicleGLTF, engineGLTF, gearboxGLTF, suspensionGLTF, wheelGLTF, radiatorGLTF, turboGLTF, differentialGLTF]);

  const groupRef = useRef<THREE.Group>(new THREE.Group());
  const progressRef = useRef(progress);
  progressRef.current = progress;

  useFrame(() => {
    if (!active) return;
    
    const p = progressRef.current;
    
    components.forEach((comp, i) => {
      const delay = i * 0.05;
      const componentProgress = THREE.MathUtils.clamp((p - delay) / (1 - delay), 0, 1);
      const easedComponent = THREE.MathUtils.smoothstep(componentProgress, 0, 1);
      
      comp.mesh.position.lerpVectors(comp.originalPos, comp.explodedPos, easedComponent);
      
      const floatOffset = Math.sin(Date.now() * 0.001 + i) * 0.05 * easedComponent;
      comp.mesh.position.y += floatOffset;
      
      if (comp.name !== "body") {
        comp.mesh.rotation.y += 0.001 * easedComponent;
      }
    });
  });

  if (!active) return null;

  return (
    <group ref={groupRef}>
      {components.map((comp, index) => {
        void index;
        return (
          <group key={comp.name} ref={(el) => { if (el) comp.mesh = el; }}>
            <primitive object={comp.mesh} />
          </group>
        );
      })}
    </group>
  );
}

export function SceneGearboxDiagnosis({ progress, active }: { progress: number; active: boolean }) {
  const gearboxGLTF = useModel(GEARBOX_PATH);
  
  const { gearboxParts } = useMemo(() => {
    const parts: Array<{ 
      mesh: THREE.Group; 
      name: string; 
      originalPos: THREE.Vector3; 
      explodedPos: THREE.Vector3;
      isFaulty: boolean;
    }> = [];
    
    let faultyRef: THREE.Group | null = null;
    
    if (gearboxGLTF) {
      const gearbox = gearboxGLTF.scene.clone(true);
      centerAndScaleModel(gearbox, 4);
      
      const children: THREE.Mesh[] = [];
      gearbox.traverse((obj: THREE.Object3D) => {
        if (obj instanceof THREE.Mesh) {
          children.push(obj);
        }
      });
      
      children.forEach((child, i) => {
        const part = new THREE.Group();
        part.add(child.clone());
        part.position.copy(child.getWorldPosition(new THREE.Vector3())).sub(gearbox.getWorldPosition(new THREE.Vector3()));
        
        const isFaulty = i === Math.floor(children.length * 0.3) && children.length > 5;
        
        if (isFaulty) {
          child.material = createRedFaultMaterial();
          faultyRef = part;
        } else {
          child.material = createDarkMaterial();
        }
        
        const originalPos = part.position.clone();
        const explodeDir = new THREE.Vector3().subVectors(originalPos, new THREE.Vector3(0, 0, 0)).normalize();
        const explodedPos = originalPos.clone().add(explodeDir.multiplyScalar(2 + Math.random() * 2));
        
        parts.push({
          mesh: part,
          name: `gear-${i}`,
          originalPos,
          explodedPos,
          isFaulty,
        });
      });
    }
    
    return { gearboxParts: parts, faultyPartRef: faultyRef };
  }, [gearboxGLTF]);

  const groupRef = useRef<THREE.Group>(new THREE.Group());
  const progressRef = useRef(progress);
  progressRef.current = progress;
  const faultHighlightRef = useRef(0);

  useFrame(({ clock }) => {
    if (!active) return;
    
    const p = progressRef.current;
    
    gearboxParts.forEach((part, i) => {
      const delay = i * 0.02;
      const componentProgress = THREE.MathUtils.clamp((p - delay) / (1 - delay), 0, 1);
      const easedComponent = THREE.MathUtils.smoothstep(componentProgress, 0, 1);
      
      part.mesh.position.lerpVectors(part.originalPos, part.explodedPos, easedComponent);
      part.mesh.rotation.y += 0.002 * easedComponent;
      
      if (part.isFaulty) {
        faultHighlightRef.current = clock.elapsedTime;
        const pulse = Math.sin(clock.elapsedTime * 4) * 0.5 + 0.5;
        if (part.mesh.children[0] instanceof THREE.Mesh) {
          (part.mesh.children[0].material as THREE.MeshStandardMaterial).emissiveIntensity = 0.3 + pulse * 0.4;
        }
      }
    });
  });

  if (!active) return null;

  return (
    <group ref={groupRef}>
      {gearboxParts.map((part, index) => {
        void index;
        return (
          <group key={part.name} ref={(el) => { if (el) part.mesh = el; }}>
            <primitive object={part.mesh} />
          </group>
        );
      })}
    </group>
  );
}

export function SceneRepair({ progress, active }: { progress: number; active: boolean }) {
  const gearboxGLTF = useModel(GEARBOX_PATH);
  
  const { gearboxParts } = useMemo(() => {
    const parts: Array<{ 
      mesh: THREE.Group; 
      name: string; 
      originalPos: THREE.Vector3; 
      explodedPos: THREE.Vector3;
      isReplacement: boolean;
      isFaulty: boolean;
    }> = [];
    
    let replacementRef: THREE.Group | null = null;
    
    if (gearboxGLTF) {
      const gearbox = gearboxGLTF.scene.clone(true);
      centerAndScaleModel(gearbox, 4);
      
      const children: THREE.Mesh[] = [];
      gearbox.traverse((obj: THREE.Object3D) => {
        if (obj instanceof THREE.Mesh) {
          children.push(obj);
        }
      });
      
      children.forEach((child, i) => {
        const part = new THREE.Group();
        part.add(child.clone());
        part.position.copy(child.getWorldPosition(new THREE.Vector3())).sub(gearbox.getWorldPosition(new THREE.Vector3()));
        
        const isFaulty = i === Math.floor(children.length * 0.3) && children.length > 5;
        const isReplacement = false;
        
        if (isFaulty) {
          child.material = createRedFaultMaterial();
        } else {
          child.material = createDarkMaterial();
        }
        
        const originalPos = part.position.clone();
        const explodeDir = new THREE.Vector3().subVectors(originalPos, new THREE.Vector3(0, 0, 0)).normalize();
        const explodedPos = originalPos.clone().add(explodeDir.multiplyScalar(2 + Math.random() * 2));
        
        parts.push({
          mesh: part,
          name: `gear-${i}`,
          originalPos,
          explodedPos,
          isReplacement,
          isFaulty,
        });
      });
      
      const faultyIndex = parts.findIndex(p => p.isFaulty);
      if (faultyIndex >= 0) {
        const replacement = parts[faultyIndex].mesh.clone(true);
        replacement.position.copy(parts[faultyIndex].explodedPos).add(new THREE.Vector3(3, 0, 0));
        replacement.traverse((obj: THREE.Object3D) => {
          if (obj instanceof THREE.Mesh) {
            obj.material = createBlueRepairMaterial();
          }
        });
        replacementRef = replacement;
        
        parts.push({
          mesh: replacement,
          name: "replacement",
          originalPos: parts[faultyIndex].originalPos,
          explodedPos: replacement.position,
          isReplacement: true,
          isFaulty: false,
        });
      }
    }
    
    return { gearboxParts: parts, replacementPartRef: replacementRef };
  }, [gearboxGLTF]);

  const groupRef = useRef<THREE.Group>(new THREE.Group());
  const progressRef = useRef(progress);
  progressRef.current = progress;
  const phaseRef = useRef(0);

  useFrame(() => {
    if (!active) return;
    
    const p = progressRef.current;
    
    if (p < 0.3) {
      phaseRef.current = 0;
    } else if (p < 0.6) {
      phaseRef.current = 1;
    } else {
      phaseRef.current = 2;
    }
    
    gearboxParts.forEach((part) => {
      if (part.isFaulty) {
        if (phaseRef.current === 0) {
          part.mesh.position.lerpVectors(part.originalPos, part.explodedPos, THREE.MathUtils.smoothstep(p / 0.3, 0, 1));
        } else if (phaseRef.current === 1) {
          part.mesh.position.lerp(part.explodedPos.clone().add(new THREE.Vector3(5, 0, 0)), 0.05);
        } else {
          part.mesh.position.lerp(part.explodedPos.clone().add(new THREE.Vector3(8, 0, 0)), 0.05);
          part.mesh.scale.lerp(new THREE.Vector3(0.01, 0.01, 0.01), 0.05);
        }
      } else if (part.isReplacement) {
        if (phaseRef.current === 0) {
          part.mesh.position.lerp(part.explodedPos, 0.02);
        } else if (phaseRef.current === 1) {
          const phase1Progress = (p - 0.3) / 0.3;
          part.mesh.position.lerpVectors(part.explodedPos, part.originalPos, THREE.MathUtils.smoothstep(phase1Progress, 0, 1));
          part.mesh.rotation.y = THREE.MathUtils.lerp(part.mesh.rotation.y, 0, 0.1);
        } else {
          part.mesh.position.lerp(part.originalPos, 0.1);
          part.mesh.rotation.set(0, 0, 0);
        }
      } else {
        if (phaseRef.current <= 1) {
          part.mesh.position.lerpVectors(part.originalPos, part.explodedPos, THREE.MathUtils.smoothstep(p / 0.6, 0, 1));
        } else {
          const phase2Progress = (p - 0.6) / 0.4;
          part.mesh.position.lerpVectors(part.explodedPos, part.originalPos, THREE.MathUtils.smoothstep(phase2Progress, 0, 1));
          part.mesh.rotation.set(0, 0, 0);
        }
      }
    });
  });

  if (!active) return null;

  return (
    <group ref={groupRef}>
      {gearboxParts.map((part, index) => {
        void index;
        return (
          <group key={part.name} ref={(el) => { if (el) part.mesh = el; }}>
            <primitive object={part.mesh} />
          </group>
        );
      })}
    </group>
  );
}

export function SceneXRay({ progress, active }: { progress: number; active: boolean }) {
  const vehicleGLTF = useModel(VEHICLE_PATH);
  const engineGLTF = useModel(ENGINE_PATH);
  const gearboxGLTF = useModel(GEARBOX_PATH);
  const pistonGLTF = useModel(PISTON_PATH);
  const radiatorGLTF = useModel(RADIATOR_PATH);
  
  const { vehicleBody, engine, gearbox, pistons, radiator } = useMemo(() => {
    const result: Record<string, THREE.Group | THREE.Object3D> = {};
    
    if (vehicleGLTF) {
      const body = vehicleGLTF.scene.clone(true);
      centerAndScaleModel(body, 3.5);
      body.traverse((obj: THREE.Object3D) => {
        if (obj instanceof THREE.Mesh) {
          obj.material = createXRayMaterial("#E85D04", 0.08);
        }
      });
      result.vehicleBody = body;
    }
    
    if (engineGLTF) {
      const eng = engineGLTF.scene.clone(true);
      centerAndScaleModel(eng, 2.0);
      eng.position.set(-1.5, 0.5, -0.5);
      eng.traverse((obj: THREE.Object3D) => {
        if (obj instanceof THREE.Mesh) {
          obj.material = createXRayMaterial("#4DA6FF", 0.25);
        }
      });
      result.engine = eng;
    }
    
    if (gearboxGLTF) {
      const gb = gearboxGLTF.scene.clone(true);
      centerAndScaleModel(gb, 1.5);
      gb.position.set(-1.5, 0.2, 1.2);
      gb.traverse((obj: THREE.Object3D) => {
        if (obj instanceof THREE.Mesh) {
          obj.material = createXRayMaterial("#1686D9", 0.3);
        }
      });
      result.gearbox = gb;
    }
    
    if (pistonGLTF) {
      const pistonGroup = new THREE.Group();
      for (let i = 0; i < 4; i++) {
        const piston = pistonGLTF.scene.clone(true);
        centerAndScaleModel(piston, 0.3);
        piston.position.set(-1.5 + (i % 2) * 0.6, 0.5 + Math.floor(i / 2) * 0.4, -0.5);
        piston.traverse((obj: THREE.Object3D) => {
          if (obj instanceof THREE.Mesh) {
            obj.material = createXRayMaterial("#FFD84D", 0.4);
          }
        });
        pistonGroup.add(piston);
      }
      result.pistons = pistonGroup;
    }
    
    if (radiatorGLTF) {
      const rad = radiatorGLTF.scene.clone(true);
      centerAndScaleModel(rad, 1.0);
      rad.position.set(0, 0.8, -1.8);
      rad.traverse((obj: THREE.Object3D) => {
        if (obj instanceof THREE.Mesh) {
          obj.material = createXRayMaterial("#E85D04", 0.3);
        }
      });
      result.radiator = rad;
    }
    
    return result;
  }, [vehicleGLTF, engineGLTF, gearboxGLTF, pistonGLTF, radiatorGLTF]);

  const pistonRefs = useRef<THREE.Group[]>([]);
  const crankRef = useRef<THREE.Group | null>(null);
  const progressRef = useRef(progress);
  progressRef.current = progress;

  useFrame(({ clock }) => {
    if (!active) return;
    
    const t = clock.elapsedTime;
    const engineSpeed = 4;
    
    if (pistons && pistonRefs.current.length === 0) {
      pistons.traverse((obj: THREE.Object3D) => {
        if (obj instanceof THREE.Group && obj.name.includes("piston")) {
          pistonRefs.current.push(obj);
        }
      });
    }
    
    pistonRefs.current.forEach((piston, i) => {
      const phase = (i % 2 === 0) ? 0 : Math.PI;
      const y = Math.sin(t * engineSpeed + phase) * 0.15;
      piston.position.y = y;
    });
    
    if (crankRef.current) {
      crankRef.current.rotation.x = t * engineSpeed;
    }
    
    if (gearbox) {
      gearbox.rotation.y += 0.002;
    }
  });

  if (!active) return null;

  return (
    <group>
      <primitive object={vehicleBody} />
      <primitive object={engine} />
      <primitive object={gearbox} ref={crankRef} />
      <primitive object={pistons} />
      <primitive object={radiator} />
    </group>
  );
}

export function SceneHighway({ progress, active }: { progress: number; active: boolean }) {
  const vehicleGLTF = useModel(VEHICLE_PATH);
  
  const { vehicle, highway } = useMemo(() => {
    const result: Record<string, THREE.Group | THREE.Object3D> = {};
    
    if (vehicleGLTF) {
      const veh = vehicleGLTF.scene.clone(true);
      applyPaintToModel(veh, "#E85D04");
      centerAndScaleModel(veh, 3.5);
      veh.position.set(0, 0, 0);
      veh.rotation.y = Math.PI;
      result.vehicle = veh;
    }
    
    const highwayGroup = new THREE.Group();
    const roadMaterial = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#1A1A1A"),
      metalness: 0.1,
      roughness: 0.9,
    });
    
    const roadGeometry = new THREE.PlaneGeometry(200, 50);
    const road = new THREE.Mesh(roadGeometry, roadMaterial);
    road.rotation.x = -Math.PI / 2;
    road.position.y = -0.1;
    road.receiveShadow = true;
    highwayGroup.add(road);
    
    const lineMaterial = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#FFD84D"),
      emissive: new THREE.Color("#FFD84D"),
      emissiveIntensity: 0.5,
    });
    
    for (let i = 0; i < 20; i++) {
      const lineGeom = new THREE.PlaneGeometry(0.5, 8);
      const line = new THREE.Mesh(lineGeom, lineMaterial);
      line.rotation.x = -Math.PI / 2;
      line.position.set(0, 0.01, -i * 25);
      highwayGroup.add(line);
    }
    
    const envMaterial = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#2A2A2A"),
      metalness: 0.0,
      roughness: 1.0,
    });
    
    for (let i = 0; i < 50; i++) {
      const envGeom = new THREE.BoxGeometry(5, 10, 5);
      const env = new THREE.Mesh(envGeom, envMaterial);
      env.position.set(
        (Math.random() - 0.5) * 100,
        5,
        -i * 40 + Math.random() * 20
      );
      highwayGroup.add(env);
    }
    
    result.highway = highwayGroup;
    
    return result;
  }, [vehicleGLTF]);

  const progressRef = useRef(progress);
  progressRef.current = progress;

  useFrame(({ clock }) => {
    if (!active) return;
    
    const t = clock.elapsedTime;
    const p = progressRef.current;
    const speed = 60 * p;
    
    if (vehicle) {
      vehicle.position.z = -speed * t;
      vehicle.position.y = Math.sin(t * 8) * 0.02;
      vehicle.rotation.x = Math.sin(t * 8) * 0.01;
      vehicle.rotation.z = Math.sin(t * 6) * 0.005;
      
      const wheelRotation = speed * t * 2;
      vehicle.traverse((obj: THREE.Object3D) => {
        if (obj instanceof THREE.Mesh && obj.name.toLowerCase().includes("wheel")) {
          obj.rotation.x = wheelRotation;
        }
      });
    }
    
    if (highway) {
      highway.position.z = -speed * t;
      if (highway.position.z < -100) {
        highway.position.z += 100;
      }
    }
  });

  if (!active) return null;

  return (
    <group>
      <primitive object={highway} />
      <primitive object={vehicle} />
    </group>
  );
}