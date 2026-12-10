// Mensagem curta no rodapé da tela.
export class Aviso {
  constructor(elemento) {
    this.el = elemento;
    this.timer = 0;
  }

  mostrar(texto) {
    this.el.textContent = texto;
    this.el.classList.add('on');
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.el.classList.remove('on'), 1800);
  }
}
