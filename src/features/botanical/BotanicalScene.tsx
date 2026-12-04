"use client";

import { Html, Sparkles, useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { Bloom, ChromaticAberration, EffectComposer } from "@react-three/postprocessing";
import { useParams, useRouter } from "next/navigation";
import { Suspense, useContext, useMemo, useRef } from "react";
import * as THREE from "three";
import { SceneCanvas } from "@/components/three/SceneCanvas";
import { GlassEnvironment, MirrorFloor, PlantModel } from "@/components/three/Specimen";
import { playfairDisplay } from "@/lib/fonts";
import { useBotanical } from "@/stores";
import { botanicalPlants } from "./botanicalCopy";
import { specimenAnnotations } from "./specimenAnnotations";
import { SpecimenProjection } from "./specimenProjection";

const R = 7; // 원형 배치 반지름
const STEP = (Math.PI * 2) / botanicalPlants.length;
const EYE = 1.8; // 눈높이 = 식물(Blender 정규화 높이 3.6) 중심
const PLANT_SCALE = 1.06;
const HOVER_LABEL_HEIGHT = 3.85;
const FOV = { ring: 50, focus: 37 }; // 확대는 렌즈 줌: 사용자는 계속 중앙에 서 있다
const FOCUS_PITCH = 0.07; // 상세에서 살짝 올려다봐 식물을 상단 제목 아래로 내림
const { clamp, damp, euclideanModulo } = THREE.MathUtils;
const labelPoint = new THREE.Vector3();

function hoverLabelPosition(object: THREE.Object3D, camera: THREE.Camera, size: { width: number; height: number }) {
  labelPoint.setFromMatrixPosition(object.matrixWorld).project(camera);
  const sideInset = Math.min(76, size.width / 2);
  return [
    clamp((labelPoint.x + 1) * size.width / 2, sideInset, size.width - sideInset),
    Math.max((1 - labelPoint.y) * size.height / 2, 116),
  ];
}

function PlantHoverLabel({ plant, index }: { plant: (typeof botanicalPlants)[number]; index: number }) {
  const centered = useBotanical((state) => state.hovered === plant.id ? state.index === index : null);
  if (centered === null) return null;

  return (
    <Html
      position={[0, HOVER_LABEL_HEIGHT, 0]}
      calculatePosition={hoverLabelPosition}
      wrapperClass="pointer-events-none"
      className={`w-max -translate-x-1/2 -translate-y-full text-center [text-shadow:0_1px_8px_#000]${centered ? " relative top-5" : ""}`}
      zIndexRange={[20, 0]}
    >
      <p className="label !text-[10px]" style={{ color: plant.color }}>{plant.code} · {plant.traitEn}</p>
      <p className={`${playfairDisplay.className} mt-0.5 text-lg leading-tight tracking-tight text-light`}>{plant.nameEn}</p>
      <p className="mt-0.5 text-[11px] leading-tight text-silver">{plant.nameKo}</p>
    </Html>
  );
}

botanicalPlants.forEach((p) => useGLTF.preload(`/models/plants/${p.model}.glb`, "/draco/"));

/** 링을 돌려 index 식물을 정면(-z)에 둔다. 카메라 대신 링을 돌리므로 정면 식물은 늘 /dev/glass와 같은 조명을 받는다. */
function Ring({ specimenId }: { specimenId?: string }) {
  const focused = Boolean(specimenId);
  const focusedIndex = botanicalPlants.findIndex((plant) => plant.id === specimenId);
  const receiveAnchors = useContext(SpecimenProjection);
  const router = useRouter();
  const ring = useRef<THREE.Group>(null);
  const plants = useRef<(THREE.Group | null)[]>([]);

  const points = useMemo(() => Array.from({ length: 5 }, () => ({ x: 0, y: 0, inView: false })), []);
  const projected = useMemo(() => new THREE.Vector3(), []);

  useFrame(({ camera, size }, dt) => {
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
      const hoverScale = !focused && hovered === botanicalPlants[i].id ? 1.05 : 1;
      p.scale.setScalar(damp(p.scale.x, PLANT_SCALE * hoverScale, 6, dt));
    });
    const cam = camera as THREE.PerspectiveCamera;
    cam.fov = damp(cam.fov, focused ? FOV.focus : FOV.ring, 3.5, dt);
    cam.rotation.x = damp(cam.rotation.x, focused ? FOCUS_PITCH : 0, 3.5, dt);
    cam.updateProjectionMatrix();

    const specimen = plants.current[focusedIndex];
    const receive = receiveAnchors?.current;
    if (!specimen || !specimenId || !receive || !specimen.getObjectByName("glass_flower")) return;
    specimen.updateWorldMatrix(true, false);
    cam.updateMatrixWorld();
    const annotations = specimenAnnotations[botanicalPlants[focusedIndex].form];
    annotations.forEach(({ point }, index) => {
      projected.fromArray(point).applyMatrix4(specimen.matrixWorld).project(cam);
      const value = points[index];
      value.x = (projected.x + 1) * size.width / 2;
      value.y = (1 - projected.y) * size.height / 2;
      value.inView = Math.abs(projected.x) <= 1 && Math.abs(projected.y) <= 1 && Math.abs(projected.z) <= 1;
    });
    receive(specimenId, points);
  });

  return (
    <group ref={ring}>
      {botanicalPlants.map((p, i) => (
        <group key={p.id} rotation-y={-i * STEP}>
          <group
            ref={(el) => {
              plants.current[i] = el;
            }}
            position={[0, 0, -R]}
            scale={PLANT_SCALE}
            onPointerMove={focused ? undefined : (e) => {
              e.stopPropagation();
              const { hovered, setHovered } = useBotanical.getState();
              if (hovered === p.id) return;
              setHovered(p.id);
              document.body.style.cursor = "pointer";
            }}
            onPointerOut={focused ? undefined : (e) => {
              // 메시가 바뀌어도 커서가 식물에 닿아 있으면 라벨을 유지한다.
              const { hovered, setHovered } = useBotanical.getState();
              if (e.intersections.length || hovered !== p.id) return;
              setHovered(null);
              document.body.style.cursor = "";
            }}
            onClick={focused ? undefined : (e) => {
              if (e.delta > 6) return; // 드래그는 클릭으로 보지 않음
              e.stopPropagation();
              document.body.style.cursor = "";
              useBotanical.getState().setHovered(null);
              router.push(`/botanical/${p.id}`);
            }}
          >
            <Suspense fallback={null}>
              <PlantModel model={p.model} shown={!focused || specimenId === p.id} />
            </Suspense>
            {!focused && <PlantHoverLabel plant={p} index={i} />}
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
      <Ring specimenId={id} />
      <MirrorFloor size={60} />
      <EffectComposer>
        <Bloom mipmapBlur radius={0.4} luminanceThreshold={1} luminanceSmoothing={0.2} intensity={0.5} />
        <ChromaticAberration offset={new THREE.Vector2(0.0008, 0.0006)} />
      </EffectComposer>
    </SceneCanvas>
  );
}
