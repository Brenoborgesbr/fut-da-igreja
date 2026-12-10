// Janela que abre ao tocar num nome: subir, descer, renomear ou "foi embora".
class MenuJogador {
  constructor(dialogo, aoEscolher) {
    this.dlg = dialogo;
    this.nome = dialogo.querySelector('#dname');
    this.info = dialogo.querySelector('#dinfo');
    this.acoes = dialogo.querySelector('#dact');
    this.aoEscolher = aoEscolher;
    this.id = null;
    dialogo.querySelector('#dclose').addEventListener('click', () => this.fechar());
    this.acoes.addEventListener('click', e => {
      const b = e.target.closest('button[data-m]');
      if (b) this.escolher(b.dataset.m);
    });
  }

  abrir(local) {
    const { jogador, lugar } = local;
    this.id = jogador.id;
    this.nome.textContent = jogador.nome;
    this.info.textContent = lugar === 'campo'
      ? `Em campo no Time ${local.time.numero}`
      : `Posição ${local.posicao + 1} na fila · ${jogador.jaJogou ? 'já jogou' : 'ainda não jogou'}`;
    const mover = lugar === 'fila'
      ? `<button type="button" data-m="subir" ${local.posicao ? '' : 'disabled'}>Subir</button>
         <button type="button" data-m="descer" ${local.ultimo ? 'disabled' : ''}>Descer</button>` : '';
    this.acoes.innerHTML = `${mover}<button type="button" data-m="renomear">Renomear</button>
      <button type="button" data-m="remover" class="danger">Foi embora</button>
      <button type="button" data-m="apagar" class="danger">Apagar nome</button>`;
    this.info.textContent += '. "Foi embora" mantém o nome nos pagamentos; "Apagar nome" é para nome errado.';
    this.dlg.showModal();
  }

  escolher(acao) {
    if (acao === 'renomear') return this.pedirNome();
    const valor = acao === 'salvar-nome' ? this.acoes.querySelector('#rn').value : undefined;
    this.aoEscolher(acao, this.id, valor);
    this.fechar();
  }

  pedirNome() {
    this.acoes.innerHTML = `<input id="rn" class="rn" value="${escapar(this.nome.textContent)}" aria-label="Novo nome">
      <button type="button" data-m="salvar-nome">Salvar</button>`;
    this.acoes.querySelector('#rn').focus();
  }

  fechar() {
    if (this.dlg.open) this.dlg.close();
  }
}
