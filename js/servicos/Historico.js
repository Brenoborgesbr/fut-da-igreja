// Pilha de estados para o botão Desfazer.
export class Historico {
  constructor(limite = 60) {
    this.limite = limite;
    this.estados = [];
  }

  get vazio() {
    return this.estados.length === 0;
  }

  registrar(objeto) {
    this.estados.push(JSON.stringify(objeto));
    if (this.estados.length > this.limite) this.estados.shift();
  }

  desfazer() {
    return this.vazio ? null : JSON.parse(this.estados.pop());
  }
}
