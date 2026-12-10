// Configuração do banco (Supabase).
// A chave "publishable" é pública: ela pode ficar no código do app.
// Quem pode alterar a pelada é decidido pelas regras do banco (supabase/01_estrutura.sql).
// Nunca coloque aqui a chave "secret"/"service_role" nem a senha do banco.
const CONFIG = {
  supabaseUrl: 'https://zfhqvvpneevqmysvpfgu.supabase.co',
  supabaseChave: 'sb_publishable_9NmONVcAdS6DyDPE4TI4qw_XjtFe2uu',
  peladaId: 'segue-me',
};
