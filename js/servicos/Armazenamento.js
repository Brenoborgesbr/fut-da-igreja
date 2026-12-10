// Guarda a pelada no aparelho (localStorage). Falhas são ignoradas: o app segue funcionando.
export class Armazenamento {
  constructor(chave) {
    this.chave = chave;
  }

  carregar() {
    try {
      return JSON.parse(localStorage.getItem(this.chave) || 'null');
    } catch (e) {
      return null;
    }
  }

  salvar(dados) {
    try {
      localStorage.setItem(this.chave, JSON.stringify(dados));
    } catch (e) { /* armazenamento indisponível */ }
  }
}
