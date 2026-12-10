import { Jogador } from './Jogador.js';

// Um time em campo: número, atletas, gols do jogo atual e vitórias seguidas.
export class Time {
  constructor(numero, jogadores = [], gols = 0, sequencia = 0) {
    this.numero = numero;
    this.jogadores = jogadores;
    this.gols = gols;
    this.sequencia = sequencia;
  }

  get tamanho() {
    return this.jogadores.length;
  }

  vagas(tamanhoMaximo) {
    return Math.max(0, tamanhoMaximo - this.tamanho);
  }

  marcarGol(delta) {
    this.gols = Math.max(0, this.gols + delta);
  }

  zerarPlacar() {
    this.gols = 0;
  }

  registrarVitoria() {
    this.sequencia++;
  }

  marcarQueJogaram() {
    this.jogadores.forEach(j => j.marcarQueJogou());
  }

  adicionar(jogadores) {
    this.jogadores.push(...jogadores);
  }

  buscar(id) {
    return this.jogadores.find(j => j.id === id) || null;
  }

  remover(id) {
    const i = this.jogadores.findIndex(j => j.id === id);
    return i < 0 ? null : this.jogadores.splice(i, 1)[0];
  }

  toJSON() {
    return { n: this.numero, players: this.jogadores, goals: this.gols, streak: this.sequencia };
  }

  static deJSON(d) {
    return new Time(d.n, (d.players || []).map(Jogador.deJSON), d.goals || 0, d.streak || 0);
  }
}
