-- Jogo aberto para todos; pagamentos só para admins.
-- Rode depois dos arquivos 01, 02 e 03: SQL Editor > New query > Run. Pode rodar mais de uma vez.
--
-- - Qualquer pessoa (mesmo sem login) altera o jogo: adiciona nome, tira nome,
--   registra vencedor ou empate, usa o cronômetro.
-- - As regras da partida (jogadores por time, tempo, empate, vitórias seguidas)
--   só mudam por um admin, mesmo se alguém tentar por fora do app.
-- - Os pagamentos saem do registro do jogo e vão para tabelas que só admins veem.
--   Quem chega entra na lista de pagamento pela função registrar_participante,
--   que só consegue incluir o nome; não consegue ler nem mudar pagamentos.

-- 1. Lista de pagamento: uma linha por pessoa que veio.
create table if not exists public.participantes (
  pelada_id  text not null references public.peladas (id) on delete cascade,
  id         text not null,
  nome       text not null,
  pago       boolean not null default false,
  valor_pago integer not null default 0,
  criado_em  timestamptz not null default now(),
  primary key (pelada_id, id)
);

-- 2. Tempo de campo e valor da hora.
create table if not exists public.cobrancas (
  pelada_id  text primary key references public.peladas (id) on delete cascade,
  horas      numeric not null default 1 check (horas in (1, 1.5, 2)),
  valor_hora integer not null default 150
);

alter table public.participantes enable row level security;
alter table public.cobrancas     enable row level security;

drop policy if exists "admin cuida dos participantes" on public.participantes;
create policy "admin cuida dos participantes" on public.participantes
  for all to authenticated using (public.eh_admin()) with check (public.eh_admin());

drop policy if exists "admin cuida da cobranca" on public.cobrancas;
create policy "admin cuida da cobranca" on public.cobrancas
  for all to authenticated using (public.eh_admin()) with check (public.eh_admin());

-- Visitantes não têm nenhum acesso direto a estas tabelas.
revoke all on public.participantes, public.cobrancas from anon;
grant select, insert, update, delete on public.participantes, public.cobrancas to authenticated;

-- 3. Quem chega (ou muda de nome) entra na lista de pagamento.
--    Só grava o nome: não lê nada e não mexe em "pago".
create or replace function public.registrar_participante(p_pelada text, p_id text, p_nome text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  nome_limpo text := trim(coalesce(p_nome, ''));
begin
  if nome_limpo = '' or length(nome_limpo) > 60 then
    raise exception 'Nome inválido.';
  end if;
  if coalesce(trim(p_id), '') = '' or length(p_id) > 40 then
    raise exception 'Identificador inválido.';
  end if;
  if not exists (select 1 from public.peladas where id = p_pelada) then
    raise exception 'Pelada não encontrada.';
  end if;

  insert into public.participantes (pelada_id, id, nome)
  values (p_pelada, p_id, nome_limpo)
  on conflict (pelada_id, id) do update set nome = excluded.nome;
end;
$$;

revoke execute on function public.registrar_participante(text, text, text) from public;
grant execute on function public.registrar_participante(text, text, text) to anon, authenticated;

-- 4. Todos podem alterar o jogo (antes era só admin).
drop policy if exists "admin altera pelada"    on public.peladas;
drop policy if exists "todos alteram o jogo"   on public.peladas;
create policy "todos alteram o jogo" on public.peladas
  for update to anon, authenticated using (true) with check (true);
grant update on public.peladas to anon, authenticated;

-- 5. Quem não é admin não muda as regras da partida e não grava pagamentos no jogo.
create or replace function public.proteger_regras()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  new.dados := coalesce(new.dados, '{}'::jsonb) - 'pay';
  if not public.eh_admin() then
    new.dados := new.dados || jsonb_strip_nulls(jsonb_build_object(
      'size',  old.dados -> 'size',
      'dur',   old.dados -> 'dur',
      'draw',  old.dados -> 'draw',
      'limit', old.dados -> 'limit'
    ));
  end if;
  return new;
end;
$$;

drop trigger if exists peladas_proteger_regras on public.peladas;
create trigger peladas_proteger_regras
  before update on public.peladas
  for each row execute function public.proteger_regras();

-- 6. Leva os pagamentos que já estavam no registro do jogo para as tabelas novas.
insert into public.participantes (pelada_id, id, nome, pago, valor_pago)
select p.id,
       pessoa ->> 'id',
       pessoa ->> 'name',
       coalesce((pessoa ->> 'paid')::boolean, false),
       coalesce((pessoa ->> 'amount')::integer, 0)
from public.peladas p
cross join lateral jsonb_array_elements(coalesce(p.dados -> 'pay' -> 'people', '[]'::jsonb)) as pessoa
where pessoa ->> 'id' is not null and pessoa ->> 'name' is not null
on conflict (pelada_id, id) do nothing;

insert into public.cobrancas (pelada_id, horas)
select id, coalesce((dados -> 'pay' ->> 'hours')::numeric, 1)
from public.peladas
where dados ? 'pay' and coalesce((dados -> 'pay' ->> 'hours')::numeric, 1) in (1, 1.5, 2)
on conflict (pelada_id) do nothing;

update public.peladas set dados = dados - 'pay' where dados ? 'pay';

insert into public.cobrancas (pelada_id)
select id from public.peladas
on conflict (pelada_id) do nothing;

-- 7. Tempo real para os admins (as regras de acesso valem também aqui).
do $$
begin
  alter publication supabase_realtime add table public.participantes;
exception when duplicate_object then null;
end $$;
do $$
begin
  alter publication supabase_realtime add table public.cobrancas;
exception when duplicate_object then null;
end $$;
