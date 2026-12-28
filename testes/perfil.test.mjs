import test from "node:test";
import assert from "node:assert/strict";
import { validarNome, mensagemDeErro } from "../js/perfil.js";

test("aceita letras, números e _ e arruma maiúsculas, espaços e @", () => {
  assert.deepEqual(validarNome("  @Joao_99 "), { nome: "joao_99", erro: "" });
  assert.deepEqual(validarNome("abc"), { nome: "abc", erro: "" });
  assert.equal(validarNome("a".repeat(20)).erro, "");
});

test("recusa nome curto, longo ou vazio", () => {
  for (const texto of ["", "ab", "@ab", "a".repeat(21)]) assert.match(validarNome(texto).erro, /de 3 a 20/);
});

test("recusa acento, espaço no meio, símbolo e e-mail", () => {
  for (const texto of ["joão", "joao silva", "joao!", "joao@gmail.com"]) assert.match(validarNome(texto).erro, /sem acento/);
});

test("explica quando o nome já tem dono, e não mostra erro técnico nos outros casos", () => {
  assert.match(mensagemDeErro({ code: "23505" }), /já está em uso/);
  assert.match(mensagemDeErro({ message: "TypeError: Failed to fetch" }), /internet/);
});
