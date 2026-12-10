import { Jogador } from './Jogador.js';

// A fila de quem está de fora, em ordem de entrada nos próximos times.
export class FilaDeEspera {
  constructor(jogadores = []) {
    this.jogadores = jogadores;
  }

  get tamanho() {
    return this.jogadores.length;
  }

  get vazia() {
    return this.jogadores.length === 0;
  }

  // Regra de chegada: quem chega fica depois de quem ainda não jogou
  // e antes de todos que já jogaram (o time de fora que já participou de um jogo).
  chegar(jogador) {
    const i = this.jogadores.findIndex(j => j.jaJogou);
    if (i < 0) this.jogadores.push(jogador);
    else this.jogadores.splice(i, 0, jogador);
  }

  // Time que perdeu vai para o fim da fila, na mesma ordem.
  entrarNoFim(jogadores) {
    this.jogadores.push(...jogadores);
  }

  // Tira os primeiros da fila. Se faltar gente, devolve só os que existem.
  retirar(quantidade) {
    return this.jogadores.splice(0, quantidade);
  }

  posicao(id) {
    return this.jogadores.findIndex(j => j.id === id);
  }

  buscar(id) {
    return this.jogadores.find(j => j.id === id) || null;
  }

  remover(id) {
    const i = this.posicao(id);
    return i < 0 ? null : this.jogadores.splice(i, 1)[0];
  }

  mover(id, passo) {
    const i = this.posicao(id), k = i + passo;
    if (i < 0 || k < 0 || k >= this.tamanho) return;
    [this.jogadores[i], this.jogadores[k]] = [this.jogadores[k], this.jogadores[i]];
  }

  // Divide a fila em blocos do tamanho de um time (Time 3, Time 4...).
  blocos(tamanhoTime) {
    const r = [];
    for (let i = 0; i < this.tamanho; i += tamanhoTime) r.push(this.jogadores.slice(i, i + tamanhoTime));
    return r;
  }

  toJSON() {
    return this.jogadores;
  }

  static deJSON(lista) {
    return new FilaDeEspera((lista || []).map(Jogador.deJSON));
  }
}
