// Troca entre as páginas "Jogo", "Pagamentos" e "Admin" pelo endereço (#jogo, #pagamentos, #admin).
// Cada elemento com data-pagina="..." só aparece na sua página.
// "Pagamentos" só abre para admin; para os outros, o endereço #pagamentos mostra o Jogo.
class Navegacao {
  static PAGINAS = ['jogo', 'pagamentos', 'admin'];
  static SO_ADMIN = ['pagamentos'];

  constructor() {
    this.admin = false;
    this.areas = [...document.querySelectorAll('[data-pagina]')];
    this.abas = [...document.querySelectorAll('[data-aba]')];
    window.addEventListener('hashchange', () => this.mostrar());
    this.mostrar();
  }

  get atual() {
    const nome = location.hash.slice(1);
    if (!Navegacao.PAGINAS.includes(nome)) return 'jogo';
    if (Navegacao.SO_ADMIN.includes(nome) && !this.admin) return 'jogo';
    return nome;
  }

  definirAdmin(admin) {
    if (this.admin === admin) return;
    this.admin = admin;
    this.mostrar();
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
