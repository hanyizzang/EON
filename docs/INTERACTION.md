# 인터랙션 및 3D 기획

핵심 장면에만 강한 모션. 일반 UI는 가볍고 직관적으로 구성한다.

| 장면 | 동작 | 구현 기술 |
|---|---|---|
| 메인 HERO | 마우스에 조명·카메라 반응, 선택적 스크롤 확대 | R3F, GSAP, ScrollTrigger |
| 메인 나머지 | 자연스러운 세로 스크롤, 가벼운 등장 | CSS, GSAP, Lenis |
| 식물 연구소 | 카메라 좌우 이동, 호버 강조, 클릭 후 카메라 접근 | R3F, Drei CameraControls, raycasting, GSAP |
| 식물 상세 | 회전·확대, 필요 시 생장·추출을 표현하는 짧은 관찰 모션 | OrbitControls, Blender, PBR/GLSL |
| 조향 | 클릭 선택/해제, 체크·테두리 변화만 | React, Zustand, CSS |
| 융합 | 제외(2026-12-03) | — |
| 생성 대기 | 조작 없는 입자 애니메이션: 모임(원반) → 궤도(고리) → 결정화(추상 결정) → 빛나는 구, 단계 사이 부드러운 전환, 실제 생성 단계와 연동(2026-12-05, #19) | R3F, postprocessing Bloom |
| 결과 | 3D 향수 회전·확대·초기화 | Drei OrbitControls, useGLTF |

## 융합 시퀀스 (제외됨, 2026-12-03)
1. COLLECTION: 선택 향료의 경량 오브제 및 입자가 중앙으로 모임.
2. REACTION: 질감과 움직임이 서로 반응. 선택 향료의 시각적 특성 반영.
3. FUSION: 하나의 추상 물질로 융합. 실제 작업이 끝나지 않으면 자연스러운 반복 상태 유지.
4. FORMATION: 이미지가 준비되면 제품 공개. GLB 준비 후 실제 3D 뷰어 활성화.

임의의 고정 향수병 모델로 변환해 실제 생성 결과처럼 보이지 않도록 한다. 50종 선택 시 모든 고해상도 모델을 동시에 로딩하지 않고 경량 인스턴스와 입자로 표현한다. 단일 향료도 자연스러운 발현 모션 제공.

## 구현 원칙
Three.js 기본 PBR 우선, 필요한 장면에 GLSL vertex displacement, noise, dissolve, morphing, refraction, Fresnel, flow를 적용. 후처리 bloom은 절제. 카메라 제어가 충돌하지 않도록 한 장면에서 단일 제어 주체 유지. 페이지 전환 시 이벤트·GPU 리소스 정리. reduced-motion 모드와 WebGL 실패 안내/정적 대체 이미지 제공. Lenis와 ScrollTrigger 동기화는 검증 후 적용하고 조작 스크롤과 충돌하지 않도록 한다.
