// Recados de "Tenho interesse": lê do banco e envia pela função que também manda o e-mail.
import { cliente } from "./sessao.js";

export async function carregarInteresses() {
  const { data, error } = await cliente().rpc("meus_interesses");
  if (error) throw error;
  return data;
}

// Devolve { avisado: true ou false } ou { erro: "texto para mostrar" }.
async function pedir(dados) {
  const { data, error } = await cliente().functions.invoke("interesse", { body: dados });
  if (error) throw error;
  return data;
}

export const enviarInteresse = (para, quer, oferece, recado) => pedir({ acao: "enviar", para, quer, oferece, recado });
export const responderInteresse = (id, resposta, recado) => pedir({ acao: "responder", id, resposta, recado });
