// Troca entre as páginas "Jogo", "Pagamentos" e "Admin" pelo endereço (#jogo, #pagamentos, #admin).
// Cada elemento com data-pagina="..." só aparece na sua página.
class Navegacao {
  static PAGINAS = ['jogo', 'pagamentos', 'admin'];

  constructor() {
    this.areas = [...document.querySelectorAll('[data-pagina]')];
    this.abas = [...document.querySelectorAll('[data-aba]')];
    window.addEventListener('hashchange', () => this.mostrar());
    this.mostrar();
  }

  get atual() {
    const nome = location.hash.slice(1);
    return Navegacao.PAGINAS.includes(nome) ? nome : 'jogo';
  }

  mostrar() {
    const pagina = this.atual;
    this.areas.forEach(el => { el.hidden = el.dataset.pagina !== pagina; });
    this.abas.forEach(a => {
      if (a.dataset.aba === pagina) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
  }
}
