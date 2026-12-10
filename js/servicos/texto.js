// Funções utilitárias de texto.

// Escapa texto antes de entrar no HTML.
function escapar(s) {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// Separa uma lista colada (WhatsApp, vírgulas, linhas) em nomes, sem números e marcadores.
function separarNomes(texto) {
  return String(texto)
    .split(/[\n,;]+/)
    .map(s => s.replace(/^[\s\d.)\-–•*]+/, '').trim())
    .filter(Boolean);
}

function plural(n, um, varios) {
  return `${n} ${n === 1 ? um : varios}`;
}

// JSON com as chaves em ordem alfabética. Serve para comparar a pelada local com a do banco,
// que pode devolver as mesmas chaves em outra ordem.
function jsonCanonico(valor) {
  if (Array.isArray(valor)) return `[${valor.map(jsonCanonico).join(',')}]`;
  if (valor && typeof valor === 'object') {
    return `{${Object.keys(valor).sort().filter(k => valor[k] !== undefined)
      .map(k => `${JSON.stringify(k)}:${jsonCanonico(valor[k])}`).join(',')}}`;
  }
  return JSON.stringify(valor ?? null);
}
