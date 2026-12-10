// Funções utilitárias de texto.

// Escapa texto antes de entrar no HTML.
export function escapar(s) {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// Separa uma lista colada (WhatsApp, vírgulas, linhas) em nomes, sem números e marcadores.
export function separarNomes(texto) {
  return String(texto)
    .split(/[\n,;]+/)
    .map(s => s.replace(/^[\s\d.)\-–•*]+/, '').trim())
    .filter(Boolean);
}

export function plural(n, um, varios) {
  return `${n} ${n === 1 ? um : varios}`;
}
