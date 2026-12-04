"use client";

import { Bounds, Environment, Lightformer, OrbitControls, useGLTF } from "@react-three/drei";
import { Suspense, useMemo, useRef, type ComponentRef } from "react";
import * as THREE from "three";
import { SceneCanvas } from "@/components/three/SceneCanvas";

/**
 * Meshy GLB에는 유리/액체 구분이 없다. metallicRoughness의 B(metalness)를 뒤집어
 * 비금속 영역을 투과(유리)로 근사한다. transmissionMap은 R 채널을 읽는다.
 */
function transmissionFromMetalness(tex: THREE.Texture): THREE.Texture | null {
  const img = tex.image as CanvasImageSource & { width: number; height: number };
  if (!img?.width) return null;
  const scale = Math.min(1, 1024 / Math.max(img.width, img.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(img.width * scale);
  canvas.height = Math.round(img.height * scale);
  const ctx = canvas.getContext("2d")!;
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const px = data.data;
  for (let i = 0; i < px.length; i += 4) px[i] = 255 - px[i + 2];
  ctx.putImageData(data, 0, 0);
  const out = new THREE.CanvasTexture(canvas);
  out.flipY = tex.flipY;
  out.channel = tex.channel;
  return out;
}

function toGlass(src: THREE.MeshStandardMaterial): THREE.MeshPhysicalMaterial {
  const mr = src.metalnessMap ?? src.roughnessMap;
  const transmissionMap = mr ? transmissionFromMetalness(mr) : null;
  return new THREE.MeshPhysicalMaterial({
    map: src.map,
    normalMap: src.normalMap,
    roughnessMap: src.roughnessMap,
    metalnessMap: src.metalnessMap,
    roughness: src.roughnessMap ? 1 : src.roughness,
    metalness: src.metalnessMap ? 1 : src.metalness,
    // 검은 배경이 비쳐 색이 죽지 않게 투과는 낮게, 텍스처 색을 그대로 살린다.
    transmission: transmissionMap ? 0.3 : 0.2,
    transmissionMap,
    thickness: 0.6,
    ior: 1.5,
    dispersion: 0.4,
    specularIntensity: 1,
    clearcoat: 1,
    clearcoatRoughness: 0.05,
    envMapIntensity: 1,
  });
}

function Model({ url }: { url: string }) {
  const { scene } = useGLTF(url);
  const model = useMemo(() => {
    const root = scene.clone(true);
    root.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (mesh.isMesh && (mesh.material as THREE.MeshStandardMaterial).isMeshStandardMaterial)
        mesh.material = toGlass(mesh.material as THREE.MeshStandardMaterial);
    });
    return root;
  }, [scene]);
  return <primitive object={model} />;
}

/** 원본 제품 사진과 같은 밝은 하이키 스튜디오. 유리 반사·굴절용 환경맵. */
function StudioEnvironment() {
  return (
    <Environment resolution={512}>
      {/* 어두운 바탕 + 밝은 스트립: 유리 가장자리에 사진 같은 하이라이트를 만든다. */}
      <color attach="background" args={["#3a3a40"]} />
      <Lightformer form="rect" intensity={4} position={[0, 4, 2]} scale={[8, 3, 1]} />
      <Lightformer form="rect" intensity={2.5} position={[-4, 1, 1]} rotation-y={Math.PI / 2} scale={[1, 8, 1]} />
      <Lightformer form="rect" intensity={2.5} position={[4, 1, 1]} rotation-y={-Math.PI / 2} scale={[1, 8, 1]} />
      <Lightformer form="rect" intensity={1.5} position={[0, 1, -4]} scale={[8, 4, 1]} />
    </Environment>
  );
}

/** 실제 생성 GLB 회전·확대·초기화 뷰어. */
export function ModelViewer({ url }: { url: string }) {
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null);
  return (
    <div className="relative h-full w-full">
      {/* Neutral 톤매핑은 ACES보다 채도를 덜 깎아 원본 이미지 색에 가깝다. */}
      <SceneCanvas
        camera={{ position: [0, 0.4, 3], fov: 35 }}
        gl={{ antialias: true, powerPreference: "high-performance", toneMapping: THREE.NeutralToneMapping }}
      >
        <color attach="background" args={["#08090b"]} />
        <ambientLight intensity={0.4} />
        <directionalLight position={[3, 5, 2]} intensity={1.2} />
        <StudioEnvironment />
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
