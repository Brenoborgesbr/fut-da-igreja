# fut do Segueme

App para organizar a pelada por ordem de chegada.

- **Jogo** (aberto a todos): adicionar e tirar nomes (com confirmação), times por ordem de chegada, cronômetro, vitória ou empate (no empate em que os dois saem, par ou ímpar define quem volta primeiro para a fila).
- **Pagamentos** (só admin): todos que vieram, o campo a R$ 150 por hora (1 h, 1,5 h ou 2 h) dividido entre todos, arredondado para cima para um valor cheio, e o botão de confirmar pagamento.

- **Admin**: login com e-mail e senha. Só admins veem os pagamentos, tiram alguém da lista de pagamento, mudam as regras da partida e começam uma nova pelada.

## Banco de dados (Supabase)

O jogo fica no Supabase, num registro da tabela `peladas`. Os pagamentos ficam nas tabelas `participantes` e `cobrancas`, que só admins leem. Para montar o banco do zero, rode no SQL Editor do Supabase, nesta ordem:

1. `supabase/01_estrutura.sql`: tabelas, regras de acesso e tempo real.
2. `supabase/02_primeiro_admin.sql`: torna a sua conta admin. Antes, crie a conta em Authentication › Users › Add user.
3. `supabase/03_permissoes.sql`: libera as tabelas para o app. Já está incluído no 01; serve para projetos criados com a versão anterior do 01.
4. `supabase/04_jogo_aberto_pagamentos_admin.sql`: abre o jogo para todos e passa os pagamentos para tabelas que só admins leem.

O endereço do projeto e a chave publishable ficam em `js/config.js`. A chave publishable é pública. Nunca coloque no código a chave secret/service_role nem a senha do banco.

## Como abrir

Abra o `index.html` no navegador: com dois cliques, pelo VS Code, ou com a extensão Live Server. Não precisa de servidor, mas precisa de internet para falar com o banco.

Uma cópia da pelada fica no navegador (localStorage), para abrir rápido e mostrar a última versão quando estiver sem internet.

## Organização do código

- `js/modelo/`: regras da pelada (Jogador, Time, FilaDeEspera, Pelada, Partida, Cronometro, Regras) e do pagamento (Participante, Rateio)
- `js/servicos/`: banco do jogo (BancoDeDados), banco dos pagamentos (PagamentosBanco), login e admins (Autenticacao), cópia no navegador (Armazenamento) e funções de texto
- `js/interface/`: as partes da tela, incluindo a troca entre as páginas (Navegacao), a página de pagamentos (PagamentosView) e a página de admin (AdminView)
- `js/config.js`: endereço do Supabase e chave publishable
- `js/App.js`: liga a tela às regras e ao banco
- `js/main.js`: inicia o app

Os scripts são carregados em ordem no `index.html` (sem `import`/`export`), porque o navegador bloqueia módulos quando a página é aberta direto do arquivo. Ao criar um arquivo novo, inclua-o no `index.html` depois das classes que ele usa.
