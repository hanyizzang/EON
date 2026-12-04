import * as THREE from "three";

/**
 * 소재별 질감 셰이더. GLB(glTF)는 볼륨·움직이는 노이즈 재질을 담지 못하므로
 * MeshPhysicalMaterial에 코드를 덧붙여 웹에서 만든다 (onBeforeCompile).
 *
 * frag (조명 계산 직전, normal·roughnessFactor·diffuseColor·totalEmissiveRadiance 수정 가능)에서 쓸 수 있는 값:
 *   vObj 모델 공간 좌표(높이 0~3.6) · h 높이 0~1 · fres 윤곽 1·정면 0 · dCore 꽃 중심까지 거리
 *   flower 꽃머리 1 → 줄기 0(부드럽게) · tip 꽃잎·잎 끝 1 · shade 가짜 키라이트 명암 0.3~1(발광 재질에도 입체감) · uTime 초
 * vert에서는 position·normal·uCore·tipV(꽃 중심에서 멀수록 1, 꽃잎 끝 출렁임용).
 */
export type MaterialShader = { vert?: string; frag: string };

export const uTime = { value: 0 };
// 꽃 송이 중심 8개(모델 공간). 전기만 쓰며 PlantModel이 채운다.
// ponytail: 모듈 공용 값이라 송이 중심을 쓰는 식물이 둘이 되면 재질별 uniform으로 분리
export const uFlowers = { value: Array.from({ length: 8 }, () => new THREE.Vector3(1e3, 1e3, 1e3)) };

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
// 실크 층 색: 라벤더·난초·분홍·보라 사이에서 층 번호마다 고정으로 고름
vec3 layerTint(float i){
  float r=fract(sin(i*78.233)*43758.5453);
  vec3 c=mix(vec3(0.62,0.45,1.0),vec3(0.85,0.4,0.95),smoothstep(0.0,0.35,r));
  c=mix(c,vec3(1.0,0.55,0.82),smoothstep(0.35,0.7,r));
  return mix(c,vec3(0.45,0.3,0.92),smoothstep(0.7,1.0,r));
}
vec3 rand3(vec3 p){ return fract(sin(vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6))))*43758.5453); }
// 3D 보로노이: x=가장 가까운 칸까지 거리, y=칸 경계까지 거리, z=칸 고유 난수
vec3 voronoi(vec3 p){
  vec3 i=floor(p), f=fract(p); float d1=8.0, d2=8.0; vec3 id=i;
  for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++) for(int z=-1;z<=1;z++){
    vec3 g=vec3(float(x),float(y),float(z)); vec3 r=g+rand3(i+g)-f; float d=dot(r,r);
    if(d<d1){ d2=d1; d1=d; id=i+g; } else if(d<d2) d2=d;
  }
  return vec3(sqrt(d1), sqrt(d2)-sqrt(d1), rand3(id).x);
}
`;

export const SHADERS: Record<string, MaterialShader> = {
  // 불: 몸체는 차분한 진홍~주황(줄기는 금빛), 꽃잎·수술 외곽에서만 불꽃이 일렁이고 끝이 타오르듯 옅어진다
  fire: {
    // 부위별 모션: 줄기는 거의 고정, 잎은 은은하게, 꽃잎은 크게, 끝은 불꽃 혀처럼 위로 넘실거림
    vert: `
      float dC = distance(position, uCore);
      float flowerV = 1.0 - smoothstep(0.9, 2.2, dC);
      float radV = smoothstep(0.3, 1.2, length(position.xz - uCore.xz));
      float edgeV = max(tipV * flowerV, radV);
      float fl = snoise(position * 2.0 + vec3(0.0, -uTime * 0.7, 0.0));
      float amp = 0.005 + 0.014 * radV + 0.022 * flowerV;
      transformed += normal * fl * amp;
      float lick = 0.5 + 0.5 * snoise(position * 3.0 + vec3(0.0, -uTime * 0.9, uTime * 0.2));
      transformed.y += lick * 0.1 * edgeV * edgeV * edgeV;`,
    frag: `
      // 아주 얇은 유리: 투과(transmission) 유리 위에 빨강 바탕 불빛을 은은하게 머금음. 칸·선 구분 없음
      float nz = fbm(vObj * 1.8 + vec3(0.0, -uTime * 0.35, 0.0));
      float nt = snoise(vObj * 5.0 + vec3(0.0, -uTime * 0.5, 0.0));
      // 색 비율: 빨강이 대부분, 주홍·주황은 일부, 호박빛은 드물게. 넓게 겹친 구간으로 서서히 넘어감
      float tone = clamp(0.35 + 0.9 * nz, 0.0, 1.0);
      vec3 col = mix(vec3(0.45, 0.0, 0.02), vec3(0.85, 0.02, 0.01), smoothstep(0.0, 0.35, tone));
      col = mix(col, vec3(1.0, 0.08, 0.0), smoothstep(0.25, 0.55, tone));
      col = mix(col, vec3(1.0, 0.25, 0.0), smoothstep(0.5, 0.75, tone));
      col = mix(col, vec3(1.0, 0.45, 0.04), smoothstep(0.7, 0.9, tone));
      col = mix(col, vec3(1.0, 0.68, 0.15), smoothstep(0.9, 1.0, tone));
      col.g *= 0.7 + 0.6 * (0.5 + 0.5 * nt);
      col *= 0.85 + 0.3 * (0.5 + 0.5 * nt);
      // 외곽·끝: 천천히 일렁이며 흐릿해짐
      float rad = length(vObj.xz - uCore.xz);
      float zone = max(tip, smoothstep(0.7, 1.5, rad + 0.3 * snoise(vObj * 0.8 + 7.0)));
      float sway = 0.5 + 0.5 * snoise(vObj * 2.5 + vec3(0.0, -uTime * 0.5, 0.0));
      float blur = clamp(smoothstep(0.5, 1.0, fres) * (0.7 + 0.3 * sway) + zone * 0.3 * sway, 0.0, 0.85);
      diffuseColor.rgb = col;
      diffuseColor.a = 1.0 - blur;
      vec3 L = normalize(vec3(-0.35, 0.75, 0.55));
      float form = 0.35 + 0.8 * pow(max(dot(normal, L), 0.0), 1.3);
      totalEmissiveRadiance = col * 0.75 * form + vec3(1.0, 0.15, 0.02) * fres * fres * 0.4;
      // 수술 정중앙이 살짝 빛남
      totalEmissiveRadiance += vec3(1.0, 0.45, 0.1) * (1.0 - smoothstep(0.0, 0.5, dCore)) * 0.7;`,
  },


  // 전기: 몸체는 보라(줄기는 파랑), 외곽에서만 끊어지듯 튀는 방전(지지직)
  electric: {
    // 아주 얇은 유리. 색 비율: 파랑(주) > 보라 > 흰빛(중심·방전) > 금빛(수술·불티, 소량)
    frag: `
      // 바탕은 짙은 남색~진파랑, 보라는 포인트로 일부 결에만
      float nz = 0.5 + 0.5 * fbm(vObj * 1.6 + vec3(0.0, -uTime * 0.2, uTime * 0.1));
      vec3 L = normalize(vec3(-0.35, 0.75, 0.55));
      vec3 L2 = normalize(vec3(0.6, 0.3, 0.75));
      float lit = max(dot(normal, L), 0.0);
      // 잎·꽃잎: 송이 중심 쪽은 연한 파랑·보라, 끝으로 갈수록 진한 남색·진보라
      float dF = 1e3;
      for (int i = 0; i < 8; i++) dF = min(dF, distance(vObj, uFlowers[i]));
      float deep = smoothstep(0.1, 0.65, dF);
      float vio = smoothstep(0.55, 0.8, nz);
      vec3 col = mix(mix(vec3(0.1, 0.3, 1.0), vec3(0.42, 0.18, 1.0), vio), mix(vec3(0.0, 0.01, 0.22), vec3(0.12, 0.0, 0.32), vio), deep);
      col *= 0.15 + 1.0 * pow(lit, 2.0);
      // 곡률로 부위 구분: 아주 가는 곳 = 수술, 중간 = 줄기·가지
      float curv = length(fwidth(normal)) / max(length(fwidth(vViewPosition)), 1e-4);
      float stamen = smoothstep(70.0, 140.0, curv) * (1.0 - smoothstep(0.25, 0.45, dF)) * (1.0 - smoothstep(0.4, 0.7, fres));
      float stem = smoothstep(12.0, 30.0, curv) * (1.0 - stamen) * (1.0 - smoothstep(0.5, 0.9, fres));
      col = mix(col, vec3(1.0, 0.78, 0.35), stamen * 0.6);
      // 줄기 = 전선: 꼬인 가닥 결 + 가운데 심선을 따라 흐르는 전류 펄스
      float strand = pow(0.5 + 0.5 * sin(vObj.y * 70.0 + dot(normal, vec3(1.0, 0.0, 1.0)) * 7.0), 6.0);
      float coreLine = 1.0 - smoothstep(0.0, 0.18, fres);
      float pulse = pow(0.5 + 0.5 * sin(vObj.y * 9.0 - uTime * 3.0), 10.0);
      col = mix(col, col * (0.55 + 0.8 * strand), stem);
      // 표면 전류: 가는 결이 부드럽게 흘러감(일부 구역에만)
      float flow = pow(1.0 - abs(snoise(vObj * vec3(2.0, 0.9, 2.0) + vec3(0.0, -uTime * 0.6, 0.0))), 36.0);
      flow *= smoothstep(0.1, 0.4, fbm(vObj * 0.9 + 3.0 + vec3(0.0, uTime * 0.1, 0.0)));
      // 하이라이트: 좁고 강하게(두 방향 광원) → 어두운 바탕과 대비
      vec3 V = normalize(vViewPosition);
      float spec = pow(max(dot(normal, normalize(L + V)), 0.0), 220.0) * 3.0
        + pow(max(dot(normal, normalize(L2 + V)), 0.0), 160.0) * 1.2;
      diffuseColor.rgb = col;
      diffuseColor.a = 1.0 - smoothstep(0.6, 1.0, fres) * 0.5;
      totalEmissiveRadiance = col * 0.4
        + vec3(0.5, 0.15, 1.0) * fres * fres * 0.8
        + vec3(0.55, 0.72, 1.0) * flow * 0.7 * (1.0 - stem)
        + vec3(0.6, 0.8, 1.0) * stem * (coreLine * (0.05 + 1.2 * pulse) + strand * 0.12)
        + vec3(0.9, 0.95, 1.0) * spec
        + vec3(1.0, 0.72, 0.3) * stamen * 0.5;`,
  },

  // 연기: 반투명하게 흩어짐. 정면은 거의 비고 가장자리만 짙으며, 노이즈가 천천히 흘러 경계가 사라졌다 생긴다
  smoke: {
    vert: `transformed += normal * snoise(position * 1.5 + vec3(uTime * 0.2, uTime * 0.3, 0.0)) * 0.05;`,
    frag: `
      float nz = fbm(vObj * 1.6 + vec3(uTime * 0.12, uTime * 0.22, 0.0));
      float a = clamp(fres * 1.1 + nz * 0.45 + 0.06, 0.0, 1.0) * smoothstep(-0.35, 0.25, nz);
      diffuseColor.a = a * 0.8;
      totalEmissiveRadiance = vec3(0.55, 0.5, 0.95) * (0.12 + 0.7 * fres) * (0.7 + 0.6 * nz) * (0.6 + 0.4 * shade);`,
  },
  // 금속: 은색 브러시드. 그늘진 면은 반사를 눌러 눈부심·빈 반사를 줄인다
  metal: {
    frag: `
      float brush = snoise(vec3(vObj.x * 70.0, vObj.y * 2.0, vObj.z * 70.0));
      roughnessFactor = clamp(0.2 + 0.08 * brush + 0.1 * fbm(vObj * 3.0), 0.05, 1.0);
      diffuseColor.rgb *= 0.3 + 0.7 * shade;`,
  },
  // 물: 흐르는 굴절 + 꽃잎 끝이 액체처럼 출렁임, 그늘진 면은 깊게
  water: {
    vert: `transformed += normal * (sin(uTime * 2.6 + position.y * 5.0 + position.x * 3.0) * 0.045 + snoise(position * 3.0 + uTime * 0.9) * 0.025) * (0.25 + 0.75 * tipV) * smoothstep(0.06, 0.3, length(position));`,
    frag: `
      vec3 q = vObj * 3.0 + vec3(0.0, uTime * 0.5, uTime * 0.3);
      normal = normalize(normal + 0.36 * vec3(snoise(q), snoise(q + 11.0), snoise(q + 23.0)));
      diffuseColor.rgb *= 0.55 + 0.45 * shade;
      totalEmissiveRadiance += vec3(0.55, 0.85, 0.95) * fres * 0.22 * shade;`,
  },
  // 얼음: 유리처럼 투명하되 결정면마다 노멀을 기울여 각진 반사, 차가운 청색 + 옅은 균열
  ice: {
    frag: `
      vec3 cell = floor(vObj * 2.6 + 0.3 * snoise(vObj * 1.5));
      vec3 tilt = fract(sin(vec3(dot(cell, vec3(127.1, 311.7, 74.7)), dot(cell, vec3(269.5, 183.3, 246.1)), dot(cell, vec3(113.5, 271.9, 124.6)))) * 43758.5453) - 0.5;
      normal = normalize(normal + tilt * 0.95);
      roughnessFactor = 0.02 + 0.12 * smoothstep(0.3, 0.8, fbm(vObj * 10.0));
      float crack = pow(1.0 - abs(snoise(vObj * 4.0)), 40.0);
      totalEmissiveRadiance += vec3(0.75, 0.87, 1.0) * (crack * 0.5 + fres * 0.25);`,
  },
  // 젤리: 핑크~라벤더, 중심은 복숭아빛으로 따뜻하게, 윤곽에 무지갯빛(청록·파랑·보라)
  gel: {
    vert: `transformed += normal * sin(uTime * 1.3 + position.y * 3.0 + position.x * 2.0) * 0.018;`,
    frag: `
      float nz = fbm(vObj * 1.5 + uTime * 0.05);
      vec3 rainbow = 0.5 + 0.5 * cos(6.2832 * (fres * 1.2 + nz * 0.6 + vec3(0.0, 0.33, 0.67)));
      float inner = 1.0 - smoothstep(0.0, 1.4, dCore);
      vec3 tint = mix(vec3(1.0, 0.62, 0.82), vec3(0.85, 0.7, 1.0), smoothstep(-0.3, 0.4, nz));
      tint = mix(tint, vec3(1.0, 0.75, 0.5), inner);
      diffuseColor.rgb = tint * (0.55 + 0.45 * shade);
      totalEmissiveRadiance += vec3(1.0, 0.55, 0.25) * inner * 0.6 + rainbow * fres * 0.65;`,
  },
  // 투명 꽃잎의 정면은 옅게 유지하고, 굽은 가장자리에 백색과 간섭색 반사를 모은다.
  clear: {
    frag: `
      vec3 viewDir = normalize(vViewPosition);
      float grazing = 1.0 - clamp(abs(dot(normal, viewDir)), 0.0, 1.0);
      float rim = pow(grazing, 3.2);
      float edge = pow(grazing, 6.0);
      float throat = exp(-13.0 * dCore * dCore);
      vec3 reflected = reflect(-viewDir, normal);

      float key = pow(max(dot(reflected, normalize(vec3(-0.52, 0.66, 0.54))), 0.0), 7.0);
      float fill = pow(max(dot(reflected, normalize(vec3(0.74, 0.26, 0.62))), 0.0), 9.0);

      // 꽃잎 안쪽에서는 굴곡을 따라 좁고 부드러운 리본 형태로 프리즘 반사가 맺힌다.
      float grain = snoise(vObj * vec3(4.1, 1.7, 3.4));
      float stripDistance = dot(reflected, vec3(0.34, 0.88, -0.33)) + 0.16 + 0.12 * grain;
      float strip = exp(-19.0 * stripDistance * stripDistance) * smoothstep(-0.65, 0.35, reflected.z);
      float fold = smoothstep(0.08, 0.57, grazing) * (1.0 - 0.78 * edge);
      float prism = strip * fold * (1.0 - 0.6 * throat);
      float edgeAccent = edge * smoothstep(0.03, 0.58, grain) * (1.0 - 0.8 * throat);

      // 모델 표면에 고정된 굴절 띠가 꽃잎의 넓은 면에도 색을 남긴다.
      vec3 fromCore = vObj - uCore;
      float curve = sin(dot(fromCore, vec3(4.8, -3.6, 3.0)) + grain * 1.4);
      float caustic = exp(-13.0 * curve * curve) * smoothstep(-0.12, 0.56, grain);
      caustic *= smoothstep(0.30, 0.78, dCore) * (0.27 + 0.73 * fold);

      float film = grazing * 0.45 + dot(vObj, vec3(0.24, 0.32, -0.23)) + grain * 0.09;
      vec3 spectrum = 0.5 + 0.5 * cos(6.2832 * (film + vec3(0.0, 0.33, 0.67)));
      vec3 silver = vec3(0.88, 0.94, 1.0);
      vec3 warm = vec3(1.0, 0.88, 0.77);
      vec3 cool = vec3(0.71, 0.77, 1.0);
      vec3 prismTint = mix(silver, spectrum, 0.78);
      vec3 rimTint = mix(silver, spectrum, 0.41 * (1.0 - edge));

      diffuseColor.rgb = mix(vec3(0.53, 0.60, 0.72), rimTint, rim);
      diffuseColor.a = 0.017 + 0.23 * rim + 0.115 * edge + 0.145 * prism + 0.105 * caustic + 0.045 * throat;
      totalEmissiveRadiance += silver * 0.07 + rimTint * (1.02 * rim + 1.72 * edge);
      totalEmissiveRadiance += prismTint * (3.5 * prism + 3.4 * caustic);
      totalEmissiveRadiance += silver * (3.25 * edgeAccent + 0.42 * strip * rim);
      totalEmissiveRadiance += warm * (0.54 * key + 0.46 * throat) + cool * 0.52 * fill;`,
  },
  // 섬유: 겹겹이 쌓인 실크. 중심에서 퍼지는 겹 무늬 + 가는 섬유결, 라벤더~핑크~중심 흰빛, 줄기는 옅게
  silk: {
    // 아주 얇은 천이 겹겹이: 중심에서 바깥으로 층을 나눠 층마다 색을 살짝 다르게, 층 경계는 부드럽게
    frag: `
      float nz = fbm(vObj * 1.8);
      float lay = dCore * 3.0 + nz * 1.6;
      float li = floor(lay);
      float lf = fract(lay);
      vec3 col = mix(layerTint(li - 1.0), layerTint(li), smoothstep(0.0, 0.3, lf));
      float fiber = snoise(vec3(vObj.x * 140.0, vObj.y * 4.0, vObj.z * 140.0)) * 0.5 + 0.5;
      col = mix(col, vec3(1.0, 0.92, 0.95), (1.0 - smoothstep(0.0, 0.8, dCore)) * 0.7);
      col = mix(col, vec3(0.85, 0.8, 0.95), (1.0 - flower) * 0.4);
      // 층 가장자리(겹 경계)와 비스듬한 면이 살짝 진해져 겹친 층이 읽힘
      float rim = smoothstep(0.75, 1.0, lf);
      diffuseColor.rgb = col * (0.15 + 0.45 * shade) * (0.85 + 0.25 * fiber);
      diffuseColor.a = clamp(0.2 + 0.4 * fres + 0.15 * rim, 0.0, 0.75);
      totalEmissiveRadiance += col * (0.05 + 0.3 * fres + 0.12 * rim);`,
  },

};

/** 재질에 소재 셰이더를 붙인다. core: 모델 공간의 꽃 중심. 같은 소재는 프로그램을 공유한다. */
export function applyShader(m: THREE.MeshPhysicalMaterial, kind: string, core: THREE.Vector3) {
  const s = SHADERS[kind];
  if (!s) return;
  const decl = `varying vec3 vObj;\nuniform float uTime;\nuniform vec3 uCore;\nuniform vec3 uFlowers[8];\n${NOISE}\n`;
  m.customProgramCacheKey = () => `plant-${kind}`;
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uTime;
    shader.uniforms.uFlowers = uFlowers;
    shader.uniforms.uCore = { value: core };
    shader.vertexShader = (decl + shader.vertexShader).replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>
      vObj = position;
      float tipV = smoothstep(0.5, 1.8, distance(position, uCore));
      ${s.vert ?? ""}`,
    );
    shader.fragmentShader = (decl + shader.fragmentShader).replace(
      "#include <emissivemap_fragment>",
      `#include <emissivemap_fragment>
      float h = clamp(vObj.y / 3.6, 0.0, 1.0);
      float fres = pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 2.0);
      float dCore = distance(vObj, uCore);
      float flower = 1.0 - smoothstep(1.0, 2.4, dCore);
      float tip = smoothstep(0.8, 1.7, dCore) * smoothstep(0.3, 0.5, h);
      float shade = 0.3 + 0.7 * max(dot(normal, normalize(vec3(-0.35, 0.75, 0.55))), 0.0);
      ${s.frag}`,
    );
  };
}
