import { App } from './App.js';

// Ponto de entrada: cria o app e, no visualizador do Claude, preserva o estado entre versões.
function iniciar(dados) {
  const app = new App(dados);
  window.claude?.hot?.snapshot?.(() => app.estado());
}

if (window.claude?.hot?.ready) window.claude.hot.ready(iniciar);
else iniciar(window.claude?.hot?.data ?? {});
