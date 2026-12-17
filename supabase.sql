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
-- 7) المجموعات: المرحلة الدراسية وعدد الأماكن
alter table public.groups add column if not exists grade text not null default '';
alter table public.groups add column if not exists capacity integer not null default 20;
alter table public.students add column if not exists grade text not null default '';
alter table public.students add column if not exists guardian_phone text not null default '';

-- 8) حساب الطالب: اسمه ورقمه ومرحلته (قبل ما ينضم لأي مجموعة)
create table if not exists public.student_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  name text not null default '',
  phone text not null default '',
  guardian_phone text not null default '',
  grade text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.student_profiles add column if not exists name text not null default '';
alter table public.student_profiles add column if not exists phone text not null default '';
alter table public.student_profiles add column if not exists guardian_phone text not null default '';
alter table public.student_profiles add column if not exists grade text not null default '';
alter table public.student_profiles add column if not exists created_at timestamptz not null default now();
alter table public.student_profiles add column if not exists updated_at timestamptz not null default now();

alter table public.student_profiles enable row level security;
drop policy if exists edu_profile_own on public.student_profiles;
create policy edu_profile_own on public.student_profiles
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- 9) طلبات الانضمام: الطالب يبعت، والمدرس يوافق أو يرفض
create table if not exists public.requests (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  group_id uuid not null,
  student_user_id uuid not null,
  name text not null default '',
  phone text not null default '',
  guardian_phone text not null default '',
  grade text not null default '',
  status text not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted boolean not null default false
);
alter table public.requests add column if not exists teacher_id uuid not null default auth.uid();
alter table public.requests add column if not exists group_id uuid;
alter table public.requests add column if not exists student_user_id uuid;
alter table public.requests add column if not exists name text not null default '';
alter table public.requests add column if not exists phone text not null default '';
alter table public.requests add column if not exists guardian_phone text not null default '';
alter table public.requests add column if not exists grade text not null default '';
alter table public.requests add column if not exists status text not null default 'pending';
alter table public.requests add column if not exists created_at timestamptz not null default now();
alter table public.requests add column if not exists updated_at timestamptz not null default now();
alter table public.requests add column if not exists deleted boolean not null default false;

create index if not exists requests_teacher_idx on public.requests (teacher_id, status);
create unique index if not exists requests_one_pending on public.requests (student_user_id)
  where status = 'pending' and deleted = false;
alter table public.requests enable row level security;
drop policy if exists edu_requests_read on public.requests;
create policy edu_requests_read on public.requests
  for select to authenticated
  using (teacher_id = auth.uid() or student_user_id = auth.uid());
drop policy if exists edu_requests_teacher on public.requests;
create policy edu_requests_teacher on public.requests
  for update to authenticated
  using (teacher_id = auth.uid())
  with check (teacher_id = auth.uid());

-- 10) دوال الطالب: حفظ بياناته، حالته، المجموعات المتاحة، وطلب الانضمام
drop function if exists public.student_profile_save(text, text, text);

create or replace function public.student_profile_save(p_name text, p_phone text, p_guardian text, p_grade text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then return jsonb_build_object('ok', false, 'error', 'auth'); end if;
  if coalesce(btrim(p_name), '') = '' then return jsonb_build_object('ok', false, 'error', 'name'); end if;
  if coalesce(btrim(p_phone), '') = '' then return jsonb_build_object('ok', false, 'error', 'phone'); end if;
  if coalesce(btrim(p_guardian), '') = '' then return jsonb_build_object('ok', false, 'error', 'guardian'); end if;
  insert into public.student_profiles (user_id, name, phone, guardian_phone, grade)
  values (uid, btrim(p_name), btrim(p_phone), btrim(p_guardian), btrim(p_grade))
  on conflict (user_id) do update
    set name = excluded.name, phone = excluded.phone, guardian_phone = excluded.guardian_phone,
        grade = excluded.grade, updated_at = now();
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.student_state()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  pr public.student_profiles;
  st public.students;
  gr public.groups;
  rq public.requests;
  prof jsonb;
begin
  if uid is null then return null; end if;
  select * into pr from public.student_profiles where user_id = uid;
  prof := case when pr.user_id is null then null
    else jsonb_build_object('name', pr.name, 'phone', pr.phone, 'guardian_phone', pr.guardian_phone, 'grade', pr.grade) end;

  select * into st from public.students
   where student_user_id = uid and not deleted
   order by created_at desc
   limit 1;

  if st.id is not null then
    select * into gr from public.groups where id = st.group_id;
    return jsonb_build_object(
      'profile', prof,
      'request', null,
      'member', jsonb_build_object(
        'student', jsonb_build_object('id', st.id, 'name', st.name, 'phone', st.phone, 'guardian_phone', st.guardian_phone),
        'group', jsonb_build_object('id', gr.id, 'name', gr.name, 'fee', gr.fee, 'grade', gr.grade),
        'attendance', coalesce((
          select jsonb_agg(jsonb_build_object(
            'date', s.date,
            'status', case when s.records->>st.id::text = 'p' then 'present' else 'absent' end
          ) order by s.date desc)
          from public.sessions s
          where s.group_id = st.group_id and not s.deleted and s.records ? st.id::text
        ), '[]'::jsonb),
        'payments', coalesce((
          select jsonb_agg(jsonb_build_object('month', p.month, 'amount', p.amount, 'date', p.date) order by p.month desc)
          from public.payments p
          where p.student_id = st.id and not p.deleted
        ), '[]'::jsonb)
      )
    );
  end if;

  select * into rq from public.requests
   where student_user_id = uid and not deleted
   order by created_at desc
   limit 1;

  return jsonb_build_object(
    'profile', prof,
    'member', null,
    'request', case when rq.id is null then null else jsonb_build_object(
      'id', rq.id,
      'status', rq.status,
      'group', coalesce((select g2.name from public.groups g2 where g2.id = rq.group_id), ''),
      'created_at', rq.created_at
    ) end
  );
end $$;

create or replace function public.student_groups()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  my_grade text;
  res jsonb;
begin
  if uid is null then return '[]'::jsonb; end if;
  select grade into my_grade from public.student_profiles where user_id = uid;
  if my_grade is null or my_grade = '' then return '[]'::jsonb; end if;
  select coalesce(jsonb_agg(x order by x->>'name'), '[]'::jsonb) into res from (
    select jsonb_build_object(
      'id', g.id,
      'name', g.name,
      'fee', g.fee,
      'grade', g.grade,
      'capacity', g.capacity,
      'taken', (select count(*) from public.students s where s.group_id = g.id and not s.deleted)
    ) as x
    from public.groups g
    where not g.deleted and g.grade = my_grade
  ) t;
  return coalesce(res, '[]'::jsonb);
end $$;

create or replace function public.student_request(p_group_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  pr public.student_profiles;
  gr public.groups;
  taken integer;
begin
  if uid is null then return jsonb_build_object('ok', false, 'error', 'auth'); end if;
  select * into pr from public.student_profiles where user_id = uid;
  if pr.user_id is null then return jsonb_build_object('ok', false, 'error', 'profile'); end if;
  if exists (select 1 from public.students s where s.student_user_id = uid and not s.deleted) then
    return jsonb_build_object('ok', false, 'error', 'member');
  end if;
  select * into gr from public.groups where id = p_group_id and not deleted;
  if gr.id is null then return jsonb_build_object('ok', false, 'error', 'notfound'); end if;
  if gr.grade <> pr.grade then return jsonb_build_object('ok', false, 'error', 'grade'); end if;
  select count(*) into taken from public.students s where s.group_id = gr.id and not s.deleted;
  if taken >= gr.capacity then return jsonb_build_object('ok', false, 'error', 'full'); end if;
  if exists (select 1 from public.requests r where r.student_user_id = uid and r.status = 'pending' and not r.deleted) then
    return jsonb_build_object('ok', false, 'error', 'pending');
  end if;
  insert into public.requests (teacher_id, group_id, student_user_id, name, phone, guardian_phone, grade)
  values (gr.user_id, gr.id, uid, pr.name, pr.phone, pr.guardian_phone, pr.grade);
  return jsonb_build_object('ok', true);
end $$;

-- 11) دوال المدرس: طلباته، وقرار القبول أو الرفض
create or replace function public.teacher_me()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then return jsonb_build_object('teacher', false); end if;
  return jsonb_build_object('teacher', exists (
    select 1 from public.groups g where g.user_id = uid and not g.deleted
  ));
end $$;

create or replace function public.teacher_requests()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  res jsonb;
begin
  if uid is null then return '[]'::jsonb; end if;
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', r.id,
    'name', r.name,
    'phone', r.phone,
    'guardian_phone', r.guardian_phone,
    'grade', r.grade,
    'group', coalesce((select g.name from public.groups g where g.id = r.group_id), ''),
    'created_at', r.created_at
  ) order by r.created_at), '[]'::jsonb) into res
  from public.requests r
  where r.teacher_id = uid and r.status = 'pending' and not r.deleted;
  return coalesce(res, '[]'::jsonb);
end $$;

create or replace function public.teacher_decide(p_request_id uuid, p_accept boolean)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  rq public.requests;
  gr public.groups;
  taken integer;
  new_id uuid;
begin
  if uid is null then return jsonb_build_object('ok', false, 'error', 'auth'); end if;
  select * into rq from public.requests
   where id = p_request_id and teacher_id = uid and status = 'pending' and not deleted;
  if rq.id is null then return jsonb_build_object('ok', false, 'error', 'notfound'); end if;

  if not p_accept then
    update public.requests set status = 'declined', updated_at = now() where id = rq.id;
    return jsonb_build_object('ok', true, 'status', 'declined');
  end if;

  select * into gr from public.groups where id = rq.group_id;
  if gr.id is null then return jsonb_build_object('ok', false, 'error', 'notfound'); end if;

  if exists (select 1 from public.students s where s.student_user_id = rq.student_user_id and not s.deleted) then
    update public.requests set status = 'accepted', updated_at = now() where id = rq.id;
    return jsonb_build_object('ok', true, 'status', 'accepted', 'already', true);
  end if;

  select count(*) into taken from public.students s where s.group_id = gr.id and not s.deleted;
  if taken >= gr.capacity then
    return jsonb_build_object('ok', false, 'error', 'full');
  end if;

  insert into public.students (id, group_id, name, phone, guardian_phone, grade, user_id, student_user_id, joined_at)
  values (gen_random_uuid(), gr.id, rq.name, rq.phone, rq.guardian_phone, coalesce(nullif(rq.grade, ''), gr.grade), gr.user_id, rq.student_user_id, now())
  returning id into new_id;

  update public.requests set status = 'accepted', updated_at = now() where id = rq.id;
  return jsonb_build_object('ok', true, 'status', 'accepted', 'student_id', new_id);
end $$;

-- 12) الدوال دي للحسابات المسجلة بس
revoke all on function public.student_profile_save(text, text, text, text) from public;
revoke all on function public.student_state() from public;
revoke all on function public.student_groups() from public;
revoke all on function public.student_request(uuid) from public;
revoke all on function public.teacher_me() from public;
revoke all on function public.teacher_requests() from public;
revoke all on function public.teacher_decide(uuid, boolean) from public;
revoke all on function public.student_profile_save(text, text, text, text) from anon;
revoke all on function public.student_state() from anon;
revoke all on function public.student_groups() from anon;
revoke all on function public.student_request(uuid) from anon;
revoke all on function public.teacher_me() from anon;
revoke all on function public.teacher_requests() from anon;
revoke all on function public.teacher_decide(uuid, boolean) from anon;

grant execute on function public.student_profile_save(text, text, text, text) to authenticated;
grant execute on function public.student_state() to authenticated;
grant execute on function public.student_groups() to authenticated;
grant execute on function public.student_request(uuid) to authenticated;
grant execute on function public.teacher_me() to authenticated;
grant execute on function public.teacher_requests() to authenticated;
grant execute on function public.teacher_decide(uuid, boolean) to authenticated;

-- 13) حذف الحساب من جوه التطبيق: الطالب أو المدرس بيمسح حسابه وكل حاجة ليه
create or replace function public.delete_my_account()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then return jsonb_build_object('ok', false, 'error', 'auth'); end if;

  delete from public.requests where teacher_id = uid or student_user_id = uid;
  delete from public.students where user_id = uid or student_user_id = uid;
  delete from public.sessions where user_id = uid;
  delete from public.payments where user_id = uid;
  delete from public.groups where user_id = uid;
  delete from public.student_profiles where user_id = uid;

  delete from auth.users where id = uid;

  return jsonb_build_object('ok', true);
end $$;

revoke all on function public.delete_my_account() from public;
revoke all on function public.delete_my_account() from anon;
grant execute on function public.delete_my_account() to authenticated;

