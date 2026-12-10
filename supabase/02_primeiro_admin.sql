-- Torna você o primeiro admin. Rode depois de criar sua conta
-- (Supabase > Authentication > Users > Add user > Create new user).
-- Troque o e-mail abaixo pelo seu e rode em: SQL Editor > New query > Run.
-- O SQL Editor roda como dono do banco, por isso pode criar o primeiro admin.

insert into public.admins (user_id, email)
select id, lower(email) from auth.users where lower(email) = lower('SEU_EMAIL_AQUI')
on conflict (user_id) do nothing;

-- Confere: deve aparecer o seu e-mail.
select email, criado_em from public.admins;
