// Lê e grava a pelada no Supabase e avisa quando ela muda em outro aparelho.
// A pelada inteira fica num registro da tabela "peladas", na coluna "dados".
class BancoDeDados {
  constructor(cliente, peladaId) {
    this.cliente = cliente;
    this.id = peladaId;
    this.canal = null;
  }

  // Devolve null se a biblioteca do Supabase não carregou (sem internet, por exemplo).
  static criar(config) {
    if (!window.supabase?.createClient) return null;
    const cliente = window.supabase.createClient(config.supabaseUrl, config.supabaseChave);
    return new BancoDeDados(cliente, config.peladaId);
  }

  async carregar() {
    const { data, error } = await this.cliente.from('peladas').select('dados').eq('id', this.id).maybeSingle();
    if (error) throw error;
    return data?.dados ?? null;
  }

  // Grava a pelada inteira. Se as regras do banco recusarem (não é admin), nenhuma linha muda.
  async salvar(dados) {
    const { data, error } = await this.cliente.from('peladas').update({ dados }).eq('id', this.id).select('id');
    if (error) throw error;
    if (!data || !data.length) throw new Error('O banco não aceitou a alteração. Entre como admin.');
  }

  // Mensagem em português para um erro ao falar com o banco.
  static explicarErro(erro) {
    const codigo = erro?.code || '';
    if (codigo === '42501') return 'O banco recusou a leitura: rode o arquivo supabase/03_permissoes.sql no Supabase.';
    if (codigo === '42P01' || codigo === 'PGRST205') return 'A tabela da pelada não existe: rode o arquivo supabase/01_estrutura.sql no Supabase.';
    return 'Sem conexão com o banco.';
  }

  // Chama aoMudar(dados) sempre que a pelada for alterada no banco.
  assinar(aoMudar) {
    this.canal = this.cliente
      .channel(`pelada-${this.id}`)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'peladas', filter: `id=eq.${this.id}` },
        mudanca => aoMudar(mudanca.new?.dados))
      .subscribe();
  }
}
