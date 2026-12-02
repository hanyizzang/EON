"use client";
/* eslint-disable react-hooks/immutability, react-hooks/purity -- R3F: useFrame에서 렌더 밖 GPU 버퍼·uniform을 직접 갱신하는 표준 방식, 입자 초기 배치는 1회 무작위 */

import { useFrame } from "@react-three/fiber";
import { Bloom, EffectComposer } from "@react-three/postprocessing";
import gsap from "gsap";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { SceneCanvas } from "@/components/three/SceneCanvas";
import { getIngredient, getPlant } from "@/data/catalog";
import { fusionFragment, fusionVertex } from "@/shaders/fusion";

export type FusionPhase = "collection" | "reaction" | "fusion" | "formation" | "halted";

type Progress = { collect: number; react: number; fuse: number; form: number };

/** 선택 향료를 경량 인스턴스 입자로 표현(50종이어도 고해상도 모델을 로딩하지 않음). */
function Particles({ ids, p, reduced }: { ids: string[]; p: React.RefObject<Progress>; reduced: boolean }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const per = Math.max(24, Math.min(120, Math.floor(1500 / Math.max(1, ids.length))));
  const data = useMemo(() => {
    const golden = Math.PI * (3 - Math.sqrt(5));
    const items: { home: THREE.Vector3; center: THREE.Vector3; jitter: THREE.Vector3; seed: number; color: THREE.Color }[] = [];
    ids.forEach((id, k) => {
      const ing = getIngredient(id)!;
      const plant = getPlant(ing.plantId)!;
      const y = ids.length === 1 ? 0 : 1 - (k / (ids.length - 1)) * 2;
      const r = Math.sqrt(1 - y * y);
      const center = new THREE.Vector3(Math.cos(golden * k) * r, y, Math.sin(golden * k) * r).multiplyScalar(ids.length === 1 ? 0 : 1.9);
      const base = new THREE.Color(plant.color).offsetHSL(((Number(id.slice(-1)) - 3) * 0.02), 0, 0);
      for (let i = 0; i < per; i++) {
        const seed = Math.random();
        const dir = new THREE.Vector3().randomDirection();
        items.push({
          home: dir.clone().multiplyScalar(7 + Math.random() * 6),
          center,
          jitter: new THREE.Vector3().randomDirection().multiplyScalar(0.15 + Math.random() * 0.45),
          seed,
          color: base.clone().offsetHSL(0, 0, (seed - 0.5) * 0.2),
        });
      }
    });
    return items;
  }, [ids, per]);

  useEffect(() => {
    const m = mesh.current;
    if (!m) return;
    data.forEach((d, i) => m.setColorAt(i, d.color));
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, [data]);

  const tmp = useMemo(() => ({ o: new THREE.Object3D(), v: new THREE.Vector3(), c: new THREE.Vector3() }), []);
  useFrame(({ clock }) => {
    const m = mesh.current;
    const pr = p.current;
    if (!m || !pr) return;
    const t = reduced ? 0 : clock.elapsedTime;
    for (let i = 0; i < data.length; i++) {
      const d = data[i];
      tmp.c.copy(d.center).add(d.jitter);
      tmp.v.copy(d.home).lerp(tmp.c, pr.collect);
      // 반응: 소용돌이와 떨림
      const ang = t * (0.4 + d.seed * 0.8) * pr.react;
      const cs = Math.cos(ang), sn = Math.sin(ang);
      const x = tmp.v.x * cs - tmp.v.z * sn;
      tmp.v.z = tmp.v.x * sn + tmp.v.z * cs;
      tmp.v.x = x;
      tmp.v.y += Math.sin(t * 2 + d.seed * 20) * 0.12 * pr.react;
      // 융합: 코어 표면으로 수렴
      tmp.v.lerp(tmp.c.copy(tmp.v).normalize().multiplyScalar(0.95), pr.fuse);
      const s = (0.045 + d.seed * 0.06) * (1 - pr.fuse * 0.7) * (1 - pr.form);
      tmp.o.position.copy(tmp.v);
      tmp.o.rotation.set(t + d.seed * 6, t * 0.7, 0);
      tmp.o.scale.setScalar(s);
      tmp.o.updateMatrix();
      m.setMatrixAt(i, tmp.o.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, data.length]}>
      <icosahedronGeometry args={[1, 0]} />
      <meshBasicMaterial toneMapped={false} transparent opacity={0.9} />
    </instancedMesh>
  );
}

function Core({ colors, p, reduced }: { colors: string[]; p: React.RefObject<Progress>; reduced: boolean }) {
  const ref = useRef<THREE.Mesh>(null);
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uAmp: { value: 0.1 },
      uOpacity: { value: 0 },
      uColorA: { value: new THREE.Color(colors[0]) },
      uColorB: { value: new THREE.Color(colors[1] ?? colors[0]) },
      uColorC: { value: new THREE.Color(colors[2] ?? colors[0]) },
    }),
    [colors],
  );
  useFrame(({ clock }) => {
    const pr = p.current;
    if (!pr || !ref.current) return;
    uniforms.uTime.value = reduced ? 0 : clock.elapsedTime;
    uniforms.uAmp.value = 0.08 + pr.react * 0.18 + pr.fuse * 0.12;
    uniforms.uOpacity.value = Math.max(pr.react * 0.25, pr.fuse) * (1 - pr.form);
    const s = 0.4 + pr.react * 0.25 + pr.fuse * 0.45 - pr.form * 0.8;
    ref.current.scale.setScalar(Math.max(0.001, s));
    ref.current.rotation.y = reduced ? 0 : clock.elapsedTime * 0.15;
  });
  return (
    <mesh ref={ref}>
      <icosahedronGeometry args={[1, 64]} />
      <shaderMaterial vertexShader={fusionVertex} fragmentShader={fusionFragment} uniforms={uniforms} transparent depthWrite={false} />
    </mesh>
  );
}

function Rig({ reduced }: { reduced: boolean }) {
  useFrame(({ camera, pointer, clock }) => {
    const t = reduced ? 0 : clock.elapsedTime;
    camera.position.x = THREE.MathUtils.lerp(camera.position.x, pointer.x * 0.8 + Math.sin(t * 0.1) * 0.4, 0.03);
    camera.position.y = THREE.MathUtils.lerp(camera.position.y, pointer.y * 0.5, 0.03);
    camera.lookAt(0, 0, 0);
  });
  return null;
}

export function FusionScene({ ingredientIds, phase }: { ingredientIds: string[]; phase: FusionPhase }) {
  const progress = useRef<Progress>({ collect: 0, react: 0, fuse: 0, form: 0 });
  const reduced = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const colors = useMemo(() => {
    const set = [...new Set(ingredientIds.map((id) => getPlant(getIngredient(id)!.plantId)!.color))];
    return set.length ? set.slice(0, 3) : ["#a4adb5"];
  }, [ingredientIds]);

  useEffect(() => {
    const p = progress.current;
    const d = reduced ? 0.3 : 1;
    const tl = gsap.timeline();
    if (phase === "collection") tl.to(p, { collect: 1, duration: 3.2 * d, ease: "power3.inOut" }).to(p, { react: 1, duration: 2.5 * d, ease: "sine.inOut" });
    if (phase === "reaction") tl.to(p, { collect: 1, react: 1, duration: 2.5 * d, ease: "sine.inOut" });
    if (phase === "fusion") tl.to(p, { collect: 1, react: 1, duration: 1 * d }).to(p, { fuse: 1, duration: 3 * d, ease: "power2.inOut" });
    if (phase === "formation") tl.to(p, { collect: 1, react: 1, fuse: 1, duration: 0.8 * d }).to(p, { form: 1, duration: 1.6 * d, ease: "power2.in" });
    if (phase === "halted") tl.to(p, { collect: 1, react: 0.25, fuse: 0, form: 0, duration: 3 * d, ease: "power3.inOut" });
    return () => {
      tl.kill();
    };
  }, [phase, reduced]);

  return (
    <SceneCanvas camera={{ position: [0, 0, 8], fov: 42 }}>
      <color attach="background" args={["#08090b"]} />
      <ambientLight intensity={0.4} />
      <pointLight position={[4, 4, 6]} intensity={40} />
      <pointLight position={[-5, -2, 3]} intensity={18} color={colors[0]} />
      <Particles ids={ingredientIds} p={progress} reduced={reduced} />
      <Core colors={colors} p={progress} reduced={reduced} />
      <Rig reduced={reduced} />
      <EffectComposer>
        <Bloom intensity={0.55} luminanceThreshold={0.55} luminanceSmoothing={0.3} mipmapBlur />
      </EffectComposer>
    </SceneCanvas>
  );
}
