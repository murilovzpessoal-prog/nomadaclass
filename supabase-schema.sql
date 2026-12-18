-- =========================================================
-- NOMAD CLASS — Schema completo no Supabase (PostgreSQL)
-- Projeto: https://yscsnfjrsslvpbhrimom.supabase.co
-- =========================================================

-- 1. Usuários (Alunos + ADM)
create table if not exists public.nc_users (
  id text primary key,
  name text not null,
  email text not null unique,
  password text not null,
  role text not null default 'Aluna Nomad Class',
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);

-- 2. Módulos, Aulas e Materiais
create table if not exists public.nc_modules (
  id text primary key,
  num text not null,
  title text not null,
  subtitle text not null default '',
  mentor text not null default 'murilo',
  about text not null default '',
  sort_order int not null default 0,
  lessons jsonb not null default '[]'::jsonb,
  resources jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

-- 3. Produtos em Alta
create table if not exists public.nc_products (
  id text primary key,
  name text not null,
  cat text not null default 'Geral',
  price numeric not null default 0,
  img text not null default '',
  creator text not null default '',
  sales int not null default 0,
  views numeric not null default 0,
  likes numeric not null default 0,
  ad boolean not null default true,
  hook text not null default '',
  angle text not null default '',
  why jsonb not null default '[]'::jsonb,
  sort_order int not null default 0,
  updated_at timestamptz not null default now()
);

-- 4. Prompts de IA (Roteiro Viral & Headline)
create table if not exists public.nc_prompts (
  id text primary key,
  title text not null,
  target text not null default 'Roteiro Viral',
  text text not null,
  created_at timestamptz not null default now()
);

-- 5. Progresso & Anotações por Aluno
create table if not exists public.nc_student_progress (
  email text primary key,
  done jsonb not null default '{}'::jsonb,
  notes jsonb not null default '{}'::jsonb,
  market text not null default 'US',
  playback_rate numeric not null default 1,
  updated_at timestamptz not null default now()
);

-- Habilita RLS e libera acesso via REST para o app
alter table public.nc_users enable row level security;
alter table public.nc_modules enable row level security;
alter table public.nc_products enable row level security;
alter table public.nc_prompts enable row level security;
alter table public.nc_student_progress enable row level security;

drop policy if exists "nc_users_all" on public.nc_users;
create policy "nc_users_all" on public.nc_users for all using (true) with check (true);

drop policy if exists "nc_modules_all" on public.nc_modules;
create policy "nc_modules_all" on public.nc_modules for all using (true) with check (true);

drop policy if exists "nc_products_all" on public.nc_products;
create policy "nc_products_all" on public.nc_products for all using (true) with check (true);

drop policy if exists "nc_prompts_all" on public.nc_prompts;
create policy "nc_prompts_all" on public.nc_prompts for all using (true) with check (true);

drop policy if exists "nc_progress_all" on public.nc_student_progress;
create policy "nc_progress_all" on public.nc_student_progress for all using (true) with check (true);

-- Seed inicial: ADM + Aluna padrão
insert into public.nc_users (id, name, email, password, role, is_admin)
values
  ('u-adm', 'Administrador', 'adm@gmail.com', 'nomadclass2026k', 'Administrador', true),
  ('u-mariana', 'Mariana Alves', 'mariana@email.com', 'nomadclass', 'Aluna Nomad Class', false)
on conflict (email) do nothing;
