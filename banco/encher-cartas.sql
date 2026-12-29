-- Copia as cartas do site publicado para o banco. Rode depois de "npm run cartas" e de publicar o site.
-- A extensão "http" deixa o banco abrir um endereço da internet; ela é ligada e desligada aqui mesmo.
begin;
create extension http with schema extensions;
select extensions.http_set_curlopt('CURLOPT_TIMEOUT', '30');
insert into public.cartas (nome)
select linha->>0
from extensions.http_get('https://tommythec4t001.github.io/pauper-londrina/dados/cartas.json') r,
     jsonb_array_elements((r.content::jsonb)->'cartas') linha
where r.status = 200
on conflict (nome) do nothing;
drop extension http;
commit;
