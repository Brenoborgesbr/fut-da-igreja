# fut do Segueme

App para organizar a pelada por ordem de chegada.

- **Jogo**: times por ordem de chegada, cronômetro, vitória ou empate (no empate em que os dois saem, par ou ímpar define quem volta primeiro para a fila).
- **Pagamentos**: todos que vieram, o campo a R$ 150 por hora (1 h, 1,5 h ou 2 h) dividido entre todos, arredondado para cima para um valor cheio, e o botão de confirmar pagamento.

## Como abrir

Abra o `index.html` no navegador: com dois cliques, pelo VS Code, ou com a extensão Live Server. Não precisa de servidor.

Os dados da pelada ficam salvos no próprio navegador (localStorage). Cada navegador e cada aparelho têm a sua lista.

## Organização do código

- `js/modelo/`: regras da pelada (Jogador, Time, FilaDeEspera, Pelada, Partida, Cronometro, Regras) e do pagamento (Participante, Rateio)
- `js/servicos/`: salvar no navegador e funções de texto
- `js/interface/`: as partes da tela, incluindo a troca entre as páginas (Navegacao) e a página de pagamentos (PagamentosView)
- `js/App.js`: liga a tela às regras
- `js/main.js`: inicia o app

Os scripts são carregados em ordem no `index.html` (sem `import`/`export`), porque o navegador bloqueia módulos quando a página é aberta direto do arquivo. Ao criar um arquivo novo, inclua-o no `index.html` depois das classes que ele usa.
