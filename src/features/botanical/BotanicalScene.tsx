"use client";

import { Sparkles, useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { Bloom, ChromaticAberration, EffectComposer } from "@react-three/postprocessing";
import { useParams, useRouter } from "next/navigation";
import { Suspense, useRef } from "react";
import * as THREE from "three";
import { SceneCanvas } from "@/components/three/SceneCanvas";
import { GlassEnvironment, MirrorFloor, PlantModel } from "@/components/three/Specimen";
import { PLANTS } from "@/data/catalog";
import { useBotanical } from "@/stores";

const R = 7; // 원형 배치 반지름
const STEP = (Math.PI * 2) / PLANTS.length;
const EYE = 1.8; // 눈높이 = 식물(Blender 정규화 높이 3.6) 중심
const FOV = { ring: 50, focus: 37 }; // 확대는 렌즈 줌: 사용자는 계속 중앙에 서 있다
const FOCUS_PITCH = 0.07; // 상세에서 살짝 올려다봐 식물을 상단 제목 아래로 내림
const { damp, euclideanModulo } = THREE.MathUtils;

PLANTS.forEach((p) => useGLTF.preload(`/models/plants/${p.model}.glb`, "/draco/"));

/** 링을 돌려 index 식물을 정면(-z)에 둔다. 카메라 대신 링을 돌리므로 정면 식물은 늘 /dev/glass와 같은 조명을 받는다. */
function Ring({ focused }: { focused: boolean }) {
  const router = useRouter();
  const setHovered = useBotanical((s) => s.setHovered);
  const ring = useRef<THREE.Group>(null);
  const plants = useRef<(THREE.Group | null)[]>([]);

  useFrame(({ camera }, dt) => {
    const { index, drag, hovered } = useBotanical.getState();
    const g = ring.current!;
    // 가장 가까운 동치각으로 → 10번째에서 1번째로 넘어갈 때 한 바퀴 돌지 않음
    const goal = index * STEP + (focused ? 0 : drag);
    const diff = euclideanModulo(goal - g.rotation.y + Math.PI, Math.PI * 2) - Math.PI;
    g.rotation.y = damp(g.rotation.y, g.rotation.y + diff, 5, dt);
    plants.current.forEach((p, i) => {
      if (!p) return;
      const front = i === index;
      p.rotation.y = damp(p.rotation.y, focused && front ? drag * 2 : 0, 6, dt); // 상세: 드래그로 식물 회전
      p.scale.setScalar(damp(p.scale.x, !focused && hovered === PLANTS[i].id ? 1.05 : 1, 6, dt));
    });
    const cam = camera as THREE.PerspectiveCamera;
    cam.fov = damp(cam.fov, focused ? FOV.focus : FOV.ring, 3.5, dt);
    cam.rotation.x = damp(cam.rotation.x, focused ? FOCUS_PITCH : 0, 3.5, dt);
    cam.updateProjectionMatrix();
  });

  return (
    <group ref={ring}>
      {PLANTS.map((p, i) => (
        <group key={p.id} rotation-y={-i * STEP}>
          <group
            ref={(el) => {
              plants.current[i] = el;
            }}
            position={[0, 0, -R]}
            onPointerOver={(e) => {
              if (focused) return;
              e.stopPropagation();
              setHovered(p.id);
              document.body.style.cursor = "pointer";
            }}
            onPointerOut={() => {
              setHovered(null);
              document.body.style.cursor = "";
            }}
            onClick={(e) => {
              if (focused || e.delta > 6) return; // 드래그는 클릭으로 보지 않음
              e.stopPropagation();
              document.body.style.cursor = "";
              setHovered(null);
              router.push(`/botanical/${p.id}`);
            }}
          >
            <Suspense fallback={null}>
              <PlantModel model={p.model} />
            </Suspense>
            <Sparkles count={20} scale={[4.5, 4, 2]} position={[0, 2.1, 0]} size={1.8} speed={0.15} opacity={0.2} color="#ffffff" />
          </group>
        </group>
      ))}
    </group>
  );
}

export function BotanicalScene() {
  const { id } = useParams<{ id?: string }>();
  return (
    // rotation 명시: 없으면 R3F가 원점을 바라보게 해서 중앙 카메라가 바닥만 본다
    <SceneCanvas camera={{ position: [0, EYE, 0], rotation: [0, 0, 0], fov: FOV.ring, near: 0.1, far: 60 }}gl={{ toneMapping: THREE.AgXToneMapping }}>
      <color attach="background" args={["#000000"]} />
      <GlassEnvironment />
      <Ring focused={!!id} />
      <MirrorFloor size={60} />
      <EffectComposer>
        <Bloom mipmapBlur radius={0.4} luminanceThreshold={1} luminanceSmoothing={0.2} intensity={0.5} />
        <ChromaticAberration offset={new THREE.Vector2(0.0008, 0.0006)} />
      </EffectComposer>
    </SceneCanvas>
  );
}
