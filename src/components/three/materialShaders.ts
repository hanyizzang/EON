import type * as THREE from "three";

/**
 * 소재별 질감 셰이더. GLB(glTF)는 볼륨·움직이는 노이즈 재질을 담지 못하므로
 * MeshPhysicalMaterial에 코드를 덧붙여 웹에서 만든다 (onBeforeCompile).
 *
 * 쓸 수 있는 값: vObj(모델 공간 좌표, 식물 높이 0~3.6), h(높이 0~1), fres(가장자리 1·정면 0), uTime(초).
 * frag 코드는 조명 계산 직전에 실행되어 normal·roughnessFactor·diffuseColor·totalEmissiveRadiance를 바꿀 수 있다.
 */
export type MaterialShader = { vert?: string; frag: string };

export const uTime = { value: 0 };

// Ashima 3D simplex noise (MIT) + fbm
const NOISE = /* glsl */ `
vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 permute(vec4 x){return mod289(((x*34.0)+10.0)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1.0/6.0,1.0/3.0); const vec4 D=vec4(0.0,0.5,1.0,2.0);
  vec3 i=floor(v+dot(v,C.yyy)); vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz); vec3 l=1.0-g; vec3 i1=min(g.xyz,l.zxy); vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx; vec3 x2=x0-i2+C.yyy; vec3 x3=x0-D.yyy;
  i=mod289(i);
  vec4 p=permute(permute(permute(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));
  float n_=0.142857142857; vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.0*floor(p*ns.z*ns.z); vec4 x_=floor(j*ns.z); vec4 y_=floor(j-7.0*x_);
  vec4 x=x_*ns.x+ns.yyyy; vec4 y=y_*ns.x+ns.yyyy; vec4 h=1.0-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy); vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.0+1.0; vec4 s1=floor(b1)*2.0+1.0; vec4 sh=-step(h,vec4(0.0));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy; vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x); vec3 p1=vec3(a0.zw,h.y); vec3 p2=vec3(a1.xy,h.z); vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=norm.x; p1*=norm.y; p2*=norm.z; p3*=norm.w;
  vec4 m=max(0.5-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0); m=m*m;
  return 105.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}
float fbm(vec3 p){ return 0.5*snoise(p)+0.25*snoise(p*2.03+17.0)+0.125*snoise(p*4.01+31.0); }
`;

export const SHADERS: Record<string, MaterialShader> = {
  // 불: 투과 없이 스스로 타오름. 위로 흐르는 노이즈가 붉은→주황→노랑 열기를 만들고 가장자리가 더 뜨겁다
  fire: {
    vert: `transformed += normal * snoise(position * 2.0 + vec3(0.0, -uTime * 1.5, 0.0)) * 0.025;`,
    frag: `
      float n = fbm(vObj * 2.2 + vec3(0.0, -uTime * 1.4, 0.0));
      float heat = clamp(0.22 + 0.75 * n + 0.4 * fres + 0.1 * h, 0.0, 1.0);
      vec3 col = mix(vec3(0.6, 0.02, 0.0), vec3(1.0, 0.25, 0.0), smoothstep(0.25, 0.65, heat));
      col = mix(col, vec3(1.0, 0.82, 0.38), smoothstep(0.72, 1.0, heat));
      totalEmissiveRadiance = col * (0.5 + 1.9 * heat);
      diffuseColor.rgb *= 0.15;`,
  },
  // 연기: 반투명하게 흩어짐. 정면은 거의 비고 가장자리만 짙으며, 노이즈가 천천히 흘러 경계가 사라졌다 생긴다
  smoke: {
    vert: `transformed += normal * snoise(position * 1.5 + vec3(uTime * 0.2, uTime * 0.3, 0.0)) * 0.05;`,
    frag: `
      float n = fbm(vObj * 1.6 + vec3(uTime * 0.12, uTime * 0.22, 0.0));
      float a = clamp(fres * 1.1 + n * 0.45 + 0.06, 0.0, 1.0) * smoothstep(-0.35, 0.25, n);
      diffuseColor.a = a * 0.8;
      totalEmissiveRadiance = vec3(0.55, 0.5, 0.95) * (0.12 + 0.7 * fres) * (0.7 + 0.6 * n);`,
  },
  // 전기: 어두운 몸체 위로 잎맥 같은 방전선이 흐르고 깜빡인다
  electric: {
    frag: `
      vec3 p = vObj * 1.5 + vec3(0.0, uTime * 0.6, 0.0);
      float v1 = pow(1.0 - abs(snoise(p)), 45.0);
      float v2 = pow(1.0 - abs(snoise(p * 2.1 + vec3(7.0, -uTime * 1.3, 0.0))), 60.0);
      float flick = 0.65 + 0.35 * step(0.2, snoise(vec3(uTime * 9.0, 3.0, 0.0)));
      totalEmissiveRadiance = (vec3(0.5, 0.42, 1.0) * v1 * 6.0 + vec3(0.75, 0.85, 1.0) * v2 * 5.0) * flick
        + vec3(0.22, 0.14, 0.8) * (0.35 + 1.5 * fres);`,
  },
  // 물: 투과는 유지, 표면 굴곡이 계속 흘러 굴절이 출렁인다
  water: {
    frag: `
      vec3 q = vObj * 3.0 + vec3(0.0, uTime * 0.5, uTime * 0.3);
      normal = normalize(normal + 0.28 * vec3(snoise(q), snoise(q + 11.0), snoise(q + 23.0)));
      totalEmissiveRadiance += vec3(0.1, 0.6, 0.75) * fres * 0.55;`,
  },
  // 얼음: 서리 낀 거친 면 + 내부 균열선이 차갑게 빛남
  ice: {
    frag: `
      float frost = fbm(vObj * 9.0);
      roughnessFactor = clamp(0.03 + 0.55 * smoothstep(-0.1, 0.6, frost), 0.0, 1.0);
      float crack = pow(1.0 - abs(snoise(vObj * 4.0)), 34.0) + pow(1.0 - abs(snoise(vObj * 9.0 + 5.0)), 40.0);
      totalEmissiveRadiance += vec3(0.45, 0.65, 1.0) * (crack * 0.9 + fres * 0.35);`,
  },
  // 금속: 결 방향으로 거칠기가 다른 브러시드 금속 + 산화 얼룩
  metal: {
    frag: `
      float brush = snoise(vec3(vObj.x * 70.0, vObj.y * 2.0, vObj.z * 70.0));
      float patina = fbm(vObj * 3.0);
      roughnessFactor = clamp(0.1 + 0.08 * brush + 0.18 * patina, 0.03, 1.0);
      diffuseColor.rgb *= mix(vec3(1.0), vec3(1.05, 0.92, 0.78), smoothstep(0.1, 0.5, patina));`,
  },
  // 실크: 거의 불투명한 얇은 천. 섬유결 + 빛이 비치는 가장자리
  silk: {
    frag: `
      float fiber = snoise(vec3(vObj.x * 90.0, vObj.y * 3.0, vObj.z * 90.0)) * 0.5 + 0.5;
      diffuseColor.rgb *= 0.86 + 0.2 * fiber;
      totalEmissiveRadiance += vec3(1.0, 0.55, 0.9) * (0.03 + 0.25 * fres);`,
  },
  // 젤: 두껍고 말랑한 반투명, 천천히 출렁이고 안쪽이 따뜻하게 빛남
  gel: {
    vert: `transformed += normal * sin(uTime * 1.3 + position.y * 3.0 + position.x * 2.0) * 0.018;`,
    frag: `totalEmissiveRadiance += vec3(1.0, 0.5, 0.45) * (1.0 - fres) * 0.22;`,
  },
  // 투명: 유리보다 얇은 막. 정면은 거의 사라지고 윤곽만 빛남
  clear: {
    frag: `totalEmissiveRadiance += vec3(0.9, 0.92, 1.0) * fres * 0.45;`,
  },
};

/** 재질에 소재 셰이더를 붙인다. 같은 소재는 프로그램을 공유한다. */
export function applyShader(m: THREE.MeshPhysicalMaterial, kind: string) {
  const s = SHADERS[kind];
  if (!s) return;
  m.customProgramCacheKey = () => `plant-${kind}`;
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uTime;
    shader.vertexShader = `varying vec3 vObj;\nuniform float uTime;\n${NOISE}\n${shader.vertexShader}`.replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>\nvObj = position;\n${s.vert ?? ""}`,
    );
    shader.fragmentShader = `varying vec3 vObj;\nuniform float uTime;\n${NOISE}\n${shader.fragmentShader}`.replace(
      "#include <emissivemap_fragment>",
      `#include <emissivemap_fragment>
      float h = clamp(vObj.y / 3.6, 0.0, 1.0);
      float fres = pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 2.0);
      ${s.frag}`,
    );
  };
}
