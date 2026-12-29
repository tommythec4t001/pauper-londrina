// O passo a passo de um pedido, separado do Supabase e do Gmail para dar para testar.
import { avisoDeRecado, avisoDeResposta } from "./mensagem.js";

const FALHA = "Não deu certo agora. Tente de novo daqui a pouco.";

// "comoPessoa" chama o banco com o login de quem pediu; "comoServidor" pode ler o e-mail do destino.
// O que volta para o site nunca inclui endereço de e-mail.
export async function atender(pedido, { comoPessoa, comoServidor, enviarEmail }) {
  const ehResposta = pedido?.acao === "responder";
  if (!ehResposta && pedido?.acao !== "enviar") return { erro: FALHA };

  const { data, error } = ehResposta
    ? await comoPessoa("responder_interesse", { qual: pedido.id, nova_resposta: pedido.resposta, novo_recado: pedido.recado ?? "" })
    : await comoPessoa("enviar_interesse", { para_nome: pedido.para, quer: pedido.quer ?? [], oferece: pedido.oferece ?? [], recado: pedido.recado ?? "" });
  if (error) {
    // P0001 são os avisos que nós escrevemos no banco. Os outros erros não vão para a tela.
    if (error.code === "P0001") return { erro: error.message };
    console.error("banco recusou:", error.code);
    return { erro: FALHA };
  }

  // Daqui em diante o recado já está salvo: se o e-mail falhar, a pessoa ainda vê no site.
  try {
    const aviso = await comoServidor("dados_do_aviso", { qual: ehResposta ? pedido.id : data, eh_resposta: ehResposta });
    if (aviso.error) throw aviso.error;
    const [dados] = aviso.data;
    await enviarEmail(dados.email, ehResposta ? avisoDeResposta(dados) : avisoDeRecado(dados));
    return { avisado: true };
  } catch (erro) {
    // Só o código: a mensagem completa poderia trazer o endereço de alguém.
    console.error("e-mail não saiu:", erro?.code ?? erro?.name ?? "sem código", erro?.responseCode ?? "");
    return { avisado: false };
  }
}
