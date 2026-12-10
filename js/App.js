// Controlador: recebe as ações da tela, aplica na Pelada, redesenha e salva.
//
// Quem pode o quê:
// - Qualquer pessoa (com internet): adiciona nomes, tira nomes do jogo, registra vencedor
//   ou empate e usa a página Jogo. Quem chega entra também na lista de pagamento.
// - Só admin (com login): vê e altera os pagamentos, tira alguém da lista de pagamento,
//   muda as regras da partida e começa uma nova pelada.
// As regras do banco garantem isso de verdade (supabase/04_jogo_aberto_pagamentos_admin.sql).
// Uma cópia do jogo fica no aparelho para abrir rápido e mostrar a última versão sem internet.
class App {
  constructor(dadosIniciais) {
    this.armazenamento = new Armazenamento('pelada-segment-v1');
    this.registrosPendentes = new Armazenamento('pelada-registros-pendentes');
    this.pelada = this.carregar(dadosIniciais);
    this.rateio = new Rateio();
    const $ = id => document.getElementById(id);
    this.el = { nota: $('note'), entrada: $('addn'), nova: $('reset'), modo: $('modo') };
    this.aviso = new Aviso($('toast'));
    this.placar = new PlacarView($('board'));
    this.fila = new FilaView($('queue'), $('qcount'));
    this.jogos = new JogosView($('hist'), $('gcount'));
    this.menu = new MenuJogador($('dlg'), (acao, id, valor) => this.acaoJogador(acao, id, valor));
    this.ajustes = new AjustesView((campo, valor) => this.mudarRegra(campo, valor));
    this.parOuImpar = new ParOuImparView($('dlg-pi'), indice => this.encerrar(Partida.EMPATE, indice));
    this.pagamentos = new PagamentosView($('resumo'), $('pagantes'), $('pcount'));
    this.adminView = new AdminView($('admin-area'), this.aviso);
    this.navegacao = new Navegacao();
    this.banco = BancoDeDados.criar(CONFIG);
    this.auth = this.banco ? new Autenticacao(this.banco.cliente) : null;
    this.pagamentosBanco = this.banco ? new PagamentosBanco(this.banco.cliente, CONFIG.peladaId) : null;
    this.conectado = false;
    this.erroBanco = '';
    this.timerSalvar = 0;
    this.timerPagamentos = 0;
    this.salvando = false;
    this.ultimoEnviado = '';
    this.confirmarNova = 0;
    this.ligarEventos($);
    setInterval(() => this.tique(), 250);
    this.render();
    this.iniciarBanco();
  }

  // ---------- Permissões ----------

  // Qualquer pessoa com conexão ao banco usa a página Jogo.
  get podeJogar() {
    return this.conectado;
  }

  get ehAdmin() {
    return !!(this.conectado && this.auth?.admin);
  }

  // ---------- Banco ----------

  async iniciarBanco() {
    if (!this.banco) {
      this.adminView.render(null, false);
      return this.render();
    }
    this.auth.iniciar(() => this.aoMudarSessao());
    try {
      this.receberDoBanco(await this.banco.carregar(), true);
      this.conectado = true;
      this.banco.assinar(dados => this.receberDoBanco(dados));
      this.enviarRegistrosPendentes();
    } catch (e) {
      this.erroBanco = BancoDeDados.explicarErro(e);
      this.aviso.mostrar(this.erroBanco);
    }
    this.render();
  }

  aoMudarSessao() {
    this.adminView.render(this.auth, !!this.banco);
    if (this.auth.admin) {
      this.pagamentosBanco.assinar(() => this.agendarPagamentos());
      this.carregarPagamentos();
    } else {
      this.pagamentosBanco.cancelarAssinatura();
      this.rateio = new Rateio();
    }
    this.render();
  }

  // Pelada que veio do banco (ao abrir ou quando outro aparelho alterou).
  receberDoBanco(dados, inicial = false) {
    // Mudança local ainda não enviada: a nossa versão vai sobrescrever, então ignora.
    if (!inicial && (this.timerSalvar || this.salvando)) return;
    if (!dados || !Array.isArray(dados.queue)) {
      if (inicial) this.pelada = Pelada.nova(this.pelada.regras);
      return this.render();
    }
    if (jsonCanonico(dados) === this.ultimoEnviado) return;
    try {
      this.pelada = Pelada.deJSON(dados);
    } catch (e) {
      return;
    }
    this.render();
  }

  // Espera um instante para juntar várias mudanças seguidas num envio só.
  agendarSalvar() {
    clearTimeout(this.timerSalvar);
    this.timerSalvar = setTimeout(() => this.salvarNoBanco(), 400);
  }

  async salvarNoBanco() {
    this.timerSalvar = 0;
    if (!this.podeJogar) return;
    const dados = JSON.parse(JSON.stringify(this.pelada));
    this.ultimoEnviado = jsonCanonico(dados);
    this.salvando = true;
    try {
      await this.banco.salvar(dados);
      this.enviarRegistrosPendentes();
    } catch (e) {
      this.aviso.mostrar('Não salvou no banco. Tentando de novo…');
      this.timerSalvar = setTimeout(() => this.salvarNoBanco(), 5000);
    } finally {
      this.salvando = false;
    }
  }

  // ---------- Lista de pagamento ----------

  // Quem chegou (ou mudou de nome) entra na lista de pagamento.
  // Fica guardado no aparelho até o banco confirmar, para não perder ninguém sem internet.
  registrarParticipantes(jogadores) {
    const pendentes = this.registrosPendentes.carregar() || [];
    jogadores.forEach(j => {
      const i = pendentes.findIndex(p => p.id === j.id);
      if (i >= 0) pendentes[i].nome = j.nome;
      else pendentes.push({ id: j.id, nome: j.nome });
    });
    this.registrosPendentes.salvar(pendentes);
    if (this.ehAdmin) jogadores.forEach(j => this.rateio.incluir(j));
    this.enviarRegistrosPendentes();
  }

  async enviarRegistrosPendentes() {
    if (!this.pagamentosBanco || !this.conectado || this.enviandoRegistros) return;
    this.enviandoRegistros = true;
    try {
      let pendentes = this.registrosPendentes.carregar() || [];
      for (const p of [...pendentes]) {
        await this.pagamentosBanco.registrar(p.id, p.nome);
        pendentes = (this.registrosPendentes.carregar() || []).filter(o => !(o.id === p.id && o.nome === p.nome));
        this.registrosPendentes.salvar(pendentes);
      }
    } catch (e) {
      // Tenta de novo no próximo salvamento.
    } finally {
      this.enviandoRegistros = false;
    }
  }

  agendarPagamentos() {
    clearTimeout(this.timerPagamentos);
    this.timerPagamentos = setTimeout(() => this.carregarPagamentos(), 300);
  }

  async carregarPagamentos() {
    if (!this.ehAdmin) return;
    try {
      this.rateio = await this.pagamentosBanco.carregar();
    } catch (e) {
      const codigo = e?.code || '';
      this.aviso.mostrar(codigo === '42P01' || codigo === 'PGRST205'
        ? 'Rode o arquivo supabase/04_jogo_aberto_pagamentos_admin.sql no Supabase.'
        : 'Não foi possível carregar os pagamentos.');
    }
    this.render();
  }

  // Alteração de pagamento (só admin): muda na tela na hora e grava no banco.
  async alterarPagamento(fn, gravar) {
    if (!this.ehAdmin) return null;
    const r = fn();
    this.render();
    try {
      await gravar(r);
    } catch (e) {
      this.aviso.mostrar('Não salvou o pagamento no banco');
      this.carregarPagamentos();
    }
    return r;
  }

  async pagar(id) {
    const pessoa = await this.alterarPagamento(() => this.rateio.alternarPagamento(id),
      p => this.pagamentosBanco.salvarPagamento(p));
    if (pessoa) this.aviso.mostrar(pessoa.pago ? `Pagamento de ${pessoa.nome} confirmado` : `Pagamento de ${pessoa.nome} desfeito`);
  }

  definirHoras(horas) {
    this.alterarPagamento(() => this.rateio.definirHoras(horas), () => this.pagamentosBanco.salvarHoras(this.rateio.horas));
  }

  // Tirar da lista de pagamento: dois toques no mesmo botão.
  async tirarPagante(botao, id) {
    if (botao.dataset.confirmar !== '1') {
      botao.dataset.confirmar = '1';
      botao.textContent = 'toque de novo para tirar';
      return;
    }
    const pessoa = await this.alterarPagamento(() => this.rateio.remover(id), () => this.pagamentosBanco.remover(id));
    if (pessoa) this.aviso.mostrar(`${pessoa.nome} saiu da lista de pagamento`);
  }

  // ---------- Jogo ----------

  carregar(dados) {
    const salvo = dados && dados.queue ? dados : this.armazenamento.carregar();
    if (salvo && Array.isArray(salvo.queue)) {
      try { return Pelada.deJSON(salvo); } catch (e) { /* dado corrompido: começa vazia */ }
    }
    return Pelada.nova();
  }

  // Toda ação que muda o jogo passa por aqui: aplica, redesenha e salva no banco.
  alterar(fn, { soAdmin = false } = {}) {
    if (soAdmin ? !this.ehAdmin : !this.podeJogar) {
      this.aviso.mostrar(soAdmin ? 'Só admins podem fazer isso' : 'Sem conexão com o banco');
      return null;
    }
    const r = fn();
    this.render();
    this.agendarSalvar();
    return r;
  }

  ligarEventos($) {
    $('addf').addEventListener('submit', e => { e.preventDefault(); this.adicionar(); });
    this.el.entrada.addEventListener('paste', e => {
      const t = e.clipboardData?.getData('text') || '';
      if (t.includes('\n')) { e.preventDefault(); this.el.entrada.value = separarNomes(t).join(', '); }
    });
    $('copy').addEventListener('click', () => this.copiar(this.pelada.textoParaCompartilhar(), 'Times copiados'));
    $('copy-pag').addEventListener('click', () => this.copiar(this.rateio.textoDeCobranca('Pelada do Segue-me'), 'Cobrança copiada'));
    this.el.nova.addEventListener('click', () => this.novaPelada());
    document.addEventListener('click', e => this.cliqueNaTela(e));
  }

  cliqueNaTela(e) {
    const b = e.target.closest('[data-acao]');
    if (b && !b.disabled) return this.executar(b.dataset.acao, b.dataset, b);
    const li = e.target.closest('li[data-jogador]');
    if (li && this.podeJogar) this.abrirJogador(li.dataset.jogador);
  }

  executar(acao, d, botao) {
    const p = this.pelada;
    switch (acao) {
      case 'comecar':
        if (!p.podeComecar()) return this.aviso.mostrar(`Faltam ${p.faltamParaComecar} nomes para começar`);
        return this.alterar(() => p.preencherCampo());
      case 'completar': return this.alterar(() => p.completar(+d.valor));
      case 'resultado': return this.encerrar(d.valor === Partida.EMPATE ? Partida.EMPATE : +d.valor);
      case 'relogio': return this.alterar(() => p.cronometro.alternar(p.regras.segundos));
      case 'zerar-relogio': return this.alterar(() => p.cronometro.zerar(p.regras.segundos));
      case 'horas': return this.definirHoras(+d.valor);
      case 'pagar': return this.pagar(d.valor);
      case 'tirar-pagante': return this.tirarPagante(botao, d.valor);
      case 'limpar-exemplo': return this.alterar(() => { this.pelada = Pelada.nova(p.regras); }, { soAdmin: true });
    }
  }

  adicionar() {
    const nomes = separarNomes(this.el.entrada.value);
    if (!nomes.length) return;
    const jogadores = this.alterar(() => this.pelada.adicionar(nomes));
    if (!jogadores) return;
    this.registrarParticipantes(jogadores);
    this.el.entrada.value = '';
    this.aviso.mostrar(nomes.length > 1 ? `${nomes.length} nomes adicionados` : `${nomes[0]} entrou na fila`);
  }

  // No empate em que os dois saem, primeiro pergunta quem ganhou o par ou ímpar.
  encerrar(resultado, vencedorParOuImpar = null) {
    const p = this.pelada;
    if (!this.podeJogar) return this.aviso.mostrar('Sem conexão com o banco');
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
    this.menu.abrir(local, this.ehAdmin);
  }

  acaoJogador(acao, id, valor) {
    const p = this.pelada;
    const local = p.localizar(id);
    if (!local) return;
    const nome = local.jogador.nome;
    if (acao === 'apagar') return this.apagarJogador(id, nome);
    const feito = this.alterar(() => {
      if (acao === 'subir') p.fila.mover(id, -1);
      if (acao === 'descer') p.fila.mover(id, 1);
      if (acao === 'salvar-nome') p.renomearJogador(id, valor);
      if (acao === 'remover') p.removerJogador(id);
      return true;
    });
    if (!feito) return;
    if (acao === 'salvar-nome') this.registrarParticipantes([local.jogador]);
    if (acao === 'remover') this.aviso.mostrar(`${nome} saiu da lista`);
  }

  // Nome errado (só admin): sai do jogo e da lista de pagamento.
  async apagarJogador(id, nome) {
    if (!this.alterar(() => { this.pelada.removerJogador(id); return true; }, { soAdmin: true })) return;
    await this.alterarPagamento(() => this.rateio.remover(id), () => this.pagamentosBanco.remover(id));
    this.aviso.mostrar(`${nome} foi apagado`);
  }

  mudarRegra(campo, valor) {
    this.alterar(() => {
      this.pelada.regras[campo] = valor;
      if (campo === 'minutos' && !this.pelada.cronometro.rodando) this.pelada.cronometro.zerar(this.pelada.regras.segundos);
    }, { soAdmin: true });
  }

  async copiar(texto, mensagem) {
    try {
      await navigator.clipboard.writeText(texto);
      this.aviso.mostrar(mensagem);
    } catch (e) {
      this.aviso.mostrar('Não foi possível copiar');
    }
  }

  // Nova pelada (só admin): zera o jogo e a lista de pagamento. Pede um segundo toque.
  async novaPelada() {
    if (!this.ehAdmin) return;
    const b = this.el.nova;
    if (Date.now() - this.confirmarNova > 4000) {
      this.confirmarNova = Date.now();
      b.textContent = 'Toque de novo para apagar tudo';
      setTimeout(() => { b.textContent = 'Nova pelada'; }, 4000);
      return;
    }
    this.confirmarNova = 0;
    b.textContent = 'Nova pelada';
    this.alterar(() => { this.pelada = Pelada.nova(this.pelada.regras); }, { soAdmin: true });
    this.registrosPendentes.salvar([]);
    await this.alterarPagamento(() => { this.rateio = new Rateio(this.rateio.horas); }, () => this.pagamentosBanco.limpar());
    this.aviso.mostrar('Nova pelada');
  }

  tique() {
    const c = this.pelada.cronometro;
    if (!c.rodando) return;
    if (c.acabou) {
      c.pausar();
      this.salvar();
      if (this.podeJogar) this.agendarSalvar();
      try { navigator.vibrate?.([300, 150, 300]); } catch (e) { /* sem vibração */ }
      return this.render();
    }
    this.placar.atualizarRelogio(c, this.pelada.regras.segundos);
  }

  salvar() {
    this.armazenamento.salvar(this.pelada);
  }

  estado() {
    return JSON.parse(JSON.stringify(this.pelada));
  }

  // ---------- Tela ----------

  renderModo() {
    document.body.dataset.modo = this.ehAdmin ? 'admin' : (this.podeJogar ? 'jogador' : 'offline');
    let texto;
    if (!this.banco) texto = 'Sem conexão com o banco: mostrando a última versão salva neste aparelho.';
    else if (this.erroBanco) texto = `${escapar(this.erroBanco)} Mostrando a última versão salva neste aparelho.`;
    else if (!this.conectado) texto = 'Conectando ao banco…';
    else if (this.auth.admin) texto = `Admin: ${escapar(this.auth.email)}`;
    else texto = '<a href="#admin">Entrar como admin</a>';
    this.el.modo.innerHTML = texto;
  }

  render() {
    const p = this.pelada;
    this.renderModo();
    this.navegacao.definirAdmin(this.ehAdmin);
    this.placar.render(p);
    this.fila.render(p);
    this.jogos.render(p);
    this.ajustes.render(p.regras);
    // Quem não é admin não recebe os pagamentos: a página fica vazia.
    if (this.ehAdmin) this.pagamentos.render(this.rateio);
    else this.pagamentos.limpar();
    this.el.nota.className = p.exemplo ? 'note' : '';
    this.el.nota.innerHTML = p.exemplo && this.ehAdmin
      ? `<span>Nomes de exemplo para testar as regras.</span>
         <button type="button" data-acao="limpar-exemplo">Começar do zero</button>` : '';
    this.salvar();
  }
}
