import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { montarIndice, lerLista } from "../js/colar.js";

const indice = montarIndice([
  ["Fire // Ice", "Fogo // Gelo", "", ""],
  ["Flame Burst", "Explosão de Chamas", "", ""],
  ["Lightning Bolt", "Raio", "", ""],
  ["Lórien Revealed", "Lórien Revelada", "", ""],
  ["Pyroblast", "Explosão de Chamas", "", ""],
  ["+2 Mace", "", "", ""],
]);
const itens = (texto) => lerLista(texto, indice).itens;
const fora = (texto) => lerLista(texto, indice).naoEntraram;

test("lê quantidade antes, depois ou ausente", () => {
  for (const linha of ["4 Lightning Bolt", "4x Lightning Bolt", "4X  lightning bolt", "Lightning Bolt x4", "- 4 Lightning Bolt"])
    assert.deepEqual(itens(linha), [{ carta: "Lightning Bolt", quantidade: 4 }], linha);
  assert.deepEqual(itens("Lightning Bolt"), [{ carta: "Lightning Bolt", quantidade: 1 }]);
});

test("aceita nome em português, sem acento e carta dupla", () => {
  assert.deepEqual(itens("2 raio"), [{ carta: "Lightning Bolt", quantidade: 2 }]);
  assert.deepEqual(itens("1 lorien revealed"), [{ carta: "Lórien Revealed", quantidade: 1 }]);
  for (const linha of ["1 Fire // Ice", "1 Fire / Ice", "1 Fire", "1 Gelo"]) assert.equal(itens(linha)[0]?.carta, "Fire // Ice", linha);
});

test("ignora edição, número, foil, títulos, comentários e linhas vazias", () => {
  assert.deepEqual(itens("4 Lightning Bolt (2X2) 117 *F*"), [{ carta: "Lightning Bolt", quantidade: 4 }]);
  assert.deepEqual(itens("4 Lightning Bolt [STA]"), [{ carta: "Lightning Bolt", quantidade: 4 }]);
  const r = lerLista("Deck\r\n// raios\r\n4 Lightning Bolt\r\n\r\nSideboard (15):\r\nSB: 2 Pyroblast\r\n", indice);
  assert.deepEqual(r.itens, [{ carta: "Lightning Bolt", quantidade: 4 }, { carta: "Pyroblast", quantidade: 2 }]);
  assert.deepEqual(r.naoEntraram, []);
});

test("soma linhas repetidas e nunca passa de 99", () => {
  assert.deepEqual(itens("3 Raio\n1 Lightning Bolt"), [{ carta: "Lightning Bolt", quantidade: 4 }]);
  assert.deepEqual(itens("5000 Raio"), [{ carta: "Lightning Bolt", quantidade: 99 }]);
});

test("nome que já tem número não confunde", () => {
  assert.deepEqual(itens("+2 Mace"), [{ carta: "+2 Mace", quantidade: 1 }]);
  assert.deepEqual(itens("3 +2 Mace"), [{ carta: "+2 Mace", quantidade: 3 }]);
});

test("mostra o que não entrou e por quê", () => {
  const [banida] = fora("4 Sinkhole");
  assert.equal(banida.linha, "4 Sinkhole");
  assert.match(banida.motivo, /Pauper/);
  assert.match(fora("1 Explosão de Chamas")[0].motivo, /inglês/);
  assert.match(fora("0 Raio")[0].motivo, /zero/);
});

test("lista real do MTG Collection entra inteira", () => {
  const dados = JSON.parse(readFileSync(new URL("../dados/cartas.json", import.meta.url)));
  const texto = dados.cartas.map(([nome]) => `4 ${nome}`).join("\n");
  const r = lerLista(texto, montarIndice(dados.cartas));
  assert.deepEqual(r.naoEntraram, []);
  assert.equal(r.itens.length, dados.cartas.length);
});
