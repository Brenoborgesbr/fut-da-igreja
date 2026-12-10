// Um atleta da pelada. "jaJogou" decide a posição de quem chega depois.
export class Jogador {
  constructor(nome, id = Jogador.novoId(), jaJogou = false) {
    this.id = id;
    this.nome = nome;
    this.jaJogou = jaJogou;
  }

  static novoId() {
    return Math.random().toString(36).slice(2, 10);
  }

  marcarQueJogou() {
    this.jaJogou = true;
  }

  renomear(nome) {
    const limpo = String(nome).trim();
    if (limpo) this.nome = limpo;
  }

  toJSON() {
    return { id: this.id, name: this.nome, played: this.jaJogou };
  }

  static deJSON(d) {
    return new Jogador(d.name, d.id, !!d.played);
  }
}
