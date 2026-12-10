import { escapar, plural } from '../servicos/texto.js';

// Desenha a fila de espera dividida em próximos times.
export class FilaView {
  constructor(lista, contador) {
    this.lista = lista;
    this.contador = contador;
  }

  render(pelada) {
    const fila = pelada.fila;
    this.contador.textContent = fila.vazia ? '' : `${fila.tamanho} esperando`;
    if (fila.vazia) {
      this.lista.innerHTML = '<p class="none">Fila vazia. Quem chegar agora entra aqui.</p>';
      return;
    }
    const tam = pelada.regras.tamanho;
    this.lista.innerHTML = pelada.blocosDaFila().map((b, i) => this.bloco(pelada, b, i, tam)).join('');
  }

  rotulo(pelada, i) {
    if (i > 0) return '';
    if (pelada.emJogo) return 'próximo a entrar';
    if (pelada.campo.length === 1) return 'próximo adversário';
    return '';
  }

  bloco(pelada, bloco, i, tam) {
    const falta = tam - bloco.jogadores.length;
    const partes = [this.rotulo(pelada, i), falta ? `falta${falta > 1 ? 'm' : ''} ${falta}` : ''].filter(Boolean).join(' · ');
    const itens = bloco.jogadores.map((j, k) => `<li data-jogador="${escapar(j.id)}">
        <span class="pos">${i * tam + k + 1}</span><span class="nm">${escapar(j.nome)}</span>
        ${j.jaJogou ? '<span class="tag">já jogou</span>' : '<span class="tag new">chegou</span>'}</li>`).join('');
    return `<div class="qteam${i === 0 ? ' next' : ''}"><header><b>Time ${bloco.numero}</b><span>${partes}</span></header><ol>${itens}</ol></div>`;
  }
}

