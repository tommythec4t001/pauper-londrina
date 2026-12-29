# Plano da versão 1 (aprovado em 28/12/2026)

**Objetivo:** descobrir se jogadores de Pauper de Londrina usam um site que cruza "Tenho sobrando" com "Procuro".

## Regras que valem sempre
- Ninguém vê telefone nem e-mail de ninguém. Só o nome de usuário é público.
- Sem raspagem, importação ou compra no MyPcards ou na Liga Magic.
- Funciona bem no celular. Fundo cinza claro, nunca branco.
- Mínimo de dados pessoais (LGPD). Só ferramentas gratuitas; avisar antes de qualquer custo.

## Decisões
| Assunto | Escolha | Por quê |
|---|---|---|
| Site | HTML, CSS e JavaScript simples, separado do MTG Collection | Fácil de entender e de mudar |
| Hospedagem | GitHub Pages | A Netlify grátis gasta créditos a cada publicação e poderia pausar o MTG Collection |
| Banco e login | Projeto Supabase já usado pelo MTG Collection | O plano grátis permite 2 projetos ativos, e os 2 já existem |
| E-mails | Gmail criado só para a plataforma, enviado por uma função do Supabase (porta 465) | Grátis e sem precisar de domínio |
| Coleção | Opcional: colar o texto de "O que me falta" na lista "Procuro" | Não obriga ninguém a montar coleção |

## Banco de dados
`perfis` (nome de usuário), `cartas` (válidas por formato), `itens` (quem, carta, tenho/procuro, quantidade), `interesses` (quem avisou quem, carta, recado, resposta). O e-mail fica só na área de login.

## "Tenho interesse"
Um recado curto, com uma ou mais cartas marcadas, e uma única resposta ("Combinado" ou "Não tenho mais", com recado), ambos avisados por e-mail. Não é um chat. Só passa contato quem quiser escrevê-lo.

## Etapas
1. [x] Busca de cartas Pauper
2. [x] Login com Google e nome de usuário
3. [x] Listas "Tenho sobrando" e "Procuro", com opção de colar
4. [x] Combinações, testadas com duas contas
5. [ ] "Tenho interesse" e avisos por e-mail (publicados; falta ligar o Gmail e testar), depois login por e-mail
6. [ ] Privacidade, desligar avisos por e-mail, apagar conta e teste com 5 a 10 jogadores

## Fora da versão 1
Lojas e cobrança, ponto de retirada, notas de vendedor e modo rigoroso, bot de WhatsApp, compra automática, chat.
