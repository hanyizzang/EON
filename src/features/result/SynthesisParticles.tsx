"use client";

import { useFrame } from "@react-three/fiber";
import { Bloom, EffectComposer } from "@react-three/postprocessing";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { SceneCanvas } from "@/components/three/SceneCanvas";

/**
 * 기승전결(조작 없음, 단계가 바뀌면 이전 형태에서 다음 형태로 부드럽게 넘어간다):
 * gather(기) 넓게 퍼진 먼지와 느린 소용돌이 원반 →
 * ascend(승) 색마다 한 줄씩, 기울기가 다른 궤도 고리들이 돌며 점점 조여듦 →
 * crystal(전) 각진 결정으로 굳어 회전 →
 * done(결) 결정이 작아져 빛나는 구가 됨.
 */
export type SynthPhase = "gather" | "ascend" | "crystal" | "done";

const N = 4200;
const HIDDEN_Z = 30; // 아직 떠오르지 않은 입자는 카메라 뒤에 둔다
const BLEND = 2.8; // 단계 전환에 걸리는 시간(초)

function dotTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.3, "rgba(255,255,255,0.55)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

/** 가우시안으로 사그라드는 빛: 가장자리 훨씬 전에 0이 되어 경계가 보이지 않는다. */
function softTexture() {
  const size = 256;
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d")!;
  const img = g.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const d = Math.hypot(x - size / 2 + 0.5, y - size / 2 + 0.5) / (size / 2);
      const o = (y * size + x) * 4;
      img.data[o] = img.data[o + 1] = img.data[o + 2] = 255;
      img.data[o + 3] = Math.round(255 * Math.exp(-((d * 2.8) ** 2)));
    }
  }
  g.putImageData(img, 0, 0);
  return new THREE.CanvasTexture(c);
}

function mulberry(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 결정체 표면·모서리 위 점(결정화 단계 목표). 향수병이 아닌 추상 형태. */
function crystalPoints(rand: () => number) {
  const tri = new THREE.IcosahedronGeometry(1.25, 1).toNonIndexed().attributes.position;
  const faces = tri.count / 3;
  const out = new Float32Array(N * 3);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), p = new THREE.Vector3();
  for (let i = 0; i < N; i++) {
    const f = Math.floor(rand() * faces) * 3;
    a.fromBufferAttribute(tri, f);
    b.fromBufferAttribute(tri, f + 1);
    c.fromBufferAttribute(tri, f + 2);
    if (i % 2) {
      p.lerpVectors(a, rand() < 0.5 ? b : c, rand()); // 절반은 모서리에: 결정 윤곽이 선명해진다
    } else {
      let u = rand(), v = rand();
      if (u + v > 1) [u, v] = [1 - u, 1 - v];
      p.copy(a).addScaledVector(b.clone().sub(a), u).addScaledVector(c.clone().sub(a), v);
    }
    p.toArray(out, i * 3);
  }
  return out;
}

function build(colors: string[]) {
  const rand = mulberry(7);
  const G = Math.max(colors.length, 1);
  const pos = new Float32Array(N * 3), vel = new Float32Array(N * 3), col = new Float32Array(N * 3);
  const seed = new Float32Array(N * 5); // 각도, 반지름(0~1), 탄생 순서, 위상, 극각
  const strand = new Uint8Array(N), born = new Uint8Array(N);
  const c = new THREE.Color();
  for (let i = 0; i < N; i++) {
    strand[i] = i % G;
    seed.set([rand() * Math.PI * 2, rand(), rand(), rand() * Math.PI * 2, Math.acos(2 * rand() - 1)], i * 5);
    pos.set([0, 0, HIDDEN_Z], i * 3);
    c.set(colors[strand[i]] ?? "#eceff1").offsetHSL(0, 0, (rand() - 0.5) * 0.18);
    col.set([c.r, c.g, c.b], i * 3);
  }
  return { G, pos, vel, col, seed, strand, born, crystal: crystalPoints(rand) };
}

type Data = ReturnType<typeof build>;
const out = new Float32Array(3);

/** i번째 입자가 단계 phase에서 있어야 할 자리를 out에 쓴다. el: 그 단계에 들어온 뒤 지난 시간. */
function target(d: Data, phase: SynthPhase, i: number, t: number, el: number) {
  const i5 = i * 5;
  const a = d.seed[i5], r = d.seed[i5 + 1], order = d.seed[i5 + 2], ph = d.seed[i5 + 3], polar = d.seed[i5 + 4];

  if (phase === "gather") {
    const inward = 1 - 0.2 * (1 - Math.exp(-el / 40)); // 오래 머물수록 천천히 안쪽으로
    if (order > 0.62) {
      // 넓게 퍼진 먼지 껍질, 아주 느리게 돈다.
      const rr = (2.2 + r * 2.2) * inward, th = a + t * 0.03;
      out[0] = Math.sin(polar) * Math.cos(th) * rr * 1.35;
      out[1] = Math.cos(polar) * rr * 0.75 + Math.sin(t * 0.3 + ph) * 0.08;
      out[2] = Math.sin(polar) * Math.sin(th) * rr * 0.6 - 0.5;
      return;
    }
    // 두 갈래 팔을 가진 소용돌이 원반, 안쪽일수록 빨리 돈다.
    const rr = (0.3 + r ** 1.3 * 3) * inward;
    const ang = a * 0.22 + (i % 2) * Math.PI + rr * 1.8 + (t * 0.22) / (0.35 + rr);
    const x = Math.cos(ang) * rr, z = Math.sin(ang) * rr, y = Math.sin(ph + t * 0.5) * 0.06 * (1 + rr);
    out[0] = x;
    out[1] = y + z * 0.42; // 비스듬히 누운 원반
    out[2] = z * 0.9;
    return;
  }

  if (phase === "ascend") {
    // 식물 색마다 한 고리: 기울기가 서로 다른 궤도가 돌고, 시간이 갈수록 결정 크기로 조여든다.
    const tight = 1 - Math.exp(-el / 25);
    if (order > 0.55) {
      // 절반 가까이는 고리 밖에 성기게 떠서 고리 사이 간격을 띄운다.
      const rr = 1.5 + r * 1.6, th = a + t * 0.05;
      out[0] = Math.sin(polar) * Math.cos(th) * rr;
      out[1] = Math.cos(polar) * rr * 0.8;
      out[2] = Math.sin(polar) * Math.sin(th) * rr;
      return;
    }
    const rings = Math.min(Math.max(d.G, 3), 6);
    const ring = i % rings;
    const R = 0.925 - tight * 0.225 + (r - 0.5) * 0.08;
    const u = a + t * (0.3 + tight * 0.35) * (ring % 2 ? 1 : -1);
    const yaw = (ring / rings) * Math.PI * 2 + t * 0.06;
    const pitch = 1.15 + Math.sin(t * 0.125 + ring) * 0.15;
    const x = Math.cos(u) * R, z = Math.sin(u) * R, y = (polar - Math.PI / 2) * 0.045;
    const y1 = y * Math.cos(pitch) - z * Math.sin(pitch), z1 = y * Math.sin(pitch) + z * Math.cos(pitch);
    out[0] = x * Math.cos(yaw) + z1 * Math.sin(yaw);
    out[1] = y1;
    out[2] = -x * Math.sin(yaw) + z1 * Math.cos(yaw);
    return;
  }

  // 결정화(이전 그대로)와 완료(결정이 가운데 한 점으로 모여듦).
  const sc = phase === "done" ? 0.02 : 1 + Math.sin(t * 1.6 + ph) * 0.025;
  const rotY = t * 0.25, rotX = 0.35 + Math.sin(t * 0.2) * 0.25;
  const px = d.crystal[i * 3] * sc, py = d.crystal[i * 3 + 1] * sc, pz = d.crystal[i * 3 + 2] * sc;
  const x1 = px * Math.cos(rotY) + pz * Math.sin(rotY), z1 = -px * Math.sin(rotY) + pz * Math.cos(rotY);
  out[0] = x1;
  out[1] = py * Math.cos(rotX) - z1 * Math.sin(rotX);
  out[2] = py * Math.sin(rotX) + z1 * Math.cos(rotX);
}

const smooth = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));

type Clock = { phase: SynthPhase; start: number; prev: SynthPhase | null; prevStart: number };

function Formation({ colors, phase, reduce }: { colors: string[]; phase: SynthPhase; reduce: boolean }) {
  const key = colors.join(",");
  // eslint-disable-next-line react-hooks/exhaustive-deps -- 같은 색 조합이면 배열이 새로 와도 입자를 다시 만들지 않는다
  const data = useMemo(() => build(colors), [key]);
  const geom = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(data.pos, 3));
    g.setAttribute("color", new THREE.BufferAttribute(data.col, 3));
    return g;
  }, [data]);
  const sprite = useMemo(() => dotTexture(), []);
  // 시뮬레이션 버퍼·단계 시각은 매 프레임 직접 고쳐 쓴다: 렌더 값이 아니라 ref로 둔다.
  const sim = useRef(data);
  const clock = useRef<Clock>({ phase, start: 0, prev: null, prevStart: 0 });
  const points = useRef<THREE.Points>(null);
  useEffect(() => {
    sim.current = data;
  }, [data]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime * (reduce ? 0.3 : 1);
    const c = clock.current;
    if (c.phase !== phase) clock.current = { phase, start: t, prev: c.phase, prevStart: c.start };
    const { phase: cur, start, prev, prevStart } = clock.current;
    const el = t - start;
    const w = prev ? smooth(el / BLEND) : 1;
    const d = sim.current;
    const { pos, vel, seed, born } = d;

    // 기: 처음엔 몇 개만, 점점 많은 입자가 떠오른다. 이후 단계는 모두 떠 있다.
    const alive = cur === "gather" ? N * (0.08 + 0.92 * (1 - Math.exp(-el / 10))) : N;
    const k = cur === "gather" ? 1.8 : cur === "done" ? 6 : 4;
    const damp = Math.exp(-3.2 * dt);

    for (let i = 0; i < N; i++) {
      const i3 = i * 3;
      if (!born[i]) {
        if (seed[i * 5 + 2] * N >= alive) continue;
        born[i] = 1;
      }
      target(d, cur, i, t, el);
      let tx = out[0], ty = out[1], tz = out[2];
      if (w < 1 && prev) {
        target(d, prev, i, t, t - prevStart);
        tx = out[0] + (tx - out[0]) * w;
        ty = out[1] + (ty - out[1]) * w;
        tz = out[2] + (tz - out[2]) * w;
      }
      if (pos[i3 + 2] > HIDDEN_Z - 1) {
        // 막 떠오른 입자: 제자리 근처에서 나타난다.
        pos[i3] = tx + (Math.random() - 0.5) * 0.5;
        pos[i3 + 1] = ty + (Math.random() - 0.5) * 0.5;
        pos[i3 + 2] = tz + (Math.random() - 0.5) * 0.5;
      }
      vel[i3] = (vel[i3] + (tx - pos[i3]) * k * dt) * damp;
      vel[i3 + 1] = (vel[i3 + 1] + (ty - pos[i3 + 1]) * k * dt) * damp;
      vel[i3 + 2] = (vel[i3 + 2] + (tz - pos[i3 + 2]) * k * dt) * damp;
      pos[i3] += vel[i3] * dt;
      pos[i3 + 1] += vel[i3 + 1] * dt;
      pos[i3 + 2] += vel[i3 + 2] * dt;
    }
    if (points.current) {
      points.current.geometry.attributes.position.needsUpdate = true;
      // 완료: 가운데로 모이면서 흐려져 사라진다(그 자리에서 빛이 자라난다).
      const mat = points.current.material as THREE.PointsMaterial;
      mat.opacity = cur === "done" ? 1 - smooth((el - 0.6) / 1.2) : 1;
    }
  });

  return (
    <points ref={points} geometry={geom} frustumCulled={false}>
      <pointsMaterial size={0.028} map={sprite} vertexColors transparent depthWrite={false} blending={THREE.AdditiveBlending} sizeAttenuation />
    </points>
  );
}

/** 결정화 단계의 희미한 결정 윤곽선. 완료 때 결정과 함께 줄어들며 사라진다. */
function CrystalWire({ phase, reduce }: { phase: SynthPhase; reduce: boolean }) {
  const ref = useRef<THREE.LineSegments>(null);
  const geom = useMemo(() => new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(1.25, 1)), []);
  const since = useRef<number | null>(null);
  useFrame((state, dt) => {
    const l = ref.current;
    if (!l) return;
    const t = state.clock.elapsedTime * (reduce ? 0.3 : 1);
    l.rotation.set(0.35 + Math.sin(t * 0.2) * 0.25, t * 0.25, 0, "XYZ");
    l.scale.setScalar(l.scale.x + ((phase === "done" ? 0.02 : 1) - l.scale.x) * Math.min(1, dt * 1.2));
    // 입자가 결정 자리에 앉은 뒤(약 2초) 투명에서 천천히 선명해진다. 완료 때는 빠르게 사라진다.
    if (phase !== "crystal") since.current = null;
    else since.current ??= t;
    const shown = since.current === null ? 0 : smooth((t - since.current - 2) / 7) * 0.16;
    const mat = l.material as THREE.LineBasicMaterial;
    mat.opacity = phase === "crystal" ? shown : mat.opacity * Math.exp(-dt * 2.5);
    l.visible = mat.opacity > 0.005;
  });
  return (
    <lineSegments ref={ref} geometry={geom}>
      <lineBasicMaterial color="#eceff1" transparent opacity={0} depthWrite={false} />
    </lineSegments>
  );
}

/** 완료: 줄어든 결정 자리에 빛나는 구가 차오른다. */
function Orb({ phase }: { phase: SynthPhase }) {
  const light = useRef<THREE.Sprite>(null);
  const glow = useMemo(() => softTexture(), []);
  const since = useRef<number | null>(null);
  useFrame((state) => {
    if (phase !== "done") {
      since.current = null;
      light.current?.scale.setScalar(0);
      return;
    }
    since.current ??= state.clock.elapsedTime;
    const el = state.clock.elapsedTime - since.current;
    // 입자가 흐려질 즈음 한 점에서 시작해 하얀 빛이 천천히 커진다.
    light.current?.scale.setScalar(0.05 + 1.9 * smooth((el - 1.2) / 2.2));
  });
  return (
    <sprite ref={light} scale={0}>
      <spriteMaterial map={glow} color="#ffffff" opacity={0.85} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
    </sprite>
  );
}

/** 카메라가 천천히 떠돈다(장면은 화면 정중앙). */
function Drift({ reduce }: { reduce: boolean }) {
  useFrame((state) => {
    if (reduce) return;
    const t = state.clock.elapsedTime;
    state.camera.position.set(Math.sin(t * 0.13) * 0.5, Math.sin(t * 0.09) * 0.25, 7);
    state.camera.lookAt(0, 0, 0);
  });
  return null;
}

/** 조작 없는 형성 애니메이션. colors: 고른 식물들의 색(입자 색·궤도 고리). */
export function SynthesisParticles({ colors, phase, reduce }: { colors: string[]; phase: SynthPhase; reduce: boolean }) {
  return (
    <div className="pointer-events-none absolute inset-0">
      <SceneCanvas camera={{ position: [0, 0, 7], fov: 45 }}>
        <Drift reduce={reduce} />
        <Formation colors={colors} phase={phase} reduce={reduce} />
        <CrystalWire phase={phase} reduce={reduce} />
        <Orb phase={phase} />
        {!reduce && (
          <EffectComposer>
            <Bloom mipmapBlur intensity={0.7} luminanceThreshold={0.15} />
          </EffectComposer>
        )}
      </SceneCanvas>
    </div>
  );
}
