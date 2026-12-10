-- Libera as tabelas para o app (a chave publishable).
-- Projetos novos do Supabase não liberam tabelas novas automaticamente.
-- Quem pode fazer o quê continua decidido pelas regras (RLS) do 01_estrutura.sql:
-- todos veem; só admin altera.
-- Rode em: SQL Editor > New query > Run. Pode rodar mais de uma vez.

grant usage on schema public to anon, authenticated;

grant select on public.peladas to anon, authenticated;
grant insert, update on public.peladas to authenticated;

grant select, delete on public.admins to authenticated;

grant execute on function public.eh_admin() to anon, authenticated;
grant execute on function public.promover_admin(text) to authenticated;
