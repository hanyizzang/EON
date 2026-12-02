"use client";

import { Canvas, type CanvasProps } from "@react-three/fiber";
import { useEffect, useState } from "react";

function hasWebGL() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

/** WebGL 미지원 시 정적 안내로 대체하는 공용 Canvas. */
export function SceneCanvas({ children, ...props }: CanvasProps) {
  const [ok, setOk] = useState<boolean | null>(null);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- 브라우저 기능 감지는 마운트 후에만 가능
  useEffect(() => setOk(hasWebGL()), []);
  if (ok === null) return null;
  if (!ok)
    return (
      <div className="flex h-full w-full items-center justify-center">
        <p className="max-w-sm text-center text-sm text-silver">
          이 브라우저에서 WebGL을 사용할 수 없어 3D 장면을 표시하지 못했습니다. Chrome 또는 Edge 최신 버전에서 하드웨어 가속을 켜 주세요.
        </p>
      </div>
    );
  return (
    <Canvas dpr={[1, 2]} gl={{ antialias: true, powerPreference: "high-performance" }} {...props}>
      {children}
    </Canvas>
  );
}
