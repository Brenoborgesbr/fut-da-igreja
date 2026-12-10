// Ajustes da pelada.
export class Regras {
  static EMPATE_SAEM_OS_DOIS = 'both';
  static EMPATE_SAI_QUEM_ESTAVA = 'old';

  constructor({ tamanho = 5, minutos = 10, empate = Regras.EMPATE_SAEM_OS_DOIS, limiteVitorias = 0 } = {}) {
    this.tamanho = tamanho;
    this.minutos = minutos;
    this.empate = empate;
    this.limiteVitorias = limiteVitorias;
  }

  get segundos() {
    return this.minutos * 60;
  }

  atingiuLimite(time) {
    return this.limiteVitorias > 0 && time.sequencia >= this.limiteVitorias;
  }

  copia() {
    return new Regras(this);
  }
}
