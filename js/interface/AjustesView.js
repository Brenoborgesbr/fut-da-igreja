// Campos de "Regras e ajustes": monta as opções e avisa o controlador a cada mudança.
export class AjustesView {
  constructor(aoMudar) {
    this.tamanho = document.getElementById('s-size');
    this.minutos = document.getElementById('s-dur');
    this.empate = document.getElementById('s-draw');
    this.limite = document.getElementById('s-lim');
    for (let n = 3; n <= 11; n++) this.tamanho.add(new Option(`${n} na linha`, n));
    [5, 7, 8, 10, 12, 15, 20].forEach(n => this.minutos.add(new Option(`${n} minutos`, n)));
    this.tamanho.addEventListener('change', () => aoMudar('tamanho', +this.tamanho.value));
    this.minutos.addEventListener('change', () => aoMudar('minutos', +this.minutos.value));
    this.empate.addEventListener('change', () => aoMudar('empate', this.empate.value));
    this.limite.addEventListener('change', () => aoMudar('limiteVitorias', +this.limite.value));
  }

  render(regras) {
    this.tamanho.value = regras.tamanho;
    this.minutos.value = regras.minutos;
    this.empate.value = regras.empate;
    this.limite.value = regras.limiteVitorias;
  }
}
