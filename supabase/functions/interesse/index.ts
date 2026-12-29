// Função do Supabase chamada pelos botões "Tenho interesse" e de resposta.
import { createClient } from "npm:@supabase/supabase-js@2.121.0";
import nodemailer from "npm:nodemailer@11.4.1";
import { atender } from "./atender.js";

const endereco = Deno.env.get("SUPABASE_URL")!;
const chave = (novas: string, antiga: string) => JSON.parse(Deno.env.get(novas) ?? "{}").default ?? Deno.env.get(antiga)!;
const chavePublica = chave("SUPABASE_PUBLISHABLE_KEYS", "SUPABASE_ANON_KEY");
const chaveSecreta = chave("SUPABASE_SECRET_KEYS", "SUPABASE_SERVICE_ROLE_KEY");
const semSessao = { auth: { persistSession: false, autoRefreshToken: false } };

async function enviarEmail(para: string, { assunto, texto }: { assunto: string; texto: string }) {
  const remetente = Deno.env.get("GMAIL_ENDERECO")?.trim();
  const senha = Deno.env.get("GMAIL_SENHA_DE_APP")?.replace(/\s/g, "");
  if (!remetente || !senha) throw Object.assign(new Error(), { code: "GMAIL_NAO_CONFIGURADO" });
  const gmail = nodemailer.createTransport({
    host: "smtp.gmail.com", port: 465, secure: true, auth: { user: remetente, pass: senha },
    connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 15000,
  });
  await gmail.sendMail({ from: { name: "Pauper Londrina", address: remetente }, to: para, subject: assunto, text: texto });
}

Deno.serve(async (req) => {
  const cabecalhos = {
    "Access-Control-Allow-Origin": "https://tommythec4t001.github.io",
    "Access-Control-Allow-Headers": req.headers.get("Access-Control-Request-Headers") ?? "authorization, apikey, content-type, x-client-info",
    "Access-Control-Allow-Methods": "POST",
  };
  if (req.method === "OPTIONS") return new Response(null, { headers: cabecalhos });
  const pedido = await req.json().catch(() => null);
  const pessoa = createClient(endereco, chavePublica, {
    ...semSessao, global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
  });
  const servidor = createClient(endereco, chaveSecreta, semSessao);
  const resultado = await atender(pedido, {
    comoPessoa: (nome: string, dados: object) => pessoa.rpc(nome, dados),
    comoServidor: (nome: string, dados: object) => servidor.rpc(nome, dados),
    enviarEmail,
  });
  return Response.json(resultado, { headers: cabecalhos });
});
