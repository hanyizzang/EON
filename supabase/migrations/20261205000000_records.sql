-- 생성 기록(R10). 로그인 없이 브라우저가 만든 익명 owner ID로 구분한다.
-- 브라우저는 DB에 직접 접근하지 않고 Next.js 서버(service role)를 거친다. RLS 정책이 없으므로 anon 키로는 읽을 수 없다.
create table if not exists public.records (
  owner uuid not null,
  id text not null, -- 향료 조합 키
  code text not null,
  created_at timestamptz not null default now(),
  saved_at timestamptz not null default now(),
  ingredient_ids text[] not null,
  profile jsonb,
  image text, -- Storage 공개 URL
  mood text,
  model3d text,
  meshy_task_id text,
  errors jsonb not null default '{}'::jsonb,
  primary key (owner, id)
);
alter table public.records enable row level security;

-- 파일 경로가 {owner}/{id}/... 라서 owner ID를 모르면 URL을 알 수 없다. 목록 조회 정책은 두지 않는다.
insert into storage.buckets (id, name, public, file_size_limit)
values ('records', 'records', true, 104857600)
on conflict (id) do nothing;
