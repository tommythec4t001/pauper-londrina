import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { normalizar, prepararCartas, buscar } from "../js/busca.js";

const linhas = [
  ["Aang's Defense", "", "Mágica instantânea", "W"],
  ["Bolt Bend", "", "Mágica instantânea", "R"],
  ["Chain Lightning", "Corrente de Raios", "Feitiço", "R"],
  ["Fire // Ice", "Fogo // Gelo", "Mágica instantânea", "RU"],
  ["Lightning Bolt", "Raio", "Mágica instantânea", "R"],
  ["Lórien Revealed", "Lórien Revelada", "Feitiço", "U"],
  ["Thunderbolt", "", "Mágica instantânea", "R"],
];
const cartas = prepararCartas(linhas);
const nomes = (texto, limite) => buscar(cartas, texto, limite).achadas.map((c) => c.nome);

test("normalizar tira acentos, maiúsculas, apóstrofos e pontuação", () => {
  assert.equal(normalizar("  Lórien  REVEALED "), "lorien revealed");
  assert.equal(normalizar("Aang’s Defense"), "aangs defense");
  assert.equal(normalizar("Khazad-dûm"), "khazad dum");
});

test("acha pelo nome em inglês e em português, com ou sem acento", () => {
  assert.deepEqual(nomes("lightning bolt"), ["Lightning Bolt"]);
  assert.equal(nomes("raio")[0], "Lightning Bolt");
  assert.deepEqual(nomes("lorien"), ["Lórien Revealed"]);
});

test("mostra primeiro quem começa com o texto, depois quem só contém", () => {
  assert.deepEqual(nomes("bolt"), ["Bolt Bend", "Lightning Bolt", "Thunderbolt"]);
});

test("aceita as palavras fora de ordem e nomes pela metade", () => {
  assert.deepEqual(nomes("bolt light"), ["Lightning Bolt"]);
});

test("acha cada lado de uma carta dupla", () => {
  assert.deepEqual(nomes("gelo"), ["Fire // Ice"]);
  assert.deepEqual(nomes("fire // ice"), ["Fire // Ice"]);
});

test("texto curto, vazio ou só com símbolos não traz nada", () => {
  for (const texto of ["", " ", "r", "//", "'"]) assert.deepEqual(buscar(cartas, texto), { achadas: [], total: 0 });
});

test("respeita o limite, mas informa o total", () => {
  const r = buscar(cartas, "bolt", 2);
  assert.equal(r.achadas.length, 2);
  assert.equal(r.total, 3);
});

test("a lista real está completa e a busca é rápida", () => {
  const dados = JSON.parse(readFileSync(new URL("../dados/cartas.json", import.meta.url)));
  assert.ok(dados.cartas.length > 10000);
  assert.equal(new Set(dados.cartas.map((c) => c[0])).size, dados.cartas.length, "há nome repetido");
  const reais = prepararCartas(dados.cartas);
  assert.equal(buscar(reais, "lightning bolt").achadas[0].nome, "Lightning Bolt");
  assert.equal(buscar(reais, "counterspell").achadas[0].nome, "Counterspell");
  assert.ok(!reais.some((c) => c.nome === "Sinkhole"), "Sinkhole é banida no Pauper");
  const inicio = performance.now();
  for (let i = 0; i < 20; i++) buscar(reais, "dragon");
  assert.ok((performance.now() - inicio) / 20 < 50, "busca lenta demais");
});
