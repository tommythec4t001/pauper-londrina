// Tela "Recados": os interesses que recebi e os que enviei.
import { carregarInteresses, responderInteresse } from "./interesses.js";
import { nomeOuConvite, convidar } from "./porta.js";
import { campoDeRecado, criar } from "./tela.js";

const $ = (id) => document.querySelector(id);
const aviso = $("#aviso");

const negativa = (i) => (i.quer.length ? "Não tenho mais" : "Não preciso mais");
const textoDaResposta = (i) => (i.resposta === "combinado" ? "Combinado" : negativa(i));

function listaDeCartas(titulo, cartas) {
  const parte = criar("div");
  const lista = criar("ul", "simples");
  for (const carta of cartas) {
    const item = criar("li", "", carta);
    item.lang = "en";
    lista.append(item);
  }
  parte.append(criar("h3", "", titulo), lista);
  return parte;
}

function formularioDeResposta(interesse) {
  const form = criar("form");
  const { rotulo, campo } = campoDeRecado(`resposta-${interesse.id}`, "Recado na resposta (opcional)", "Ex.: levo no próximo torneio");
  const erro = criar("p", "erro");
  erro.setAttribute("role", "alert");
  const botoes = criar("div", "acoes");
  for (const [valor, texto] of [["combinado", "Combinado"], ["nao_tenho", negativa(interesse)]]) {
    const botao = criar("button", valor === "combinado" ? "principal" : "", texto);
    botao.type = "button";
    botao.addEventListener("click", async () => {
      if (!confirm(`Responder "${texto}" para @${interesse.outra}? Só dá para responder uma vez.`)) return;
      const todos = [...botoes.children];
      for (const b of todos) b.disabled = true;
      erro.textContent = "";
      try {
        const resultado = await responderInteresse(interesse.id, valor, campo.value);
        if (resultado.erro) erro.textContent = resultado.erro;
        else {
          const recado_resposta = campo.value.trim();
          const novo = cartao({ ...interesse, resposta: valor, recado_resposta });
          novo.append(criar("p", "miudo", resultado.avisado
            ? `Mandamos um e-mail avisando @${interesse.outra}.`
            : `A resposta foi salva, mas o e-mail não saiu. @${interesse.outra} vai ver aqui no site.`));
          form.closest(".pessoa").replaceWith(novo);
          return;
        }
      } catch (falha) {
        console.error(falha);
        erro.textContent = "Não consegui confirmar o envio. Recarregue a página para ver se a resposta foi salva.";
      }
      for (const b of todos) b.disabled = false;
    });
    botoes.append(botao);
  }
  form.addEventListener("submit", (evento) => evento.preventDefault());
  form.append(rotulo, campo, erro, botoes);
  return form;
}

function cartao(interesse) {
  const { enviado, outra, quer, oferece, recado, resposta, recado_resposta, criado_em } = interesse;
  const parte = criar("section", "pessoa");
  parte.append(criar("h3", "de-quem", enviado ? `Para @${outra}` : `De @${outra}`));
  parte.append(criar("p", "miudo", new Date(criado_em).toLocaleDateString("pt-BR", { day: "numeric", month: "long" })));
  if (quer.length) parte.append(listaDeCartas(enviado ? "Você quer" : "Quer de você", quer));
  if (oferece.length) parte.append(listaDeCartas(enviado ? "Você oferece" : "Oferece para você", oferece));
  if (recado) parte.append(criar("p", "recado", recado));
  if (resposta) {
    parte.append(criar("p", "resposta", `${enviado ? `@${outra} respondeu` : "Você respondeu"}: ${textoDaResposta(interesse)}`));
    if (recado_resposta) parte.append(criar("p", "recado", recado_resposta));
  } else if (enviado) parte.append(criar("p", "resposta", "Esperando resposta"));
  else parte.append(formularioDeResposta(interesse));
  return parte;
}

async function comecar() {
  try {
    if (!await nomeOuConvite("ver seus recados")) return;
    const todos = await carregarInteresses();
    if (!todos.length) return convidar("Nenhum recado ainda. Veja quem combina com você e toque em \"Tenho interesse\".", "Ver combinações", "combinacoes.html");
    aviso.textContent = "";
    for (const [id, lista] of [["#recebidos", todos.filter((i) => !i.enviado)], ["#enviados", todos.filter((i) => i.enviado)]]) {
      if (!lista.length) continue;
      // Os que faltam responder vêm primeiro.
      lista.sort((a, b) => Boolean(a.resposta) - Boolean(b.resposta));
      $(`${id} div`).replaceChildren(...lista.map(cartao));
      $(id).hidden = false;
    }
  } catch (erro) {
    console.error(erro);
    aviso.textContent = "Os recados não carregaram. Verifique a internet e tente de novo.";
    aviso.classList.add("erro");
    $("#tentar-de-novo").hidden = false;
  }
}

$("#tentar-de-novo").addEventListener("click", () => location.reload());
comecar();
