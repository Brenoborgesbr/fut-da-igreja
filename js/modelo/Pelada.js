// Regra principal da pelada: times por ordem de chegada, quem perde sai,
// e o time que perdeu é quebrado para completar o próximo quando faltar gente.
// Também guarda o rateio do campo com todos que vieram.
class Pelada {
  constructor({ regras = new Regras(), fila = new FilaDeEspera(), campo = [], proximoNumero = 1,
    partidas = [], cronometro = null, rateio = new Rateio(), exemplo = false } = {}) {
    this.regras = regras;
    this.fila = fila;
    this.campo = campo; // campo[0] é quem está em campo há mais tempo; campo[1] é o desafiante
    this.proximoNumero = proximoNumero;
    this.partidas = partidas;
    this.cronometro = cronometro || new Cronometro(regras.segundos);
    this.rateio = rateio;
    this.exemplo = exemplo;
  }

  get emJogo() {
    return this.campo.length === 2;
  }

  get totalDeJogadores() {
    return this.fila.tamanho + this.campo.reduce((s, t) => s + t.tamanho, 0);
  }

  // Quem chega entra na fila e na lista de pagamento.
  adicionar(nomes) {
    nomes.forEach(n => {
      const jogador = new Jogador(n);
      this.fila.chegar(jogador);
      this.rateio.incluir(jogador);
    });
  }

  // Forma times com os primeiros da fila até ter dois em campo.
  preencherCampo() {
    while (this.campo.length < 2 && !this.fila.vazia) {
      this.campo.push(new Time(this.proximoNumero++, this.fila.retirar(this.regras.tamanho)));
    }
    this.cronometro.zerar(this.regras.segundos);
  }

  podeComecar() {
    return this.campo.length === 1 ? !this.fila.vazia : this.totalDeJogadores > 1;
  }

  // Empate com saída dos dois: o par ou ímpar decide quem volta primeiro para a fila.
  precisaDeParOuImpar(resultado) {
    return resultado === Partida.EMPATE && this.regras.empate === Regras.EMPATE_SAEM_OS_DOIS;
  }

  // vencedorParOuImpar: índice (0 ou 1) do time em campo que ganhou o par ou ímpar.
  encerrar(resultado, vencedorParOuImpar = null) {
    if (!this.emJogo) return null;
    const [a, b] = this.campo;
    const sorteio = this.precisaDeParOuImpar(resultado) && vencedorParOuImpar !== null ? +vencedorParOuImpar : null;
    const partida = new Partida(a.numero, b.numero, resultado, Date.now(),
      sorteio === null ? null : this.campo[sorteio].numero);
    this.partidas.unshift(partida);
    a.marcarQueJogaram();
    b.marcarQueJogaram();

    const { saem, fica } = this.definirQuemSai(resultado, sorteio);
    saem.forEach(t => this.fila.entrarNoFim(t.jogadores));
    this.campo = [];
    if (fica) this.campo.push(fica);
    this.preencherCampo();
    return partida;
  }

  // A ordem de "saem" é a ordem em que os times voltam para a fila.
  definirQuemSai(resultado, vencedorParOuImpar = null) {
    const [a, b] = this.campo;
    if (resultado === Partida.EMPATE) {
      if (this.regras.empate !== Regras.EMPATE_SAEM_OS_DOIS) return { saem: [a], fica: b };
      // Quem ganhou o par ou ímpar entra na fila na frente de quem perdeu.
      return { saem: vencedorParOuImpar === 0 ? [a, b] : [b, a], fica: null };
    }
    const vencedor = this.campo[resultado], perdedor = this.campo[1 - resultado];
    vencedor.registrarVitoria();
    if (this.regras.atingiuLimite(vencedor)) return { saem: [vencedor, perdedor], fica: null };
    return { saem: [perdedor], fica: vencedor };
  }

  // Completa um time em campo com os primeiros da fila.
  completar(indice) {
    const time = this.campo[indice];
    if (!time) return;
    time.adicionar(this.fila.retirar(time.vagas(this.regras.tamanho)));
  }

  // Procura um jogador na fila ou em campo e diz onde ele está.
  localizar(id) {
    const naFila = this.fila.buscar(id);
    if (naFila) return { jogador: naFila, lugar: 'fila', posicao: this.fila.posicao(id) };
    for (let i = 0; i < this.campo.length; i++) {
      const j = this.campo[i].buscar(id);
      if (j) return { jogador: j, lugar: 'campo', indiceTime: i, time: this.campo[i] };
    }
    return null;
  }

  // Muda o nome no jogo e na lista de pagamento.
  renomearJogador(id, nome) {
    this.localizar(id)?.jogador.renomear(nome);
    this.rateio.renomear(id, nome);
  }

  // Nome adicionado por engano: sai do jogo e da lista de pagamento.
  apagarJogador(id) {
    const jogador = this.removerJogador(id);
    this.rateio.remover(id);
    return jogador;
  }

  // "Foi embora": sai do jogo, mas continua na lista de pagamento.
  removerJogador(id) {
    return this.fila.remover(id) || this.campo.map(t => t.remover(id)).find(Boolean) || null;
  }

  // Rótulo dos blocos da fila: continuam a numeração dos times.
  blocosDaFila() {
    return this.fila.blocos(this.regras.tamanho).map((jogadores, i) => ({ numero: this.proximoNumero + i, jogadores }));
  }

  textoParaCompartilhar() {
    const l = ['Pelada do Segue-me'];
    if (this.campo.length) l.push('', `Em campo: ${this.campo.map(t => `Time ${t.numero}`).join(' x ')}`);
    this.campo.forEach(t => l.push(`Time ${t.numero}: ${t.jogadores.map(j => j.nome).join(', ')}`));
    this.blocosDaFila().forEach(b => l.push(`Time ${b.numero}: ${b.jogadores.map(j => j.nome).join(', ')}`));
    return l.join('\n');
  }

  static nova(regras = new Regras()) {
    return new Pelada({ regras: regras.copia() });
  }

  static exemplo(nomes) {
    const p = new Pelada({ exemplo: true });
    p.adicionar(nomes);
    p.preencherCampo();
    return p;
  }

  // Formato salvo mantido igual ao da primeira versão, para não perder dados.
  toJSON() {
    return {
      size: this.regras.tamanho, dur: this.regras.minutos, draw: this.regras.empate, limit: this.regras.limiteVitorias,
      queue: this.fila, field: this.campo, next: this.proximoNumero, games: this.partidas,
      clock: this.cronometro, pay: this.rateio, sample: this.exemplo
    };
  }

  // Dados salvos antes da lista de pagamento: monta a lista com quem está no jogo.
  static rateioSalvo(d) {
    if (d.pay) return Rateio.deJSON(d.pay);
    const pessoas = [...(d.field || []).flatMap(t => t.players || []), ...(d.queue || [])];
    return new Rateio(1, pessoas.map(Participante.deJSON));
  }

  static deJSON(d) {
    return new Pelada({
      regras: new Regras({ tamanho: d.size, minutos: d.dur, empate: d.draw, limiteVitorias: d.limit }),
      fila: FilaDeEspera.deJSON(d.queue),
      campo: (d.field || []).map(Time.deJSON),
      proximoNumero: d.next || 1,
      partidas: (d.games || []).map(Partida.deJSON),
      cronometro: Cronometro.deJSON(d.clock),
      rateio: Pelada.rateioSalvo(d),
      exemplo: !!d.sample
    });
  }
}
