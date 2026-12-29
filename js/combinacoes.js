// Tela "Combinações": quem tem o que eu procuro e quem procura o que eu tenho.
import { agruparPorPessoa } from "./combinar.js";
import { carregarCombinacoes, temAlgumaCarta } from "./itens.js";
import { carregarInteresses, enviarInteresse } from "./interesses.js";
import { nomeOuConvite, convidar } from "./porta.js";
import { campoDeRecado, criar, numero } from "./tela.js";

const VISIVEIS = 5; // o resto aparece ao tocar em "Mostrar mais"
const MAXIMO_POR_RECADO = 50; // o banco também confere
const $ = (id) => document.querySelector(id);
const aviso = $("#aviso");

const contar = (n) => `${numero(n)} ${n === 1 ? "carta" : "cartas"}`;

function linhaDaCombinacao({ carta, deles, minha }, tipo) {
  const item = criar("li", "carta");
  const nome = criar("span", "nome", carta);
  nome.lang = "en";
  const texto = tipo === "tem" ? `tem ${deles}, você quer ${minha}` : `quer ${deles}, você tem ${minha}`;
  item.append(nome, criar("span", "detalhes", texto));
  return item;
}

function bloco(titulo, cartas, tipo) {
  const parte = criar("div", "bloco");
  const lista = criar("ul", "cartas");
  lista.append(...cartas.slice(0, VISIVEIS).map((c) => linhaDaCombinacao(c, tipo)));
  parte.append(criar("h3", "", titulo), lista);
  const resto = cartas.slice(VISIVEIS);
  if (resto.length) {
    const mais = criar("button", "", `Mostrar mais ${contar(resto.length)}`);
    mais.type = "button";
    mais.addEventListener("click", () => {
      lista.append(...resto.map((c) => linhaDaCombinacao(c, tipo)));
      mais.remove();
    });
    parte.append(mais);
  }
  return parte;
}

function linkDosRecados(texto) {
  const parte = criar("p", "resposta", `${texto} `);
  const link = criar("a", "", "Ver recados");
  link.href = "recados.html";
  parte.append(link);
  return parte;
}

function caixasDeCartas(titulo, cartas, tipo) {
  const grupo = criar("fieldset");
  grupo.append(criar("legend", "", titulo));
  for (const { carta, deles, minha } of cartas) {
    const rotulo = criar("label", "caixa");
    const caixa = criar("input");
    caixa.type = "checkbox";
    caixa.name = tipo;
    caixa.value = carta;
    const nome = criar("span", "", `${Math.min(deles, minha)} ${carta}`);
    nome.lang = "en";
    rotulo.append(caixa, nome);
    grupo.append(rotulo);
  }
  return grupo;
}

function formularioDeInteresse({ nome, tem, procura }, fechar, enviado) {
  const form = criar("form");
  if (tem.length) form.append(caixasDeCartas("O que você quer?", tem, "quer"));
  if (procura.length) form.append(caixasDeCartas("O que você oferece?", procura, "oferece"));
  const caixas = [...form.querySelectorAll("input")];
  if (caixas.length === 1) caixas[0].checked = true;

  const { rotulo, campo } = campoDeRecado(`recado-${nome}`, "Recado (opcional)", "Ex.: vou ao próximo torneio, quer trocar lá?");
  const erro = criar("p", "erro");
  erro.setAttribute("role", "alert");
  const botoes = criar("div", "acoes");
  const enviar = criar("button", "principal", "Enviar recado");
  enviar.type = "submit";
  const cancelar = criar("button", "", "Cancelar");
  cancelar.type = "button";
  cancelar.addEventListener("click", fechar);
  botoes.append(enviar, cancelar);
  form.append(rotulo, campo, criar("p", "miudo", `Só @${nome} vai ler. Seu e-mail não aparece.`), erro, botoes);

  form.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    const marcadas = (tipo) => caixas.filter((c) => c.checked && c.name === tipo).map((c) => c.value);
    const quer = marcadas("quer"), oferece = marcadas("oferece");
    const total = quer.length + oferece.length;
    if (!total) return void (erro.textContent = "Marque pelo menos uma carta.");
    if (total > MAXIMO_POR_RECADO) return void (erro.textContent = `Marque até ${MAXIMO_POR_RECADO} cartas por recado.`);
    erro.textContent = "";
    enviar.disabled = cancelar.disabled = true;
    try {
      const resultado = await enviarInteresse(nome, quer, oferece, campo.value);
      if (!resultado.erro) return enviado(resultado.avisado);
      erro.textContent = resultado.erro;
    } catch (falha) {
      console.error(falha);
      erro.textContent = "Não consegui confirmar o envio. Olhe em Recados antes de tentar de novo.";
    }
    enviar.disabled = cancelar.disabled = false;
  });
  return form;
}

function cartaoDaPessoa(pessoa, esperando) {
  const { nome, tem, procura } = pessoa;
  const cartao = criar("section", "pessoa");
  const blocos = criar("div");
  const rodape = criar("div", "interesse");
  if (tem.length) blocos.append(bloco(`Tem ${contar(tem.length)} que você procura`, tem, "tem"));
  if (procura.length) blocos.append(bloco(`Procura ${contar(procura.length)} que você tem`, procura, "procura"));
  cartao.append(criar("h2", "", `@${nome}`), blocos, rodape);

  const mostrarBotao = () => {
    blocos.hidden = false;
    const botao = criar("button", "principal", "Tenho interesse");
    botao.type = "button";
    botao.addEventListener("click", () => {
      blocos.hidden = true; // as cartas passam a aparecer no formulário, para marcar
      const form = formularioDeInteresse(pessoa, () => { mostrarBotao(); rodape.firstChild.focus(); }, (avisado) => {
        blocos.hidden = false;
        rodape.replaceChildren(linkDosRecados(avisado
          ? `Recado enviado. @${nome} recebeu um aviso por e-mail.`
          : `Recado salvo, mas o e-mail não saiu. @${nome} vai ver aqui no site.`));
      });
      rodape.replaceChildren(form);
      form.querySelector("input").focus({ preventScroll: true });
      cartao.scrollIntoView({ block: "start" });
    });
    rodape.replaceChildren(botao);
  };
  if (esperando) rodape.append(linkDosRecados("Você já enviou um recado. Esperando resposta."));
  else mostrarBotao();
  return cartao;
}

async function comecar() {
  try {
    if (!await nomeOuConvite("ver quem combina com você")) return;
    const [linhas, interesses] = await Promise.all([carregarCombinacoes(), carregarInteresses()]);
    const pessoas = agruparPorPessoa(linhas);
    const esperando = new Set(interesses.filter((i) => i.enviado && !i.resposta).map((i) => i.outra));
    if (pessoas.length) {
      aviso.textContent = pessoas.length === 1 ? "1 pessoa combina com você." : `${numero(pessoas.length)} pessoas combinam com você.`;
      $("#pessoas").replaceChildren(...pessoas.map((p) => cartaoDaPessoa(p, esperando.has(p.nome))));
    } else if (await temAlgumaCarta()) {
      convidar("Ninguém combina com você ainda. Quanto mais cartas nas suas listas, maior a chance. Vale chamar os amigos do Pauper também.", "Completar minhas listas", "listas.html");
    } else {
      convidar("Suas listas estão vazias. Diga o que você tem e o que procura para o site achar combinações.", "Montar minhas listas", "listas.html");
    }
  } catch (erro) {
    console.error(erro);
    aviso.textContent = "As combinações não carregaram. Verifique a internet e tente de novo.";
    aviso.classList.add("erro");
    $("#tentar-de-novo").hidden = false;
  }
}

$("#tentar-de-novo").addEventListener("click", () => location.reload());
comecar();
