/* Como usar o site: guia do jogador e do mestre (#/guia/jogador e #/guia/mestre) e o convite pronto pro grupo.
   Abre até antes de entrar. Nos textos, **assim** vira negrito. */
(function (g) {
  'use strict';
  var APP = g.APP, A = APP.acoes, U = APP.ui, h = APP.h;

  var JOGADOR = [
    ['開', 'Entrar', [
      'Abra o site no **Chrome** ou no **Safari**. Dentro do WhatsApp, Instagram ou Discord o login do Google não funciona: toque nos três pontinhos e em "Abrir no navegador".',
      'Entre com o **Google**, ou com **usuário e senha** (bom pra quem tem controle dos pais no Google). Na primeira vez, escolha criar a conta. Guarde a senha: conta sem e-mail não tem como recuperar.',
      '**Usar sem login** salva só no seu aparelho e o mestre não vê nada. Serve só pra testar.',
      'Pra virar aplicativo: no Chrome, três pontinhos e "Adicionar à tela inicial". No iPhone, Compartilhar e "Adicionar à Tela de Início".'
    ]],
    ['体', 'Fazer a ficha do zero', [
      'Em **Fichas**, toque em **+ Nova ficha**. Se o mestre te mandou o arquivo da sua ficha, toque em **Importar** e pule pra parte "Já tenho ficha".',
      '**Quem é**: nome, foto, espécie, grau e peculiaridade. Cada escolha mostra embaixo o que ela dá. Na dúvida do grau, pergunte pro mestre.',
      '**Atributos**: use o − e o +. O contador de **PA** mostra quanto falta gastar. O site já calcula PV, PEA, PE e Velocidade em **Totais**.',
      '**Técnicas**: em **Técnica inata**, escreva o que a sua técnica faz. Depois **+ Nova técnica** pra cada habilidade: nome, efeitos, duração, limitações e **Dado de dano** (2d8, 3d6+2...). O custo de PEA sai sozinho.',
      'Técnica que prende, envenena ou empurra: abra **No alvo, quando acerta** e escolha a condição, os turnos, o dano por turno ou quantos quadrados empurra. Se você escrever na descrição ("Aplica Imobilizado", "2d10 de veneno por turno, por 4 turnos"), o site já preenche.',
      'Técnica com Vampirismo: ponha em **Rouba vida (%)** quanto você recupera (50 = metade). Se ela prende, vale enquanto o alvo estiver preso, de qualquer dano que ele tomar (seu, de outro, do veneno).',
      'Habilidade que só funciona em alvo preso: em **Só funciona em alvo**, escolha a condição. O botão só acende quando o alvo estiver assim.',
      'Técnica que corta o Jujutsu do outro (um campo que impede de usar técnica): escolha a condição **Anulado**. Técnica de defesa (armadura, escudo, orbe que anula ataques): em **O que faz**, escolha **Protege quem usa**. Técnica que só conjura ou convoca: **Só gasta e avisa**.',
      '**Maestria** e **Bolsa** (armas com dado de dano) por último. Com Liberação 3, a Maestria abre a **Propriedade de Aura** (1 PM): escolha a característica da energia (elétrica, áspera, densa, explosiva) e ela aparece nos golpes. Se ela rouba vida, preencha **Rouba vida (%)**: o soco ou a arma branca (corrente inclusa) fortificados curam sozinhos. Os cartões **Conferir** de cada aba avisam o que está faltando ou passou do limite.',
      'Tudo salva sozinho, e o mestre vê a sua ficha ao vivo.',
      'Pra mudar nome, espécie, grau ou atributos, use o botão **Editar ficha** no topo. **Pronto** volta pro combate.',
      'As abas: **Combate** (o que se usa no jogo), **Ficha** (quem é, atributos, repertório), **Técnicas**, **Maestria**, **Extras** (shikigami e mecha) e **Bolsa** (equipamento).',
      'Todo **?** explica a regra. Na Maestria, toque no nível pra ver o que ele faz.',
      'No fim da aba Ficha, **Baixar arquivo da ficha** guarda uma cópia no celular.'
    ]],
    ['新', 'Já tenho ficha: o que atualizar', [
      'Abra a sua ficha. Se aparecer o cartão **Ficha pra atualizar** no topo do Combate, toque em **Atualizar ficha**: o site preenche sozinho o que leu nas suas técnicas.',
      'Depois confira em **Técnicas**, no bloco **No alvo, quando acerta** de cada uma: condição, turnos, dano por turno e empurrão. "Lido da descrição" quer dizer que veio do seu texto.',
      'Técnica de dano sem **Dado de dano**? Preencha, senão o ataque acerta mas não tira PV.',
      'Arma na **Bolsa** precisa do dado de dano pra aparecer no ataque.',
      'Ponha a **foto** na aba Ficha: ela vira a sua peça no mapa.'
    ]],
    ['戦', 'No combate', [
      '**PV, PEA e PE**: use os botões −5, −1, +1 e +5, ou toque no número pra digitar quanto.',
      '**Usar** na técnica já tira o PEA, o PE e o PV que ela custa, e rola o dano se tiver. Se não tiver PEA, ele avisa (sempre sobra 1).',
      '**Golpe**: escolha quanto PEA usar pra fortificar e toque no Soco ou na arma. O soco e a arma já rolam o acerto junto; se o golpe fortificado tirar crítico (10+10, 9+9 ou 8+8), vira Flash Negro sozinho.',
      '**Condições**: toque pra marcar e desmarcar. As que vieram de um ataque mostram quantos turnos faltam e o que te impedem de fazer.',
      '**Imobilizado** não anda, não ataca e não reage. **Agarrado** só não anda. Tem o botão **Se soltar** (Físico contra a DT de quem prendeu, 12 se não tiver): se der, a condição sai na hora e todo mundo vê **Se soltou**; se não, **Continua preso**.',
      'Preso duas vezes (duas correntes, por exemplo) aparece **2 vezes**: cada Se soltar que dá tira uma, e só sai de vez na última.',
      'Veneno, sangramento e outros danos por turno aparecem embaixo das condições e rolam sozinhos quando o mestre passa o turno. O que diz **enquanto estiver Imobilizado** não acaba sozinho: sai quando a pessoa se solta.',
      'As condições seguem o livro: **Queimando**, **Envenenado** e **Sangrando** tiram 2d6 por turno sozinhas (**Eletrificado** 2d8), **Derrubado** tira 3 da Velocidade, **Atordoado** 4, **Confuso** 2. **Amedrontado** dá -1 em todo teste e **Envenenado** -2 no Físico (o site já desconta). **Sangrando** tem o botão **Estabilizar** (Intelecto DT 16) e **Derrubado** o **Levantar**. A Velocidade que vale agora aparece embaixo: é a DT pra te acertar.',
      '**Anulado** não usa técnica nem Jujutsu, mas anda, soca e usa arma.',
      'Flash Negro dá **120% de potencial** (+1 em todos os atributos até o fim do combate) e tira 1 turno das suas recargas.',
      'Quem tem **Anti-Domínio 1** na Maestria ganha o botão **Domínio Simples** no Status: ligar gasta 8 PEA e 2 PE, e paga de novo a cada vez sua. Ligado, acerto garantido não vale em você, mas você não usa técnica. Desligar dá 2 turnos de recarga. Com mais Anti-Domínio aparecem ali o **Saque Rápido**, a **Lua Nebulosa**, o **Luar da Noite** e a técnica escolhida na Maestria (Amplificação, Cesta de Vime ou Pétala Decadente), cada uma cobrando sozinha na sua vez.',
      'Com **Barreiras** na Maestria aparecem no Status a **Barreira Simples**, a **Cortina**, a **Barreira Vazia** e a **Barreira Pura**. Ligar paga na hora e de novo a cada vez sua; a sua peça ganha um anel no mapa. Quem está fora toca na sua peça e usa **Romper** na aba Físico (Físico ou Jujutsu contra a DT da barreira).',
      'Técnica que protege (armadura, orbe) fica ligada embaixo das condições depois do **Usar**: técnica de Jujutsu que te acertar é anulada sozinha. Soco e arma passam. **Desligar** tira. Se ela tem Drenagem, gasta PEA no começo da sua vez e desliga quando o PEA acaba.',
      'Técnica com mais de um jeito de usar (**Formas de usar**, na aba Técnicas) mostra um botão por forma. A forma que carrega tem **Carregar**: rola e paga na hora, e na sua vez seguinte vira **Soltar**, que acerta com o resultado guardado, sem pagar de novo.'
    ]],
    ['動', 'Ações da vez', [
      'Na sua vez: **1 Principal + 1 Complementar**, ou **2 Complementares**, ou **1 Completa**. Falar e soltar objeto são livres. Cada botão mostra quanto gasta, numa etiqueta colorida.',
      'O cartão **Ações da vez** (aba Combate e Agir com) mostra o que sobrou. Se não couber, o botão não faz nada e diz por quê. Fora da sua vez, só reagir.',
      'Soco e arma são Principal; fortificar o golpe também gasta a Complementar. Técnica de ataque é Principal, técnica que não ataca é Complementar, Técnica Máxima, golpe marcial e Expansão de Domínio são Completa. Andar mais é Complementar e Correr é Completa.',
      'Acabou? Toque em **Terminei a vez**: o mestre vê na iniciativa. **Como funciona o turno** abre a explicação animada (ela também abre sozinha no começo do combate).',
      '**Concentração** e **Carregamento**: o botão vira **Concentrar** ou **Carregar**, paga e rola agora, e numa vez seguinte vira **Soltar** (ação livre, sem pagar de novo). No Carregamento, cada rodada esperando sobe o dano uma categoria, até o limite da técnica.',
      'Técnica com **Crítico a partir de** (ex.: 18) e **No crítico dá Flash Negro** (aba Técnicas, combinado com o mestre): o crítico sai mais fácil e vira Flash Negro. Técnica que sai no soco ou na arma paga o Fortificar junto no Carregar.',
      '**Recarga** conta sozinha: o botão fica travado mostrando os turnos que faltam. **Uso Limitado** é uma vez por combate. **Imprecisão** rola 1d6 antes: se cair na falha, a técnica não sai, mas já gastou.',
      'Desviou ou bloqueou? Aparece **Contra-atacar**: o outro não reage, mas você perde a próxima vez, e dois seguidos não dá.',
      'Levou o golpe e não quer arriscar o Desviar? **Reforçar** (2d10 + Jujutsu) gasta PEA pra tirar o dano, e o PV volta na hora. Quem tem os atributos das **manobras** do livro vê também Super Salto, Saltos no Ar e Reforço Automático na reação, **Manobra no próximo golpe** no cartão Golpe (Decepar, Repulsão, Atordoamento e as outras) e Hipervelocidade, Instinto Automático, Passos Fantasma e Dash no Status. Caiu com o PV a 0? A **Reflexão Pré-Morte** rola sozinha no começo da sua vez.'
    ]],
    ['領', 'Expansão de Domínio', [
      'Na aba **Técnicas**, cartão **Expansão de Domínio**: nome, tipo (Terreno, Efeito Imediato ou Não letal), incompleta ou não, o dano e a condição em quem está dentro, o raio e o texto do que ele faz.',
      'O visual é seu: escolha a **cor** e o **padrão** (chamas, correntes, olhos, gelo...) ou mande uma **imagem como textura**. Ao expandir, o mapa de todo mundo troca pra esse visual.',
      'O cartão só abre com **Barreiras 3** na Maestria, e aí o domínio é sempre incompleto; com **Barreiras 4** dá a completa e a não letal. Pra começar, toque num dos **Modelos do livro** (imediato que paralisa, terreno com invocações, não letal com regras, as duas incompletas) e ajuste. O botão **Expandir** fica na aba Combate e no Agir com (aba Técnica): é ação completa, Jujutsu contra DT 18. Se não abrir, não gasta nada.',
      'Aberto, aparece pra todos o que o domínio faz (toque no aviso em cima do mapa). Letal completo: todo ataque seu acerta sem rolar e sem reação, a não ser em quem está com **Domínio Simples**. Dentro dele, só o dono usa técnica inata.',
      '**Efeito Imediato** pega quem está dentro ao abrir e fecha na sua vez seguinte. **Terreno** pega de novo e cobra a manutenção a cada vez sua, e fecha sozinho quando a energia não dá. **Desfazer** fecha antes. Ao fechar, a técnica inata fica 8 turnos em recarga (6 no não letal).'
    ]],
    ['的', 'Atacar alguém', [
      'Só dá pra atacar quem está no **mapa**. O jeito mais rápido: no Mapa, **toque na sua peça**, escolha o que fazer (Prisão, soco, empurrar...) e depois **toque em quem**. Na aba Atacar dá pra mexer no **Fortificar** ali mesmo. Com Liberação 2, marque **Punho Divergente**: o soco sai só no Físico d4 e o PEA do Fortificar cai como impacto no começo da vez seguinte do alvo. Com Energia Reversa e Liberação 5, a aba Atacar tem **Curar com Energia Reversa** (toque) e **Energia positiva** (fere maldição).',
      'Ao escolher, quem dá pra acertar pisca, quem está longe fica apagado e aparece o quadrado do alcance. Técnica alcança 2 m mais 2 m por nível de Alcance; soco e arma de mão, só quem está do lado; arma de tiro, o alcance escrito nela (ou 20 m).',
      'Técnica em área (com raio em metros) pega todo mundo dentro, cada um contra a própria DT, aliado também. Se a área é em volta de você, sai na hora, sem escolher alvo. Pelo livro, a Área de Efeito é o alcance da técnica em volta de quem usa: na técnica, o botão **Área de Efeito do livro** já põe isso.',
      'Técnica que dá uma ordem pra todos que você prendeu (**Uma ordem pega todos que você prendeu**, como todas as correntes esmagando juntas) sai na hora, sem alvo e sem alcance, em cada um que está preso por você.',
      'Técnica feita no soco ou na arma (**Soma o dano do golpe**): um acerto só, com o dado da técnica mais o da arma e o seu Físico.',
      'Golpe de **Arte Marcial** aparece no Atacar, junto do Soco: corpo a corpo, sem PEA, acerta com Físico. Na ficha você marca os **efeitos do livro** (Dano Direto, Múltiplos Golpes, Quebra de Guarda, Derrubar...) e as **limitações**; o botão já diz o que ele faz, e sem Dano Direto ele não tira PV. Exemplos em **Regras do livro**, parte Golpe marcial.',
      'Também dá pra tocar na peça de quem você quer atacar e usar as abas de lá.',
      'Aparece a **DT pra acertar** (a Velocidade dele com as condições: 0 se Imobilizado, 3 a menos se Derrubado) e três abas: **Atacar**, **Técnica** e **Físico**.',
      'Um toque faz tudo: rola o acerto (2d10 + atributo) contra a DT e, se **acertou**, já rola o dano. Em **Acerto com** você escolhe o atributo do soco ou da arma.',
      '**Técnica**: a técnica de ataque rola o acerto com Jujutsu e, se acertar, aplica o dano, a condição (Imobilizado por 4 turnos, por exemplo), o veneno por turno e o empurrão. A que precisa de alvo preso fica apagada até ele estar preso.',
      '**Físico**: **Empurrar** (1 quadrado, mais 1 a cada 5 acima da DT), **Agarrar** (ele fica Agarrado) e **Derrubar** (fica Derrubado, Velocidade -3, até gastar a ação pra levantar).',
      'O golpe entra **na hora**: o PV sai da ficha dele e a peça já mostra que está presa. Ele ainda tem 25 segundos pra **Desviar** ou **Bloquear**: se der, o golpe é desfeito.',
      'Peça sem ficha (peça avulsa com foto) recebe a condição na própria peça, mas não tem PV. Pra ter PV, o mestre cria um NPC e põe a peça dele.',
      'Na ficha também dá: no cartão **Alvo**, escolha quem (só aparece quem está no mapa). **Ninguém** tira o alvo. Sem alvo, os botões só rolam os dados.',
      'Se te acertarem, o golpe já entra e aparece **Desviar** (2d10 + Agilidade), **Bloquear** (2d10 + Físico) ou **Deixar assim**. Precisa tirar igual ou mais que o ataque; se der, desfaz.'
    ]],
    ['式', 'Shikigami', [
      'Crie o shikigami na aba **Extras**: atributos, estágio, **foto** e as **ações pré-definidas** (1 por estágio; cada efeito custa 1 PE do shikigami).',
      '**Invocar** no Combate: se a sua peça está no mapa, a peça do shikigami aparece do lado. **Recolher** tira.',
      'No mapa, toque na peça dele pra agir: **Golpe** (Físico d4) ou uma ação pré-definida, e depois o alvo, igual à sua peça.',
      'Dano nele sai do PV dele. Se cair a 0 (ou se a invocação for parcial), ele é destruído e fica 6 turnos em recarga, contando na sua vez.',
      'Se acertarem o shikigami, aparece Desviar ou Bloquear pra ele. Reagir custa a ação dele no próximo turno.'
    ]],
    ['巡', 'Vez e rolagens', [
      'Durante o combate, o botão do canto de baixo, à esquerda, mostra a rodada e de quem é a vez. Na sua vez ele acende e o celular vibra.',
      'Toque nele pra ver a ordem inteira e as últimas rolagens.',
      'Quando alguém rola, aparece um aviso no topo. Toque pra ver tudo, com o efeito da técnica. No mapa, a rolagem aparece grande no meio da tela.',
      'O botão redondo de dado, à direita, rola qualquer coisa: 1d20, 3d6+2...'
    ]],
    ['域', 'Mapa', [
      'Em **Mapa**, toque em **+ Peça** e coloque o seu personagem. A peça usa a foto da ficha.',
      'Arraste a peça: ela encaixa no quadrado e mostra a distância em metros. Os outros já veem ela andando.',
      'Em combate, cada rodada a peça anda até **metade da Velocidade** (em metros), contando de onde ela estava no começo da rodada. A régua mostra quanto usou, por exemplo **4 de 6 m**, e fica vermelha se passar. No painel da sua peça: **Andar mais** (ação complementar, +2 m por Agilidade) ou **Correr** (ação completa, o dobro). Passou do limite, a peça para nele. O mestre pode passar.',
      'Não dá pra pôr duas peças no mesmo quadrado: soltou em cima de alguém, ela cai no lugar livre do lado. Se duas ficarem juntas, aparecem lado a lado, e tocando no meio você pega a sua.',
      'Arraste fora das peças pra andar pelo mapa. Pinça ou os botões + e − dão zoom.',
      'No computador: arraste com o mouse, a rodinha dá zoom, as teclas **+**, **−** e **0** aproximam, afastam e centralizam, as setas andam e **Esc** fecha o painel.',
      'Toque na sua peça pra trocar a foto, o tamanho ou tirar do mapa. Você só mexe nas suas.',
      'Peça com o selo vermelho **縛** está presa (Imobilizado ou Agarrado): não sai do lugar até soltar.',
      'Toque na sua peça pra agir: escolha a ação e depois o alvo, que pisca se der pra acertar. Ou toque na peça de outro pra agir nele. Sai um rastro de você até ele.',
      'Em combate, a iniciativa aparece no canto de cima do mapa. Toque pra ver a ordem; tocar num nome leva até a peça.',
      'Onde o mapa está **preto**, o mestre escondeu: você não vê quem está lá, nem consegue atacar.'
    ]],
    ['話', 'Celular do personagem', [
      'O ícone de celular no topo abre o celular: o **grupo da mesa** e conversa com cada um.',
      'Toque no microfone pra gravar um áudio e toque de novo pra mandar, se o mestre deixar.',
      'O mestre pode cortar o sinal ou pôr interferência. A mensagem chega embaralhada e o áudio chiando: faz parte do jogo.'
    ]],
    ['店', 'Dinheiro e loja', [
      'O dinheiro do personagem fica na **Bolsa**, no cartão **Dinheiro** (em ¥). Cada ficha tem o seu.',
      'O ícone de sacola no topo abre a **Loja**. Escolha em **Entrar na loja com** qual personagem vai comprar.',
      'Só dá pra comprar com a loja **aberta** (o mestre abre e fecha). **Comprar** tira o dinheiro e põe o item na Bolsa na hora.',
      'Toda arma pode sair **amaldiçoada** (escolha em **Versão**). Ela soma dano pelo grau e fere maldição. Grau acima de 1 do seu fica bloqueado. Arma comum não fere maldição.',
      'Depois de ter o item, as **Melhorias** dele aparecem pra comprar (mais dano, mais acerto).',
      'A Bolsa conta o **espaço** de cada item: a bagagem é 3 + Físico (mochila soma). Arma pesada com Físico menor que 5 tira 3 do acerto e 2 da Velocidade.',
      '**Criar item** põe um item feito por você na Bolsa, marcado pro mestre ver. Quem tem a especialização **Forjador de Armas** amaldiçoa arma lá (Jujutsu DT 15), e o **Fabricador de Talismãs** faz talismã vazio.'
    ]]
  ];

  var MESTRE = [
    ['師', 'Quem é mestre', [
      'É mestre quem tem o e-mail do Google na lista das **regras do Firebase** (no console), ou quem outro mestre escolheu aqui no site.',
      'Pra tornar mestre alguém que entra com usuário e senha: a pessoa entra no site uma vez, e você vai em **Mesa**, cartão **Quem é mestre**, **Tornar mestre**. O site dela recarrega sozinho.',
      'Se aparecer o cartão **Regras do Firebase** na Mesa, o console ainda está com as regras velhas: toque em **Copiar regras** e cole em console.firebase.google.com, **Firestore Database**, **Regras**, **Publicar**. O site funciona assim mesmo, mas as rolagens chegam mais devagar nos outros.',
      'Se o Firebase recusar alguma coisa, o cartão **Erros do Firebase** na Mesa diz onde foi e o que costuma ser. **Copiar** leva a lista pra mandar pra quem arruma o site.',
      'O mestre ganha a aba **Mesa** e vê todas as fichas. O resto é jogador e vê só a própria ficha.',
      'Quer ver como os jogadores veem? Em **Mesa**, toque em **Ver o site como jogador**: some a Mesa, a névoa fica preta, as peças escondidas e os nomes reais somem e só aparecem as fichas visíveis. O botão **Jogador**, no topo, volta. O celular continua o do mestre, e o seu aparelho segue aplicando o dano de reserva.'
    ]],
    ['帳', 'Antes da sessão', [
      'Mande o convite lá de baixo pros jogadores.',
      'Em **Mesa**, o cartão **Conferir fichas** mostra o que cada ficha precisa pro ataque automático (lido das técnicas) e o que vale olhar na mão. **Atualizar** preenche tudo de uma vez.',
      'Ficha pronta: mande o arquivo e o próprio jogador importa em **Fichas**, **Importar**. Assim a ficha fica no nome dele e ele consegue mexer.',
      'Se a ficha já existe, abra ela, aba **Ficha**, lá embaixo **Carregar arquivo nesta ficha**: troca tudo pelo arquivo, mas o dono, a peça no mapa e o PV gasto continuam.',
      'Em **Mesa**, crie NPCs e maldições (**+ NPC**, **+ Maldição**). O NPC começa escondido dos jogadores.',
      'Na ficha do NPC: **Visível pros jogadores** mostra a ficha, e **Esconder o nome** faz ele aparecer como "Desconhecido" (o nome real fica só com você).',
      'Em **Mapa**, o botão **Mapas** guarda vários mapas prontos. **+ Novo mapa** abre um (Escola Jujutsu de Tóquio, Shibuya, metrô... ou uma foto sua) só pra você: ponha peças, objetos e névoa com calma.',
      'Na hora, **Pôr na mesa**: todo mundo passa a ver aquele mapa. O de antes fica guardado do jeito que estava, e as peças dos jogadores vão junto.'
    ]],
    ['戦', 'Combate', [
      'Em **Mesa**, na **Iniciativa**: **Todos os jogadores** põe todo mundo, e **+ Iniciativa** no cartão de cada NPC põe ele. **Ordenar** arruma pela Velocidade.',
      '**Próximo turno** passa a vez. Também dá pra passar pelo botão da vez, em qualquer tela, até no mapa. **Encerrar** quando a luta acabar (zera as ações da vez e as recargas).',
      '**Mostrar a explicação do turno pra todos**, na Iniciativa, abre a explicação animada no aparelho de todo mundo. Nos jogadores ela já abre sozinha na rodada 1.',
      'Ações da vez: o jogador é barrado quando passa do que pode; você não, a barra só avisa. **Liberar ações**, no cartão Ações da vez da ficha, devolve as ações dele. Quem tocou em **Terminei a vez** aparece com **terminou** na iniciativa.',
      'Ao passar o turno, as condições que vieram de ataque perdem 1 turno e somem no fim, e o dano por turno (veneno, sangramento) rola sozinho na vez de quem está com ele.',
      'Em **Fichas ao vivo** você vê e mexe no PV, PEA e PE de todo mundo.',
      'Quando um jogador acerta um NPC seu, o golpe entra na hora e aparece pra você **Desviar** ou **Bloquear** por 25 segundos (no topo, ou grande no meio se estiver no mapa): se der, desfaz.',
      'Quando você ataca, o seu aparelho já aplica o golpe no alvo. Se um jogador acerta outro jogador que está sem o site aberto, o seu aparelho aplica em uns 8 segundos.',
      'Pra atacar com um NPC, toque no alvo no **mapa**: em **Quem age** escolha o NPC. Na vez de um NPC ele já vem escolhido.',
      'No cartão Alvo, **Outra DT** serve pra uma DT combinada, por exemplo DT 12 pra técnica.',
      '**Rolagem secreta**: no botão de dado, marque a opção e só você vê o resultado.',
      '**Limpar rolagens**, na Mesa, apaga a lista pra todo mundo.',
      '**Subir de grau**, na Mesa: escolha o grau novo de um jogador ou de todos. A ficha de cada um mostra o que ganhou e o que falta distribuir.'
    ]],
    ['域', 'Mapa', [
      'Você mexe em qualquer peça. Jogador só mexe nas dele.',
      'Toque na peça e em **Esconder**: só você vê. Bom pra emboscada. **Mostrar** revela.',
      '**+ Peça** também põe peça avulsa com foto: carro, porta, maldição sem ficha.',
      'Só quem tem peça no mapa pode ser alvo. Peça escondida não aparece pros jogadores, então eles não conseguem atacar ela.',
      'O efeito da rolagem sai do nome e da descrição da técnica (correntes, espinhos, sangue, fogo...). Dá pra escolher na técnica, em **Efeito no mapa**.',
      '**+ Peça**, **Objetos do mestre**: corpo, sangue, escombros, caixa, carro, fogo, talismã e outros. Ficam embaixo das peças; toque pra girar, esconder ou dar um nome só seu.',
      '**Névoa**: passe o dedo no mapa pra escurecer (ou **Revelar** pra abrir). Os jogadores veem preto e não veem as peças lá dentro; você vê tudo meio apagado.',
      'Quem está na névoa não pode ser alvo dos jogadores. Revele quando eles chegarem lá.'
    ]],
    ['話', 'Celular', [
      'Crie contatos (Diretor, Número desconhecido, Mãe) e fale como eles.',
      'No controle da linha: **cortar a linha de todo mundo**, cortar só um jogador, **interferência** de 0 a 3 e deixar ou não mandar áudio.',
      '**Grampo**: você lê as conversas dos jogadores entre eles.'
    ]],
    ['店', 'Loja e dinheiro', [
      'Em **Mesa**, o cartão **Loja** abre e fecha a loja. Aberta, quem joga compra na hora; fechada, só olha.',
      'Na aba **Mestre** da Loja: o dinheiro de cada jogador (dar e tirar), **Pagar o salário do mês** (o valor de cada grau dá pra mudar; Grau 3 começa em 17.000¥) e quais graus de arma amaldiçoada a loja vende.',
      '**Catálogo**: as armas do livro já vêm com preço. Toque numa pra mudar preço, estoque (vazio é sem limite), dano e melhorias, ou desligar **À venda**. **+ Item novo** cria arma ou item seu (começa fora da loja). **Dar de graça** põe direto na Bolsa de alguém.',
      'Você compra mesmo com a loja fechada e pra qualquer ficha, NPC também. O estoque baixa sozinho quando alguém compra, com a sua Mesa aberta.',
      'Arma marcada como amaldiçoada ou semi-amaldiçoada na Bolsa (campo **Amaldiçoada**) já soma o dano do grau no ataque.'
    ]],
    ['解', 'Regras da mesa', [
      'Toque em qualquer **?** e em **Completar** pra escrever a regra do jeito da mesa. O texto aparece pra todos no lugar do resumo.',
      'Técnica com custo combinado: na aba Técnicas tem **PEA combinado com o mestre**, **PV que perde ao usar** e a troca de PV por PEA.',
      '**Anotações do mestre**, no fim da Mesa, só você vê.'
    ]]
  ];

  function endereco() { return location.origin + location.pathname; }
  APP.convite = function () {
    return 'Mesa Camellia: ficha, mapa e celular da nossa mesa de Jujutsu.\n' +
      '1. Abra no Chrome ou no Safari: ' + endereco() + '\n' +
      '2. Entre com o Google, ou com usuário e senha (crie a conta na primeira vez e guarde a senha).\n' +
      '3. Em Fichas, crie a sua ficha, ou toque em Importar e escolha o arquivo que eu te mandar.\n' +
      '4. Tudo salva sozinho. Lá dentro, "Como usar o site" explica o resto.';
  };

  function forte(s) { return h(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>'); }
  function secao(s, i) {
    return U.cartao(s[0], h(s[1]), '<ol class="passos">' + s[2].map(function (p, j) { return '<li data-key="p' + i + '-' + j + '">' + forte(p) + '</li>'; }).join('') + '</ol>', 'guia-s');
  }

  APP.telas.guia = function (r) {
    var quem = r.aba === 'mestre' || r.aba === 'jogador' ? r.aba : (APP.gm && APP.banco && APP.banco.tipo !== 'local' ? 'mestre' : 'jogador');
    var lista = quem === 'mestre' ? MESTRE : JOGADOR, logado = APP.estado.modo === 'ok';
    var html = '<div class="guia">' +
      '<h1 class="guia-t">Como usar o site</h1>' +
      '<p class="guia-i">A Mesa Camellia junta a ficha automática do Camellia RPG, o mapa da mesa e o celular dos personagens. Tudo salva sozinho e o mestre acompanha ao vivo.</p>' +
      '<div class="seg guia-seg" role="tablist">' +
      '<a class="' + (quem === 'jogador' ? 'on' : '') + '" role="tab" href="#/guia/jogador">Jogador</a>' +
      '<a class="' + (quem === 'mestre' ? 'on' : '') + '" role="tab" href="#/guia/mestre">Mestre</a></div>' +
      lista.map(secao).join('');
    if (quem === 'mestre') {
      html += U.cartao('誓', 'Convite pros jogadores', '<p class="nota">Mensagem pronta pra mandar no grupo.</p>' +
        '<textarea class="in convite" id="convite" rows="9" readonly>' + h(APP.convite()) + '</textarea>' +
        '<div class="linha bts"><button class="bt pri" data-a="convite-copiar">Copiar</button>' +
        '<a class="bt fan" href="https://wa.me/?text=' + encodeURIComponent(APP.convite()) + '" target="_blank" rel="noopener">Mandar no WhatsApp</a></div>');
    } else html += '<p class="nota centro"><a class="bt link" href="#/guia/mestre">É o mestre? Veja a parte do mestre</a></p>';
    html += '<a class="guia-l" href="#/livro"><i aria-hidden="true">§</i>Regras do livro em tabelas (DT, ataque, condições, golpes marciais, domínio)</a>';
    html += '<p class="centro"><a class="bt fan" href="#/">' + (logado ? 'Voltar pras fichas' : 'Voltar pra entrada') + '</a></p>';
    return html + '</div>';
  };

  A['convite-copiar'] = function () {
    var t = APP.convite();
    var feito = function () { APP.toast('Convite copiado. É só colar no grupo.'); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(feito, copiarVelho);
    else copiarVelho();
    function copiarVelho() {
      var el = APP.$('#convite'); if (!el) return;
      el.removeAttribute('readonly'); el.select(); el.setSelectionRange(0, t.length);
      try { document.execCommand('copy'); feito(); } catch (e) { APP.toast('Segure no texto e escolha Copiar.'); }
      el.setAttribute('readonly', '');
    }
  };
})(window);
