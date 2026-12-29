// Tela "Combinações": quem tem o que eu procuro e quem procura o que eu tenho.
import { agruparPorPessoa } from "./combinar.js";
import { quemEntrou, buscarNome } from "./sessao.js";
import { carregarCombinacoes, temAlgumaCarta } from "./itens.js";
import { criar, numero } from "./tela.js";

const VISIVEIS = 5; // o resto aparece ao tocar em "Mostrar mais"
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

function cartaoDaPessoa({ nome, tem, procura }) {
  const cartao = criar("section", "pessoa");
  cartao.append(criar("h2", "", `@${nome}`));
  if (tem.length) cartao.append(bloco(`Tem ${contar(tem.length)} que você procura`, tem, "tem"));
  if (procura.length) cartao.append(bloco(`Procura ${contar(procura.length)} que você tem`, procura, "procura"));
  return cartao;
}

function convidar(texto, botao, destino) {
  aviso.textContent = "";
  $("#convite p").textContent = texto;
  $("#convite a").textContent = botao;
  $("#convite a").href = destino;
  $("#convite").hidden = false;
}

async function comecar() {
  try {
    const pessoa = await quemEntrou();
    const nome = pessoa && await buscarNome(pessoa.id);
    if (!pessoa) return convidar("Entre para ver quem combina com você.", "Entrar com Google", "conta.html");
    if (!nome) return convidar("Escolha um nome de usuário para ver quem combina com você.", "Escolher nome de usuário", "conta.html");
    $("#link-conta").textContent = `@${nome}`;

    const pessoas = agruparPorPessoa(await carregarCombinacoes());
    if (pessoas.length) {
      aviso.textContent = pessoas.length === 1 ? "1 pessoa combina com você." : `${numero(pessoas.length)} pessoas combinam com você.`;
      $("#pessoas").replaceChildren(...pessoas.map(cartaoDaPessoa));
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
