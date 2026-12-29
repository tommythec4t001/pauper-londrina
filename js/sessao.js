// Conversa com o Supabase: quem entrou e qual é o nome de usuário.
const ENDERECO = "https://gewkvdwkpvyjpwieisny.supabase.co";
// Esta chave é pública de propósito: ela só identifica o projeto.
// Quem protege os dados são as regras do banco (banco/01-perfis.sql).
const CHAVE_PUBLICA = "sb_publishable_AjzCPijTCSQiE5_JaWm1WQ_cEewWuk2";

// A conexão só é criada no primeiro uso. Assim, se a biblioteca não carregar,
// o erro cai no "tentar de novo" da tela em vez de travar a página.
let conexao = null;
export function cliente() {
  conexao ??= window.supabase.createClient(ENDERECO, CHAVE_PUBLICA, {
    auth: { flowType: "pkce", storageKey: "pauper-londrina-login" },
  });
  return conexao;
}

// Devolve a pessoa que entrou, ou null.
export async function quemEntrou() {
  const { data, error } = await cliente().auth.getSession();
  if (error) throw error;
  return data.session?.user ?? null;
}

export async function entrarComGoogle() {
  const { error } = await cliente().auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: new URL("conta.html", location.href).href,
      queryParams: { prompt: "select_account" }, // sempre deixa escolher a conta
    },
  });
  if (error) throw error;
}

// "local" sai só deste aparelho. O padrão sairia também do MTG Collection, que usa o mesmo login.
export async function sair() {
  const { error } = await cliente().auth.signOut({ scope: "local" });
  if (error) throw error;
}

// Devolve o nome de usuário, ou null para quem ainda não escolheu.
export async function buscarNome(id) {
  const { data, error } = await cliente().from("perfis").select("nome_usuario").eq("id", id).maybeSingle();
  if (error) throw error;
  return data?.nome_usuario ?? null;
}

export async function salvarNome(id, nome, jaTemPerfil) {
  const tabela = cliente().from("perfis");
  const { error } = jaTemPerfil
    ? await tabela.update({ nome_usuario: nome }).eq("id", id)
    : await tabela.insert({ nome_usuario: nome });
  if (error) throw error;
}
