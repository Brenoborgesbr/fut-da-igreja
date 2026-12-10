-- Pelada do Segue-me: estrutura do banco no Supabase.
-- Rode este arquivo inteiro uma vez em: Supabase > SQL Editor > New query > Run.
--
-- Ideia: a pelada inteira fica num registro só (coluna "dados", em JSON),
-- no mesmo formato que o app já salva hoje no navegador.
-- Todos podem ver; só quem está na tabela "admins" pode alterar.

-- 1. A pelada
create table if not exists public.peladas (
  id             text primary key,
  dados          jsonb not null default '{}'::jsonb,
  atualizado_em  timestamptz not null default now(),
  atualizado_por uuid references auth.users (id) on delete set null
);

-- 2. Quem pode alterar (admins)
create table if not exists public.admins (
  user_id   uuid primary key references auth.users (id) on delete cascade,
  email     text not null,
  criado_em timestamptz not null default now()
);

-- 3. Diz se quem está logado é admin.
--    "security definer" deixa a função ler a tabela admins sem abrir a tabela para todos.
create or replace function public.eh_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

-- 4. Admin promove outra pessoa pelo e-mail (a pessoa precisa já ter conta).
create or replace function public.promover_admin(email_novo text)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  novo_id uuid;
begin
  if not public.eh_admin() then
    raise exception 'Só admins podem adicionar admins.';
  end if;

  select id into novo_id from auth.users where lower(email) = lower(trim(email_novo));
  if novo_id is null then
    raise exception 'Nenhuma conta com o e-mail %.', email_novo;
  end if;

  insert into public.admins (user_id, email)
  values (novo_id, lower(trim(email_novo)))
  on conflict (user_id) do nothing;

  return 'ok';
end;
$$;

-- Visitantes sem login não podem chamar a função de promover.
revoke execute on function public.promover_admin(text) from public, anon;
grant execute on function public.promover_admin(text) to authenticated;

-- 5. Regras de acesso (Row Level Security)
alter table public.peladas enable row level security;
alter table public.admins  enable row level security;

drop policy if exists "todos veem a pelada"  on public.peladas;
drop policy if exists "admin cria pelada"    on public.peladas;
drop policy if exists "admin altera pelada"  on public.peladas;
create policy "todos veem a pelada" on public.peladas
  for select to anon, authenticated using (true);
create policy "admin cria pelada" on public.peladas
  for insert to authenticated with check (public.eh_admin());
create policy "admin altera pelada" on public.peladas
  for update to authenticated using (public.eh_admin()) with check (public.eh_admin());

drop policy if exists "admin ve admins"     on public.admins;
drop policy if exists "admin remove admin"  on public.admins;
create policy "admin ve admins" on public.admins
  for select to authenticated using (public.eh_admin() or user_id = auth.uid());
create policy "admin remove admin" on public.admins
  for delete to authenticated using (public.eh_admin());
-- Novos admins entram só pela função promover_admin (não há regra de insert direto).

-- 6. Atualiza a data e quem alterou a cada mudança.
create or replace function public.marcar_alteracao()
returns trigger
language plpgsql
as $$
begin
  new.atualizado_em := now();
  new.atualizado_por := auth.uid();
  return new;
end;
$$;

drop trigger if exists peladas_marcar_alteracao on public.peladas;
create trigger peladas_marcar_alteracao
  before insert or update on public.peladas
  for each row execute function public.marcar_alteracao();

-- 7. Tempo real: quando o admin muda algo, quem está com o app aberto vê na hora.
do $$
begin
  alter publication supabase_realtime add table public.peladas;
exception when duplicate_object then null;
end $$;

-- 8. Libera as tabelas para o app (projetos novos não liberam automaticamente).
grant usage on schema public to anon, authenticated;
grant select on public.peladas to anon, authenticated;
grant insert, update on public.peladas to authenticated;
grant select, delete on public.admins to authenticated;
grant execute on function public.eh_admin() to anon, authenticated;

-- 9. A pelada do Segue-me (começa vazia; o app mostra o exemplo até o admin começar).
insert into public.peladas (id) values ('segue-me') on conflict (id) do nothing;
