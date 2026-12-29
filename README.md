# Pauper Londrina

Protótipo de troca e venda de cartas de Pauper entre jogadores de Londrina. O plano está em [docs/plano.md](docs/plano.md).

## Onde fica cada coisa
- `index.html`: o que aparece na página
- `css/estilo.css`: cores, tamanhos e posições
- `js/busca.js`: a regra da busca, sem nada de tela
- `js/app.js`: liga a busca à página
- `conta.html` e `js/conta.js`: tela de entrar e escolher o nome
- `listas.html` e `js/listas.js`: tela das duas listas
- `js/colar.js`: entende uma lista colada, como `4 Lightning Bolt`
- `combinacoes.html` e `js/combinacoes.js`: tela de quem combina com você
- `js/combinar.js`: junta as combinações por pessoa e decide a ordem
- `recados.html` e `js/recados.js`: recados recebidos e enviados
- `js/interesses.js`: envia e lê os recados
- `js/porta.js`: pede para entrar ou escolher o nome antes de mostrar a página
- `supabase/functions/interesse/`: função que salva o recado e manda o e-mail. As senhas ficam no painel do Supabase, nunca aqui
- `js/itens.js`: lê e grava as listas no banco e pede as combinações
- `js/tela.js`: peças que mais de uma página usa
- `js/perfil.js`: regras do nome de usuário
- `js/sessao.js`: conversa com o Supabase (login e banco)
- `js/topo.js`: mostra no topo quem entrou
- `js/externos/`: biblioteca oficial do Supabase, versão 2.121.0
- `banco/`: os comandos já aplicados no banco, em ordem
- `dados/cartas.json`: cartas válidas no Pauper, vindas do Scryfall
- `testes/`: conferem se a busca continua certa

## Comandos
- `npm run site`: abre o site em http://localhost:8080 (precisa de Python 3)
- `npm run teste`: roda os testes (precisa de Node 22)
- `npm run cartas`: baixa a lista de cartas de novo, quando sair coleção ou mudar a lista de banidas. Depois de publicar, rode também `banco/encher-cartas.sql` no Supabase, senão o banco recusa as cartas novas

A fonte Barlow Semi Condensed é livre; a licença está em `fontes/LICENCA.txt`.
