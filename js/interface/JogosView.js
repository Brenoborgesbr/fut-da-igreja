import { plural } from '../servicos/texto.js';

// Lista dos jogos terminados, do mais recente para o mais antigo.
export class JogosView {
  constructor(lista, contador) {
    this.lista = lista;
    this.contador = contador;
  }

  render(pelada) {
    const jogos = pelada.partidas;
    this.contador.textContent = jogos.length ? plural(jogos.length, 'jogo', 'jogos') : '';
    this.lista.innerHTML = jogos.length
      ? jogos.map(p => this.linha(p)).join('')
      : '<li class="vazio">Nenhum jogo terminado ainda.</li>';
  }

  linha(p) {
    const r = !p.empate ? `venceu Time ${p.vencedor}`
      : p.parOuImpar ? `empate, Time ${p.parOuImpar} ganhou o par ou ímpar` : 'empate';
    return `<li><time>${p.horario}</time><span>Time ${p.timeA} × Time ${p.timeB}, ${r}</span><span class="res">${p.golsA} × ${p.golsB}</span></li>`;
  }
}
