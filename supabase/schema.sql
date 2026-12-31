-- Esquema de base de datos para QuincenaFlow (Supabase PostgreSQL)
-- Ejecuta este script en el SQL Editor de tu proyecto Supabase.

-- 1. Configuracion financiera del usuario
create table if not exists public.user_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  default_income numeric(12,2) not null default 500,
  safety_cushion numeric(12,2) not null default 60,
  pay_days integer[] not null default '{15,30}',
  currency text not null default 'USD',
  rollover_balance numeric(12,2) not null default 0,
  bot_name text not null default 'FinBot',
  updated_at timestamptz not null default now()
);

-- 2. Gastos fijos / apartados (ej. Alquiler $100/mes -> $50 por quincena, Suscripciones)
create table if not exists public.fixed_expenses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  monthly_amount numeric(12,2) not null check (monthly_amount >= 0),
  per_quincena numeric(12,2) not null check (per_quincena >= 0),
  reserved numeric(12,2) not null default 0 check (reserved >= 0),
  due_day integer not null default 30 check (due_day between 1 and 31),
  category text not null default 'Vivienda',
  is_paid_this_month boolean not null default false,
  created_at timestamptz not null default now()
);

-- 3. Metas de ahorro (ej. Armar mi PC)
create table if not exists public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  target_amount numeric(12,2) not null check (target_amount > 0),
  saved_amount numeric(12,2) not null default 0 check (saved_amount >= 0),
  accent text not null default '#0ea5e9',
  icon text not null default 'laptop',
  created_at timestamptz not null default now()
);

-- 4. Movimientos (ingresos, gastos variables, pagos fijos, abonos a metas)
create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  type text not null check (type in ('income', 'expense', 'fixed_reserve', 'goal_contribution')),
  amount numeric(12,2) not null check (amount > 0),
  category text not null,
  description text not null default '',
  date date not null default current_date,
  quincena_key text not null, -- ej: '2026-12-Q2'
  goal_id uuid references public.goals(id) on delete set null,
  fixed_id uuid references public.fixed_expenses(id) on delete set null,
  created_at timestamptz not null default now()
);

-- Indices para consultas rapidas por usuario y quincena
create index if not exists idx_transactions_user_quincena
  on public.transactions(user_id, quincena_key, date desc);
create index if not exists idx_fixed_user
  on public.fixed_expenses(user_id);
create index if not exists idx_goals_user
  on public.goals(user_id);

-- Permisos explicitos para usuarios autenticados (necesario en Postgres / Supabase)
grant usage on schema public to authenticated;
grant select, insert, update, delete on table public.user_settings to authenticated;
grant select, insert, update, delete on table public.fixed_expenses to authenticated;
grant select, insert, update, delete on table public.goals to authenticated;
grant select, insert, update, delete on table public.transactions to authenticated;

-- Seguridad Row Level Security (RLS): cada usuario solo ve y edita lo suyo
alter table public.user_settings enable row level security;
alter table public.fixed_expenses enable row level security;
alter table public.goals enable row level security;
alter table public.transactions enable row level security;

create policy "settings_select_own" on public.user_settings for select using (auth.uid() = user_id);
create policy "settings_upsert_own" on public.user_settings for insert with check (auth.uid() = user_id);
create policy "settings_update_own" on public.user_settings for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "fixed_all_own" on public.fixed_expenses for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "goals_all_own" on public.goals for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "transactions_all_own" on public.transactions for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
