# fut do Segueme

App para organizar a pelada por ordem de chegada.

## Como abrir

Abra o `index.html` no navegador: com dois cliques, pelo VS Code, ou com a extensão Live Server. Não precisa de servidor.

Os dados da pelada ficam salvos no próprio navegador (localStorage). Cada navegador e cada aparelho têm a sua lista.

## Organização do código

- `js/modelo/`: regras da pelada (Jogador, Time, FilaDeEspera, Pelada, Partida, Cronometro, Regras)
- `js/servicos/`: salvar no navegador, desfazer e funções de texto
- `js/interface/`: as partes da tela
- `js/App.js`: liga a tela às regras
- `js/main.js`: inicia o app

Os scripts são carregados em ordem no `index.html` (sem `import`/`export`), porque o navegador bloqueia módulos quando a página é aberta direto do arquivo. Ao criar um arquivo novo, inclua-o no `index.html` depois das classes que ele usa.
