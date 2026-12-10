// Desenha a partida: cronômetro, os dois times em campo e os botões de vitória e empate.
class PlacarView {
  static ICONES = {
    iniciar: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z"/></svg>',
    pausar: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/></svg>',
    zerar: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5a7 7 0 1 1-6.6 4.7l1.9.6A5 5 0 1 0 12 7v3L7.5 6 12 2z"/></svg>',
  };

  constructor(elemento) {
    this.el = elemento;
  }

  render(pelada) {
    this.el.innerHTML = pelada.emJogo ? this.jogo(pelada) : this.espera(pelada);
  }

  espera(pelada) {
    const pode = pelada.podeComecar() ? '' : 'disabled';
    if (pelada.campo.length === 1) {
      const n = pelada.campo[0].numero;
      return `<div class="espera"><h2>Time ${n} aguarda adversário</h2>
        <p>Adicione mais nomes para formar o próximo time.</p>
        <button type="button" class="primario" data-acao="comecar" ${pode}>Formar adversário</button></div>`;
    }
    const total = pelada.totalDeJogadores, min = pelada.minimoParaComecar, faltam = pelada.faltamParaComecar;
    const pct = Math.min(100, Math.round((total / min) * 100));
    const titulo = faltam
      ? `Faltam ${plural(faltam, 'nome', 'nomes')} para começar`
      : 'Tudo pronto para o primeiro jogo';
    const texto = faltam
      ? `A pelada começa com ${min} nomes: os ${pelada.regras.tamanho} primeiros formam o Time 1 e os ${pelada.regras.tamanho} seguintes o Time 2.`
      : `Os ${pelada.regras.tamanho} primeiros formam o Time 1 e os ${pelada.regras.tamanho} seguintes o Time 2.`;
    return `<div class="espera"><h2>${titulo}</h2><p>${texto}</p>
      <div class="contagem"><div class="barra"><i style="width:${pct}%"></i></div><b>${total}/${min}</b></div>
      <button type="button" class="primario" data-acao="comecar" ${pode}>Começar primeiro jogo</button></div>`;
  }

  jogo(pelada) {
    return this.relogio(pelada) + `<div class="times">${this.time(pelada, 0)}${this.time(pelada, 1)}</div>
      <button type="button" class="empate" data-acao="resultado" data-valor="draw">Deu empate</button>`;
  }

  relogio(pelada) {
    const c = pelada.cronometro, total = pelada.regras.segundos;
    return `<div class="relogio${c.acabou ? ' fim' : ''}" id="relogio">
      <span class="rotulo">${c.acabou ? 'Tempo esgotado' : `Tempo de jogo · ${pelada.regras.minutos} min`}</span>
      <div class="tempo" id="clock">${Cronometro.formatar(c.restante())}</div>
      <div class="barra fina"><i id="clock-barra" style="width:${this.pctPassado(c, total)}%"></i></div>
      <div class="controles">
        <button type="button" class="primario" data-acao="relogio" id="play">${this.rotuloPlay(c)}</button>
        <button type="button" class="secundario" data-acao="zerar-relogio">${PlacarView.ICONES.zerar}Zerar</button>
      </div></div>`;
  }

  rotuloPlay(c) {
    return c.rodando ? `${PlacarView.ICONES.pausar}Pausar` : `${PlacarView.ICONES.iniciar}Iniciar`;
  }

  pctPassado(c, total) {
    return total ? Math.min(100, Math.max(0, Math.round((1 - c.restante() / total) * 100))) : 0;
  }

  time(pelada, i) {
    const t = pelada.campo[i], max = pelada.regras.tamanho;
    const linhas = t.jogadores.map((j, k) =>
      `<li data-jogador="${escapar(j.id)}"><span class="shirt">${k + 1}</span><span class="nm">${escapar(j.nome)}</span></li>`).join('');
    const vagas = Array.from({ length: t.vagas(max) }, () => '<li class="gap"><span class="shirt"></span>vaga</li>').join('');
    const status = t.sequencia ? plural(t.sequencia, 'vitória', 'vitórias') : 'entrando';
    const completar = t.vagas(max) && !pelada.fila.vazia
      ? `<button type="button" class="fill" data-acao="completar" data-valor="${i}">Completar com a fila</button>` : '';
    return `<div class="team"><h2>Time ${t.numero}<small>${status}</small></h2>
      <ol>${linhas}${vagas}</ol>${completar}
      <button type="button" class="win" data-acao="resultado" data-valor="${i}" aria-label="Time ${t.numero} venceu">Venceu</button></div>`;
  }

  // Atualiza só o relógio, sem redesenhar a partida.
  atualizarRelogio(cronometro, totalSegundos) {
    const el = this.el.querySelector('#clock');
    if (!el) return;
    el.textContent = Cronometro.formatar(cronometro.restante());
    this.el.querySelector('#relogio')?.classList.toggle('fim', cronometro.acabou);
    const barra = this.el.querySelector('#clock-barra');
    if (barra) barra.style.width = `${this.pctPassado(cronometro, totalSegundos)}%`;
    const play = this.el.querySelector('#play');
    if (play) play.innerHTML = this.rotuloPlay(cronometro);
  }
}
