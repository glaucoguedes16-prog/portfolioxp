-- ==============================================================================
-- GLAUCO GUEDES — WORKSTATION PORTFOLIO (portfolioxp)
-- Schema PostgreSQL + Row Level Security (RLS) para o Mural de Recados
-- Execute este script no SQL Editor do seu projeto Supabase.
-- ==============================================================================

-- Extensão necessária para geração de UUIDs
create extension if not exists "pgcrypto";

-- 1. Tabela principal de recados públicos
create table if not exists public.guestbook_messages (
  id uuid primary key default gen_random_uuid(),
  author_name text not null check (char_length(trim(author_name)) between 2 and 40),
  message text not null check (char_length(trim(message)) between 5 and 300),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  ip_hash text,
  message_hash text,
  user_agent text,
  created_at timestamptz not null default now(),
  moderated_at timestamptz,
  constraint chk_no_html_tags check (
    author_name !~* '<[^>]+>'
    and message !~* '<[^>]+>'
  )
);

-- Caso a tabela já exista de uma versão anterior, garante coluna e constraint
alter table public.guestbook_messages
  add column if not exists user_agent text;

alter table public.guestbook_messages
  drop constraint if exists chk_no_html_tags;

alter table public.guestbook_messages
  add constraint chk_no_html_tags check (
    author_name !~* '<[^>]+>'
    and message !~* '<[^>]+>'
  );

-- Índices para consultas rápidas e verificação anti-duplicidade
create index if not exists idx_guestbook_status_created
  on public.guestbook_messages (status, created_at desc);

create index if not exists idx_guestbook_ip_created
  on public.guestbook_messages (ip_hash, created_at desc);

create index if not exists idx_guestbook_msg_hash
  on public.guestbook_messages (message_hash, created_at desc);

-- 2. View pública segura (nunca expõe ip_hash, message_hash, status ou user_agent)
create or replace view public.guestbook_public_messages
with (security_invoker = false)
as
  select
    id,
    author_name,
    message,
    created_at
  from public.guestbook_messages
  where status = 'approved'
  order by created_at desc;

revoke all on public.guestbook_public_messages from public, anon, authenticated;
grant select on public.guestbook_public_messages to anon, authenticated;

-- 3. Tabela de administradores autorizados (vinculada ao Supabase Auth)
create table if not exists public.portfolio_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  created_at timestamptz not null default now()
);

alter table public.portfolio_admins enable row level security;

revoke all on public.portfolio_admins from public, anon;
grant select on public.portfolio_admins to authenticated;

-- Nenhum usuário anônimo pode ler ou alterar portfolio_admins
drop policy if exists "Admins can view own admin record" on public.portfolio_admins;
create policy "Admins can view own admin record"
  on public.portfolio_admins
  for select
  to authenticated
  using (auth.uid() = user_id);

-- Função auxiliar SECURITY DEFINER para validar se o usuário autenticado é admin
create or replace function public.is_portfolio_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.portfolio_admins
    where user_id = auth.uid()
  );
$$;

revoke all on function public.is_portfolio_admin() from public, anon;
grant execute on function public.is_portfolio_admin() to authenticated;

-- 4. Ativar Row Level Security (RLS) obrigatório em guestbook_messages
alter table public.guestbook_messages enable row level security;
alter table public.guestbook_messages force row level security;

-- Revoga privilégios diretos inseguros e restringe colunas visíveis por perfil
revoke all on public.guestbook_messages from public, anon, authenticated;
grant select (id, author_name, message, created_at) on public.guestbook_messages to anon;
grant select (id, author_name, message, status, created_at, moderated_at, user_agent), update (status, moderated_at), delete on public.guestbook_messages to authenticated;

-- Política 1: Visitantes públicos só leem recados APROVADOS; admin lê todos
drop policy if exists "Public read approved guestbook messages" on public.guestbook_messages;
create policy "Public read approved guestbook messages"
  on public.guestbook_messages
  for select
  to anon, authenticated
  using (status = 'approved' or public.is_portfolio_admin());

-- Política 2: Inserção direta via cliente bloqueada para anon
-- Todas as novas mensagens devem passar pela Supabase Edge Function (guestbook-submit)
-- utilizando service_role no servidor após validação, sanitização e rate-limit.
drop policy if exists "Only admin can insert directly if needed" on public.guestbook_messages;
create policy "Only admin can insert directly if needed"
  on public.guestbook_messages
  for insert
  to authenticated
  with check (public.is_portfolio_admin());

-- Política 3: Apenas o administrador autenticado pode aprovar/rejeitar recados
drop policy if exists "Only admin can update guestbook messages" on public.guestbook_messages;
create policy "Only admin can update guestbook messages"
  on public.guestbook_messages
  for update
  to authenticated
  using (public.is_portfolio_admin())
  with check (
    public.is_portfolio_admin()
    and status in ('pending', 'approved', 'rejected')
  );

-- Política 4: Apenas o administrador autenticado pode excluir recados
drop policy if exists "Only admin can delete guestbook messages" on public.guestbook_messages;
create policy "Only admin can delete guestbook messages"
  on public.guestbook_messages
  for delete
  to authenticated
  using (public.is_portfolio_admin());

-- ==============================================================================
-- INSTRUÇÃO PÓS-CRIAÇÃO DE USUÁRIO ADMIN:
-- 1. No painel Supabase > Authentication > Users, crie seu usuário (glaucoguedes16@gmail.com).
-- 2. Copie o UUID do usuário criado e execute:
--    insert into public.portfolio_admins (user_id, email)
--    values ('SEU-UUID-AQUI', 'glaucoguedes16@gmail.com');
-- ==============================================================================
