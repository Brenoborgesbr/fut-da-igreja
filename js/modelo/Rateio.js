// Divide o aluguel do campo entre todos que vieram.
// O valor por pessoa é sempre arredondado para cima, para um valor cheio em reais.
class Rateio {
  static VALOR_HORA = 150;
  static OPCOES_HORAS = [1, 1.5, 2];

  constructor(horas = 1, participantes = []) {
    this.horas = Rateio.OPCOES_HORAS.includes(horas) ? horas : 1;
    this.participantes = participantes;
  }

  get total() {
    return Rateio.VALOR_HORA * this.horas;
  }

  get quantidade() {
    return this.participantes.length;
  }

  // Ex.: R$ 225 / 14 pessoas = R$ 16,07 -> R$ 17 por pessoa.
  get porPessoa() {
    if (!this.quantidade) return 0;
    return Math.ceil(Math.round((this.total / this.quantidade) * 100) / 100);
  }

  get pagantes() {
    return this.participantes.filter(p => p.pago);
  }

  get pendentes() {
    return this.participantes.filter(p => !p.pago);
  }

  // Soma o que cada um pagou de fato.
  get recebido() {
    return this.pagantes.reduce((s, p) => s + p.valorPago, 0);
  }

  // Quem não pagou deve o valor atual; quem pagou menos (o valor subiu depois) deve a diferença.
  get faltaReceber() {
    return this.participantes.reduce((s, p) => s + Math.max(0, this.porPessoa - p.valorPago), 0);
  }

  // Diferença entre o que todos pagam e o valor do campo, por causa do arredondamento.
  get sobra() {
    return this.quantidade ? this.porPessoa * this.quantidade - this.total : 0;
  }

  definirHoras(horas) {
    if (Rateio.OPCOES_HORAS.includes(horas)) this.horas = horas;
  }

  incluir(jogador) {
    if (!this.buscar(jogador.id)) this.participantes.push(Participante.deJogador(jogador));
  }

  buscar(id) {
    return this.participantes.find(p => p.id === id) || null;
  }

  alternarPagamento(id) {
    const p = this.buscar(id);
    if (p) p.alternarPagamento(this.porPessoa);
    return p;
  }

  renomear(id, nome) {
    this.buscar(id)?.renomear(nome);
  }

  remover(id) {
    const i = this.participantes.findIndex(p => p.id === id);
    return i < 0 ? null : this.participantes.splice(i, 1)[0];
  }

  static formatarHoras(h) {
    return `${String(h).replace('.', ',')} h`;
  }

  static formatarReais(valor) {
    return valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  }

  textoDeCobranca(titulo) {
    const l = [titulo, '',
      `Campo: ${Rateio.formatarHoras(this.horas)} = ${Rateio.formatarReais(this.total)}`,
      `${this.quantidade} pessoas: ${Rateio.formatarReais(this.porPessoa)} cada`];
    if (this.pendentes.length) l.push('', 'Falta pagar:', ...this.pendentes.map(p => `- ${p.nome}`));
    else if (this.quantidade) l.push('', 'Todos pagaram.');
    return l.join('\n');
  }

  toJSON() {
    return { hours: this.horas, people: this.participantes };
  }

  static deJSON(d = {}) {
    return new Rateio(d.hours ?? 1, (d.people || []).map(Participante.deJSON));
  }
}
