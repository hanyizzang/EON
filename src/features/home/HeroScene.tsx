"use client";

import { Sparkles } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import * as THREE from "three";
import { PlaceholderPlant } from "@/components/three/PlaceholderPlant";
import { SceneCanvas } from "@/components/three/SceneCanvas";
import { StudioLights } from "@/components/three/StudioLights";
import { getPlant } from "@/data/catalog";

const HERO = [
  { id: "veil", pos: [-2.4, -1.2, -1.5], s: 1.05 },
  { id: "frost", pos: [0, -1.6, 0], s: 1.35 },
  { id: "lumen", pos: [2.5, -1.3, -1.2], s: 1.1 },
] as const;

function Rig({ zoom }: { zoom: React.RefObject<number> }) {
  const light = useRef<THREE.PointLight>(null);
  useFrame(({ camera, pointer }) => {
    // 마우스에 조명·카메라가 반응, 스크롤에 따라 살짝 다가간다
    const z = 8 - (zoom.current ?? 0) * 2.6;
    camera.position.x = THREE.MathUtils.lerp(camera.position.x, pointer.x * 0.9, 0.04);
    camera.position.y = THREE.MathUtils.lerp(camera.position.y, 0.6 + pointer.y * 0.4, 0.04);
    camera.position.z = THREE.MathUtils.lerp(camera.position.z, z, 0.08);
    camera.lookAt(0, 0.6, 0);
    if (light.current) {
      light.current.position.x = THREE.MathUtils.lerp(light.current.position.x, pointer.x * 5, 0.08);
      light.current.position.y = THREE.MathUtils.lerp(light.current.position.y, 1.5 + pointer.y * 3, 0.08);
    }
  });
  return <pointLight ref={light} position={[0, 2, 3]} intensity={30} distance={12} color="#eaf4ff" />;
}

export function HeroScene({ zoom }: { zoom: React.RefObject<number> }) {
  return (
    <SceneCanvas camera={{ position: [0, 0.6, 8], fov: 35 }}>
      <color attach="background" args={["#08090b"]} />
      <fog attach="fog" args={["#08090b", 6, 16]} />
      <StudioLights />
      {HERO.map((h) => {
        const p = getPlant(h.id)!;
        return (
          <group key={h.id} position={h.pos as unknown as [number, number, number]} scale={h.s}>
            <PlaceholderPlant form={p.form} color={p.color} />
          </group>
        );
      })}
      <Sparkles count={160} scale={[12, 6, 6]} size={1.6} speed={0.25} opacity={0.5} color="#cfe3ff" />
      <Rig zoom={zoom} />
    </SceneCanvas>
  );
}
