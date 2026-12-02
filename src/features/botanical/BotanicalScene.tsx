"use client";

import { CameraControls, MeshReflectorMaterial } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import CameraControlsImpl from "camera-controls";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import * as THREE from "three";
import { PlaceholderPlant } from "@/components/three/PlaceholderPlant";
import { SceneCanvas } from "@/components/three/SceneCanvas";
import { StudioLights } from "@/components/three/StudioLights";
import { PLANTS } from "@/data/catalog";
import { useBotanical } from "@/stores";

export const SPACING = 5.2;
const ACTION = CameraControlsImpl.ACTION;

function Specimens({ focusId }: { focusId?: string }) {
  const router = useRouter();
  const hovered = useBotanical((s) => s.hovered);
  const setHovered = useBotanical((s) => s.setHovered);
  return (
    <>
      {PLANTS.map((p, i) => {
        const x = i * SPACING;
        const lit = hovered === p.id || focusId === p.id;
        return (
          <group
            key={p.id}
            position={[x, 0, 0]}
            onPointerOver={(e) => {
              if (focusId) return;
              e.stopPropagation();
              setHovered(p.id);
              document.body.style.cursor = "pointer";
            }}
            onPointerOut={() => {
              if (focusId) return;
              setHovered(null);
              document.body.style.cursor = "";
            }}
            onClick={(e) => {
              if (focusId || e.delta > 6) return; // 드래그는 클릭으로 보지 않음
              e.stopPropagation();
              document.body.style.cursor = "";
              router.push(`/botanical/${p.id}`);
            }}
          >
            <PlaceholderPlant form={p.form} color={p.color} active={lit} />
            {/* 받침 */}
            <mesh position={[0, -0.02, 0]} receiveShadow>
              <cylinderGeometry args={[0.9, 1, 0.04, 64]} />
              <meshStandardMaterial color="#14171b" metalness={0.6} roughness={0.35} />
            </mesh>
            <mesh position={[0, 0.005, 0]} rotation-x={-Math.PI / 2}>
              <ringGeometry args={[0.92, 0.935, 96]} />
              <meshBasicMaterial color={p.color} transparent opacity={lit ? 0.9 : 0.18} />
            </mesh>
            <HoverLight color={p.color} lit={lit} />
          </group>
        );
      })}
    </>
  );
}

function HoverLight({ color, lit }: { color: string; lit: boolean }) {
  const ref = useRef<THREE.SpotLight>(null);
  useFrame((_, dt) => {
    if (ref.current) ref.current.intensity = THREE.MathUtils.damp(ref.current.intensity, lit ? 90 : 26, 3, dt);
  });
  return (
    <spotLight ref={ref} position={[0, 7, 1.5]} angle={0.35} penumbra={0.9} intensity={26} color={color} distance={14} decay={1.6} />
  );
}

function Camera({ focusIndex }: { focusIndex: number | null }) {
  const ref = useRef<CameraControls>(null);
  const index = useBotanical((s) => s.index);
  const first = useRef(true);

  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const animate = !first.current;
    first.current = false;
    if (focusIndex !== null) {
      // 상세: 식물 앞 근접, 회전·확대만 허용
      const x = focusIndex * SPACING;
      c.mouseButtons.left = ACTION.ROTATE;
      c.mouseButtons.wheel = ACTION.DOLLY;
      c.minDistance = 2.4;
      c.maxDistance = 7;
      c.minPolarAngle = 0.5;
      c.maxPolarAngle = 1.75;
      c.setLookAt(x, 2.8, 5.2, x, 2.5, 0, animate);
    } else {
      // 갤러리: 좌우 이동은 드래그/버튼이 담당 (단일 제어 주체)
      const x = index * SPACING;
      c.mouseButtons.left = ACTION.NONE;
      c.mouseButtons.wheel = ACTION.NONE;
      c.mouseButtons.right = ACTION.NONE;
      c.minDistance = 0;
      c.maxDistance = Infinity;
      c.minPolarAngle = 0;
      c.maxPolarAngle = Math.PI;
      c.setLookAt(x, 2.6, 8.4, x, 1.25, 0, animate);
    }
  }, [focusIndex, index]);

  return <CameraControls ref={ref} makeDefault smoothTime={0.6} draggingSmoothTime={0.15} />;
}

export function BotanicalScene() {
  const params = useParams<{ id?: string }>();
  const focusId = params.id;
  const focusIndex = focusId ? PLANTS.findIndex((p) => p.id === focusId) : -1;

  return (
    <SceneCanvas camera={{ position: [0, 3.1, 8.2], fov: 38 }} shadows>
      <color attach="background" args={["#08090b"]} />
      <fog attach="fog" args={["#08090b", 10, 30]} />
      <StudioLights />
      <Specimens focusId={focusId} />
      <mesh rotation-x={-Math.PI / 2} position={[PLANTS.length * SPACING * 0.5, -0.04, 0]}>
        <planeGeometry args={[PLANTS.length * SPACING + 40, 40]} />
        <MeshReflectorMaterial
          blur={[400, 80]}
          resolution={1024}
          mixBlur={1}
          mixStrength={18}
          roughness={0.9}
          depthScale={1}
          minDepthThreshold={0.4}
          maxDepthThreshold={1.4}
          color="#0b0c0f"
          metalness={0.6}
          mirror={0}
        />
      </mesh>
      <Camera focusIndex={focusIndex >= 0 ? focusIndex : null} />
    </SceneCanvas>
  );
}
