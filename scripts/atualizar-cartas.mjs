// Baixa do Scryfall a lista de cartas válidas no Pauper e grava em dados/cartas.json.
// Rode com "npm run cartas" quando sair coleção nova ou mudar a lista de banidas.
import { writeFile } from "node:fs/promises";

const ESPERA_MS = 700; // o Scryfall pede no máximo 2 buscas por segundo
const CABECALHOS = { "User-Agent": "card-list-builder/1.0", Accept: "application/json" };
const espera = (ms) => new Promise((ok) => setTimeout(ok, ms));

async function baixarTudo(busca, extras = "") {
  const cartas = [];
  let url = `https://api.scryfall.com/cards/search?unique=cards&order=name${extras}&q=${encodeURIComponent(busca)}`;
  while (url) {
    const resposta = await fetch(url, { headers: CABECALHOS });
    if (!resposta.ok) throw new Error(`Scryfall respondeu ${resposta.status} para "${busca}"`);
    const pagina = await resposta.json();
    cartas.push(...pagina.data);
    if (cartas.length % 1750 < 175) console.log(`${busca}: ${cartas.length} de ${pagina.total_cards}`);
    url = pagina.has_more ? pagina.next_page : null;
    await espera(ESPERA_MS);
  }
  return cartas;
}

const TIPOS = [
  ["Land", "Terreno"], ["Creature", "Criatura"], ["Artifact", "Artefato"],
  ["Enchantment", "Encantamento"], ["Instant", "Mágica instantânea"], ["Sorcery", "Feitiço"],
];
const tipoDe = (linha) => (TIPOS.find(([ingles]) => linha.split("//")[0].includes(ingles)) || [, "Outro"])[1];

// Algumas cartas de duas faces guardam nome e cores dentro de card_faces.
const nomeEmPortugues = (c) =>
  c.printed_name || (c.card_faces || []).map((f) => f.printed_name).filter(Boolean).join(" // ");
const coresDe = (c) => (c.colors ?? c.card_faces?.[0]?.colors ?? []).join("");

const validas = await baixarTudo("f:pauper");
const emPortugues = await baixarTudo("f:pauper lang:pt", "&include_multilingual=true");
const traducao = new Map(emPortugues.map((c) => [c.name, nomeEmPortugues(c)]));

const cartas = validas
  .map((c) => [c.name, traducao.get(c.name) || "", tipoDe(c.type_line || c.card_faces?.[0]?.type_line || ""), coresDe(c)])
  .sort((a, b) => a[0].localeCompare(b[0], "en"));

if (cartas.length < 5000) throw new Error(`Lista pequena demais (${cartas.length}); não vou gravar.`);

const saida = { formato: "pauper", atualizado: new Date().toISOString().slice(0, 10), cartas };
await writeFile(new URL("../dados/cartas.json", import.meta.url), JSON.stringify(saida).replaceAll('],["', '],\n["'));
console.log(`Pronto: ${cartas.length} cartas, ${cartas.filter((c) => c[1]).length} com nome em português.`);
