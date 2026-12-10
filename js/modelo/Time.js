// Um time em campo: número, atletas e vitórias seguidas.
class Time {
  constructor(numero, jogadores = [], sequencia = 0) {
    this.numero = numero;
    this.jogadores = jogadores;
    this.sequencia = sequencia;
  }

  get tamanho() {
    return this.jogadores.length;
  }

  vagas(tamanhoMaximo) {
    return Math.max(0, tamanhoMaximo - this.tamanho);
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
    return { n: this.numero, players: this.jogadores, streak: this.sequencia };
  }

  static deJSON(d) {
    return new Time(d.n, (d.players || []).map(Jogador.deJSON), d.streak || 0);
  }
}
