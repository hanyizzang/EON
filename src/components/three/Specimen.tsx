"use client";

import { Environment, Lightformer, useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useMemo } from "react";
import * as THREE from "three";
import { Lightning } from "./Lightning";
import { applyShader, uFlowers, uTime } from "./materialShaders";

/** 식물별 웹 재질. Blender GLB의 "glass"(몸체·물방울·파편)와 "core"(발광 중심) 재질을 교체한다. */
// light: 꽃 중심 점광원 세기(기본 1.5), lightOffset: 자동으로 잡은 꽃 중심에서 광원을 옮기는 값(+y 위, -z 뒤)
type Look = Partial<THREE.MeshPhysicalMaterialParameters> & {
  core: string;
  coreIntensity?: number;
  light?: number;
  lightOffset?: [number, number, number];
};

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
  // 반투명 소재는 투과(transmission) 대신 알파로 비친다 → 유리 굴절감이 사라짐
  clear: { ...SOLID, roughness: 0.2, specularIntensity: 0.35, transparent: true, depthWrite: false, side: THREE.DoubleSide, core: "#ffffff", coreIntensity: 2 , light: 0.105, lightOffset: [-0.22, -0.1, -0.15] },
  water: { ...GLASS, color: "#dcf7fb", attenuationColor: "#94e0ec", attenuationDistance: 2, thickness: 0.6, dispersion: 1, specularIntensity: 0.7, core: "#c8fbff" },
  ice: { ...GLASS, color: "#d8e9ff", attenuationColor: "#8fb6ff", attenuationDistance: 1.8, thickness: 0.8, dispersion: 1.5, flatShading: true, core: "#e6f2ff", lightOffset: [0, 0, -0.15] },
  metal: { ...SOLID, metalness: 1, roughness: 0.2, color: "#a39b88", core: "#ffe8c0", coreIntensity: 2 }, // 원본: 은색에 옅은 샴페인빛
  fire: { ...GLASS, color: "#ff5a3c", thickness: 0.04, attenuationColor: "#ff2a10", attenuationDistance: 1.2, dispersion: 0.6, transparent: true, core: "#ffd28a", coreIntensity: 5 }, // 아주 얇은 붉은 유리
  electric: { ...GLASS, color: "#3550ff", thickness: 0.04, attenuationColor: "#1a2cd0", attenuationDistance: 1.2, dispersion: 1, specularIntensity: 0.25, transparent: true, core: "#e8e0ff", coreIntensity: 6 }, // 아주 얇은 푸른 유리
  silk: { ...SOLID, roughness: 0.5, sheen: 1, sheenColor: "#ffd0f0", sheenRoughness: 0.4, transparent: true, depthWrite: false, side: THREE.DoubleSide, core: "#fff0fa", light: 0.7 }, // 얇은 천: 깊이 기록 없이 겹친 층이 비쳐 쌓임
  gel: { ...GLASS, color: "#ffffff", transmission: 0.9, thickness: 1.5, roughness: 0.12, dispersion: 0.5, iridescence: 0.6, iridescenceIOR: 1.3, iridescenceThicknessMaximum: 520, attenuationColor: "#ff9ad0", attenuationDistance: 1.2, core: "#ffd8b0", coreIntensity: 4, lightOffset: [0, 0, -0.15] },
  smoke: { ...SOLID, roughness: 1, specularIntensity: 0.3, color: "#cfc8ff", transparent: true, depthWrite: false, side: THREE.DoubleSide, core: "#f0ecff", coreIntensity: 2 , light: 0.28, lightOffset: [0, 0, -0.15] },
};

/** 유리꽃 GLB + 바닥 반사(뒤집은 복제본). 같은 URL은 캐시된 장면을 공유하므로 재질 교체는 1회만 일어난다. */
export function PlantModel({ model }: { model: string }) {
  const { scene } = useGLTF(`/models/plants/${model}.glb`, "/draco/");
  const core = useMemo(() => {
    const { core: coreColor, coreIntensity = 3, light = 1.5, lightOffset, ...look } = LOOKS[model] ?? GLASS;
    const meshes: THREE.Mesh[] = [];
    scene.traverse((o) => o instanceof THREE.Mesh && meshes.push(o));
    // 꽃 중심(core_glow) 위치를 먼저 구해 셰이더의 꽃/줄기 구분 기준으로 쓴다
    const at = new THREE.Vector3();
    const glow = meshes.find((o) => o.name === "core_glow");
    if (glow) {
      scene.updateMatrixWorld(true);
      glow.geometry.computeBoundingSphere();
      scene.worldToLocal(at.copy(glow.geometry.boundingSphere!.center).applyMatrix4(glow.matrixWorld));
    }
    if (model === "electric") findFlowerHeads(meshes.find((o) => o.name === "glass_flower")).forEach((v, i) => uFlowers.value[i].copy(v));
    for (const o of meshes) {
      const m = o.material as THREE.MeshPhysicalMaterial;
      if (m.name === "glass") {
        m.setValues(look);
        m.normalScale?.set(0.6, 0.6);
        applyShader(m, model, at);
      } else if (m.name === "core") {
        m.emissive = new THREE.Color(coreColor);
        m.emissiveIntensity = coreIntensity;
        m.toneMapped = false;
      }
    }
    // 발광 구는 숨기고 점광원으로 빛만 준다(같은 재질의 불씨·불꽃 입자는 그대로)
    if (glow) glow.visible = false;
    // Blender가 정면 레이캐스트로 잡은 중심은 꽃 앞면이라 빛이 앞쪽만 비춤
    // → 꽃머리 주변 정점들의 평균 깊이로 옮겨 꽃 정가운데에서 고루 비추게 한다
    const body = meshes.find((o) => o.name === "glass_flower");
    if (body) {
      const pos = body.geometry.attributes.position;
      let sum = 0;
      let count = 0;
      for (let i = 0; i < pos.count; i++) {
        if (Math.abs(pos.getX(i) - at.x) < 0.6 && Math.abs(pos.getY(i) - at.y) < 0.6) {
          sum += pos.getZ(i);
          count++;
        }
      }
      if (count) at.z = sum / count;
    }
    if (lightOffset) at.add(new THREE.Vector3(...lightOffset));
    // 물: 물방울 크기를 제각각으로(0.6~2.4배, 제곱 분포라 큰 방울은 소수. 고정 난수라 다시 마운트해도 같음)
    if (model === "water")
      meshes
        .filter((o) => o.name.startsWith("droplet"))
        .forEach((o, i) => {
          const r = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1;
          o.scale.setScalar(0.6 + 1.8 * r * r);
        });
    return { at, color: coreColor, light, body };
  }, [scene, model]);
  // 반사 복제본은 반투명 바닥보다 먼저 그린다(바닥 renderOrder -1)
  const mirror = useMemo(() => {
    const c = scene.clone();
    c.traverse((o) => (o.renderOrder = -2));
    return c;
  }, [scene]);
  useFrame(({ clock }) => (uTime.value = clock.elapsedTime));
  return (
    <>
      <primitive object={scene} />
      <primitive object={mirror} scale={[1, -1, 1]} />
      <pointLight position={core.at} color={core.color} intensity={core.light} distance={3} />
      {model === "electric" && core.body && <Lightning body={core.body} center={core.at} />}
    </>
  );
}

/**
 * 꽃 송이 중심 찾기: 꽃잎·수술이 모이는 곳은 정점이 빽빽하므로
 * 0.12 격자에서 정점이 가장 많이 모인 칸들을 서로 0.45 이상 떨어지게 최대 8개 고른다.
 * ponytail: 밀도 휴리스틱이라 송이가 붙어 있으면 하나로 합쳐짐. 정확도가 필요하면 Blender에서 송이 중심을 내보낼 것
 */
function findFlowerHeads(body?: THREE.Mesh) {
  const out = Array.from({ length: 8 }, () => new THREE.Vector3(1e3, 1e3, 1e3));
  if (!body) return out;
  const pos = body.geometry.attributes.position;
  const cells = new Map<string, { n: number; p: THREE.Vector3 }>();
  for (let i = 0; i < pos.count; i++) {
    const v = new THREE.Vector3().fromBufferAttribute(pos, i);
    const key = `${Math.floor(v.x / 0.12)},${Math.floor(v.y / 0.12)},${Math.floor(v.z / 0.12)}`;
    const c = cells.get(key) ?? cells.set(key, { n: 0, p: new THREE.Vector3() }).get(key)!;
    c.n++;
    c.p.add(v);
  }
  const ranked = [...cells.values()].sort((a, b) => b.n - a.n);
  let k = 0;
  for (const c of ranked) {
    if (k === 8 || c.n < ranked[0].n * 0.3) break;
    const at = c.p.divideScalar(c.n);
    if (out.slice(0, k).every((o) => o.distanceTo(at) > 0.45)) out[k++].copy(at);
  }
  return out;
}

/** 반투명 검은 바닥: 아래의 뒤집은 복제본을 바닥 반사처럼 보이게 한다. */
export function MirrorFloor({ size = 30 }: { size?: number }) {
  return (
    // 반투명 식물(연기 등)보다 먼저 그려야 식물 아래쪽이 바닥에 덮여 검게 보이지 않는다
    <mesh rotation-x={-Math.PI / 2} renderOrder={-1}>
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
