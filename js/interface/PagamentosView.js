// Página de pagamentos (só admin): valor do campo, horas, valor por pessoa e a lista de todos que vieram.
class PagamentosView {
  constructor(resumo, lista, contador) {
    this.resumo = resumo;
    this.lista = lista;
    this.contador = contador;
  }

  // Para quem não é admin: nada de valores na página.
  limpar() {
    this.resumo.innerHTML = '';
    this.lista.innerHTML = '';
    this.contador.textContent = '';
  }

  render(rateio) {
    this.renderResumo(rateio);
    this.renderLista(rateio);
  }

  renderResumo(r) {
    const reais = Rateio.formatarReais;
    const horas = Rateio.OPCOES_HORAS.map(h =>
      `<button type="button" class="hora" data-acao="horas" data-valor="${h}" aria-pressed="${h === r.horas}">${Rateio.formatarHoras(h)}</button>`).join('');
    const pagos = r.pagantes.length;
    const pct = r.quantidade ? Math.round((pagos / r.quantidade) * 100) : 0;
    const conta = r.quantidade
      ? `${reais(r.total)} ÷ ${plural(r.quantidade, 'pessoa', 'pessoas')}, arredondado para cima`
      : 'Quem for adicionado na página Jogo entra aqui.';
    const sobra = r.sobra > 0 ? `<span>Sobra do arredondamento: ${reais(r.sobra)}</span>` : '';
    this.resumo.innerHTML = `
      <div class="valor">
        <span class="rotulo">Cada um paga</span>
        <span class="big">${reais(r.porPessoa)}</span>
        <span class="conta">${conta}</span>
      </div>
      <div class="horas">
        <span class="rotulo">Tempo de campo · ${reais(Rateio.VALOR_HORA)} por hora</span>
        <div class="seg" role="group" aria-label="Tempo de campo">${horas}</div>
        <span class="conta">Total do campo: <b>${reais(r.total)}</b></span>
      </div>
      <div class="progresso">
        <div class="barra" role="progressbar" aria-valuemin="0" aria-valuemax="${r.quantidade}" aria-valuenow="${pagos}"
          aria-label="Pagamentos confirmados"><i style="width:${pct}%"></i></div>
        <div class="nums">
          <span><b>${pagos}</b> de ${r.quantidade} pagaram</span>
          <span>Recebido <b>${reais(r.recebido)}</b></span>
          <span>Falta <b>${reais(r.faltaReceber)}</b></span>
          ${sobra}
        </div>
      </div>`;
  }

  // Se o valor por pessoa mudou depois do pagamento, mostra a diferença.
  situacao(p, r) {
    const reais = Rateio.formatarReais;
    if (!p.pago) return `deve ${reais(r.porPessoa)}`;
    const dif = r.porPessoa - p.valorPago;
    if (dif > 0) return `pagou ${reais(p.valorPago)} · falta ${reais(dif)}`;
    if (dif < 0) return `pagou ${reais(p.valorPago)} · ${reais(-dif)} a mais`;
    return `pagou ${reais(p.valorPago)}`;
  }

  renderLista(r) {
    this.contador.textContent = r.quantidade ? `${r.pendentes.length} ${r.pendentes.length === 1 ? 'pendente' : 'pendentes'}` : '';
    if (!r.quantidade) {
      this.lista.innerHTML = '<li class="none">Ninguém na lista ainda.</li>';
      return;
    }
    this.lista.innerHTML = r.participantes.map((p, i) => `
      <li class="${p.pago ? 'pago' : ''}">
        <span class="pos">${i + 1}</span>
        <span class="nm">${escapar(p.nome)}<small>${this.situacao(p, r)}</small><small>
          <button type="button" class="link" data-acao="tirar-pagante" data-valor="${escapar(p.id)}">tirar da lista</button></small></span>
        ${p.pago
          ? `<button type="button" class="desfazer-pag" data-acao="pagar" data-valor="${escapar(p.id)}" aria-label="Desfazer pagamento de ${escapar(p.nome)}">Desfazer</button>`
          : `<button type="button" class="confirmar" data-acao="pagar" data-valor="${escapar(p.id)}" aria-label="Confirmar pagamento de ${escapar(p.nome)}">Confirmar</button>`}
      </li>`).join('');
  }
}
