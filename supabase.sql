-- دفتر المدرس: إعداد السيرفر (شغّله مرة واحدة من SQL Editor في Supabase)

-- 1) بصمة كود المدرس (التطبيق بيبعتها في الهيدر x-teacher-code)
create or replace function public.request_code_hash()
returns text
language sql
stable
as $$
  select case
    when h.code is null or h.code = '' then null
    else md5(h.code)
  end
  from (
    select nullif(coalesce(current_setting('request.headers', true), ''), '')::json ->> 'x-teacher-code' as code
  ) h
$$;

-- 2) الجداول
create table if not exists public.groups (
  id uuid primary key,
  code_hash text not null default public.request_code_hash(),
  name text not null,
  fee numeric not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted boolean not null default false
);

create table if not exists public.students (
  id uuid primary key,
  code_hash text not null default public.request_code_hash(),
  group_id uuid not null,
  name text not null,
  phone text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted boolean not null default false
);

create table if not exists public.sessions (
  id uuid primary key,
  code_hash text not null default public.request_code_hash(),
  group_id uuid not null,
  date date not null,
  records jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted boolean not null default false
);

create table if not exists public.payments (
  id uuid primary key,
  code_hash text not null default public.request_code_hash(),
  group_id uuid not null,
  student_id uuid not null,
  month text not null,
  amount numeric not null default 0,
  date date not null,
  note text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted boolean not null default false
);

create index if not exists groups_code_idx on public.groups (code_hash);
create index if not exists students_code_idx on public.students (code_hash);
create index if not exists sessions_code_idx on public.sessions (code_hash);
create index if not exists payments_code_idx on public.payments (code_hash);

-- 3) منع موبايل قديم من الكتابة فوق بيانات أحدث
create or replace function public.keep_newest()
returns trigger
language plpgsql
as $$
begin
  if new.updated_at < old.updated_at then
    return old;
  end if;
  return new;
end $$;

drop trigger if exists keep_newest_groups on public.groups;
create trigger keep_newest_groups before update on public.groups
  for each row execute function public.keep_newest();

drop trigger if exists keep_newest_students on public.students;
create trigger keep_newest_students before update on public.students
  for each row execute function public.keep_newest();

drop trigger if exists keep_newest_sessions on public.sessions;
create trigger keep_newest_sessions before update on public.sessions
  for each row execute function public.keep_newest();

drop trigger if exists keep_newest_payments on public.payments;
create trigger keep_newest_payments before update on public.payments
  for each row execute function public.keep_newest();

-- 4) تشغيل عزل البيانات لكل مدرس
alter table public.groups enable row level security;
alter table public.students enable row level security;
alter table public.sessions enable row level security;
alter table public.payments enable row level security;

drop policy if exists edu_groups_all on public.groups;
create policy edu_groups_all on public.groups
  for all to anon
  using (code_hash = public.request_code_hash())
  with check (code_hash = public.request_code_hash());

drop policy if exists edu_students_all on public.students;
create policy edu_students_all on public.students
  for all to anon
  using (code_hash = public.request_code_hash())
  with check (code_hash = public.request_code_hash());

drop policy if exists edu_sessions_all on public.sessions;
create policy edu_sessions_all on public.sessions
  for all to anon
  using (code_hash = public.request_code_hash())
  with check (code_hash = public.request_code_hash());

drop policy if exists edu_payments_all on public.payments;
create policy edu_payments_all on public.payments
  for all to anon
  using (code_hash = public.request_code_hash())
  with check (code_hash = public.request_code_hash());

-- 5) صلاحيات الوصول من التطبيق
grant usage on schema public to anon;
grant select, insert, update, delete on public.groups to anon;
grant select, insert, update, delete on public.students to anon;
grant select, insert, update, delete on public.sessions to anon;
grant select, insert, update, delete on public.payments to anon;
