// Login com e-mail e senha e a verificação de quem é admin.
class Autenticacao {
  constructor(cliente) {
    this.cliente = cliente;
    this.usuario = null;
    this.admin = false;
  }

  get email() {
    return this.usuario?.email || '';
  }

  // Avisa aoMudar() ao abrir o app e sempre que alguém entra ou sai.
  iniciar(aoMudar) {
    this.cliente.auth.onAuthStateChange((_evento, sessao) => {
      // O Supabase pede para não chamar o banco dentro deste aviso; por isso o setTimeout.
      setTimeout(async () => {
        await this.atualizar(sessao);
        aoMudar();
      }, 0);
    });
  }

  async atualizar(sessao) {
    this.usuario = sessao?.user || null;
    this.admin = false;
    if (!this.usuario) return;
    const { data, error } = await this.cliente.rpc('eh_admin');
    this.admin = !error && data === true;
  }

  async entrar(email, senha) {
    const { error } = await this.cliente.auth.signInWithPassword({ email: email.trim(), password: senha });
    if (error) throw new Error(Autenticacao.traduzir(error.message));
  }

  async sair() {
    await this.cliente.auth.signOut();
  }

  async listarAdmins() {
    const { data, error } = await this.cliente.from('admins').select('email, criado_em').order('criado_em');
    if (error) throw error;
    return data || [];
  }

  async promover(email) {
    const { error } = await this.cliente.rpc('promover_admin', { email_novo: email.trim() });
    if (error) throw new Error(error.message);
  }

  async removerAdmin(email) {
    const { error } = await this.cliente.from('admins').delete().eq('email', email);
    if (error) throw error;
  }

  static traduzir(mensagem) {
    if (/invalid login credentials/i.test(mensagem)) return 'E-mail ou senha incorretos.';
    if (/email not confirmed/i.test(mensagem)) return 'E-mail ainda não confirmado no Supabase.';
    if (/failed to fetch|network/i.test(mensagem)) return 'Sem conexão com o banco.';
    return mensagem;
  }
}
