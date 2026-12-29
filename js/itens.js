// Lê e grava as listas "tenho" e "procuro" no banco.
import { cliente } from "./sessao.js";

const POR_VEZ = 500; // o banco devolve no máximo 1000 linhas por pedido
const CHAVE = "pessoa,lista,carta";
const conferir = ({ data, error }) => { if (error) throw error; return data; };

// Devolve { tenho: Map(carta → quantidade), procuro: Map(...) }.
export async function carregarListas() {
  const listas = { tenho: new Map(), procuro: new Map() };
  for (let inicio = 0; ; inicio += POR_VEZ) {
    const linhas = conferir(await cliente().from("itens").select("lista,carta,quantidade")
      .order("lista").order("carta").range(inicio, inicio + POR_VEZ - 1));
    for (const { lista, carta, quantidade } of linhas) listas[lista].set(carta, quantidade);
    if (linhas.length < POR_VEZ) return listas;
  }
}

// Grava várias cartas. Se a carta já está na lista, a quantidade nova substitui a antiga.
export async function salvarItens(lista, itens) {
  for (let i = 0; i < itens.length; i += POR_VEZ) {
    const parte = itens.slice(i, i + POR_VEZ).map(({ carta, quantidade }) => ({ lista, carta, quantidade }));
    conferir(await cliente().from("itens").upsert(parte, { onConflict: CHAVE }));
  }
}

export async function tirarItem(lista, carta) {
  conferir(await cliente().from("itens").delete().eq("lista", lista).eq("carta", carta));
}
