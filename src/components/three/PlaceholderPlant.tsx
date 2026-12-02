"use client";

/**
 * PLACEHOLDER 식물 — 최종 Blender GLB가 확정되기 전 사용하는 절차적 3D.
 * 식물마다 실루엣·조직·움직임을 다르게 만들어 세계관의 방향만 보여 준다.
 * 최종 에셋으로 교체 시 이 컴포넌트를 useGLTF 로더로 바꾸면 된다.
 */

import { MeshDistortMaterial } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import type { PlantForm } from "@/data/catalog";

type Props = { form: PlantForm; color: string; active?: boolean };

const BLOOM_Y = 2.55;

function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function Stem({ color }: { color: string }) {
  const geo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.06, 0.8, 0.02),
      new THREE.Vector3(-0.05, 1.7, -0.03),
      new THREE.Vector3(0, BLOOM_Y - 0.25, 0),
    ]);
    return new THREE.TubeGeometry(curve, 48, 0.028, 8, false);
  }, []);
  return (
    <mesh geometry={geo}>
      <meshStandardMaterial color={color} roughness={0.55} metalness={0.3} emissive={color} emissiveIntensity={0.05} />
    </mesh>
  );
}

function Crystal({ color }: { color: string }) {
  const shards = useMemo(() => {
    const r = seeded(11);
    return Array.from({ length: 9 }, (_, i) => {
      const a = (i / 9) * Math.PI * 2;
      const tilt = 0.5 + r() * 0.5;
      return { a, tilt, len: 0.55 + r() * 0.5 };
    });
  }, []);
  return (
    <group>
      {shards.map((s, i) => (
        <mesh
          key={`l${i}`}
          rotation={[Math.sin(s.a) * s.tilt, 0, Math.cos(s.a) * s.tilt]}
          scale={[0.55, s.len * 3.2, 0.55]}
          position={[0, 0, 0]}
        >
          <octahedronGeometry args={[0.16, 0]} />
          <meshPhysicalMaterial color={color} transmission={0.95} thickness={0.4} roughness={0.08} ior={1.5} />
        </mesh>
      ))}
    </group>
  );
}

function Fluid({ color }: { color: string }) {
  return (
    <mesh scale={[0.62, 0.78, 0.62]}>
      <icosahedronGeometry args={[1, 32]} />
      <MeshDistortMaterial color={color} distort={0.42} speed={1.4} roughness={0.04} metalness={0.15} transparent opacity={0.9} />
    </mesh>
  );
}

function Alloy({ color }: { color: string }) {
  return (
    <group>
      {Array.from({ length: 7 }, (_, i) => {
        const a = (i / 7) * Math.PI * 2;
        return (
          <group key={i} rotation={[0, a, 0]}>
            <mesh position={[0.32, 0.05, 0]} rotation={[0, 0, -0.75]} scale={[0.42, 0.06, 0.2]}>
              <sphereGeometry args={[1, 24, 16]} />
              <meshStandardMaterial color={color} metalness={1} roughness={i % 2 ? 0.55 : 0.18} />
            </mesh>
          </group>
        );
      })}
      <mesh>
        <torusKnotGeometry args={[0.16, 0.025, 120, 12, 2, 5]} />
        <meshStandardMaterial color="#e8edf2" metalness={1} roughness={0.08} />
      </mesh>
    </group>
  );
}

function Mist({ color }: { color: string }) {
  const ref = useRef<THREE.Points>(null);
  const positions = useMemo(() => {
    const r = seeded(7);
    const n = 1800;
    const arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const u = r() * Math.PI * 2;
      const v = Math.acos(2 * r() - 1);
      const rad = 0.35 + Math.pow(r(), 0.6) * 0.5;
      arr[i * 3] = Math.sin(v) * Math.cos(u) * rad;
      arr[i * 3 + 1] = Math.cos(v) * rad * 0.8;
      arr[i * 3 + 2] = Math.sin(v) * Math.sin(u) * rad;
    }
    return arr;
  }, []);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t = clock.elapsedTime;
    ref.current.rotation.y = t * 0.08;
    const s = 1 + Math.sin(t * 0.7) * 0.08;
    ref.current.scale.set(s, s, s);
  });
  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial color={color} size={0.022} transparent opacity={0.75} depthWrite={false} sizeAttenuation />
    </points>
  );
}

function Lumen({ color }: { color: string }) {
  const core = useRef<THREE.MeshStandardMaterial>(null);
  useFrame(({ clock }) => {
    if (core.current) core.current.emissiveIntensity = 2.2 + Math.sin(clock.elapsedTime * 1.3) * 0.8;
  });
  return (
    <group>
      <mesh scale={0.2}>
        <sphereGeometry args={[1, 32, 32]} />
        <meshStandardMaterial ref={core} color={color} emissive={color} emissiveIntensity={2.5} toneMapped={false} />
      </mesh>
      {Array.from({ length: 6 }, (_, i) => (
        <group key={i} rotation={[0, (i / 6) * Math.PI * 2, 0]}>
          <mesh position={[0.28, 0.12, 0]} rotation={[0, 0, -1]} scale={[0.36, 0.03, 0.18]}>
            <sphereGeometry args={[1, 24, 16]} />
            <meshPhysicalMaterial color={color} transmission={0.7} roughness={0.25} thickness={0.2} emissive={color} emissiveIntensity={0.25} />
          </mesh>
        </group>
      ))}
      <pointLight color={color} intensity={3} distance={3} />
    </group>
  );
}

function Resin({ color }: { color: string }) {
  return (
    <group>
      <mesh scale={[0.5, 0.62, 0.5]}>
        <icosahedronGeometry args={[1, 24]} />
        <MeshDistortMaterial
          color={color}
          distort={0.25}
          speed={0.5}
          roughness={0.12}
          transmission={0.75}
          thickness={1.4}
          transparent
          opacity={0.95}
        />
      </mesh>
      {[[-0.32, -0.42, 0.12], [0.28, -0.5, -0.1], [0.05, -0.62, 0.24]].map((p, i) => (
        <mesh key={i} position={p as [number, number, number]} scale={[0.09, 0.16, 0.09]}>
          <sphereGeometry args={[1, 16, 16]} />
          <meshPhysicalMaterial color={color} transmission={0.8} roughness={0.1} thickness={0.5} />
        </mesh>
      ))}
    </group>
  );
}

function Veil({ color }: { color: string }) {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    ref.current.children.forEach((c, i) => {
      c.rotation.z = Math.sin(clock.elapsedTime * 0.6 + i) * 0.12;
    });
  });
  return (
    <group ref={ref}>
      {Array.from({ length: 9 }, (_, i) => (
        <group key={i} rotation={[0, (i / 9) * Math.PI * 2, 0]}>
          <mesh position={[0.34, 0.1, 0]} rotation={[0.2, 0, -0.55]}>
            <circleGeometry args={[0.42, 48, 0, Math.PI]} />
            <meshPhysicalMaterial
              color={color}
              side={THREE.DoubleSide}
              transparent
              opacity={0.32}
              roughness={0.2}
              iridescence={1}
              iridescenceIOR={1.6}
              depthWrite={false}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function Filament({ color }: { color: string }) {
  const ref = useRef<THREE.LineSegments>(null);
  const positions = useMemo(() => {
    const r = seeded(23);
    const segs: number[] = [];
    for (let f = 0; f < 220; f++) {
      const a = r() * Math.PI * 2;
      const up = 0.2 + r() * 1.1;
      const len = 0.5 + r() * 0.5;
      let prev = [0, 0, 0];
      for (let k = 1; k <= 10; k++) {
        const t = (k / 10) * len;
        const p = [Math.cos(a) * t, Math.sin(up) * t - t * t * 0.45, Math.sin(a) * t];
        segs.push(...prev, ...p);
        prev = p;
      }
    }
    return new Float32Array(segs);
  }, []);
  useFrame(({ clock }) => {
    if (ref.current) ref.current.rotation.y = Math.sin(clock.elapsedTime * 0.25) * 0.25;
  });
  return (
    <lineSegments ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <lineBasicMaterial color={color} transparent opacity={0.7} />
    </lineSegments>
  );
}

function Porous({ color }: { color: string }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const count = 420;
  const matrices = useMemo(() => {
    const out: THREE.Matrix4[] = [];
    const golden = Math.PI * (3 - Math.sqrt(5));
    const r = seeded(5);
    for (let i = 0; i < count; i++) {
      const y = 1 - (i / (count - 1)) * 2;
      const rad = Math.sqrt(1 - y * y);
      const th = golden * i;
      if (r() < 0.28) continue; // 공극
      const m = new THREE.Matrix4();
      const s = 0.05 + r() * 0.05;
      m.compose(
        new THREE.Vector3(Math.cos(th) * rad * 0.55, y * 0.5, Math.sin(th) * rad * 0.55),
        new THREE.Quaternion(),
        new THREE.Vector3(s, s, s),
      );
      out.push(m);
    }
    return out;
  }, []);
  return (
    <instancedMesh
      ref={(m) => {
        ref.current = m;
        if (m) {
          matrices.forEach((mat, i) => m.setMatrixAt(i, mat));
          m.instanceMatrix.needsUpdate = true;
        }
      }}
      args={[undefined, undefined, matrices.length]}
    >
      <dodecahedronGeometry args={[1, 0]} />
      <meshStandardMaterial color={color} roughness={0.95} metalness={0.05} />
    </instancedMesh>
  );
}

function Orbit({ color }: { color: string }) {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    ref.current.children.forEach((ring, i) => {
      ring.rotation.y = clock.elapsedTime * (0.25 + i * 0.07) * (i % 2 ? -1 : 1);
    });
  });
  return (
    <group>
      <mesh scale={0.16}>
        <sphereGeometry args={[1, 32, 32]} />
        <meshStandardMaterial color={color} metalness={0.6} roughness={0.2} emissive={color} emissiveIntensity={0.4} />
      </mesh>
      <group ref={ref}>
        {[0.38, 0.56, 0.74].map((rad, i) => (
          <group key={i} rotation={[0.35 * (i - 1), 0, 0.2 * i]}>
            {Array.from({ length: 6 + i * 3 }, (_, k) => {
              const a = (k / (6 + i * 3)) * Math.PI * 2;
              return (
                <mesh key={k} position={[Math.cos(a) * rad, 0, Math.sin(a) * rad]} rotation={[a, a * 2, 0]} scale={0.045 + (k % 3) * 0.015}>
                  <tetrahedronGeometry args={[1, 0]} />
                  <meshPhysicalMaterial color={color} roughness={0.15} metalness={0.3} transmission={0.4} thickness={0.3} />
                </mesh>
              );
            })}
          </group>
        ))}
      </group>
    </group>
  );
}

const BLOOMS: Record<PlantForm, (p: { color: string }) => React.ReactElement> = {
  crystal: Crystal,
  fluid: Fluid,
  alloy: Alloy,
  mist: Mist,
  lumen: Lumen,
  resin: Resin,
  veil: Veil,
  filament: Filament,
  porous: Porous,
  orbit: Orbit,
};

export function PlaceholderPlant({ form, color, active }: Props) {
  const bloom = useRef<THREE.Group>(null);
  const Bloom = BLOOMS[form];
  useFrame(({ clock }, dt) => {
    if (!bloom.current) return;
    bloom.current.position.y = BLOOM_Y + Math.sin(clock.elapsedTime * 0.8) * 0.03;
    const target = active ? 1.62 : 1.5;
    const s = THREE.MathUtils.damp(bloom.current.scale.x, target, 4, dt);
    bloom.current.scale.setScalar(s);
  });
  return (
    <group>
      <Stem color={color} />
      <group ref={bloom} position={[0, BLOOM_Y, 0]} scale={1.5}>
        <Bloom color={color} />
      </group>
    </group>
  );
}
