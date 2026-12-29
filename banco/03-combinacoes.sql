-- Cruza as minhas listas com as dos outros e devolve só as cartas em comum.
-- "security definer" deixa a função ler as listas de todos, coisa que ninguém pode fazer direto.
-- Por isso ela usa sempre auth.uid() (quem está logado) e nunca aceita dizer "sou fulano".
create function public.combinacoes()
returns table (tipo text, nome_usuario text, carta text, deles smallint, minha smallint)
language sql stable security definer set search_path = ''
as $$
  select case meu.lista when 'procuro' then 'tem' else 'procura' end,
         p.nome_usuario, meu.carta, outro.quantidade, meu.quantidade
  from public.itens meu
  join public.itens outro
    on outro.carta = meu.carta and outro.lista <> meu.lista and outro.pessoa <> meu.pessoa
  join public.perfis p on p.id = outro.pessoa
  where meu.pessoa = (select auth.uid())
$$;
revoke execute on function public.combinacoes() from public, anon;
grant execute on function public.combinacoes() to authenticated;
