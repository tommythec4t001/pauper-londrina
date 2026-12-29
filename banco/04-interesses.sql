-- Um recado de "Tenho interesse" e a única resposta dele.
create table public.interesses (
  id uuid primary key default gen_random_uuid(),
  de uuid not null references public.perfis (id) on delete cascade,
  para uuid not null references public.perfis (id) on delete cascade,
  quer text[] not null,     -- o que quem escreveu quer, como "2 Lightning Bolt"
  oferece text[] not null,  -- o que quem escreveu tem e a outra pessoa procura
  recado text not null default '' check (char_length(recado) <= 300),
  resposta text check (resposta in ('combinado', 'nao_tenho')),
  recado_resposta text not null default '' check (char_length(recado_resposta) <= 300),
  criado_em timestamptz not null default now(),
  respondido_em timestamptz,
  check (de <> para),
  check (cardinality(quer) + cardinality(oferece) between 1 and 50)
);
-- Só um recado sem resposta por vez para a mesma pessoa.
create unique index um_recado_aberto on public.interesses (de, para) where resposta is null;
create index interesses_enviados on public.interesses (de, criado_em);
create index interesses_recebidos on public.interesses (para, criado_em);

-- Ninguém mexe direto na tabela: tudo passa pelas funções abaixo, que usam auth.uid().
revoke all on public.interesses from anon, authenticated;
alter table public.interesses enable row level security;

-- As cartas de "minha_lista" que combinam com a lista oposta da outra pessoa, com a quantidade possível.
create function public.cartas_que_combinam(eu uuid, outra uuid, minha_lista text, escolhidas text[])
returns text[] language sql stable set search_path = ''
as $$
  select coalesce(array_agg(least(meu.quantidade, outro.quantidade) || ' ' || meu.carta order by meu.carta), '{}')
  from public.itens meu
  join public.itens outro on outro.carta = meu.carta and outro.lista <> meu.lista and outro.pessoa = outra
  where meu.pessoa = eu and meu.lista = minha_lista and meu.carta = any (escolhidas)
$$;

create function public.enviar_interesse(para_nome text, quer text[], oferece text[], recado text)
returns uuid language plpgsql security definer set search_path = ''
as $$
declare
  eu uuid := auth.uid();
  outra uuid;
  cartas_quer text[];
  cartas_oferece text[];
  novo uuid;
begin
  if not exists (select 1 from public.perfis p where p.id = eu) then
    raise exception 'Entre e escolha um nome de usuário primeiro.';
  end if;
  select p.id into outra from public.perfis p where p.nome_usuario = para_nome;
  if outra is null or outra = eu then raise exception 'Não achei essa pessoa. Recarregue a página.'; end if;
  if char_length(coalesce(recado, '')) > 300 then raise exception 'O recado pode ter até 300 letras.'; end if;

  cartas_quer := public.cartas_que_combinam(eu, outra, 'procuro', quer);
  cartas_oferece := public.cartas_que_combinam(eu, outra, 'tenho', oferece);
  if cardinality(cartas_quer) <> cardinality(quer) or cardinality(cartas_oferece) <> cardinality(oferece) then
    raise exception 'As listas mudaram. Recarregue a página e escolha de novo.';
  end if;
  if cardinality(cartas_quer) + cardinality(cartas_oferece) not between 1 and 50 then
    raise exception 'Escolha de 1 a 50 cartas.';
  end if;
  if (select count(*) from public.interesses i where i.de = eu and i.criado_em > now() - interval '1 day') >= 20 then
    raise exception 'Você já enviou 20 recados nas últimas 24 horas. Tente de novo amanhã.';
  end if;

  insert into public.interesses (de, para, quer, oferece, recado)
  values (eu, outra, cartas_quer, cartas_oferece, btrim(coalesce(recado, '')))
  returning id into novo;
  return novo;
exception when unique_violation then
  raise exception 'Você já enviou um recado para essa pessoa. Espere a resposta.';
end $$;

create function public.responder_interesse(qual uuid, nova_resposta text, novo_recado text)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  if nova_resposta is null or nova_resposta not in ('combinado', 'nao_tenho') then raise exception 'Escolha uma resposta.'; end if;
  if char_length(coalesce(novo_recado, '')) > 300 then raise exception 'O recado pode ter até 300 letras.'; end if;
  update public.interesses i
  set resposta = nova_resposta, recado_resposta = btrim(coalesce(novo_recado, '')), respondido_em = now()
  where i.id = qual and i.para = auth.uid() and i.resposta is null;
  if not found then raise exception 'Esse recado já foi respondido. Recarregue a página.'; end if;
end $$;

create function public.meus_interesses()
returns table (id uuid, enviado boolean, outra text, quer text[], oferece text[], recado text,
               resposta text, recado_resposta text, criado_em timestamptz)
language sql stable security definer set search_path = ''
as $$
  select i.id, i.de = auth.uid(), p.nome_usuario, i.quer, i.oferece, i.recado, i.resposta, i.recado_resposta, i.criado_em
  from public.interesses i
  join public.perfis p on p.id = case when i.de = auth.uid() then i.para else i.de end
  where auth.uid() in (i.de, i.para)
  order by i.criado_em desc
  limit 200
$$;

-- Só a função que envia e-mail usa esta: é a única que devolve um endereço.
create function public.dados_do_aviso(qual uuid, eh_resposta boolean)
returns table (email text, de text, para text, quer text[], oferece text[], recado text, resposta text, recado_resposta text)
language sql stable security definer set search_path = ''
as $$
  select u.email::text, a.nome_usuario, b.nome_usuario, i.quer, i.oferece, i.recado, i.resposta, i.recado_resposta
  from public.interesses i
  join public.perfis a on a.id = i.de
  join public.perfis b on b.id = i.para
  join auth.users u on u.id = case when eh_resposta then i.de else i.para end
  where i.id = qual
$$;

revoke execute on function public.cartas_que_combinam(uuid, uuid, text, text[]) from public, anon, authenticated;
revoke execute on function public.enviar_interesse(text, text[], text[], text) from public, anon;
revoke execute on function public.responder_interesse(uuid, text, text) from public, anon;
revoke execute on function public.meus_interesses() from public, anon;
revoke execute on function public.dados_do_aviso(uuid, boolean) from public, anon, authenticated;
grant execute on function public.enviar_interesse(text, text[], text[], text) to authenticated;
grant execute on function public.responder_interesse(uuid, text, text) to authenticated;
grant execute on function public.meus_interesses() to authenticated;
grant execute on function public.dados_do_aviso(uuid, boolean) to service_role;
