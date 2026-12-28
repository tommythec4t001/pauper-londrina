// Regras do nome de usuário. Sem tela e sem internet, para dar para testar.
// O banco repete a mesma regra (banco/01-perfis.sql): a daqui serve para avisar rápido,
// a de lá é a que vale, porque ninguém consegue pular.

export function validarNome(texto) {
  const nome = texto.trim().replace(/^@/, "").toLowerCase();
  if (nome.length < 3 || nome.length > 20) return { nome, erro: "O nome precisa ter de 3 a 20 letras ou números." };
  if (!/^[a-z0-9_]+$/.test(nome)) return { nome, erro: "Use só letras sem acento, números e _ (sem espaços)." };
  return { nome, erro: "" };
}

const CODIGO_DE_REPETIDO = "23505"; // código do banco para "já existe"

export function mensagemDeErro(erro) {
  if (erro?.code === CODIGO_DE_REPETIDO) return "Esse nome já está em uso. Escolha outro.";
  return "Não deu certo agora. Verifique a internet e tente de novo.";
}
