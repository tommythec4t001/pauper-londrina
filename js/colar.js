// Entende uma lista colada, como "4 Lightning Bolt". Sem tela e sem internet, para dar para testar.
import { normalizar } from "./busca.js";

const MAXIMO = 99;
const TITULO = /^(deck|main|maindeck|main deck|sideboard|side|reserva|commander|companion)( \d+)?$/;

// Liga cada nome (inglês, português ou um lado da carta dupla) à carta certa.
// Quando duas cartas têm o mesmo nome em português, guarda null: não dá para adivinhar.
export function montarIndice(linhas) {
  const indice = new Map(linhas.map(([nome]) => [normalizar(nome), nome]));
  const apelidos = new Map();
  for (const [nome, nomePt] of linhas) {
    const lados = [nome, nomePt].filter((n) => n.includes("//")).flatMap((n) => n.split("//"));
    for (const apelido of [nomePt, ...lados].map(normalizar).filter(Boolean)) {
      const dono = apelidos.get(apelido);
      apelidos.set(apelido, dono === undefined || dono === nome ? nome : null);
    }
  }
  for (const [apelido, nome] of apelidos) if (!indice.has(apelido)) indice.set(apelido, nome);
  return indice;
}

function separarQuantidade(texto) {
  let partes = texto.match(/^(\d+)\s*x?\s+(.+)$/i);
  if (partes) return { quantidade: Number(partes[1]), nome: partes[2] };
  partes = texto.match(/^(.+?)\s+x\s*(\d+)$/i);
  if (partes) return { quantidade: Number(partes[2]), nome: partes[1] };
  return { quantidade: 1, nome: texto };
}

function limpar(linha) {
  return linha
    .trim()
    .replace(/^[-•*]\s+/, "") // marcador de lista
    .replace(/^sb:\s*/i, "") // reserva, em alguns programas
    .replace(/\s*[([].*$/, "") // edição e número: "(2X2) 117"
    .replace(/\s*\*[a-z]+\*$/i, ""); // foil: "*F*"
}

export function lerLista(texto, indice) {
  const quantidades = new Map();
  const naoEntraram = [];
  for (const linha of texto.split(/\r?\n/)) {
    if (/^\s*(\/\/|#)/.test(linha)) continue; // comentário
    const limpa = limpar(linha);
    if (!normalizar(limpa) || TITULO.test(normalizar(limpa))) continue;

    const { quantidade, nome } = separarQuantidade(limpa);
    const carta = indice.get(normalizar(nome));
    if (carta === null) naoEntraram.push({ linha: linha.trim(), motivo: "duas cartas têm esse nome em português; use o nome em inglês" });
    else if (!carta) naoEntraram.push({ linha: linha.trim(), motivo: "não achei no Pauper; confira a escrita ou se a carta é permitida" });
    else if (quantidade < 1) naoEntraram.push({ linha: linha.trim(), motivo: "a quantidade é zero" });
    else quantidades.set(carta, Math.min(MAXIMO, (quantidades.get(carta) ?? 0) + quantidade));
  }
  return { itens: [...quantidades].map(([carta, quantidade]) => ({ carta, quantidade })), naoEntraram };
}
