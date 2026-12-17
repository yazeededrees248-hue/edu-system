-- دفتر المدرس: ربط البيانات بحساب المدرس (إيميل وكلمة سر)
-- شغّل الملف ده كله مرة واحدة من SQL Editor في Supabase.
-- آمن إنه يتشغّل على المشروع الحالي، وبيستبدل طريقة كود المدرس القديمة.

-- 1) شيل بيانات التجربة القديمة (كانت مربوطة بالكود)
delete from public.payments;
delete from public.sessions;
delete from public.students;
delete from public.groups;

-- 2) شيل الحماية القديمة اللي كانت شغالة بكود المدرس
drop policy if exists edu_groups_all on public.groups;
drop policy if exists edu_students_all on public.students;
drop policy if exists edu_sessions_all on public.sessions;
drop policy if exists edu_payments_all on public.payments;

revoke all on public.groups from anon;
revoke all on public.students from anon;
revoke all on public.sessions from anon;
revoke all on public.payments from anon;

drop index if exists groups_code_idx;
drop index if exists students_code_idx;
drop index if exists sessions_code_idx;
drop index if exists payments_code_idx;

-- 3) شيل عمود الكود، وحدد صاحب كل صف بحساب Supabase
alter table public.groups drop column if exists code_hash;
alter table public.students drop column if exists code_hash;
alter table public.sessions drop column if exists code_hash;
alter table public.payments drop column if exists code_hash;

drop function if exists public.request_code_hash();

alter table public.groups add column if not exists user_id uuid not null default auth.uid() references auth.users(id) on delete cascade;
alter table public.students add column if not exists user_id uuid not null default auth.uid() references auth.users(id) on delete cascade;
alter table public.sessions add column if not exists user_id uuid not null default auth.uid() references auth.users(id) on delete cascade;
alter table public.payments add column if not exists user_id uuid not null default auth.uid() references auth.users(id) on delete cascade;

create index if not exists groups_user_idx on public.groups (user_id);
create index if not exists students_user_idx on public.students (user_id);
create index if not exists sessions_user_idx on public.sessions (user_id);
create index if not exists payments_user_idx on public.payments (user_id);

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
