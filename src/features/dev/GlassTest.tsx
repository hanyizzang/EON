"use client";

import { OrbitControls, Sparkles } from "@react-three/drei";
import { Bloom, ChromaticAberration, EffectComposer } from "@react-three/postprocessing";
import { type ComponentRef, useRef, useState } from "react";
import * as THREE from "three";
import { SceneCanvas } from "@/components/three/SceneCanvas";
import { GlassEnvironment, MirrorFloor, PlantModel } from "@/components/three/Specimen";

// Blender 렌더 카메라와 동일 (Blender Z-up → three Y-up)
const CAM: [number, number, number] = [0, 2.3, 8.6];
const TARGET: [number, number, number] = [0, 1.75, 0];

function Lab({ model }: { model: string }) {
  return (
    <>
      {/* 순수 검정 배경 + 페이지도 검정 → 경계 없이 객체만 보임.
          ponytail: 투명(alpha) 캔버스는 Bloom/투과와 충돌해 유리가 탁해짐. 검정 아닌 배경 위에 띄울 때 재검토 */}
      <color attach="background" args={["#000000"]} />
      <GlassEnvironment />
      <PlantModel model={model} />
      <Sparkles count={50} scale={[4.5, 4, 2]} position={[0, 2.1, 0]} size={2.2} speed={0.15} opacity={0.8} color="#ffffff" />
      <MirrorFloor />
      <EffectComposer>
        {/* radius 작게: 코어 빛이 배경으로 번지지 않게 */}
        <Bloom mipmapBlur radius={0.4} luminanceThreshold={1} luminanceSmoothing={0.2} intensity={0.5} />
        <ChromaticAberration offset={new THREE.Vector2(0.0008, 0.0006)} />
      </EffectComposer>
    </>
  );
}

/** 개발 전용: 웹 렌더를 원본 이미지와 겹쳐 비교. */
export function GlassTest({ model }: { model: string }) {
  const [overlay, setOverlay] = useState(0);
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null);
  return (
    <main className="fixed inset-0 bg-black">
      {/* 전체 화면 투명 캔버스: 틀 없이 객체만 떠 보이게 */}
      <SceneCanvas camera={{ position: CAM, fov: 27 }} gl={{ toneMapping: THREE.AgXToneMapping }}>
        <Lab model={model} />
        <OrbitControls ref={controls} target={TARGET} enablePan={false} minDistance={4} maxDistance={16} />
      </SceneCanvas>
      {/* 세로 fov 고정이라 화면 높이에 맞춘 원본과 프레이밍이 일치 */}
      {/* eslint-disable-next-line @next/next/no-img-element -- 비교용 원본, 최적화 불필요 */}
      <img
        src="/dev/glass-original.png"
        alt="원본 유리꽃 이미지"
        className="pointer-events-none absolute top-0 left-1/2 h-full -translate-x-1/2"
        style={{ opacity: overlay, aspectRatio: "1122 / 1402" }}
      />
      <div className="label absolute bottom-6 left-1/2 flex -translate-x-1/2 items-center gap-6 whitespace-nowrap text-silver">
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
