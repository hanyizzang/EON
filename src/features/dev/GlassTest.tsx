"use client";
/* eslint-disable react-hooks/immutability -- 로드한 GLB 재질을 웹용 유리 값으로 1회 교체(three 객체 직접 수정) */

import { Environment, Lightformer, OrbitControls, Sparkles, useGLTF } from "@react-three/drei";
import { Bloom, ChromaticAberration, EffectComposer } from "@react-three/postprocessing";
import { type ComponentRef, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { SceneCanvas } from "@/components/three/SceneCanvas";

const URL = "/models/plants/glass.glb";
// Blender 렌더 카메라와 동일 (Blender Z-up → three Y-up)
const CAM: [number, number, number] = [0, 2.3, 8.6];
const TARGET: [number, number, number] = [0, 1.75, 0];
const CORE: [number, number, number] = [0, 2.23, -0.1];
const STRIPS = Array.from({ length: 12 }, (_, i) => [(i / 12) * Math.PI * 2 + 0.3, 1 + (i % 3) * 2] as const);

function GlassFlower() {
  const { scene } = useGLTF(URL, "/draco/");
  useMemo(() => {
    scene.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      const m = o.material as THREE.MeshPhysicalMaterial;
      if (m.name === "glass") {
        Object.assign(m, {
          color: new THREE.Color("#ffffff"),
          transmission: 1,
          thickness: 0.2,
          roughness: 0.02,
          ior: 1.5,
          dispersion: 4,
          iridescence: 0.4,
          iridescenceIOR: 1.3,
          iridescenceThicknessRange: [250, 520],
          specularIntensity: 1,
          envMapIntensity: 3,
        });
        m.normalScale?.set(0.6, 0.6);
      } else if (m.name === "core") {
        m.emissive = new THREE.Color("#ffd9ec");
        m.emissiveIntensity = 3;
        m.toneMapped = false;
      }
    });
  }, [scene]);
  const mirror = useMemo(() => scene.clone(), [scene]);
  return (
    <>
      <primitive object={scene} />
      {/* 바닥 반사: 뒤집은 복제본 + 반투명 검은 바닥 (반사 전용 렌더 패스 없이) */}
      <primitive object={mirror} scale={[1, -1, 1]} />
    </>
  );
}

function Lab() {
  return (
    <>
      <color attach="background" args={["#000000"]} />
      {/* 좁고 강한 광원 → 유리 가장자리에만 날카로운 하이라이트 */}
      <Environment resolution={512} frames={1}>
        <Lightformer form="rect" intensity={14} color="#ffffff" position={[0, 7, -4]} scale={[6, 0.4, 1]} />
        <Lightformer form="rect" intensity={12} color="#ff8fd8" position={[-6, 3, 1]} rotation-y={Math.PI / 2} scale={[0.4, 5, 1]} />
        <Lightformer form="rect" intensity={12} color="#9fb4ff" position={[6, 2.5, 1]} rotation-y={-Math.PI / 2} scale={[0.4, 5, 1]} />
        <Lightformer form="rect" intensity={10} color="#d9a8ff" position={[-3, 1, -6]} scale={[3, 0.3, 1]} />
        <Lightformer form="rect" intensity={16} color="#ffffff" position={[3, 5, 6]} scale={[1.2, 1.2, 1]} />
        <Lightformer form="ring" intensity={10} color="#ffffff" position={[-2, 3, 7]} scale={0.8} />
        {/* 표면 전체의 잔 반짝임용 흰 띠 + 몸체 윤곽용 약한 배경광 */}
        {STRIPS.map(([a, y], i) => (
          <Lightformer key={i} form="rect" intensity={14} position={[Math.sin(a) * 7, y, Math.cos(a) * 7]} rotation-y={a + Math.PI} scale={[0.25, 2.2, 1]} />
        ))}
        <Lightformer form="rect" intensity={0.7} position={[0, 2, -9]} scale={[30, 12, 1]} />
      </Environment>
      <pointLight position={CORE} color="#ffc8e4" intensity={3} distance={3} />
      <GlassFlower />
      <Sparkles count={50} scale={[4.5, 4, 2]} position={[0, 2.1, 0]} size={2.2} speed={0.15} opacity={0.8} color="#ffffff" />
      <mesh rotation-x={-Math.PI / 2}>
        <planeGeometry args={[30, 30]} />
        <meshBasicMaterial color="#000000" transparent opacity={0.82} />
      </mesh>
      <EffectComposer>
        <Bloom mipmapBlur luminanceThreshold={1} luminanceSmoothing={0.3} intensity={0.6} />
        <ChromaticAberration offset={new THREE.Vector2(0.0008, 0.0006)} />
      </EffectComposer>
    </>
  );
}

/** 개발 전용: 웹 렌더를 원본 이미지와 겹쳐 비교. */
export function GlassTest() {
  const [overlay, setOverlay] = useState(0);
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null);
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-black pt-16 pb-6">
      <div className="relative" style={{ height: "calc(100vh - 140px)", aspectRatio: "1122 / 1402" }}>
        <SceneCanvas camera={{ position: CAM, fov: 27 }} gl={{ toneMapping: THREE.AgXToneMapping }}>
          <Lab />
          <OrbitControls ref={controls} target={TARGET} enablePan={false} minDistance={4} maxDistance={16} />
        </SceneCanvas>
        {/* eslint-disable-next-line @next/next/no-img-element -- 비교용 원본, 최적화 불필요 */}
        <img
          src="/dev/glass-original.png"
          alt="원본 유리꽃 이미지"
          className="pointer-events-none absolute inset-0 h-full w-full"
          style={{ opacity: overlay }}
        />
      </div>
      <div className="label flex items-center gap-6 text-silver">
        <label className="flex items-center gap-3">
          원본 겹치기
          <input type="range" min={0} max={1} step={0.05} value={overlay} onChange={(e) => setOverlay(+e.target.value)} />
        </label>
        <button className="border border-alloy px-3 py-1 hover:text-light" onClick={() => controls.current?.reset()}>
          기본 각도
        </button>
      </div>
    </main>
  );
}
