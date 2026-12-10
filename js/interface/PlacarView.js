import { escapar, plural } from '../servicos/texto.js';
import { Cronometro } from '../modelo/Cronometro.js';

// Desenha o campo: os dois times, placar, cronômetro e botões de resultado.
export class PlacarView {
  static CORES = ['var(--a)', 'var(--b)'];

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
      return `<div class="empty"><p>Time ${n} aguarda adversário. Adicione mais nomes para formar o próximo time.</p>
        <button type="button" data-acao="comecar" ${pode}>Formar adversário</button></div>`;
    }
    const total = pelada.totalDeJogadores, t = pelada.regras.tamanho;
    const msg = total
      ? `${plural(total, 'jogador na lista', 'jogadores na lista')}. Os ${t} primeiros formam o Time 1, os ${t} seguintes o Time 2.`
      : 'Ninguém chegou ainda. Adicione os nomes por ordem de chegada.';
    return `<div class="empty"><p>${msg}</p><button type="button" data-acao="comecar" ${pode}>Começar primeiro jogo</button></div>`;
  }

  jogo(pelada) {
    const c = pelada.cronometro;
    const meio = `<div class="mid"><span class="vs">×</span>
      <div class="clock${c.acabou ? ' end' : ''}" id="clock">${Cronometro.formatar(c.restante())}</div>
      <button type="button" data-acao="relogio" id="play">${c.rodando ? 'Pausar' : 'Iniciar'}</button>
      <button type="button" data-acao="zerar-relogio">Zerar tempo</button>
      <button type="button" data-acao="resultado" data-valor="draw">Empate</button></div>`;
    return this.time(pelada, 0) + meio + this.time(pelada, 1);
  }

  time(pelada, i) {
    const t = pelada.campo[i], max = pelada.regras.tamanho;
    const linhas = t.jogadores.map((j, k) =>
      `<li data-jogador="${escapar(j.id)}"><span class="shirt">${k + 1}</span><span class="nm">${escapar(j.nome)}</span></li>`).join('');
    const vagas = Array.from({ length: t.vagas(max) }, () => '<li class="gap"><span class="shirt"></span>vaga</li>').join('');
    const status = t.sequencia ? plural(t.sequencia, 'vitória', 'vitórias') : (i === 1 || !pelada.partidas.length ? 'entrando' : '');
    const completar = t.vagas(max) && !pelada.fila.vazia
      ? `<button type="button" class="fill" data-acao="completar" data-valor="${i}">Completar com a fila</button>` : '';
    return `<div class="team" style="--c:${PlacarView.CORES[i]}"><h2>Time ${t.numero}<small>${status}</small></h2>
      <div class="score">
        <button type="button" data-acao="gol" data-valor="${i}" data-delta="-1" aria-label="Tirar gol do Time ${t.numero}">−</button>
        <span class="big">${t.gols}</span>
        <button type="button" data-acao="gol" data-valor="${i}" data-delta="1" aria-label="Gol do Time ${t.numero}">+</button>
      </div>
      <ol>${linhas}${vagas}</ol>${completar}
      <button type="button" class="win" data-acao="resultado" data-valor="${i}">Time ${t.numero} venceu</button></div>`;
  }

  // Atualiza só o relógio, sem redesenhar o campo.
  atualizarRelogio(cronometro) {
    const el = this.el.querySelector('#clock');
    if (!el) return;
    el.textContent = Cronometro.formatar(cronometro.restante());
    el.classList.toggle('end', cronometro.acabou);
    const play = this.el.querySelector('#play');
    if (play) play.textContent = cronometro.rodando ? 'Pausar' : 'Iniciar';
  }
}
