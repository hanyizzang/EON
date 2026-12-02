"use client";

import { Environment, Lightformer, useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useMemo } from "react";
import * as THREE from "three";
import { applyShader, uTime } from "./materialShaders";

/** 식물별 웹 재질. Blender GLB의 "glass"(몸체·물방울·파편)와 "core"(발광 중심) 재질을 교체한다. */
type Look = Partial<THREE.MeshPhysicalMaterialParameters> & { core: string; coreIntensity?: number };

// 기준은 유리(/dev/glass에서 원본과 맞춘 값). 나머지는 원본 이미지의 재질감에 맞춰 차이만 덮어쓴다.
const GLASS: Look = {
  color: "#f3efff", transmission: 1, thickness: 0.2, roughness: 0.02, ior: 1.5,
  dispersion: 3, iridescence: 0, specularIntensity: 1, metalness: 0, core: "#fff0ea",
};
// 소재감은 materialShaders.ts의 셰이더가 만들고, 여기서는 그 바탕 재질(투과 여부·금속감·거칠기)을 정한다.
// 유리 느낌을 피하려고 불·연기·전기·금속은 투과를 끈다.
const SOLID = { transmission: 0, dispersion: 0, metalness: 0 };
export const LOOKS: Record<string, Look> = {
  glass: GLASS,
  clear: { ...GLASS, color: "#ffffff", thickness: 0.02, ior: 1.2, roughness: 0.04, dispersion: 0, iridescence: 0.25, iridescenceThicknessMaximum: 420, specularIntensity: 0.7 },
  water: { ...GLASS, color: "#a8f0f4", attenuationColor: "#3fc6d8", attenuationDistance: 1.2, thickness: 0.6, dispersion: 1, core: "#c8fbff" },
  ice: { ...GLASS, color: "#b8d4ff", transmission: 0.85, attenuationColor: "#7fb0ff", attenuationDistance: 1.5, thickness: 0.5, dispersion: 1, core: "#e6f2ff" },
  metal: { ...SOLID, metalness: 1, roughness: 0.12, color: "#e3dcd2", core: "#ffe6c4" },
  fire: { ...SOLID, roughness: 0.75, specularIntensity: 0.15, color: "#ffffff", core: "#ffd28a", coreIntensity: 5 },
  electric: { ...SOLID, metalness: 0.3, roughness: 0.25, color: "#1a1640", core: "#e8e0ff", coreIntensity: 6 },
  silk: { ...SOLID, transmission: 0.3, roughness: 0.45, color: "#ecc4ff", sheen: 1, sheenColor: "#ffc0f0", sheenRoughness: 0.4, core: "#fff0fa" },
  gel: { ...GLASS, color: "#ffc4e6", transmission: 0.9, thickness: 1.5, roughness: 0.12, dispersion: 0.5, iridescence: 0.35, iridescenceIOR: 1.3, iridescenceThicknessMaximum: 520, attenuationColor: "#ff9ad0", attenuationDistance: 1.2, core: "#ffd8b0", coreIntensity: 4 },
  smoke: { ...SOLID, roughness: 1, specularIntensity: 0.3, color: "#cfc8ff", transparent: true, depthWrite: false, side: THREE.DoubleSide, core: "#f0ecff", coreIntensity: 2 },
};

/** 유리꽃 GLB + 바닥 반사(뒤집은 복제본). 같은 URL은 캐시된 장면을 공유하므로 재질 교체는 1회만 일어난다. */
export function PlantModel({ model }: { model: string }) {
  const { scene } = useGLTF(`/models/plants/${model}.glb`, "/draco/");
  const core = useMemo(() => {
    const { core: coreColor, coreIntensity = 3, ...look } = LOOKS[model] ?? GLASS;
    const at = new THREE.Vector3();
    scene.updateMatrixWorld(true);
    scene.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      const m = o.material as THREE.MeshPhysicalMaterial;
      if (m.name === "glass") {
        m.setValues(look);
        m.normalScale?.set(0.6, 0.6);
        applyShader(m, model);
      } else if (m.name === "core") {
        m.emissive = new THREE.Color(coreColor);
        m.emissiveIntensity = coreIntensity;
        m.toneMapped = false;
        if (o.name !== "core_glow") return; // 불씨·불꽃 입자도 core 재질을 쓴다
        o.geometry.computeBoundingSphere();
        scene.worldToLocal(at.copy(o.geometry.boundingSphere!.center).applyMatrix4(o.matrixWorld));
      }
    });
    return { at, color: coreColor };
  }, [scene, model]);
  const mirror = useMemo(() => scene.clone(), [scene]);
  useFrame(({ clock }) => (uTime.value = clock.elapsedTime));
  return (
    <>
      <primitive object={scene} />
      <primitive object={mirror} scale={[1, -1, 1]} />
      <pointLight position={core.at} color={core.color} intensity={3} distance={3} />
    </>
  );
}

/** 반투명 검은 바닥: 아래의 뒤집은 복제본을 바닥 반사처럼 보이게 한다. */
export function MirrorFloor({ size = 30 }: { size?: number }) {
  return (
    <mesh rotation-x={-Math.PI / 2}>
      <planeGeometry args={[size, size]} />
      <meshBasicMaterial color="#000000" transparent opacity={0.82} />
    </mesh>
  );
}

const STRIPS = Array.from({ length: 12 }, (_, i) => [(i / 12) * Math.PI * 2 + 0.3, 1 + (i % 3) * 2] as const);

/** 유리 반사용 환경광. 원본(흰 하이라이트 + 핑크·라벤더 포인트)과 맞춘 값. */
export function GlassEnvironment() {
  return (
    // 밝기 조절 지점. scene.environment에는 재질 envMapIntensity·toneMappingExposure(EffectComposer)가 안 먹음
    <Environment resolution={512} frames={1} environmentIntensity={1.8}>
      <Lightformer form="rect" intensity={14} color="#ffffff" position={[0, 7, -4]} scale={[6, 0.4, 1]} />
      <Lightformer form="rect" intensity={12} color="#ffc6ec" position={[-6, 3, 1]} rotation-y={Math.PI / 2} scale={[0.4, 5, 1]} />
      <Lightformer form="rect" intensity={12} color="#c8c0ff" position={[6, 2.5, 1]} rotation-y={-Math.PI / 2} scale={[0.4, 5, 1]} />
      <Lightformer form="rect" intensity={10} color="#ead6ff" position={[-3, 1, -6]} scale={[3, 0.3, 1]} />
      <Lightformer form="rect" intensity={16} color="#ffffff" position={[3, 5, 6]} scale={[1.2, 1.2, 1]} />
      <Lightformer form="ring" intensity={10} color="#ffffff" position={[-2, 3, 7]} scale={0.8} />
      {/* 표면 전체의 잔 반짝임용 흰 띠 */}
      {STRIPS.map(([a, y], i) => (
        <Lightformer key={i} form="rect" intensity={14} position={[Math.sin(a) * 7, y, Math.cos(a) * 7]} rotation-y={a + Math.PI} scale={[0.25, 2.2, 1]} />
      ))}
      {/* 유리 몸체 윤곽용 약한 반사광(환경맵 전용, 화면 배경에는 안 보임) */}
      <Lightformer form="rect" intensity={2.2} color="#e4dcff" position={[0, 2, -9]} scale={[30, 12, 1]} />
      {/* 정면 약한 라벤더 채움광: 원본처럼 유리 앞면이 밝게 */}
      <Lightformer form="rect" intensity={0.8} color="#e8e0ff" position={[0, 2, 9]} scale={[20, 10, 1]} />
    </Environment>
  );
}
