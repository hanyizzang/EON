# Botanical Scent Laboratory (작업명)

미래 식물 연구소 콘셉트의 인터랙티브 생성형 향수 웹사이트. 기획은 [`docs/`](docs), 작업 규칙은 [`CLAUDE.md`](CLAUDE.md).

## 실행

```bash
npm install
npm run dev          # http://localhost:3000
```

API 키가 없어도 HOME·BOTANICAL·BLEND LAB·ARCHIVE는 동작한다. SYNTHESIZE는 키가 없으면 **명시적으로 503 오류**를 낸다(가짜 성공 없음).

## 실제 생성 활성화

1. `.env.example`을 `.env.local`로 복사해 값을 채운다(커밋 금지).
2. 외부 서비스 준비
   - **OpenAI**: 텍스트(`OPENAI_TEXT_MODEL`, 기본 `gpt-5.5`)·이미지(`OPENAI_IMAGE_MODEL`, 기본 `gpt-image-2`). 모델 ID는 PoC에서 확정.
   - **Meshy**: Multi-Image-to-3D (`MESHY_AI_MODEL`, 기본 `latest`). 불투명 형상 참조 3장과 원본(텍스처)을 data URI로 전달.
   - **Upstash Redis**: 작업 상태·요청 제한.
   - **Cloudflare R2**: 비공개 버킷. 아래 두 설정 필요
     - CORS: `GET` 허용, Origin = 사이트 도메인(로컬은 `http://localhost:3000`). 브라우저가 서명 URL로 이미지·GLB를 받아 IndexedDB에 저장하기 때문.
     - Lifecycle: `gen/` 접두사 객체 2일 후 삭제(서버 임시 보관).
   - **Inngest**: 로컬은 다른 터미널에서 `npx inngest-cli@latest dev` 실행 후 `.env.local`에 `INNGEST_DEV=1`. 배포는 Vercel–Inngest 연동으로 키 설정.
3. 요청 제한 기본값(세션 3회/시간, IP 6회/시간, 전체 100회/일)은 `LIMIT_*` 환경 변수로 조정. 수치는 미정.

## 구조

```
src/app/            페이지·API 라우트 (generations, inngest)
src/features/       페이지별 UI·3D 장면
src/components/     상단바, 공용 Canvas/조명, 임시 식물·향료 오브제
src/server/         AI 어댑터(openai, meshy), 워크플로(Inngest), 저장(Redis, R2), 보안(세션, 요청 제한)
src/data/catalog.ts 식물 10 × 향료 5 정본(후보 데이터)
src/lib/            생성 상태 타입, IndexedDB(Dexie)
src/shaders/        융합 GLSL
```

## 임시(PLACEHOLDER) 요소

- 식물 3D: `src/components/three/PlaceholderPlant.tsx` — 최종 Blender GLB로 교체.
- 향료 오브제: `src/components/ui/IngredientObject.tsx` — 최종 이미지로 교체.
- HOME "Shape Your Scent" 병 실루엣 — 실제 생성 결과를 "예시"로 교체.
- 브랜드명·카피·연구 코드 형식(`PLB-YYMMDD-XXXX`)은 후보.
