import test from "node:test";
import assert from "node:assert/strict";
import { atender } from "../supabase/functions/interesse/atender.js";
import { avisoDeRecado, avisoDeResposta } from "../supabase/functions/interesse/mensagem.js";

const dados = {
  email: "bia@example.com", de: "ana", para: "bia", quer: ["2 Lightning Bolt"], oferece: ["1 Counterspell"],
  recado: "Te encontro no sábado?", resposta: "combinado", recado_resposta: "Pode ser",
};
function preparar({ erroDoBanco, erroDoEmail } = {}) {
  const chamadas = [], emails = [];
  return {
    chamadas, emails,
    comoPessoa: async (nome, d) => { chamadas.push([nome, d]); return erroDoBanco ? { error: erroDoBanco } : { data: "id-novo", error: null }; },
    comoServidor: async (nome, d) => { chamadas.push([nome, d]); return { data: [dados], error: null }; },
    enviarEmail: async (para, m) => { if (erroDoEmail) throw erroDoEmail; emails.push({ para, ...m }); },
  };
}
const calado = async (tarefa) => { const antes = console.error, ditos = []; console.error = (...x) => ditos.push(x.join(" ")); try { return [await tarefa(), ditos.join()]; } finally { console.error = antes; } };

test("envia o recado e avisa por e-mail, sem devolver o endereço", async () => {
  const p = preparar();
  const r = await atender({ acao: "enviar", para: "bia", quer: ["Lightning Bolt"], recado: "oi" }, p);
  assert.deepEqual(r, { avisado: true });
  assert.deepEqual(p.chamadas[0], ["enviar_interesse", { para_nome: "bia", quer: ["Lightning Bolt"], oferece: [], recado: "oi" }]);
  assert.deepEqual(p.chamadas[1], ["dados_do_aviso", { qual: "id-novo", eh_resposta: false }]);
  assert.equal(p.emails[0].para, "bia@example.com");
});

test("a resposta avisa quem escreveu", async () => {
  const p = preparar();
  assert.deepEqual(await atender({ acao: "responder", id: "x1", resposta: "combinado" }, p), { avisado: true });
  assert.deepEqual(p.chamadas[1], ["dados_do_aviso", { qual: "x1", eh_resposta: true }]);
  assert.match(p.emails[0].assunto, /@bia respondeu: Combinado/);
});

test("recusa do banco: mostra só os avisos que nós escrevemos e não manda e-mail", async () => {
  const nosso = preparar({ erroDoBanco: { code: "P0001", message: "Escolha de 1 a 50 cartas." } });
  assert.deepEqual(await atender({ acao: "enviar", para: "bia" }, nosso), { erro: "Escolha de 1 a 50 cartas." });
  const outro = preparar({ erroDoBanco: { code: "42501", message: "permission denied for x" } });
  const [r] = await calado(() => atender({ acao: "enviar", para: "bia" }, outro));
  assert.doesNotMatch(r.erro, /permission/);
  assert.equal(nosso.emails.length + outro.emails.length, 0);
});

test("se o e-mail falhar, o recado continua salvo e o registro não guarda endereço", async () => {
  const p = preparar({ erroDoEmail: Object.assign(new Error("falhou para bia@example.com"), { code: "EAUTH" }) });
  const [r, registro] = await calado(() => atender({ acao: "enviar", para: "bia", quer: ["Lightning Bolt"] }, p));
  assert.deepEqual(r, { avisado: false });
  assert.match(registro, /EAUTH/);
  assert.doesNotMatch(registro, /@example/);
});

test("pedido sem sentido não chega ao banco", async () => {
  const p = preparar();
  for (const pedido of [null, {}, { acao: "apagar" }]) assert.ok((await atender(pedido, p)).erro);
  assert.equal(p.chamadas.length, 0);
});

test("o e-mail traz cartas, recado e link, mas nenhum endereço", () => {
  for (const { texto } of [avisoDeRecado(dados), avisoDeResposta(dados)]) {
    assert.match(texto, /- 2 Lightning Bolt/);
    assert.match(texto, /- 1 Counterspell/);
    assert.match(texto, /recados\.html/);
    assert.doesNotMatch(texto, /@example/);
  }
  assert.match(avisoDeRecado(dados).texto, /"Te encontro no sábado\?"/);
  const soOferta = { ...dados, quer: [], recado: "", resposta: "nao_tenho" };
  assert.match(avisoDeRecado(soOferta).assunto, /tem cartas que você procura/);
  assert.doesNotMatch(avisoDeRecado(soOferta).texto, /quer de você|Recado de/);
  assert.match(avisoDeResposta(soOferta).assunto, /Não preciso mais/);
});
