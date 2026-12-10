// Uma pessoa que veio à pelada e divide o valor do campo.
// Continua na lista de pagamento mesmo se for embora antes do fim.
// valorPago guarda quanto a pessoa pagou na hora, mesmo se o valor por pessoa mudar depois.
class Participante {
  constructor(id, nome, pago = false, valorPago = 0) {
    this.id = id;
    this.nome = nome;
    this.pago = pago;
    this.valorPago = pago ? valorPago : 0;
  }

  confirmarPagamento(valor) {
    this.pago = true;
    this.valorPago = valor;
  }

  desfazerPagamento() {
    this.pago = false;
    this.valorPago = 0;
  }

  alternarPagamento(valorAtual) {
    if (this.pago) this.desfazerPagamento();
    else this.confirmarPagamento(valorAtual);
  }

  renomear(nome) {
    const limpo = String(nome).trim();
    if (limpo) this.nome = limpo;
  }

  toJSON() {
    return { id: this.id, name: this.nome, paid: this.pago, amount: this.valorPago };
  }

  static deJSON(d) {
    return new Participante(d.id, d.name, !!d.paid, d.amount || 0);
  }

  static deJogador(jogador) {
    return new Participante(jogador.id, jogador.nome);
  }
}
