// Busca de cartas. Aqui só entram dados e saem dados: nada de tela.
// Por isso dá para testar este arquivo sem abrir o navegador (npm run teste).

const MINIMO_DE_LETRAS = 2;

// "Lórien" e "lorien" viram a mesma coisa; "Aang’s" vira "aangs".
export function normalizar(texto) {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f'’]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

// Recebe as linhas de dados/cartas.json: [nome, nome em português, tipo, cores].
export function prepararCartas(linhas) {
  return linhas.map(([nome, nomePt, tipo, cores]) => ({
    nome, nomePt, tipo, cores,
    // Cartas duplas ("Fire // Ice") podem ser achadas por qualquer um dos lados.
    chaves: [nome, nomePt, ...lados(nome), ...lados(nomePt)].map(normalizar).filter(Boolean),
  }));
}

const lados = (nome) => (nome.includes("//") ? nome.split("//") : []);

// Quanto menor a nota, mais perto do topo. Infinity quer dizer "não combina".
function nota(chave, texto, palavras) {
  if (chave === texto) return 0;
  if (chave.startsWith(texto)) return 1;
  if ((" " + chave).includes(" " + texto)) return 2;
  if (palavras.every((p) => chave.includes(p))) return 3;
  return Infinity;
}

export function buscar(cartas, texto, limite = 40) {
  const procurado = normalizar(texto);
  if (procurado.length < MINIMO_DE_LETRAS) return { achadas: [], total: 0 };
  const palavras = procurado.split(" ");
  const combinam = [];
  for (const carta of cartas) {
    const melhor = Math.min(...carta.chaves.map((chave) => nota(chave, procurado, palavras)));
    if (melhor < Infinity) combinam.push({ carta, melhor });
  }
  combinam.sort((a, b) => a.melhor - b.melhor || a.carta.nome.localeCompare(b.carta.nome, "en"));
  return { achadas: combinam.slice(0, limite).map((x) => x.carta), total: combinam.length };
}
