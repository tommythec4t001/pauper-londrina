// Tela da conta: entrar, escolher ou trocar o nome, sair.
import { validarNome, mensagemDeErro } from "./perfil.js";
import { quemEntrou, entrarComGoogle, sair, buscarNome, salvarNome } from "./sessao.js";

const $ = (id) => document.querySelector(id);
const partes = { fora: $("#fora"), nome: $("#form-nome"), dentro: $("#dentro") };
const titulo = $("h1");
const aviso = $("#aviso");
const campo = $("#nome");
const erroDoNome = $("#erro-nome");

let pessoa = null;
let nomeAtual = null;

function mostrar(parte, textoDoTitulo) {
  for (const [chave, elemento] of Object.entries(partes)) elemento.hidden = chave !== parte;
  titulo.textContent = textoDoTitulo;
  aviso.textContent = "";
}

function mostrarFormulario() {
  mostrar("nome", nomeAtual ? "Trocar nome de usuário" : "Escolha seu nome de usuário");
  campo.value = nomeAtual ?? "";
  erroDoNome.textContent = "";
  $("#cancelar").hidden = !nomeAtual;
}

function mostrarConta() {
  if (!pessoa) return mostrar("fora", "Entre na sua conta");
  if (!nomeAtual) return mostrarFormulario();
  mostrar("dentro", `Olá, @${nomeAtual}`);
}

// Trava o botão enquanto espera, para um toque duplo não mandar duas vezes.
async function comBotaoTravado(botao, tarefa) {
  botao.disabled = true;
  try { await tarefa(); } finally { botao.disabled = false; }
}

async function comecar() {
  $("#tentar-de-novo").hidden = true;
  aviso.textContent = "Carregando…";
  // Quando a pessoa cancela no Google, ela volta com "error" no endereço.
  const voltaComErro = /[?#&]error=/.test(location.search + location.hash);
  try {
    pessoa = await quemEntrou();
    nomeAtual = pessoa ? await buscarNome(pessoa.id) : null;
    mostrarConta();
    if (voltaComErro && !pessoa) aviso.textContent = "A entrada com o Google não foi concluída. Tente de novo.";
  } catch (erro) {
    console.error(erro);
    aviso.textContent = mensagemDeErro(erro);
    $("#tentar-de-novo").hidden = false;
  }
  if (voltaComErro) history.replaceState(null, "", location.pathname);
}

$("#entrar").addEventListener("click", (evento) =>
  comBotaoTravado(evento.currentTarget, async () => {
    try { await entrarComGoogle(); } catch (erro) { console.error(erro); aviso.textContent = mensagemDeErro(erro); }
  }));

partes.nome.addEventListener("submit", (evento) => {
  evento.preventDefault();
  const { nome, erro } = validarNome(campo.value);
  erroDoNome.textContent = erro;
  if (erro) return campo.focus();
  comBotaoTravado($("#salvar"), async () => {
    try {
      if (nome !== nomeAtual) await salvarNome(pessoa.id, nome, Boolean(nomeAtual));
      nomeAtual = nome;
      mostrarConta();
    } catch (falha) {
      console.error(falha);
      erroDoNome.textContent = mensagemDeErro(falha);
    }
  });
});

$("#cancelar").addEventListener("click", mostrarConta);
$("#trocar").addEventListener("click", mostrarFormulario);
// Recarregar a página também busca de novo a biblioteca de login, se foi ela que falhou.
$("#tentar-de-novo").addEventListener("click", () => location.reload());
$("#sair").addEventListener("click", (evento) =>
  comBotaoTravado(evento.currentTarget, async () => {
    try { await sair(); pessoa = nomeAtual = null; mostrarConta(); }
    catch (erro) { console.error(erro); aviso.textContent = mensagemDeErro(erro); }
  }));

comecar();
