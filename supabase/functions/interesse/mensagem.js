// Monta o texto dos e-mails. Só texto simples, sem HTML: um recado nunca vira código no e-mail.
const SITE = "https://tommythec4t001.github.io/pauper-londrina/recados.html";

const lista = (titulo, cartas) => (cartas.length ? `${titulo}\n${cartas.map((c) => `- ${c}`).join("\n")}\n\n` : "");
const citar = (nome, recado) => (recado ? `Recado de @${nome}:\n"${recado}"\n\n` : "");
const rodape = (nome) => `--
Seu e-mail não foi mostrado para @${nome}.
Não responda a esta mensagem: a resposta não chega a @${nome}.
Pauper Londrina, protótipo em teste. Site de fãs, sem ligação com a Wizards of the Coast.
`;

export function avisoDeRecado({ de, para, quer, oferece, recado }) {
  return {
    assunto: quer.length ? `@${de} quer cartas que você tem` : `@${de} tem cartas que você procura`,
    texto: `Oi, @${para}!\n\n`
      + lista(`@${de} quer de você:`, quer)
      + lista(`@${de} oferece para você:`, oferece)
      + citar(de, recado)
      + `Responda pelo site:\n${SITE}\n\n`
      + rodape(de),
  };
}

export function avisoDeResposta({ de, para, quer, oferece, resposta, recado_resposta }) {
  const combinado = resposta === "combinado";
  const negativa = quer.length ? "Não tenho mais" : "Não preciso mais";
  return {
    assunto: combinado ? `@${para} respondeu: Combinado` : `@${para} respondeu: ${negativa}`,
    texto: `Oi, @${de}!\n\n@${para} respondeu "${combinado ? "Combinado" : negativa}" ao seu recado.\n\n`
      + lista("Você queria:", quer)
      + lista("Você ofereceu:", oferece)
      + citar(para, recado_resposta)
      + `Veja no site:\n${SITE}\n\n`
      + rodape(para),
  };
}
