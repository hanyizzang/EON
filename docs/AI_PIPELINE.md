# AI 생성 파이프라인

## 입력 및 결과
사용자는 50종 중 1~50종의 향료 ID만 선택한다. 비율·농도·향 강도 입력 없음. 서버는 중복 없는 ID와 개수를 Zod로 검증하고 정본 카탈로그에서 정보를 가져온다. 클라이언트에서 전달한 향료 설명을 신뢰하지 않는다. 동일 선택 조합은 중복 실행 방지 키에 활용할 수 있으나 새로운 창작 결과를 요청하는 동작과 구분한다.

결과: 향수 영문/한글 이름, 예상 향 설명, 감각 키워드, 조형 콘셉트, AI 향수 원본 이미지, 해당 디자인을 바탕으로 생성한 GLB, 개인화 무드컷, 출처 식물/향료 및 연구 코드. 실제 냄새나 물리적 조향 공식은 생성 범위 밖이다.

## 단계
1. POST 생성 요청 → 익명 세션 소유의 작업 ID 반환. Redis 초기 상태 기록, Inngest 실행.
2. OpenAI 텍스트 모델: 선택 향료 전체 특성을 해석, JSON 구조화 응답 생성. 향료가 서로 상충하면 조화로운 전체 향의 인상을 서술하되 실제 조향을 검증했다고 주장하지 않는다.
3. GPT Image API: 조형 콘셉트를 바탕으로 전체 실루엣이 명확하고 가려진 부분이 적은 제품 이미지 생성. 공통 용기 형태 강제 없음. 원본 이미지를 R2에 저장한다.
4. 병렬 처리: (a) Meshy Image-to-3D에 원본 이미지 전달 후 비동기 작업 조회/완료 처리, GLB 확보. (b) GPT Image 참조 이미지 생성으로 동일 디자인을 중심으로 개인 무드컷 생성.
5. 각 파일 상태를 업데이트하고 결과 페이지에 점진적으로 공개. GLB와 이미지가 일치한다고 무조건 가정하지 않는다. 최종 파일의 형식·크기 검증 및 다운로드 권한 확인.
6. 브라우저가 이미지·무드컷·GLB 및 메타데이터를 IndexedDB에 저장한다. 저장 성공 여부 표시, 다운로드 제공. 서버 생성 파일과 작업 데이터에는 만료 정책 적용.

## 구조화 응답 예시 (후보)
```json
{
  "name": "Frozen Current",
  "nameKo": "얼어붙은 흐름",
  "description": "맑은 결정의 선명함과 부드러운 수분감이 만나 미네랄의 여운을 남기는 향.",
  "scentKeywords": ["청량한", "유연한", "미네랄"],
  "designConcept": {
    "silhouette": "비대칭 유동 구조",
    "material": "투명한 결정과 유리",
    "surface": "섬세한 은빛 결",
    "mood": "고요하고 차가운 분위기"
  },
  "bottlePrompt": "...",
  "moodPrompt": "..."
}
```
서술형 감각 정보만 사용하고 수치 점수는 요구하지 않는다. 각 API에 전달할 정확한 모델 ID, 옵션, 이미지 참조 방식은 구현 시 공식 계약 확인.

## API 및 상태
| Method | Path | 역할 |
|---|---|---|
| POST | /api/generations | 생성 요청 및 ID 반환 |
| GET | /api/generations/[id] | 소유권 검증 및 단계별 상태·결과 반환 |
| POST | /api/generations/[id]/retry | 실패 단계 재시도 |
| GET | /api/plants, /api/plants/[id], /api/ingredients | 선택적 정적 카탈로그 API; 필요 없으면 생략 |

작업 상태 예: PENDING → ANALYZING → GENERATING_IMAGE → IMAGE_READY → GENERATING_3D / GENERATING_MOOD → COMPLETED. 병렬 작업의 실제 상태는 개별 필드(pending/running/succeeded/failed)로 관리한다. 부분 실패/완료 표시 및 독립 재시도 지원. 생성 상태 조회는 TanStack Query의 polling을 이용하며 종결·화면 이탈 시 중단한다. 새로고침 후에도 세션/작업 ID로 작업 재개 가능하도록 설계한다.

## 기술 위험 및 검증
- 이미지→3D는 뒤쪽 형상 추정, 투명 유리, 금속 반사, 얇은 구조 재현에 한계가 있다. 실제 테스트 후 필요 시 여러 각도 참조 및 PBR 재질 보정, 3D 단독 재생성. 원본 이미지·무드컷·3D 모델 간 완벽한 동일성은 보장하지 않는다.
- 제공업체 API 지연·실패·비용에 대비. 단계별 idempotency, 제한된 재시도, timeout, backoff, 오류 원인 기록. 재시도로 이미 성공한 단계가 중복 과금되지 않도록 한다.
- 서버 전용 비밀키, HttpOnly 익명 세션 등 소유권 검증, 세션/IP/전체 비용 제한. 클라이언트 요청으로 임의 URL이나 외부 모델을 지정할 수 없게 한다. 로그에 키·서명 URL 등 민감 정보 노출 금지.
- R2 비공개 버킷 및 짧은 수명의 서명 URL 또는 인증 다운로드. 제공업체가 요구하는 이미지 접근 방식 검증. 파일 만료/삭제와 로컬 복사 성공 사이의 관계를 고려한다.
- IndexedDB quota 및 브라우저 eviction 가능성 안내. Blob을 직접 저장하며 localStorage에는 대용량 파일을 보관하지 않는다. 재열람 시 object URL을 만들고 사용 후 해제한다.

## 환경 변수 후보
OPENAI_API_KEY, MESHY_API_KEY, INNGEST_EVENT_KEY, INNGEST_SIGNING_KEY, UPSTASH_REDIS_REST_URL, UPSTASH_REDIS_REST_TOKEN, R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET, SESSION_SECRET. 실제 SDK 및 서비스 설정에 맞게 조정하고 .env.example에는 값 없이 키만 기록한다.
