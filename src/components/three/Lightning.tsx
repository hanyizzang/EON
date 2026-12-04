"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, type RefObject } from "react";
import * as THREE from "three";

const BOLTS = 7; // 동시에 튀는 번개 수
const LEVELS = 4; // 중점 변위 횟수 → 본줄기 2^4 = 16 마디
const SEGS = (1 << LEVELS) * 2; // 본줄기 + 같은 길이의 곁가지
const BLUE = new THREE.Color(0.12, 0.28, 1).multiplyScalar(1.3);
const WHITE = new THREE.Color(0.75, 0.82, 1).multiplyScalar(1.5);
const VIOLET = new THREE.Color(0.45, 0.25, 1).multiplyScalar(1.3);

/** 꽃 외곽에서 공기 중으로 지지직 튀는 가는 번개. 반투명하게 스르륵 켜졌다 꺼지고, 다른 자리에서 다시 생긴다. */
export function Lightning({ body, center, visibility }: { body: THREE.Mesh; center: THREE.Vector3; visibility?: RefObject<number> }) {
  const ref = useRef<THREE.LineSegments>(null);
  // 줄기별 [시작, 끝] 시각과 밝기 1일 때의 정점 색(매 프레임 깜빡임 세기를 곱해 씀)
  const life = useRef(new Float32Array(BOLTS * 2));
  const base = useRef(new Float32Array(BOLTS * SEGS * 6));
  const { geo, origins } = useMemo(() => {
    // 꽃 중심축에서 먼 정점(잎·꽃잎 바깥쪽)만 시작점 후보로
    const pos = body.geometry.attributes.position;
    const origins: THREE.Vector3[] = [];
    for (let i = 0; i < pos.count; i += 7) {
      const v = new THREE.Vector3().fromBufferAttribute(pos, i);
      if (Math.hypot(v.x - center.x, v.z - center.z) > 0.6) origins.push(v);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(BOLTS * SEGS * 6), 3));
    geo.setAttribute("color", new THREE.BufferAttribute(new Float32Array(BOLTS * SEGS * 6), 3));
    return { geo, origins };
  }, [body, center]);

  useFrame(({ clock }) => {
    const lines = ref.current;
    if (!lines || !origins.length) return;
    (lines.material as THREE.LineBasicMaterial).opacity = 0.75 * (visibility?.current ?? 1);
    const t = clock.elapsedTime;
    const p = lines.geometry.attributes.position as THREE.BufferAttribute;
    const c = lines.geometry.attributes.color as THREE.BufferAttribute;
    const span = life.current;
    const cols = base.current;
    for (let b = 0; b < BOLTS; b++) {
      const vb = b * SEGS * 2;
      if (t < span[b * 2 + 1]) {
        // 켜져 있는 동안: 서서히 밝아졌다 사그라지며 살짝 떨림(반투명 느낌)
        const age = (t - span[b * 2]) / (span[b * 2 + 1] - span[b * 2]);
        const env = age < 0 ? 0 : Math.sin(Math.PI * age) * (0.6 + 0.4 * Math.random());
        for (let k = 0; k < SEGS * 2; k++) c.setXYZ(vb + k, cols[(vb + k) * 3] * env, cols[(vb + k) * 3 + 1] * env, cols[(vb + k) * 3 + 2] * env);
        continue;
      }
      // 다음 번개: 0.2~0.7초 쉬었다가 0.2~0.45초 동안 켜짐
      const rest = 0.2 + Math.random() * 0.5;
      span[b * 2] = t + rest;
      span[b * 2 + 1] = t + rest + 0.2 + Math.random() * 0.25;
      for (let k = 0; k < SEGS * 2; k++) c.setXYZ(vb + k, 0, 0, 0);
      const start = origins[(Math.random() * origins.length) | 0];
      const radial = new THREE.Vector3(start.x - center.x, 0, start.z - center.z).normalize();
      // 절반은 위아래로 길게, 절반은 옆(x)으로 짧게
      const side = Math.random() < 0.5;
      const out = side
        ? new THREE.Vector3(Math.sign(radial.x || 1), (Math.random() - 0.5) * 0.8, radial.z * 0.5).normalize()
        : new THREE.Vector3(radial.x * 0.2, Math.random() < 0.6 ? 1 : -1, radial.z * 0.3).normalize();
      const len = side ? 0.2 + Math.random() * 0.17 : 0.25 + Math.random() * 0.35;
      const main = jag(start, start.clone().addScaledVector(out, len), len * 0.3);
      const fork = main[(main.length * (0.3 + Math.random() * 0.3)) | 0];
      const branch = jag(fork, fork.clone().addScaledVector(out, len * 0.4).add(rand(len * 0.35)), len * 0.2);
      [main, branch].forEach((pts, s) => {
        const col = s ? VIOLET : BLUE;
        for (let k = 0; k < pts.length - 1; k++) {
          const i = vb + s * SEGS + k * 2;
          p.setXYZ(i, pts[k].x, pts[k].y, pts[k].z);
          p.setXYZ(i + 1, pts[k + 1].x, pts[k + 1].y, pts[k + 1].z);
          // 뿌리 쪽은 흰빛, 끝으로 갈수록 파랑(곁가지는 보라)으로 사그라짐
          const f = k / (pts.length - 1);
          const cc = WHITE.clone().lerp(col, Math.min(f * 1.6, 1)).multiplyScalar(1 - f * 0.8);
          cols.set([cc.r, cc.g, cc.b, cc.r, cc.g, cc.b], i * 3);
        }
      });
    }
    p.needsUpdate = true;
    c.needsUpdate = true;
  });

  return (
    <lineSegments ref={ref} geometry={geo}>
      <lineBasicMaterial vertexColors transparent opacity={0.75} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
    </lineSegments>
  );
}

const rand = (s: number) => new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(s);

/** 중점 변위로 들쭉날쭉한 번개 선(2^LEVELS + 1 점). */
function jag(a: THREE.Vector3, b: THREE.Vector3, amp: number) {
  let pts = [a.clone(), b.clone()];
  for (let l = 0; l < LEVELS; l++, amp *= 0.5) {
    const next = [pts[0]];
    for (let i = 1; i < pts.length; i++) next.push(pts[i - 1].clone().lerp(pts[i], 0.5).add(rand(amp)), pts[i]);
    pts = next;
  }
  return pts;
}
