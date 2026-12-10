// Página Admin: entrar e sair, e a lista de quem pode alterar a pelada.
class AdminView {
  constructor(elemento, aviso) {
    this.el = elemento;
    this.aviso = aviso;
    this.auth = null;
    this.el.addEventListener('submit', e => this.enviar(e));
    this.el.addEventListener('click', e => this.clicar(e));
  }

  async render(auth, bancoDisponivel) {
    this.auth = auth;
    if (!bancoDisponivel || !auth) {
      this.el.innerHTML = `<div class="caixa"><h2>Sem conexão com o banco</h2>
        <p>Não foi possível carregar o Supabase. Confira a internet e recarregue a página.</p></div>`;
      return;
    }
    if (!auth.usuario) return this.renderLogin();
    if (!auth.admin) {
      this.el.innerHTML = `<div class="caixa"><h2>Você entrou, mas não é admin</h2>
        <p>Conta: <b>${escapar(auth.email)}</b>. Peça a um admin para adicionar o seu e-mail.</p>
        <button type="button" data-admin="sair">Sair</button></div>`;
      return;
    }
    this.el.innerHTML = `<div class="caixa"><h2>Você é admin</h2>
      <p>Conta: <b>${escapar(auth.email)}</b>. Você pode alterar o jogo e os pagamentos; todos veem as mudanças na hora.</p>
      <button type="button" data-admin="sair">Sair</button></div>
      <div class="caixa"><h2>Admins</h2><ul class="admins" id="lista-admins"><li>Carregando…</li></ul>
      <form id="form-promover" class="add">
        <input id="email-novo" type="email" autocomplete="off" placeholder="E-mail da pessoa" aria-label="E-mail do novo admin" required>
        <button type="submit">Adicionar admin</button>
      </form>
      <p class="hint-pag">A pessoa precisa ter conta. Crie em Supabase › Authentication › Users › Add user.</p></div>`;
    this.carregarAdmins();
  }

  renderLogin() {
    this.el.innerHTML = `<div class="caixa"><h2>Entrar como admin</h2>
      <p>Sem entrar, você já pode pôr nomes e marcar resultados. Só o admin vê os pagamentos e muda as regras.</p>
      <form id="form-login" class="login">
        <label for="login-email">E-mail</label>
        <input id="login-email" type="email" autocomplete="username" required>
        <label for="login-senha">Senha</label>
        <input id="login-senha" type="password" autocomplete="current-password" required>
        <p class="erro" id="login-erro" role="alert"></p>
        <button type="submit">Entrar</button>
      </form></div>`;
  }

  async carregarAdmins() {
    const lista = this.el.querySelector('#lista-admins');
    try {
      const admins = await this.auth.listarAdmins();
      lista.innerHTML = admins.map(a => {
        const eu = a.email === this.auth.email.toLowerCase();
        return `<li><span class="nm">${escapar(a.email)}${eu ? ' <small>(você)</small>' : ''}</span>
          ${eu ? '' : `<button type="button" class="danger" data-admin="remover" data-email="${escapar(a.email)}">Remover</button>`}</li>`;
      }).join('');
    } catch (e) {
      lista.innerHTML = '<li>Não foi possível carregar a lista.</li>';
    }
  }

  async enviar(e) {
    e.preventDefault();
    const form = e.target;
    const botao = form.querySelector('button[type=submit]');
    botao.disabled = true;
    try {
      if (form.id === 'form-login') {
        await this.auth.entrar(form.querySelector('#login-email').value, form.querySelector('#login-senha').value);
      } else if (form.id === 'form-promover') {
        const email = form.querySelector('#email-novo').value;
        await this.auth.promover(email);
        this.aviso.mostrar(`${email} agora é admin`);
        form.reset();
        this.carregarAdmins();
      }
    } catch (erro) {
      const msg = this.el.querySelector('#login-erro');
      if (msg) msg.textContent = erro.message;
      else this.aviso.mostrar(erro.message);
    } finally {
      botao.disabled = false;
    }
  }

  async clicar(e) {
    const b = e.target.closest('[data-admin]');
    if (!b) return;
    if (b.dataset.admin === 'sair') return this.auth.sair();
    if (b.dataset.admin === 'remover') {
      if (b.dataset.confirmar !== '1') {
        b.dataset.confirmar = '1';
        b.textContent = 'Confirmar remoção';
        return;
      }
      try {
        await this.auth.removerAdmin(b.dataset.email);
        this.aviso.mostrar(`${b.dataset.email} não é mais admin`);
      } catch (erro) {
        this.aviso.mostrar('Não foi possível remover');
      }
      this.carregarAdmins();
    }
  }
}
