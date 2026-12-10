import { Pelada } from './modelo/Pelada.js';
import { Partida } from './modelo/Partida.js';
import { Armazenamento } from './servicos/Armazenamento.js';
import { Historico } from './servicos/Historico.js';
import { separarNomes } from './servicos/texto.js';
import { Aviso } from './interface/Aviso.js';
import { PlacarView } from './interface/PlacarView.js';
import { FilaView } from './interface/FilaView.js';
import { JogosView } from './interface/JogosView.js';
import { MenuJogador } from './interface/MenuJogador.js';
import { AjustesView } from './interface/AjustesView.js';
import { ParOuImparView } from './interface/ParOuImparView.js';

const NOMES_EXEMPLO = ['Breno', 'Caio', 'Diego', 'Fábio', 'Gui', 'Henrique', 'Igor', 'João', 'Léo', 'Marcos', 'Nando', 'Otávio', 'Pedro'];

// Controlador: recebe as ações da tela, aplica na Pelada, salva e redesenha.
export class App {
  constructor(dadosIniciais) {
    this.armazenamento = new Armazenamento('pelada-segment-v1');
    this.historico = new Historico();
    this.pelada = this.carregar(dadosIniciais);
    const $ = id => document.getElementById(id);
    this.el = { nota: $('note'), entrada: $('addn'), desfazer: $('undo'), nova: $('reset') };
    this.aviso = new Aviso($('toast'));
    this.placar = new PlacarView($('board'));
    this.fila = new FilaView($('queue'), $('qcount'));
    this.jogos = new JogosView($('hist'), $('gcount'));
    this.menu = new MenuJogador($('dlg'), (acao, id, valor) => this.acaoJogador(acao, id, valor));
    this.ajustes = new AjustesView((campo, valor) => this.mudarRegra(campo, valor));
    this.parOuImpar = new ParOuImparView($('dlg-pi'), indice => this.encerrar(Partida.EMPATE, indice));
    this.confirmarNova = 0;
    this.ligarEventos($);
    setInterval(() => this.tique(), 250);
    this.render();
  }

  carregar(dados) {
    const salvo = dados && dados.queue ? dados : this.armazenamento.carregar();
    if (salvo && Array.isArray(salvo.queue)) {
      try { return Pelada.deJSON(salvo); } catch (e) { /* dado corrompido: começa com exemplo */ }
    }
    return Pelada.exemplo(NOMES_EXEMPLO);
  }

  // Toda ação que muda a pelada passa por aqui: guarda para o Desfazer e redesenha.
  alterar(fn) {
    this.historico.registrar(this.pelada);
    const r = fn();
    this.render();
    return r;
  }

  ligarEventos($) {
    $('addf').addEventListener('submit', e => { e.preventDefault(); this.adicionar(); });
    this.el.entrada.addEventListener('paste', e => {
      const t = e.clipboardData?.getData('text') || '';
      if (t.includes('\n')) { e.preventDefault(); this.el.entrada.value = separarNomes(t).join(', '); }
    });
    this.el.desfazer.addEventListener('click', () => this.desfazer());
    $('copy').addEventListener('click', () => this.copiar());
    this.el.nova.addEventListener('click', () => this.novaPelada());
    document.addEventListener('click', e => this.cliqueNaTela(e));
  }

  cliqueNaTela(e) {
    const b = e.target.closest('[data-acao]');
    if (b && !b.disabled) return this.executar(b.dataset.acao, b.dataset);
    const li = e.target.closest('li[data-jogador]');
    if (li) this.abrirJogador(li.dataset.jogador);
  }

  executar(acao, d) {
    const p = this.pelada;
    switch (acao) {
      case 'comecar': return this.alterar(() => p.preencherCampo());
      case 'gol': p.marcarGol(+d.valor, +d.delta); return this.render();
      case 'completar': return this.alterar(() => p.completar(+d.valor));
      case 'resultado': return this.encerrar(d.valor === Partida.EMPATE ? Partida.EMPATE : +d.valor);
      case 'relogio': p.cronometro.alternar(p.regras.segundos); return this.render();
      case 'zerar-relogio': p.cronometro.zerar(p.regras.segundos); return this.render();
      case 'limpar-exemplo': return this.alterar(() => { this.pelada = Pelada.nova(p.regras); });
    }
  }

  adicionar() {
    const nomes = separarNomes(this.el.entrada.value);
    if (!nomes.length) return;
    this.alterar(() => this.pelada.adicionar(nomes));
    this.el.entrada.value = '';
    this.aviso.mostrar(nomes.length > 1 ? `${nomes.length} nomes adicionados` : `${nomes[0]} entrou na fila`);
  }

  // No empate em que os dois saem, primeiro pergunta quem ganhou o par ou ímpar.
  encerrar(resultado, vencedorParOuImpar = null) {
    const p = this.pelada;
    if (p.precisaDeParOuImpar(resultado) && vencedorParOuImpar === null) return this.parOuImpar.abrir(p.campo);
    const partida = this.alterar(() => p.encerrar(resultado, vencedorParOuImpar));
    if (!partida) return;
    if (partida.parOuImpar) this.aviso.mostrar(`Empate: Time ${partida.parOuImpar} tem prioridade na fila`);
    else this.aviso.mostrar(partida.empate ? 'Empate registrado' : `Vitória do Time ${partida.vencedor}`);
  }

  abrirJogador(id) {
    const local = this.pelada.localizar(id);
    if (!local) return;
    local.ultimo = local.lugar === 'fila' && local.posicao === this.pelada.fila.tamanho - 1;
    this.menu.abrir(local);
  }

  acaoJogador(acao, id, valor) {
    const p = this.pelada;
    const local = p.localizar(id);
    if (!local) return;
    this.alterar(() => {
      if (acao === 'subir') p.fila.mover(id, -1);
      if (acao === 'descer') p.fila.mover(id, 1);
      if (acao === 'salvar-nome') local.jogador.renomear(valor);
      if (acao === 'remover') p.removerJogador(id);
    });
    if (acao === 'remover') this.aviso.mostrar(`${local.jogador.nome} saiu`);
  }

  mudarRegra(campo, valor) {
    this.alterar(() => {
      this.pelada.regras[campo] = valor;
      if (campo === 'minutos' && !this.pelada.cronometro.rodando) this.pelada.cronometro.zerar(this.pelada.regras.segundos);
    });
  }

  desfazer() {
    const anterior = this.historico.desfazer();
    if (!anterior) return;
    this.pelada = Pelada.deJSON(anterior);
    this.render();
    this.aviso.mostrar('Desfeito');
  }

  async copiar() {
    try {
      await navigator.clipboard.writeText(this.pelada.textoParaCompartilhar());
      this.aviso.mostrar('Times copiados');
    } catch (e) {
      this.aviso.mostrar('Não foi possível copiar');
    }
  }

  // Pede um segundo toque antes de apagar tudo.
  novaPelada() {
    const b = this.el.nova;
    if (Date.now() - this.confirmarNova > 4000) {
      this.confirmarNova = Date.now();
      b.textContent = 'Toque de novo para apagar tudo';
      setTimeout(() => { b.textContent = 'Nova pelada'; }, 4000);
      return;
    }
    this.confirmarNova = 0;
    b.textContent = 'Nova pelada';
    this.alterar(() => { this.pelada = Pelada.nova(this.pelada.regras); });
    this.aviso.mostrar('Nova pelada');
  }

  tique() {
    const c = this.pelada.cronometro;
    if (!c.rodando) return;
    if (c.acabou) {
      c.pausar();
      this.salvar();
      try { navigator.vibrate?.([300, 150, 300]); } catch (e) { /* sem vibração */ }
    }
    this.placar.atualizarRelogio(c);
  }

  salvar() {
    this.armazenamento.salvar(this.pelada);
  }

  estado() {
    return JSON.parse(JSON.stringify(this.pelada));
  }

  render() {
    const p = this.pelada;
    this.placar.render(p);
    this.fila.render(p);
    this.jogos.render(p);
    this.ajustes.render(p.regras);
    this.el.nota.className = p.exemplo ? 'note' : '';
    this.el.nota.innerHTML = p.exemplo
      ? `<span>Nomes de exemplo para testar as regras: com 13 jogadores o Time 3 tem só 3; se o Time 2 perder, os 2 primeiros dele completam o Time 3.</span>
         <button type="button" data-acao="limpar-exemplo">Começar do zero</button>` : '';
    this.el.desfazer.disabled = this.historico.vazio;
    this.salvar();
  }
}
