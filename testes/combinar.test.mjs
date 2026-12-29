import test from "node:test";
import assert from "node:assert/strict";
import { agruparPorPessoa } from "../js/combinar.js";

const linha = (tipo, nome_usuario, carta, deles = 1, minha = 1) => ({ tipo, nome_usuario, carta, deles, minha });

test("junta as cartas de cada pessoa, separando o que ela tem do que ela procura", () => {
  const [ana] = agruparPorPessoa([
    linha("tem", "ana", "Lightning Bolt", 4, 2),
    linha("procura", "ana", "Counterspell", 1, 3),
  ]);
  assert.deepEqual(ana, {
    nome: "ana",
    tem: [{ carta: "Lightning Bolt", deles: 4, minha: 2 }],
    procura: [{ carta: "Counterspell", deles: 1, minha: 3 }],
  });
});

test("mostra primeiro quem dá para trocar dos dois lados, depois quem tem mais cartas em comum", () => {
  const pessoas = agruparPorPessoa([
    linha("tem", "bia", "A"), linha("tem", "bia", "B"), linha("tem", "bia", "C"),
    linha("tem", "caio", "A"), linha("procura", "caio", "D"),
    linha("procura", "duda", "D"),
    linha("tem", "ana", "A"),
  ]);
  assert.deepEqual(pessoas.map((p) => p.nome), ["caio", "bia", "ana", "duda"]);
});

test("cartas em ordem alfabética, e nenhuma combinação dá lista vazia", () => {
  const [p] = agruparPorPessoa([linha("tem", "ana", "Zap"), linha("tem", "ana", "Brainstorm")]);
  assert.deepEqual(p.tem.map((c) => c.carta), ["Brainstorm", "Zap"]);
  assert.deepEqual(agruparPorPessoa([]), []);
});
