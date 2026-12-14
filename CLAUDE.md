# Mesa Camellia: ficha automática de Jujutsu Kaisen

Site de ficha automática do **Camellia RPG, 2ª edição (v2.1)**, de Gabriel Martins Ferreira Marques (sistema brasileiro não oficial de Jujutsu Kaisen). A mesa é a do Lucas Vailati. O personagem do Marcos é o Gal Enoque.
Ficha que salva sozinha, mapa da mesa com as fotos dos personagens e celular dos personagens, tudo ao vivo pro mestre. HTML, CSS e JS puros, sem build, GitHub Pages a partir da `main`, pasta raiz.
Repositório: `MARCOS-MILI/MESA-CAMILIA` (o Marcos criou em 09/12/2026; o app do Claude não pode criar repositório). Site: `https://marcos-mili.github.io/MESA-CAMILIA/`, depois de deixar público e ligar o Pages.

## O que o Marcos pediu

1. "Ficha automática do sistema, com login do Google, que salve e o mestre possa ver em tempo real", usando as outras fichas dele como exemplo.
2. Depois (vale mais): "Não quero uma ficha igual àquela [de papel], quero com o estilo de Jujutsu Kaisen. Quero tudo otimizado."
3. 09/12/2026: juntar um tabletop (mapa da mesa) com moldes de cidades japonesas tipo Shibuya, foto do personagem como peça que dá pra arrastar, e três jeitos de entrar: sem login, Google, e usuário e senha (pra quem tem controle dos pais).
4. 09/12/2026, print do Lucas (mestre): simular a mesa mexendo as peças com foto; "sistema de comunicação como se fosse o celular", que ele possa desativar, com interferência; "mesmo se for só por texto tá de boas, e o áudio bem fudido também". Inventário não precisa (já existe a aba Bolsa).
5. 09/12/2026: a parte do mestre (aba Mesa e tudo que o mestre mexe) só pra e-mails escolhidos por ele, que podem ser vários. Isso é a lista de e-mails no `mestre()` das regras, só no console. O resto é jogador e vê só a própria ficha. Ele vai mandar as fichas dos jogadores pra virar arquivo de "Importar" (`{camellia: 1, tipo: 'pj', d}`). Esses arquivos têm coisa pessoal do personagem: não entram no repositório, vão direto pra ele.
6. 10/12/2026: um mestre tem o Chrome bloqueado e precisa entrar com usuário e senha (feito: "Quem é mestre" na tela Mesa). E poder editar a ficha depois de criada (feito: botão "Editar ficha" no topo; os campos já ficavam na aba Ficha, mas ele não achou).
7. 13/12/2026: jogadores verem a iniciativa e as rolagens (aviso quando alguém rola), escolher quem atacar vendo a DT, e os outros verem os testes com os efeitos (feito: `js/combate.js`).
8. 13/12/2026: um texto e uma parte no site explicando como usar, pro mestre e pro jogador (feito: tela "Como usar", `js/guia.js`, com convite pronto pro grupo).
9. 13/12/2026: só pode atacar quem está no mapa; no mapa, os dados aparecem grandes no meio da tela ("tal pessoa atacou tal pessoa e deu tal resultado") com efeito pelo tipo da habilidade; e tocar na peça do NPC abre as opções do que fazer nele (feito: `js/combate.js` e painel da peça em `js/tabuleiro.js`).
10. 13/12/2026: iniciativa no canto do próprio mapa; vários mapas guardados que o mestre prepara antes (cada um com fundo, peças, objetos e névoa, sem reiniciar ao trocar); mapa grande da Escola Jujutsu de Tóquio; névoa pintada pelo mestre (jogador vê preto); objetos do mestre por cima do mapa (corpo, sangue, itens). Feito: `js/tabuleiro.js`, `js/objetos.js`, `js/moldes.js` e `APP.iniMapaHtml` no `combate.js`.
11. 13/12/2026: uma peça não pode ficar em cima da outra (o jogador não conseguia pegar a de baixo); se ficarem juntas, mostrar as duas; e o mapa mais leve e rápido de atualizar. Feito: soltar cai no quadrado livre mais perto, peças juntas aparecem lado a lado, o toque pega a peça da pessoa, o molde vira bitmap, a vista anda no `requestAnimationFrame` e os outros veem a peça andando durante o arrasto.
12. 13/12/2026: jogador que entra pelo computador: o site tem que se adaptar ao celular e ao computador. Feito (só CSS, mais atalhos no mapa): de 1100 px pra cima as abas da ficha e o Como usar ficam em duas colunas, Fichas e Mesa ganham as rolagens paradas do lado direito (`.rol-c`), a folha de baixo vira janela flutuante (900 px pra cima), o painel da peça e o da névoa ficam à direita do mapa (1000 px pra cima), efeito ao passar o mouse e contorno de foco no teclado. No mapa: + e − zoom, 0 centraliza, setas andam, Esc fecha.
13. 14/12/2026, simulando combate com o Gal: a Prisão não deixava o alvo Imobilizado, nem tirava PV, nem punha o veneno. Pediu: um toque no ataque rola o acerto contra a DT e, se acertar, o dano, e já tira do alvo; condição e efeitos aplicados com os turnos; mostrar o que o Imobilizado impede (não anda, não age); ações físicas (empurrar, agarrar, derrubar) e técnica que empurra; guia melhor de como fazer a ficha; mostrar e atualizar o que cada ficha antiga precisa. Feito: `js/ataque.js` (ataque completo, reação, aplicar no alvo, turnos, Conferir/Atualizar), abas Atacar/Técnica/Físico no mapa, bloco "No alvo, quando acerta" na técnica, peça presa no mapa e guia novo. Daqui não dá pra ler as fichas do Firebase dele: o mestre atualiza todas pelo cartão "Conferir fichas" da Mesa. As suposições de regra estão nos itens 17 a 24 de `docs/REGRAS-DO-SISTEMA.md`.
14. 14/12/2026, com a ficha do Sukehiro de exemplo (arquivo pessoal, fora do repositório): complementar técnicas de dano contínuo e técnicas que anulam ações. Feito: condição Anulado (não usa técnica nem Jujutsu; vem de texto tipo "incapacitação de utilizar técnica"), técnica que protege (armadura, orbe: ao Usar fica ligada em `d.protecao` e anula sozinha técnica de Jujutsu que acertar; soco e arma passam) e técnica que só conjura (só gasta e avisa). Campo "O que faz" na técnica. Itens 25 e 26 de `docs/REGRAS-DO-SISTEMA.md`.
15. 14/12/2026: "demora muito pra aparecer que o alvo está imobilizado", "no guerreiro a técnica não funciona", "tem que aparecer na hora que eu rolo pros outros". Feito: o golpe entra na hora (a reação de 25 s virou "se der, desfaz"); quem ataca e pode gravar no alvo (mestre) já aplica (`ap` na rolagem); gravação sem os 400 ms e a peça presa sincroniza na hora (`APP.pecasJa`); reserva do mestre em 8 s; peça sem ficha (peça avulsa) recebe a condição na própria peça (`cond`, `preso`, `levou` no token) e avisa que não tem PV.

## Como falar com ele

- Português do Brasil, informal e direto. Ele dita por voz no celular: interprete, não leia ao pé da letra.
- Resposta curta. Prefere que você execute em vez de perguntar muito. Perguntar só o que não dá pra desfazer.
- Nada de emoji. Texto com cara de gente: sem travessão e sem frase de robô.

## Estado (09/12/2026)

O site abre e funciona no modo local (ficha, mapa e celular). O modo Firebase foi testado com um Firebase falso que aplica as mesmas regras do `firestore.rules` (Google, usuário e senha, peças, celular). O projeto Firebase de verdade é o `mesa-camellia` (config em `firebase-config.js` desde 09/12/2026). A lista de e-mails de mestre está só nas regras do console. Desta sessão na nuvem não dá pra testar o Firebase de verdade (o `gstatic.com` é bloqueado).

A passagem da conversa anterior chegou cortada no meio do `dados.js`. Tudo a partir dali foi reescrito seguindo a descrição dela e o resumo de regras. Onde a regra não fechava, a suposição está anotada no fim de `docs/REGRAS-DO-SISTEMA.md` (itens 9 a 16).

| Arquivo | O que é |
|---|---|
| `index.html` | Página única. Ordem dos scripts: `firebase-config.js`, `js/dados.js`, `regras.js`, `banco.js`, `app.js`, `ficha.js`, `extras.js`, `mestre.js`, `combate.js`, `ataque.js`, `ajuda.js`, `guia.js`, `moldes.js`, `objetos.js`, `tabuleiro.js`, `celular.js`, `APP.iniciar()`. |
| `js/dados.js` | Tabelas do livro (espécies, graus, peculiaridades, maestrias, condições, shikigami, mecha). |
| `js/regras.js` | Contas puras (`REGRAS.calc`, `tecnica`, `shikigami`, `mecha`, `mudar`, `rolar`, `teste`, `importar`, e do ataque `detectar`, `tecAlvo`, `travas`, `conferir`). Roda no node. |
| `js/banco.js` | `BANCO.Local` (localStorage) e `BANCO.Fire` (Google ou usuário e senha + Firestore), mesma interface. O SDK só é baixado com o Firebase configurado. |
| `js/app.js` | Estado, rotas (`#/`, `#/f/ID/aba`, `#/mesa`, `#/mapa`, `#/cel`, `#/cel/CONVERSA`, `#/guia/QUEM`), remendo do DOM, eventos, rolagens, entrada com três opções, folha de baixo. |
| `js/ficha.js` | Tela inicial e abas Combate, Ficha, Técnicas, Maestria, Bolsa. Peças de interface em `APP.ui`. |
| `js/extras.js` | Aba Extras (shikigamis e mechas) e o bloco "Invocações" no Combate. |
| `js/mestre.js` | Tela Mesa: iniciativa, fichas ao vivo, rolagens, NPCs, anotações. |
| `js/combate.js` | Combate ao vivo pra todos: botão "vez de quem" no canto (`#vez`, folha `mesa-viva` com a ordem e as rolagens), cartão Alvo na aba Combate (só quem tem peça no mapa; DT = Velocidade do alvo, 0 se Imobilizado, ou "Outra DT"), teste vira ataque com alvo, reação Desviar/Bloquear de quem foi acertado, aviso no topo quando outra pessoa rola (`#pop`). No mapa: `APP.agirHtml` (abas Atacar, Técnica e Físico no painel da peça, com "Acerto com" e "Só o teste de acerto"; `A.agir` marca o alvo e chama o `APP.atacar`), palco (`#palco`, a rolagem grande no meio, no lugar da folha e do aviso do topo) e o efeito no mundo (`APP.estado.fxMapa`, desenhado pelo `tabuleiro.js`). Tema do efeito em `APP.fxDe`: `fx` da rolagem, ou pistas no nome e depois no texto da habilidade. |
| `js/ataque.js` | Ataque completo (`APP.atacar`): golpe, técnica ou ação física rola o acerto contra a DT e, se acertar, o dano; a rolagem leva `dano`, `cond`, `cont` e `emp`. `APP.resolver`: aplica na hora (`aplicar`: PV, condição com turnos, dano por turno, empurrão pelo `APP.empurrar` do `tabuleiro.js`), pelo aparelho de quem atacou se ele pode gravar no alvo (`ap`), senão pelo aparelho que manda no alvo (o dono; no modo local, todos). Esse aparelho ainda mostra a reação por 25 s: se o Desviar ou o Bloquear der, `desfazer` tira o que entrou (a marca `levou` guarda o PV tirado de fato, a condição nova, o dano por turno e o lugar antes do empurrão). Mestre de reserva depois de uns 8 s. Peça sem ficha: `aplicarPeca` (condição no token). `APP.tique` (chamado no Próximo turno) conta os turnos e rola o dano por turno. `APP.condHtml` (condições com turnos, o que travam, Se soltar), `APP.atualizarHtml` (cartão "Ficha pra atualizar") e `APP.conferirHtml` (cartão "Conferir fichas" do mestre). |
| `js/ajuda.js` | Explicações curtas: botão `?` (`APP.ui.q`) em condições, golpe, técnicas, limitações, e cada nível de maestria é tocável. Texto em `APP.AJUDA`; `geral: true` é resumo sem número do livro. O mestre completa ou troca (fica em `mesa/ajuda`). |
| `js/guia.js` | Tela "Como usar" (`#/guia/jogador`, `#/guia/mestre`), abre até antes de entrar. Passos em listas no próprio arquivo (`**negrito**`). Convite pro grupo com o endereço do site, botão Copiar e Mandar no WhatsApp. Links na entrada, nas Fichas e na Mesa. Se mudar um botão do site, atualize o guia. |
| `js/moldes.js` | Nove mapas prontos em SVG desenhado por código (Shibuya, primeiro da lista e padrão; Escola Jujutsu de Tóquio, 40x30; Shinjuku, metrô, Kyoto, santuário, escola, hospital, em branco). Quadrado de 64 px. `MOLDES.url(id)` faz a imagem uma vez só; o `tabuleiro.js` transforma em JPEG (`fundoMolde`) porque o desfoque do SVG pesa no celular. |
| `js/objetos.js` | Objetos do mestre em SVG 64x64 (corpo, sangue, poça, pegadas, escombros, cratera, caixa, barril, mesa, cadeira, porta, carro, árvore, fogo, barreira, talismã, arma, bolsa, papel, chave, celular, vela, marca). `OBJETOS.lista`, `por`, `url`. |
| `js/tabuleiro.js` | Tela Mapa: arrastar peça (encaixa no quadrado livre mais perto, régua em metros, os outros veem andando), mover e dar zoom no mapa (dedo, pinça, roda; tudo no `requestAnimationFrame`), peças juntas lado a lado (`JUNTO`), painel da peça (com o agir do `combate.js`), rastro e explosão das rolagens (`.tab-fx`). Mapas salvos: `APP.prep` é o mapa que o mestre prepara (as peças vêm de `guardadas`, e `B` manda cada escrita pro lugar certo); folhas "Colocar no mapa" (com Objetos do mestre), "Mapas" e "Novo mapa". Névoa pintada pelo mestre (`APP.nevoaModo`, `nevoaSvg`). Iniciativa no canto (`APP.iniMapaHtml` do `combate.js`). A peça acompanha nome, foto e DT da ficha. |
| `js/celular.js` | Tela Celular: grupo da mesa, conversa direta, áudio gravado já com chiado, controle da linha do mestre (cortar, interferência, áudio, cortar um jogador), contatos NPC e grampo. |
| `css/estilo.css` | Visual todo. |
| `firestore.rules` | Regras pra colar no console (e-mail do mestre de exemplo). |
| `manifest.webmanifest`, `icone*.{svg,png}` | Instalar na tela inicial. |
| `versao.json`, `ferramentas/versao.js` | Versão do site. **Antes de todo commit que muda o site, rode `node ferramentas/versao.js`**: ele carimba data e hora no `versao.json`, na meta `versao` e no `?v=` de cada script e do CSS. O app lê o `versao.json` sem cache ao abrir, a cada 3 minutos e ao voltar pra aba: se for outra, recarrega sozinho uma vez (`?v=` na URL fura o cache) ou mostra o aviso "Atualizar" (`#nova`). O `app.test.js` confere que está tudo com a mesma versão. |

## Como o código se liga

- Telas são funções que devolvem HTML: `APP.telas.entrada`, `inicio`, `ficha`, `mesa`. Abas em `APP.abas.*`.
- Clique: `data-a="acao"` chama `APP.acoes[acao](v, n, el)`, com `data-v` e `data-n`. Formulário com `data-a-submit`.
- Campo ligado à ficha: `data-k="caminho.dentro.de.d"` grava sozinho (`data-t="num"` ou `"bool"`). `data-raiz` grava fora do `d` (ex.: `visivel`).
- A ficha certa vem do `data-f` mais próximo, ou da rota.
- `APP.mexer(id, {'d.x.y': v})` muda na hora e manda pro banco 400 ms depois (uma escrita juntando tudo). `null` apaga a chave.
- A tela é remendada no lugar (`APP.remendar`): não perde foco nem texto digitado, não mexe no `open` dos `<details>`. Use `data-key` em itens de lista.
- Todo texto do usuário passa por `APP.h()`. Imagem só se for `data:image/...;base64`.
- O app desenha no `requestAnimationFrame`: nos testes, espere um quadro depois de clicar (`quadro()` nos testes).

## Modelo de dados

- `fichas/{id}`: `{dono, donoNome, tipo: 'pj'|'npc', visivel, d, atualizadoEm, levou}`. `levou.{marca}` = `{em, v, dp, pm, c, e, px, py}` (v = dano do golpe, -1 se desviou, -2 se uma proteção anulou; o resto é pra desfazer): impede aplicar o mesmo golpe duas vezes; guarda os 12 últimos. A marca é `APP.marca(rolagem)` (uid + `em`). `d` segue `REGRAS.nova()`. Jogador lê as próprias e as `visivel` (duas consultas, por causa das regras); o mestre lê todas.
- `rolagens/{id}`: `{uid, quem, ficha, titulo, texto, total, em, critico}` e, opcionais, no ataque que acertou: `dano` (número), `danoTxt` (os dados, até 120), `cond` (id da condição), `condT` (turnos), `cont` ("Nome|dado|turnos", até 40), `emp` (quadrados), `tec` (true se veio de técnica de Jujutsu, que a proteção anula) e `ap` (true: quem atacou já aplicou no alvo, os outros aparelhos só mostram a reação). Mais `acao` (`teste`, `ataque`, `reacao`, `dano`, `uso`), `alvo` (nome público, nunca o escondido), `alvoId`, `dt`, `ok` (acertou ou a reação deu) e `efeito` (texto da técnica, só de ficha de jogador; até 300). E `fx` (tema do efeito no mapa, até 12). Ataque e reação dão certo com total >= DT (empate é da reação), 20 natural sempre, 2 natural nunca. Só as 40 últimas aparecem. Rolagem secreta do mestre não é enviada. Se o console ainda tiver as regras velhas, o app manda de novo sem os campos novos.
- `mesa/mapa`: `{molde, w, h, grade, quad, cena, nevoa, mini}` (`quad` = metros por quadrado, padrão 2; `cena` = id do mapa salvo que está na mesa; `nevoa` = texto de '0' e '1', um por quadrado, linha por linha, '1' escondido; `mini` = miniatura da foto de fundo pra lista). `mesa/fundo`: `{img, w, h}`, foto do mestre reduzida (até 1600 px).
- Mapas salvos (só o mestre lê e grava). No Firebase moram na coleção `mestre`, que as regras guardam só pro mestre desde a primeira versão (13/12/2026: o console do Marcos estava com regras velhas e trocar de mapa dava `permission-denied`; assim funciona sem colar regra nova). Cada doc tem o campo `k` e o id com prefixo: `mestre/cena-ID` `{k: 'cena', nome, molde, w, h, grade, quad, nevoa, mini, em}`, `mestre/fundo-ID` `{k: 'fundo', img, w, h}` e `mestre/peca-ID` (peça de um mapa que não está na mesa: o mesmo doc do token mais `cena` e `k: 'peca'`). O app vê `cenas`, `guardadas` e o id sem prefixo; no modo local são `cenas`, `cenaFundos` e `guardadas`. Pôr na mesa (`banco.trocarCena`, um lote só): as peças que não são de jogador vão pra guardadas com o mapa de antes, as guardadas do novo voltam pra `tokens` com o mesmo id, a configuração de antes vai pro mapa salvo e a do novo pra `mesa/mapa`. As peças `pj` ficam.
- `tokens/{id}`: `{dono, ficha, nome, foto, fotoDe, tipo: 'pj'|'npc'|'peca'|'obj', x, y, tam, oculto, em, dt, preso}`. Peça sem ficha atacada ganha `cond.{id}` = `{t, de, por, dt, dtAntes}` e `levou` (Imobilizado põe `preso` e `dt: 0`; conta turno na rodada nova). Objeto do mestre: `tipo: 'obj'`, `obj` (id do `OBJETOS`), `rot` (0, 90, 180, 270); não é alvo e não ocupa lugar. Peça na névoa (pelo quadrado do meio) não aparece pro jogador, a não ser a dele. `dt` (Velocidade, 0 se Imobilizado) e `preso` são copiados da ficha por quem controla a peça, pra quem não lê a ficha ver a DT. Alvo de peça avulsa tem id `tk:ID`. Foto é JPEG quadrado de 160 px. O jogador lê as não escondidas (`where oculto == false`) e mexe só nas dele. O nome da peça é `d.nome` da ficha (nunca o nome real escondido).
- `mesa/celular`: `{desligado, ruido: 0-3, audio, cortados: {uid: true}}`. `linhas/{id}`: contato do celular, `{dono, nome, npc, agenda}`; a do jogador tem id = uid, a do mestre `npc-...`.
- `msgs/{id}`: `{de, deUid, deNome, para: 'todos'|idDaLinha, texto, em, ruido, aud?, dur?}`. A mensagem é embaralhada antes de sair (o banco só guarda o que chegou). Jogador ouve com três consultas (`para == todos`, `para == uid`, `deUid == uid`). `audios/{id}`: `{de, deUid, para, dado}` com o áudio em base64, baixado só quando tocam.
- Usuário e senha: quem digita só um nome ganha o e-mail interno `nome@marcos-mili.github.io` (`BANCO.emailDe`).
- Mestre: e-mail Google verificado na lista das regras do console, ou `mestres/{uid}` (`{nome, por, em}`), que um mestre cria no card "Quem é mestre" da tela Mesa. É assim que conta de usuário e senha vira mestre.
- `pessoas/{uid}`: `{nome, tipo: 'google'|'senha', login, gm, em}`, gravada por cada um ao entrar. `login` é só a parte antes do @ e só pra conta com senha (nada de e-mail no banco). Só o mestre lê a lista. `gm` é o que a pessoa mesma diz, serve só pra mostrar "mestre pelo e-mail".
- Quem vira ou deixa de ser mestre recarrega sozinho: cada um escuta o próprio `mestres/{uid}`. O `sessionStorage` `cam:virou` impede recarregar em laço se as regras do console estiverem velhas.
- `mesa/combate`: `{rodada, turno, ordem: [{id, nome, vel}]}`. `mestre/notas`: `{texto, nomes: {id: nomeReal}}`. Quem consegue ler `mestre/notas` é tratado como mestre.
- NPC com nome escondido: `d.nome = 'Desconhecido'` e o nome real em `mestre/notas.nomes`.
- Técnica pode ter `peaFixo`: custo de PEA combinado com o mestre (campo "PEA combinado com o mestre"). Vazio segue a conta da regra. Ex.: a Sangria do Gal, paga em PV, tem 0.
- Técnica pode ter `pvCusto` ("1d6" ou número: o Usar tira esse PV sozinho e mostra a rolagem) e `trocaPV`/`trocaMax` (troca PV por PEA: o Usar abre a folha `troca`, que nunca deixa menos de 1 PV). Ex.: Prisão do Gal `pvCusto: '1d6'`, Sangria `trocaPV: 3, trocaMax: 20`.
- Técnica, no alvo (vazio = o `REGRAS.detectar` lê da descrição e da linha "Nome: ..." da inata que ela cita): `cond`, `condT` (0 = duração da técnica), `contDado`, `contT`, `contNome` (dano por turno), `empurra` (quadrados), `precisa` (condição que o alvo precisa ter), `atk` (atributo do acerto, padrão Jujutsu), `uso` (`ataque`, `protege` ou `nada`; vazio = automático), `protUsos` (quantos ataques a proteção anula, 0 = sem limite) e `protT` (turnos ligada, 0 = até desligar). `REGRAS.tecAlvo` junta tudo; `REGRAS.conferir` diz o que preencher.
- Condições do ataque: `d.cond.{id}` como antes, mais `d.condT.{id}` = `{t, de, por, dt}` (turnos que faltam, quem, com o quê, DT pra se soltar). Dano por turno em `d.efeitos.{id}` = `{nome, dado, t, de, desde, o}` (rola nas rodadas depois de `desde`). Proteção ligada em `d.protecao.{idDaTécnica}` = `{nome, t, usos, o}`; o golpe anulado fica em `levou` com `v: -2` e `p` (nome da proteção). `DADOS.CONDICOES` diz o que cada uma trava (`trava: {mover, agir, reagir}`), `dt0`, `maisDado` e `soltar`. `REGRAS.travas(d)` junta. `DADOS.FISICAS`: empurrar, agarrar, derrubar.
- Técnica pode ter `fx` ("Efeito no mapa": corrente, espinho, sangue, fogo, gelo, raio, veneno, corte, sombra, cura, impacto, energia). Vazio = automático.
- `mesa/ajuda`: `{chave: texto}` com as explicações que o mestre completou (todo logado lê, só o mestre grava; as regras de `mesa/*` já cobrem).
- Listas editáveis são mapas com id (campo `o` pra ordem), nunca arrays. PV, PEA e PE atuais são guardados como o quanto falta (`d.dano`).
- No modo local, `APP.gm` é `true` (a pessoa é mestre de si mesma).
- Arquivo exportado: `{camellia: 1, tipo, d}`. `REGRAS.importar` aceita também `d` puro e listas, e desmarca Energia Reversa onde não pode.

## Visual

Celular primeiro: abaixo de 760 px é o layout do celular (testado em 360 e 400). No computador, ver o item 12 acima; o fim do `estilo.css` tem o bloco "Computador".

Escuro quase preto, energia em azul e violeta, selos vermelhos com kanji (呪, 術, 領域展開), títulos com pincelada em SVG, Flash Negro em preto com faíscas vermelhas. Só arte própria em CSS e SVG, nada oficial do anime. Fontes: Oswald e Yuji Boku (só os kanji usados, pelo parâmetro `text=` no `index.html`; se usar kanji novo, atualize a lista). Animação só em `transform` e `opacity`, desligada com `prefers-reduced-motion`. Botões de combate com 44 px ou mais.

## Testes

```
node testes/regras.test.js     # contas (31 testes, com a falha crítica no 2 natural, leitura da técnica, travas e conferir)
node testes/app.test.js        # navegador, modo local, 360 e 400 px, com mapa, celular, PV automático, explicações, vez, alvo, DT, reação, como usar, versão nova, peças lado a lado, iniciativa no mapa, mapas salvos, objetos e névoa, ataque completo (dano, Imobilizado, veneno contando turnos, ações físicas, empurrão), Conferir e Atualizar fichas, e uma rodada no computador a 1366 px (398 checagens)
node testes/firebase.test.js   # navegador, Firebase falso com as regras do firestore.rules, senha, peças, celular, áudio, mestre escolhido no site, aviso de rolagem e reação entre aparelhos, névoa, mapa guardado que só o mestre lê (sem regra nova), ataque com dano entre aparelhos (uma vez só), peça presa, peça sem ficha e peça andando ao vivo (130)
```
Em sessão na nuvem o Playwright já vem instalado: não rode `npm install` nem `playwright install`. Os testes sobem um servidor próprio (`testes/servidor.js`) e trocam o `firebase-config.js` (rota por regex, por causa do `?v=`) (o `app.test.js` por uma config vazia, pra ficar no modo local; o `firebase.test.js` por uma falsa). O teste do Firebase usa o microfone falso do Chrome pra gravar áudio. Se mexer em regra, mexa igual no `firestore.rules` e no Firebase falso do teste.

## Segurança

- Não guardar senha, código nem e-mail de mestre no repositório. E-mail real só no Console do Firebase.
- Nunca escrever chave secreta em arquivo nenhum. O `firebaseConfig` é público por natureza.
- Nada de spoiler de história em texto aberto.
- `referencia/` e `pessoal/` não vão pro Git (`.gitignore`). A ficha do Gal fica em `pessoal/Gal Enoque ficha.json` (14/12/2026: já com os campos do ataque, Prisão Imobilizado + Veneno 2d10 por 4 turnos, Espinhos e Esmagamento só em alvo Imobilizado; 12/12/2026: Grau 3, Liberação 4, PV 40, PEA 60, PE 15, velocidade 12, 4 estalos, PT 4 de 4; Prisão tira 1d6 PV, Sangria troca 3 PV por 1 PEA até 20). Ela é refeita com um script node que chama `REGRAS.importar` e `REGRAS.exportar`. O teste de regras ainda usa a versão antiga dela (Grau 4). O livro tem autor: resumir com palavras próprias.

## Pendências

0. 13/12/2026: o site atualizou, mas o celular de quem estava com ele aberto guardava a cópia velha. A partir da versão com `versao.json` ele se atualiza sozinho; antes dela, cada um precisa fechar e abrir o site uma vez.

1. O Marcos colar as regras novas no console (com `pessoas`, `mestres`, os campos novos de `rolagens` de 13/12 incluindo `fx`, e os do ataque de 14/12: `dano`, `danoTxt`, `cond`, `condT`, `cont`, `emp`, `tec`, `ap`; sem eles o ataque ainda sai, mas o dano não entra sozinho nos outros aparelhos; os mapas salvos não precisam de regra nova; os e-mails dele estão só no console) e testar no site de verdade: entrar com o Google (tem que aparecer a aba Mesa), criar conta com usuário e senha em outro aparelho, mandar mensagem e mexer peça.
2. Conferir com o livro os números base de Corpo Amaldiçoado e Maldição (hoje zero, com aviso) e as suposições 9 a 16 de `docs/REGRAS-DO-SISTEMA.md`. O livro está no Drive dele, mas o PDF passa do limite de leitura: peça o texto das páginas 19 a 23 e 126 a 135.
3. Confirmar com o Lucas a lista "Confirmar com o mestre" do mesmo arquivo.

## Referências

- Exemplo principal: `MARCOS-MILI/WORLD-ZERO` (`mesa/`, `ferramentas/ficha-mesa/`), de onde veio o fluxo de login e a ideia do Firebase falso.
- Outras fichas dele: `MARCOS-MILI/sessao-das-oito`, `FICHA-KAIRON`, `ESCUDO-DO-MESTRE`, `DIARIO-DE-CAMPO`.
