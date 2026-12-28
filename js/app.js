// Liga a busca à tela.
import { buscar, normalizar, prepararCartas } from "./busca.js";

const NOMES_DAS_CORES = { W: "branca", U: "azul", B: "preta", R: "vermelha", G: "verde" };
const campo = document.querySelector("#busca");
const aviso = document.querySelector("#aviso");
const lista = document.querySelector("#resultados");
const exemplos = document.querySelector("#exemplos");
const tentarDeNovo = document.querySelector("#tentar-de-novo");

let cartas = null; // fica null até a lista terminar de carregar
const numero = (n) => n.toLocaleString("pt-BR");

function criar(etiqueta, classe, texto) {
  const elemento = document.createElement(etiqueta);
  if (classe) elemento.className = classe;
  // textContent (e não innerHTML) impede que um texto vire código na página.
  if (texto) elemento.textContent = texto;
  return elemento;
}

function linhaDaCarta(carta) {
  const item = criar("li", "carta");
  const nomes = criar("div", "nomes");
  const principal = criar("span", "nome", carta.nome);
  principal.lang = "en";
  nomes.append(principal);
  if (carta.nomePt && carta.nomePt !== carta.nome) nomes.append(criar("span", "nome-pt", carta.nomePt));

  const detalhes = criar("div", "detalhes");
  detalhes.append(criar("span", "tipo", carta.tipo));
  const cores = [...carta.cores];
  const bolinhas = criar("span", "cores");
  bolinhas.setAttribute("role", "img");
  bolinhas.setAttribute("aria-label", cores.map((c) => NOMES_DAS_CORES[c]).join(" e ") || "incolor");
  for (const cor of cores.length ? cores : ["C"]) bolinhas.append(criar("i", `cor cor-${cor}`));
  detalhes.append(bolinhas);

  item.append(nomes, detalhes);
  return item;
}

function mostrar() {
  if (!cartas) return;
  const { achadas, total } = buscar(cartas, campo.value);
  const digitou = normalizar(campo.value).length >= 2;
  lista.replaceChildren(...achadas.map(linhaDaCarta));
  exemplos.hidden = digitou;
  if (!digitou) aviso.textContent = `${numero(cartas.length)} cartas valem no Pauper. Digite pelo menos 2 letras.`;
  else if (!total) aviso.textContent = "Nenhuma carta do Pauper com esse nome. Confira a escrita ou digite só um pedaço.";
  else if (total > achadas.length) aviso.textContent = `${numero(total)} cartas. Mostrando as ${achadas.length} primeiras; digite mais para afinar.`;
  else aviso.textContent = total === 1 ? "1 carta" : `${numero(total)} cartas`;
}

async function carregar() {
  tentarDeNovo.hidden = true;
  aviso.textContent = "Carregando a lista de cartas…";
  try {
    const resposta = await fetch("dados/cartas.json");
    if (!resposta.ok) throw new Error(`resposta ${resposta.status}`);
    const dados = await resposta.json();
    cartas = prepararCartas(dados.cartas);
    document.querySelector("#data").textContent = dados.atualizado.split("-").reverse().join("/");
    mostrar(); // quem digitou antes de a lista chegar já vê o resultado
  } catch (erro) {
    console.error(erro);
    aviso.textContent = "A lista de cartas não carregou. Verifique a internet e tente de novo.";
    tentarDeNovo.hidden = false;
  }
}

campo.addEventListener("input", mostrar);
tentarDeNovo.addEventListener("click", carregar);
document.querySelector("form").addEventListener("submit", (evento) => {
  evento.preventDefault();
  campo.blur(); // no celular, fecha o teclado
});
exemplos.addEventListener("click", (evento) => {
  const botao = evento.target.closest("button");
  if (!botao) return;
  campo.value = botao.textContent;
  mostrar();
});
carregar();
