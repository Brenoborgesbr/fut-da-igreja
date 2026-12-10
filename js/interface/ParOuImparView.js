// Janela do empate: avisa para bater par ou ímpar e pergunta qual time ganhou.
// Quem ganha volta para a fila na frente do outro time.
export class ParOuImparView {
  constructor(dialogo, aoEscolher) {
    this.dlg = dialogo;
    this.texto = dialogo.querySelector('#pi-texto');
    this.botoes = dialogo.querySelector('#pi-times');
    this.aoEscolher = aoEscolher;
    this.botoes.addEventListener('click', e => {
      const b = e.target.closest('button[data-indice]');
      if (!b) return;
      this.fechar();
      this.aoEscolher(+b.dataset.indice);
    });
    dialogo.querySelector('#pi-cancelar').addEventListener('click', () => this.fechar());
  }

  abrir(campo) {
    const [a, b] = campo;
    this.texto.textContent = `Time ${a.numero} e Time ${b.numero} saem. Um jogador de cada time bate par ou ímpar: `
      + 'quem ganhar volta para a fila na frente do outro time.';
    this.botoes.innerHTML = campo.map((t, i) =>
      `<button type="button" class="pi-time" style="--c:${i ? 'var(--b)' : 'var(--a)'}" data-indice="${i}">Time ${t.numero} ganhou</button>`).join('');
    this.dlg.showModal();
  }

  fechar() {
    if (this.dlg.open) this.dlg.close();
  }
}
