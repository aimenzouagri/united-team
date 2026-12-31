-- ميزانية البيت: جداول قاعدة البيانات
-- قبل التشغيل: غيّر الإيميل في السطر اللي تحت لنفس الإيميل اللي سويت فيه المستخدم في Supabase.
create or replace function public.is_household() returns boolean language sql stable as $$
  select coalesce(auth.jwt() ->> 'email', '') = lower('YOUR_EMAIL@example.com')
$$;

create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  amount numeric not null check (amount > 0),
  cat text not null,
  note text default '',
  date text not null,
  month text not null,
  at bigint not null,
  debt_id uuid,
  created_at timestamptz default now()
);
create index if not exists expenses_month_idx on public.expenses (month);

create table if not exists public.debts (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  total numeric not null check (total > 0),
  note text default '',
  at bigint
);

create table if not exists public.settings (
  id text primary key,
  salary numeric,
  budgets jsonb
);

alter table public.expenses enable row level security;
alter table public.debts enable row level security;
alter table public.settings enable row level security;

drop policy if exists household on public.expenses;
drop policy if exists household on public.debts;
drop policy if exists household on public.settings;
create policy household on public.expenses for all to authenticated using (public.is_household()) with check (public.is_household());
create policy household on public.debts for all to authenticated using (public.is_household()) with check (public.is_household());
create policy household on public.settings for all to authenticated using (public.is_household()) with check (public.is_household());

-- صلاحية التطبيق على الجداول (الحماية من القواعد اللي فوق)
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.expenses, public.debts, public.settings to authenticated;

-- عشان اللي تسجله زوجتك يطلع عندك على طول
alter publication supabase_realtime add table public.expenses, public.debts, public.settings;
