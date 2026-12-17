-- دفتر المدرس: إعداد السيرفر كامل (جداول + حساب المدرس + حساب الطالب)
-- شغّل الملف ده كله مرة واحدة من SQL Editor في Supabase.
-- آمن إنه يتشغّل أكتر من مرة، ومش بيمسح أي بيانات.

-- 1) الجداول
create table if not exists public.groups (
  id uuid primary key,
  name text not null,
  fee numeric not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted boolean not null default false
);

create table if not exists public.students (
  id uuid primary key,
  group_id uuid not null,
  name text not null,
  phone text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted boolean not null default false
);

create table if not exists public.sessions (
  id uuid primary key,
  group_id uuid not null,
  date date not null,
  records jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted boolean not null default false
);

create table if not exists public.payments (
  id uuid primary key,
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

-- 2) صاحب البيانات: حساب المدرس
alter table public.groups add column if not exists user_id uuid not null default auth.uid() references auth.users(id) on delete cascade;
alter table public.students add column if not exists user_id uuid not null default auth.uid() references auth.users(id) on delete cascade;
alter table public.sessions add column if not exists user_id uuid not null default auth.uid() references auth.users(id) on delete cascade;
alter table public.payments add column if not exists user_id uuid not null default auth.uid() references auth.users(id) on delete cascade;

create index if not exists groups_user_idx on public.groups (user_id);
create index if not exists students_user_idx on public.students (user_id);
create index if not exists sessions_user_idx on public.sessions (user_id);
create index if not exists payments_user_idx on public.payments (user_id);

-- 3) حساب الطالب: كود دعوة من المدرس، وربط حساب الطالب بصفه
alter table public.students add column if not exists invite_code text;
alter table public.students add column if not exists student_user_id uuid references auth.users(id) on delete set null;
alter table public.students add column if not exists joined_at timestamptz;

create unique index if not exists students_invite_key on public.students (invite_code) where invite_code is not null;
create index if not exists students_student_user_idx on public.students (student_user_id);

-- 4) منع موبايل قديم من الكتابة فوق بيانات أحدث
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

-- 5) العزل: كل مدرس بيشوف ويعدل صفوفه هو بس
alter table public.groups enable row level security;
alter table public.students enable row level security;
alter table public.sessions enable row level security;
alter table public.payments enable row level security;

drop policy if exists edu_groups_own on public.groups;
create policy edu_groups_own on public.groups
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists edu_students_own on public.students;
create policy edu_students_own on public.students
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists edu_sessions_own on public.sessions;
create policy edu_sessions_own on public.sessions
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists edu_payments_own on public.payments;
create policy edu_payments_own on public.payments
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- 6) صلاحيات الوصول للمسجلين دخول بس (الزائر من غير حساب مالوش أي وصول)
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.groups to authenticated;
grant select, insert, update, delete on public.students to authenticated;
grant select, insert, update, delete on public.sessions to authenticated;
grant select, insert, update, delete on public.payments to authenticated;
revoke all on public.groups from anon;
revoke all on public.students from anon;
revoke all on public.sessions from anon;
revoke all on public.payments from anon;

-- 7) انضمام الطالب بالكود: بيدور على الكود ويربط حساب الطالب بالصف
create or replace function public.join_with_code(p_code text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_code text := upper(regexp_replace(coalesce(p_code, ''), '[^0-9A-Za-z]', '', 'g'));
  v_row public.students;
  v_group text;
begin
  if auth.uid() is null then
    return jsonb_build_object('ok', false, 'error', 'auth');
  end if;
  if length(v_code) < 6 then
    return jsonb_build_object('ok', false, 'error', 'code');
  end if;

  select * into v_row
    from public.students s
   where s.invite_code = v_code
     and s.deleted = false
   limit 1;

  if v_row.id is null then
    return jsonb_build_object('ok', false, 'error', 'notfound');
  end if;

  if v_row.student_user_id is not null and v_row.student_user_id <> auth.uid() then
    return jsonb_build_object('ok', false, 'error', 'taken');
  end if;

  update public.students
     set student_user_id = auth.uid(),
         joined_at = coalesce(joined_at, now()),
         updated_at = now()
   where id = v_row.id;

  select g.name into v_group from public.groups g where g.id = v_row.group_id;

  return jsonb_build_object('ok', true, 'name', v_row.name, 'group', coalesce(v_group, ''));
end $$;

-- 8) صفحة الطالب: بيرجع بيانات الطالب اللي داخل بس
create or replace function public.student_home()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_st public.students;
  v_group public.groups;
  v_att jsonb;
  v_pay jsonb;
begin
  if auth.uid() is null then
    return null;
  end if;

  select * into v_st
    from public.students s
   where s.student_user_id = auth.uid()
     and s.deleted = false
   order by s.joined_at desc nulls last
   limit 1;

  if v_st.id is null then
    return null;
  end if;

  select * into v_group from public.groups g where g.id = v_st.group_id;

  select coalesce(jsonb_agg(jsonb_build_object('date', x.d, 'status', x.st) order by x.d desc), '[]'::jsonb)
    into v_att
    from (
      select se.date::text as d,
             case when (se.records ->> (v_st.id::text)) = 'a' then 'absent' else 'present' end as st
        from public.sessions se
       where se.group_id = v_st.group_id
         and se.deleted = false
         and se.records ? (v_st.id::text)
       order by se.date desc
       limit 60
    ) x;

  select coalesce(jsonb_agg(jsonb_build_object('month', p.month, 'amount', p.amount, 'date', p.date) order by p.month desc), '[]'::jsonb)
    into v_pay
    from public.payments p
   where p.student_id = v_st.id
     and p.deleted = false;

  return jsonb_build_object(
    'student', jsonb_build_object('id', v_st.id, 'name', v_st.name, 'joined_at', v_st.joined_at),
    'group', jsonb_build_object('name', coalesce(v_group.name, ''), 'fee', coalesce(v_group.fee, 0)),
    'attendance', v_att,
    'payments', v_pay
  );
end $$;

revoke all on function public.join_with_code(text) from public;
revoke all on function public.join_with_code(text) from anon;
revoke all on function public.student_home() from public;
revoke all on function public.student_home() from anon;
grant execute on function public.join_with_code(text) to authenticated;
grant execute on function public.student_home() to authenticated;
