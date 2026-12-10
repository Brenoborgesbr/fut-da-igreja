// Registro de um jogo terminado. resultado: 0 (venceu o time A), 1 (venceu o B) ou 'draw'.
export class Partida {
  static EMPATE = 'draw';

  constructor(timeA, timeB, golsA, golsB, resultado, quando = Date.now()) {
    this.timeA = timeA;
    this.timeB = timeB;
    this.golsA = golsA;
    this.golsB = golsB;
    this.resultado = resultado;
    this.quando = quando;
  }

  get empate() {
    return this.resultado === Partida.EMPATE;
  }

  get vencedor() {
    return this.empate ? null : (this.resultado ? this.timeB : this.timeA);
  }

  get horario() {
    const d = new Date(this.quando);
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }

  toJSON() {
    return { a: this.timeA, b: this.timeB, ga: this.golsA, gb: this.golsB, r: this.resultado, t: this.quando };
  }

  static deJSON(d) {
    return new Partida(d.a, d.b, d.ga, d.gb, d.r, d.t);
  }
}
