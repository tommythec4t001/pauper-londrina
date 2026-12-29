-- Cartas que existem na plataforma e em quais formatos valem. Hoje só Pauper; outros formatos entram na mesma tabela.
create table public.cartas (
  nome text primary key,
  formatos text[] not null default '{pauper}'
);
-- O site não lê esta tabela (ele usa dados/cartas.json). Ela serve para o banco recusar carta que não existe.
revoke all on public.cartas from anon, authenticated;
alter table public.cartas enable row level security;

-- As duas listas de cada pessoa: "tenho" (sobrando) e "procuro".
create table public.itens (
  pessoa uuid not null default auth.uid() references public.perfis (id) on delete cascade,
  lista text not null check (lista in ('tenho', 'procuro')),
  carta text not null references public.cartas (nome) on update cascade,
  quantidade smallint not null check (quantidade between 1 and 99),
  criado_em timestamptz not null default now(),
  primary key (pessoa, lista, carta)
);
-- Vai servir para as combinações: achar rápido quem tem ou procura uma carta.
create index itens_por_carta on public.itens (carta, lista);

revoke all on public.itens from anon, authenticated;
grant select, delete, insert (lista, carta, quantidade), update (lista, carta, quantidade) on public.itens to authenticated;

alter table public.itens enable row level security;
create policy "cada um ve as proprias listas" on public.itens
  for select to authenticated using ((select auth.uid()) = pessoa);
create policy "cada um adiciona nas proprias listas" on public.itens
  for insert to authenticated with check ((select auth.uid()) = pessoa);
create policy "cada um muda as proprias listas" on public.itens
  for update to authenticated using ((select auth.uid()) = pessoa) with check ((select auth.uid()) = pessoa);
create policy "cada um apaga das proprias listas" on public.itens
  for delete to authenticated using ((select auth.uid()) = pessoa);
