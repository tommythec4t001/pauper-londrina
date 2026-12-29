// Entrada das páginas que só funcionam para quem tem conta e nome de usuário.
import { quemEntrou, buscarNome } from "./sessao.js";

const $ = (id) => document.querySelector(id);

// Troca o conteúdo por um convite com um botão.
export function convidar(texto, botao, destino) {
  $("#aviso").textContent = "";
  $("#convite p").textContent = texto;
  $("#convite a").textContent = botao;
  $("#convite a").href = destino;
  $("#convite").hidden = false;
}

// Devolve o nome de usuário. Se faltar entrar ou escolher o nome, mostra o convite e devolve null.
export async function nomeOuConvite(paraQue) {
  const pessoa = await quemEntrou();
  if (!pessoa) { convidar(`Entre para ${paraQue}.`, "Entrar com Google", "conta.html"); return null; }
  const nome = await buscarNome(pessoa.id);
  if (!nome) { convidar(`Escolha um nome de usuário para ${paraQue}.`, "Escolher nome de usuário", "conta.html"); return null; }
  $("#link-conta").textContent = `@${nome}`;
  return nome;
}
