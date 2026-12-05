# 기술 스택 및 아키텍처

사용자 결정: 이전에 제안한 기술 스택 전체를 채택한다. 기술별 최신 안정 버전과 상호 호환성은 실제 구현 시작 시 공식 문서 및 패키지 peer dependencies를 확인하고 lockfile로 고정한다. 아래는 채택 목록이며 아직 설치되거나 검증된 상태는 아니다.

| 영역 | 기술 | 역할 |
|---|---|---|
| 웹 프레임워크 | Next.js App Router, React, TypeScript | 페이지, UI, 서버 Route Handler |
| 스타일 | Tailwind CSS, CSS Modules | 공통 토큰·레이아웃 / 복잡한 장면별 스타일 |
| 3D | Three.js, @react-three/fiber, @react-three/drei | WebGL, 모델, 조명, 카메라, 조작 |
| 모션 | GSAP, ScrollTrigger, Lenis | 타임라인, 스크롤 연동, 스무스 스크롤 |
| GPU | GLSL, @react-three/postprocessing | 융합 셰이더, 절제된 후처리 |
| 상태 | Zustand | 클라이언트 선택·씬 상태 |
| 응답 구조화 | Zod | AI 구조화 응답 스키마 |
| 에셋 제작 | Blender | 식물, 향료, 공간 모델·렌더 |
| AI | OpenAI API, GPT Image API, Meshy API | 향 프로파일·이미지·형상 참조 다각도 이미지·Multi-Image-to-3D |
| 기록 | Supabase Postgres·Storage | 생성 진행 상태, 메타데이터, 이미지·GLB 파일(2026-12-05 IndexedDB 대체) |
| 배포 | Vercel | Next.js 배포 |
| CI/CD | GitHub Actions, Vercel | lint, typecheck, 테스트, 빌드, 배포 |
| 테스트 | Vitest, Playwright | 단위·통합·E2E |
| 개발 도구 | Claude Code, Codex | 계획·구현, 구현 후 코드 리뷰 |

2026-12-03 결정: 생성은 브라우저가 단계별 API를 순서대로 호출하는 방식으로 단순화했다. Inngest, Upstash Redis/Ratelimit, Cloudflare R2, 익명 세션은 제외한다. 요청 횟수 제한은 공개 배포 전에 다시 검토한다.

별도 Spring Boot/Python 서버, Kafka, Kubernetes, Unity/Unreal, Framer Motion, WebGPU 전용 구현은 제외한다. 2026-12-05: 기록 저장을 IndexedDB에서 Supabase로 옮겼다. Vercel 함수 응답 4.5MB 제한 때문에 GLB를 브라우저로 넘길 수 없어 서버가 직접 Storage에 저장한다. Node.js 서버 런타임에서 외부 API 및 비밀키를 관리한다.

## 논리 아키텍처
```mermaid
flowchart TD
  B[Browser: Next.js React R3F] --> A[Next.js Route Handlers]
  B --> D[Supabase Postgres / Storage]
  A --> O[OpenAI text]
  A --> I[GPT Image]
  A --> M[Meshy Multi-Image-to-3D]
```
정적 식물·향료 카탈로그는 JSON/TypeScript 데이터로 관리하고 서버도 동일한 정본을 사용한다. 생성 진행 상태와 결과는 Supabase에 둔다. 브라우저는 localStorage의 익명 UUID(`x-owner` 헤더)로 자기 기록에 접근하고 DB에 직접 붙지 않는다(service role 키는 서버 전용, RLS 정책 없음). 각 API 호출은 단계 하나를 실행해 결과를 저장하고, 3D는 Meshy 작업 ID로 상태를 조회한다. 외부 API 키는 절대 브라우저에 전달하지 않는다.

## 폴더 구조 제안
```text
public/{models,images,textures,environments,videos}/
src/app/{page.tsx,botanical,blend,result,archive,api}/
src/features/{home,botanical,blend,result,archive}/
src/components/{ui,layout,three}/
src/shaders/{fusion,particles,dissolve,fluid}/
src/server/{ai,workflows,storage,security}/
src/data/{plants.json,ingredients.json}
src/{stores,hooks,types,styles,lib}/
tests/
docs/
```
정적 데이터 중복을 피하고 식물-향료 ID 참조 및 런타임 검증을 둔다. 페이지, 3D 씬, 셰이더, 외부 API 어댑터를 분리한다.

## 에셋·성능
GLB/glTF, PBR 재질, 환경 HDRI. Meshopt 또는 Draco 압축, KTX2 텍스처, WebP/AVIF 이미지, 필요 시 WebM 영상. 씬 지연 로딩, LOD, 인스턴싱, GPU 리소스 정리 및 비활성 렌더링 중단. 투명 재질은 카메라 근거리 중심으로 최적화. Chrome/Edge 데스크톱 기준 일반 UI 60 FPS, 복잡한 씬 30 FPS 이상을 목표로 측정하며 보장값은 아니다. 1440×900/1920×1080/2560×1440 테스트.

## 공식 문서 진입점
- https://nextjs.org/docs
- https://threejs.org/docs/
- https://r3f.docs.pmnd.rs/
- https://drei.docs.pmnd.rs/
- https://gsap.com/docs/v3/
- https://platform.openai.com/docs/
- https://docs.meshy.ai/en/api/multi-image-to-3d
- https://www.inngest.com/docs
- https://upstash.com/docs/
- https://developers.cloudflare.com/r2/
- https://supabase.com/docs
- https://vercel.com/docs
