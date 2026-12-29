// Organiza as combinações que vêm do banco. Sem tela e sem internet, para dar para testar.
// Cada linha diz: esta pessoa "tem" uma carta que eu procuro, ou "procura" uma que eu tenho.

export function agruparPorPessoa(linhas) {
  const pessoas = new Map();
  for (const { tipo, nome_usuario: nome, carta, deles, minha } of linhas) {
    if (!pessoas.has(nome)) pessoas.set(nome, { nome, tem: [], procura: [] });
    pessoas.get(nome)[tipo].push({ carta, deles, minha });
  }
  for (const p of pessoas.values())
    for (const lado of [p.tem, p.procura]) lado.sort((a, b) => a.carta.localeCompare(b.carta, "en"));

  const trocaDosDoisLados = (p) => (p.tem.length && p.procura.length ? 1 : 0);
  return [...pessoas.values()].sort((a, b) =>
    trocaDosDoisLados(b) - trocaDosDoisLados(a)
    || (b.tem.length + b.procura.length) - (a.tem.length + a.procura.length)
    || a.nome.localeCompare(b.nome));
}
