"use client";

import { Bounds, OrbitControls, useGLTF } from "@react-three/drei";
import { Suspense, useRef, type ComponentRef } from "react";
import { SceneCanvas } from "@/components/three/SceneCanvas";
import { StudioLights } from "@/components/three/StudioLights";

function Model({ url }: { url: string }) {
  const { scene } = useGLTF(url);
  return <primitive object={scene} />;
}

/** 실제 생성 GLB 회전·확대·초기화 뷰어. */
export function ModelViewer({ url }: { url: string }) {
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null);
  return (
    <div className="relative h-full w-full">
      <SceneCanvas camera={{ position: [0, 0.4, 3], fov: 35 }}>
        <color attach="background" args={["#0d0f12"]} />
        <StudioLights />
        <Suspense fallback={null}>
          <Bounds fit clip observe margin={1.25}>
            <Model url={url} />
          </Bounds>
        </Suspense>
        <OrbitControls ref={controls} makeDefault enablePan={false} minDistance={0.5} maxDistance={8} />
      </SceneCanvas>
      <button
        onClick={() => controls.current?.reset()}
        className="absolute bottom-4 right-4 font-mono text-[10px] tracking-[0.2em] text-silver hover:text-light"
      >
        RESET VIEW
      </button>
    </div>
  );
}
