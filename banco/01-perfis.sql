-- Nome público de cada pessoa. O e-mail NÃO fica aqui: ele só existe na área de login (auth.users).
create table public.perfis (
  id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  nome_usuario text not null unique check (nome_usuario ~ '^[a-z0-9_]{3,20}$'),
  criado_em timestamptz not null default now()
);

-- Neste projeto, tabela nova nasce liberada para todos. Primeiro fechamos, depois abrimos só o necessário.
revoke all on public.perfis from anon, authenticated;
grant select, insert (nome_usuario), update (nome_usuario) on public.perfis to authenticated;

alter table public.perfis enable row level security;
create policy "quem entrou ve os nomes" on public.perfis
  for select to authenticated using (true);
create policy "cada um cria o proprio perfil" on public.perfis
  for insert to authenticated with check ((select auth.uid()) = id);
create policy "cada um troca o proprio nome" on public.perfis
  for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);
