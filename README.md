# Botanical Scent Laboratory (작업명)

미래 식물 연구소 콘셉트의 인터랙티브 생성형 향수 웹사이트. 기획은 [`docs/`](docs), 작업 규칙은 [`CLAUDE.md`](CLAUDE.md).

## 실행

```bash
npm install
npm run dev          # http://localhost:3000
```

API 키가 없어도 HOME·BOTANICAL·BLEND LAB·ARCHIVE는 동작한다. SYNTHESIZE는 키가 없으면 **명시적으로 오류**를 낸다(가짜 성공 없음).

## 실제 생성 활성화

1. `.env.example`을 `.env.local`로 복사해 값을 채운다(커밋 금지).
2. 외부 서비스
   - **OpenAI**: 텍스트(`OPENAI_TEXT_MODEL`, 기본 `gpt-5.5`)·이미지(`OPENAI_IMAGE_MODEL`, 기본 `gpt-image-2`).
   - **Meshy**: Multi-Image-to-3D (`MESHY_AI_MODEL`, 기본 `latest`).
   - **Supabase**: 기록 DB와 파일 저장. 프로젝트를 만들고 `supabase/migrations/`의 SQL을 SQL Editor에서 실행(또는 `supabase link` 후 `supabase db push`). `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`(서버 전용).

## 배포 (Vercel)

Vercel에서 GitHub 저장소를 Import하고 위 환경 변수 5개를 넣는다. main 머지 시 자동 배포. 요청 횟수 제한이 없어 링크를 아는 누구나 생성 비용을 쓸 수 있다.

## 구조

```
src/app/            페이지·API 라우트 (records)
src/features/       페이지별 UI·3D 장면
src/components/     상단바, 공용 Canvas/조명, 임시 식물·향료 오브제
src/server/         AI 어댑터(openai, meshy), 기록 저장(records.ts, Supabase)
src/data/catalog.ts 식물 10 × 향료 5 정본(후보 데이터)
src/lib/            생성 상태 타입, 기록 API 클라이언트
src/shaders/        융합 GLSL
```

## 임시(PLACEHOLDER) 요소

- 식물 3D: `src/components/three/PlaceholderPlant.tsx` — 최종 Blender GLB로 교체.
- 향료 오브제: `src/components/ui/IngredientObject.tsx` — 최종 이미지로 교체.
- HOME "Shape Your Scent" 병 실루엣 — 실제 생성 결과를 "예시"로 교체.
- 브랜드명·카피·연구 코드 형식(`PLB-YYMMDD-XXXX`)은 후보.
