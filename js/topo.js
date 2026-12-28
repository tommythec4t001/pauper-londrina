// Mostra no topo "Entrar" ou o nome de quem já entrou. Se falhar, fica "Entrar" e a busca segue funcionando.
import { quemEntrou, buscarNome } from "./sessao.js";

const link = document.querySelector("#link-conta");
try {
  const pessoa = await quemEntrou();
  if (pessoa) {
    const nome = await buscarNome(pessoa.id);
    link.textContent = nome ? `@${nome}` : "Escolher nome";
  }
} catch (erro) {
  console.error(erro);
}
