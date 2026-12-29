// Peças que mais de uma página usa.
import { prepararCartas } from "./busca.js";

export const numero = (n) => n.toLocaleString("pt-BR");

export function criar(etiqueta, classe, texto) {
  const elemento = document.createElement(etiqueta);
  if (classe) elemento.className = classe;
  // textContent (e não innerHTML) impede que um texto vire código na página.
  if (texto) elemento.textContent = texto;
  return elemento;
}

// Uma linha de carta: nomes à esquerda e, à direita, o que a página quiser mostrar.
export function linhaDaCarta(carta, direita) {
  const item = criar("li", "carta");
  const nomes = criar("div", "nomes");
  const principal = criar("span", "nome", carta.nome);
  principal.lang = "en";
  nomes.append(principal);
  if (carta.nomePt && carta.nomePt !== carta.nome) nomes.append(criar("span", "nome-pt", carta.nomePt));
  item.append(nomes, direita);
  return item;
}

// Campo de recado curto, igual em quem envia e em quem responde. O limite também está no banco.
export function campoDeRecado(id, titulo, exemplo) {
  const rotulo = criar("label", "", titulo);
  rotulo.htmlFor = id;
  const campo = criar("textarea", "campo");
  campo.id = id;
  campo.rows = 3;
  campo.maxLength = 300;
  campo.placeholder = exemplo;
  return { rotulo, campo };
}

export async function carregarCartas() {
  const resposta = await fetch("dados/cartas.json");
  if (!resposta.ok) throw new Error(`resposta ${resposta.status}`);
  const dados = await resposta.json();
  return { linhas: dados.cartas, cartas: prepararCartas(dados.cartas), atualizado: dados.atualizado };
}
