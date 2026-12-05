-- 새 프로젝트는 public 테이블 권한이 자동 부여되지 않는다. 서버(service role)만 접근한다.
grant select, insert, update, delete on public.records to service_role;
