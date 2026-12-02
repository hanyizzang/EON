"use client";

import { Environment, Lightformer } from "@react-three/drei";

/** 네트워크 HDRI 없이 만드는 연구소 조명 환경(유리·금속 반사용). */
export function StudioLights() {
  return (
    <>
      <ambientLight intensity={0.35} />
      <directionalLight position={[3, 8, 4]} intensity={1.1} />
      <Environment resolution={256} frames={1}>
        <Lightformer form="rect" intensity={2} position={[0, 6, -4]} scale={[12, 2, 1]} />
        <Lightformer form="rect" intensity={1.2} position={[-6, 2, 2]} rotation-y={Math.PI / 2} scale={[8, 1, 1]} />
        <Lightformer form="rect" intensity={0.8} position={[6, 2, 2]} rotation-y={-Math.PI / 2} scale={[8, 0.6, 1]} />
        <Lightformer form="ring" intensity={0.6} position={[0, 4, 6]} scale={3} />
      </Environment>
    </>
  );
}
