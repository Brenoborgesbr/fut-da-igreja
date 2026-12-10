// Lista de pagamento no Supabase (tabelas "participantes" e "cobrancas").
// Só admins leem e alteram. Qualquer pessoa só consegue incluir quem chegou,
// pela função registrar_participante (supabase/04_jogo_aberto_pagamentos_admin.sql).
class PagamentosBanco {
  constructor(cliente, peladaId) {
    this.cliente = cliente;
    this.id = peladaId;
    this.canal = null;
  }

  async carregar() {
    const [pessoas, cobranca] = await Promise.all([
      this.cliente.from('participantes').select('id, nome, pago, valor_pago').eq('pelada_id', this.id).order('criado_em'),
      this.cliente.from('cobrancas').select('horas').eq('pelada_id', this.id).maybeSingle(),
    ]);
    if (pessoas.error) throw pessoas.error;
    if (cobranca.error) throw cobranca.error;
    const lista = (pessoas.data || []).map(p => new Participante(p.id, p.nome, p.pago, p.valor_pago));
    return new Rateio(Number(cobranca.data?.horas ?? 1), lista);
  }

  // Inclui (ou renomeia) quem chegou. Funciona para qualquer pessoa, com ou sem login.
  async registrar(id, nome) {
    const { error } = await this.cliente.rpc('registrar_participante', { p_pelada: this.id, p_id: id, p_nome: nome });
    if (error) throw error;
  }

  async salvarPagamento(participante) {
    const { error } = await this.cliente.from('participantes')
      .update({ pago: participante.pago, valor_pago: participante.valorPago })
      .eq('pelada_id', this.id).eq('id', participante.id);
    if (error) throw error;
  }

  async remover(id) {
    const { error } = await this.cliente.from('participantes').delete().eq('pelada_id', this.id).eq('id', id);
    if (error) throw error;
  }

  async salvarHoras(horas) {
    const { error } = await this.cliente.from('cobrancas').upsert({ pelada_id: this.id, horas });
    if (error) throw error;
  }

  // Nova pelada: começa a lista de pagamento do zero.
  async limpar() {
    const { error } = await this.cliente.from('participantes').delete().eq('pelada_id', this.id);
    if (error) throw error;
  }

  // Avisa quando alguém chega ou outro admin muda um pagamento.
  assinar(aoMudar) {
    if (this.canal) return;
    const filtro = { schema: 'public', filter: `pelada_id=eq.${this.id}` };
    this.canal = this.cliente.channel(`pagamentos-${this.id}`)
      .on('postgres_changes', { event: '*', table: 'participantes', ...filtro }, () => aoMudar())
      .on('postgres_changes', { event: '*', table: 'cobrancas', ...filtro }, () => aoMudar())
      .subscribe();
  }

  cancelarAssinatura() {
    if (this.canal) this.cliente.removeChannel(this.canal);
    this.canal = null;
  }
}
