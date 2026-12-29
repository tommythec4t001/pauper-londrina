// Tela "Minhas listas": o que tenho sobrando e o que procuro.
import { buscar, normalizar } from "./busca.js";
import { montarIndice, lerLista } from "./colar.js";
import { quemEntrou, buscarNome } from "./sessao.js";
import { carregarListas, salvarItens, tirarItem } from "./itens.js";
import { carregarCartas, criar, linhaDaCarta, numero } from "./tela.js";

const NOMES = { tenho: "Tenho sobrando", procuro: "Procuro" };
const MAXIMO_POR_LISTA = 1000;
const MAXIMO_DE_COPIAS = 99;
const $ = (id) => document.querySelector(id);
const aviso = $("#aviso");
const campo = $("#adicionar");
const cola = $("#cola");

let cartas = [];
let porNome = new Map();
let indice = null;
let listas = null;
let atual = "tenho";
let conferida = [];
let fila = Promise.resolve(); // grava um pedido por vez, na ordem dos toques

function avisar(texto, ehErro = false) {
  aviso.textContent = texto;
  aviso.classList.toggle("erro", ehErro);
}

/* ---------- quantidade: o mesmo controle na busca e na lista ---------- */

function controle(nome) {
  const quantidade = listas[atual].get(nome) ?? 0;
  const caixa = criar("div", "quantidade");
  const botao = (texto, rotulo, nova) => {
    const b = criar("button", "", texto);
    b.type = "button";
    b.setAttribute("aria-label", rotulo);
    b.disabled = nova > MAXIMO_DE_COPIAS;
    b.addEventListener("click", () => mudar(nome, nova, rotulo));
    return b;
  };
  if (!quantidade) caixa.append(botao("Adicionar", `Adicionar ${nome}`, 1));
  else {
    const valor = criar("span", "valor", String(quantidade));
    valor.setAttribute("aria-label", `${quantidade} na lista`);
    caixa.append(
      botao(quantidade === 1 ? "Tirar" : "−", quantidade === 1 ? `Tirar ${nome}` : `Diminuir ${nome}`, quantidade - 1),
      valor,
      botao("+", `Aumentar ${nome}`, quantidade + 1));
  }
  return caixa;
}

function linha(nome) {
  const item = linhaDaCarta(porNome.get(nome) ?? { nome }, controle(nome));
  item.dataset.carta = nome;
  return item;
}

// Carta recém-adicionada pela busca entra na lista já no lugar certo da ordem alfabética.
function porNaLista(nome) {
  const linhas = [...$("#lista").children];
  if (linhas.some((l) => l.dataset.carta === nome)) return;
  const proxima = linhas.find((l) => l.dataset.carta.localeCompare(nome, "en") > 0);
  $("#lista").insertBefore(linha(nome), proxima ?? null);
}

function mudar(nome, nova, rotulo) {
  const lista = atual;
  if (!listas[lista].has(nome) && listas[lista].size >= MAXIMO_POR_LISTA) return avisar(`Cada lista aceita até ${numero(MAXIMO_POR_LISTA)} cartas diferentes.`, true);
  if (nova) listas[lista].set(nome, nova); else listas[lista].delete(nome);
  avisar("");
  // Quem saiu da lista continua à vista com "Adicionar", para dar para desfazer.
  for (const antiga of document.querySelectorAll(`[data-carta="${CSS.escape(nome)}"]`)) {
    const tinhaFoco = antiga.contains(document.activeElement);
    const novaLinha = linha(nome);
    antiga.replaceWith(novaLinha);
    if (tinhaFoco) (novaLinha.querySelector(`[aria-label="${CSS.escape(rotulo)}"]`) ?? novaLinha.querySelector("button")).focus();
  }
  if (nova) porNaLista(nome);
  mostrarTotais();
  gravar(() => (nova ? salvarItens(lista, [{ carta: nome, quantidade: nova }]) : tirarItem(lista, nome)));
}

// Se a gravação falhar, relê o banco para a tela não mentir sobre o que ficou salvo.
function gravar(tarefa) {
  const resultado = fila.then(tarefa).then(() => true, async (erro) => {
    console.error(erro);
    try { listas = await carregarListas(); mostrarTudo(); } catch (outro) { console.error(outro); }
    avisar("Não consegui salvar a última mudança. Verifique a internet e tente de novo.", true);
    return false;
  });
  fila = resultado;
  return resultado;
}

/* ---------- partes da tela ---------- */

function mostrarTotais() {
  for (const lista of Object.keys(NOMES)) {
    const aba = $(`#aba-${lista}`);
    aba.textContent = `${NOMES[lista]} (${numero(listas[lista].size)})`;
    aba.setAttribute("aria-pressed", String(lista === atual));
  }
  $("#vazia").hidden = listas[atual].size > 0;
}

function mostrarBusca() {
  const { achadas, total } = buscar(cartas, campo.value, 8);
  $("#achadas").replaceChildren(...achadas.map((c) => linha(c.nome)));
  const digitou = normalizar(campo.value).length >= 2;
  $("#sobre-a-busca").textContent = !digitou ? "" : !total ? "Nenhuma carta do Pauper com esse nome."
    : total > achadas.length ? `Mostrando ${achadas.length} de ${numero(total)}. Digite mais para afinar.` : "";
}

function mostrarLista() {
  const nomes = [...listas[atual].keys()].sort((a, b) => a.localeCompare(b, "en"));
  $("#lista").replaceChildren(...nomes.map(linha));
}

function mostrarTudo() {
  $("#rotulo-adicionar").textContent = `Adicionar em "${NOMES[atual]}"`;
  $("#dica-colecao").hidden = atual !== "procuro";
  $("#titulo-lista").textContent = NOMES[atual];
  $("#vazia").textContent = atual === "tenho"
    ? "Nada aqui ainda. Busque uma carta que você quer trocar ou vender, ou cole uma lista."
    : "Nada aqui ainda. Busque uma carta que você quer, ou cole uma lista.";
  mostrarTotais();
  mostrarBusca();
  mostrarLista();
  limparConferencia();
}

/* ---------- colar uma lista ---------- */

function limparConferencia() {
  conferida = [];
  $("#conferencia").hidden = true;
}

function conferirCola() {
  const { itens, naoEntraram } = lerLista(cola.value, indice);
  conferida = itens;
  const copias = itens.reduce((soma, i) => soma + i.quantidade, 0);
  const plural = (n, um, varios) => `${numero(n)} ${n === 1 ? um : varios}`;
  $("#reconhecidas").textContent = itens.length
    ? `${plural(itens.length, "carta reconhecida", "cartas reconhecidas")}, ${plural(copias, "cópia", "cópias")} no total.`
    : "Nenhuma carta reconhecida.";
  $("#nao-entraram").replaceChildren(...naoEntraram.map(({ linha: l, motivo }) => {
    const item = criar("li");
    item.append(criar("strong", "", l), `: ${motivo}.`);
    return item;
  }));
  $("#titulo-nao-entraram").textContent = naoEntraram.length ? `${plural(naoEntraram.length, "linha ficou", "linhas ficaram")} de fora:` : "";

  const novas = itens.filter((i) => !listas[atual].has(i.carta)).length;
  const cabe = listas[atual].size + novas <= MAXIMO_POR_LISTA;
  $("#nao-cabe").hidden = cabe;
  const salvar = $("#salvar-cola");
  salvar.hidden = !itens.length || !cabe;
  salvar.textContent = `Salvar em "${NOMES[atual]}"`;
  $("#conferencia").hidden = false;
}

async function salvarCola(evento) {
  const botao = evento.currentTarget;
  const lista = atual;
  const itens = conferida;
  botao.disabled = true;
  if (await gravar(() => salvarItens(lista, itens))) {
    for (const { carta, quantidade } of itens) listas[lista].set(carta, quantidade);
    cola.value = "";
    $("#colar").open = false;
    mostrarTudo();
    avisar(`Pronto: ${numero(itens.length)} ${itens.length === 1 ? "carta salva" : "cartas salvas"} em "${NOMES[lista]}".`);
    aviso.scrollIntoView({ block: "center" });
  }
  botao.disabled = false;
}

/* ---------- começo ---------- */

async function comecar() {
  try {
    const pessoa = await quemEntrou();
    const nome = pessoa && await buscarNome(pessoa.id);
    if (!nome) {
      avisar("");
      $("#entre").hidden = false;
      $("#entre a").textContent = pessoa ? "Escolher nome de usuário" : "Entrar com Google";
      return;
    }
    $("#link-conta").textContent = `@${nome}`;
    const [dados, minhas] = await Promise.all([carregarCartas(), carregarListas()]);
    cartas = dados.cartas;
    porNome = new Map(cartas.map((c) => [c.nome, c]));
    indice = montarIndice(dados.linhas);
    listas = minhas;
    avisar("");
    $("#conteudo").hidden = false;
    $("#abas").hidden = false;
    mostrarTudo();
  } catch (erro) {
    console.error(erro);
    avisar("Suas listas não carregaram. Verifique a internet e tente de novo.", true);
    $("#tentar-de-novo").hidden = false;
  }
}

for (const lista of Object.keys(NOMES)) $(`#aba-${lista}`).addEventListener("click", () => { atual = lista; avisar(""); mostrarTudo(); });
campo.addEventListener("input", mostrarBusca);
$("#form-adicionar").addEventListener("submit", (evento) => { evento.preventDefault(); campo.blur(); });
$("#conferir").addEventListener("click", conferirCola);
cola.addEventListener("input", limparConferencia); // mudou o texto: precisa conferir de novo
$("#salvar-cola").addEventListener("click", salvarCola);
$("#tentar-de-novo").addEventListener("click", () => location.reload());
comecar();
