// Cronômetro regressivo do jogo. Guarda o instante de início para não perder tempo em segundo plano.
export class Cronometro {
  constructor(segundos = 600, rodando = false, inicio = 0) {
    this.segundos = segundos;
    this.rodando = rodando;
    this.inicio = inicio;
  }

  restante(agora = Date.now()) {
    return this.rodando ? Math.max(0, this.segundos - (agora - this.inicio) / 1000) : this.segundos;
  }

  get acabou() {
    return this.restante() <= 0;
  }

  iniciar(duracaoPadrao) {
    if (this.segundos <= 0) this.segundos = duracaoPadrao;
    this.inicio = Date.now();
    this.rodando = true;
  }

  pausar() {
    this.segundos = this.restante();
    this.rodando = false;
  }

  alternar(duracaoPadrao) {
    if (this.rodando) this.pausar();
    else this.iniciar(duracaoPadrao);
  }

  zerar(duracao) {
    this.segundos = duracao;
    this.rodando = false;
    this.inicio = 0;
  }

  static formatar(seg) {
    const s = Math.ceil(seg);
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  }

  toJSON() {
    return { left: this.segundos, run: this.rodando, at: this.inicio };
  }

  static deJSON(d = {}) {
    return new Cronometro(d.left ?? 600, !!d.run, d.at || 0);
  }
}
