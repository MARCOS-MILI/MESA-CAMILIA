/* Regras do livro em tabelas (#/livro e #/livro/SEÇÃO): DT, turno, ataque, dano, condições por nível, golpes marciais,
   técnicas, domínio, status e cenário. Resumo com palavras próprias (o livro tem autor); os números são os do livro.
   Abre até antes de entrar. Nos textos, **assim** vira negrito. */
(function (g) {
  'use strict';
  var APP = g.APP, U = APP.ui, h = APP.h;

  function forte(t) { return h(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>'); }
  function p(t) { return '<p>' + forte(t) + '</p>'; }
  function lista(l) { return '<ul class="lv-l">' + l.map(function (x) { return '<li>' + forte(x) + '</li>'; }).join('') + '</ul>'; }
  function tab(cab, linhas, cls) {
    return '<div class="lv-tw"><table class="lv-t' + (cls ? ' ' + cls : '') + '"><thead><tr>' + cab.map(function (c) { return '<th>' + h(c) + '</th>'; }).join('') + '</tr></thead><tbody>' +
      linhas.map(function (l) { return '<tr>' + l.map(function (c) { return '<td>' + forte(String(c)) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
  }
  function ex(titulo, l) { return '<div class="lv-ex"><b>' + h(titulo) + '</b>' + l.map(function (x) { return '<p>' + forte(x) + '</p>'; }).join('') + '</div>'; }
  function sub(t) { return '<h3 class="sub">' + h(t) + '</h3>'; }

  var SECOES = [
    ['dt', '試', 'Testes e DT', function () {
      return p('Todo teste é **2d10 + o atributo** que o mestre pedir. Deu **igual ou mais** que a DT, passou. Conta com fração arredonda **pra cima**.') +
        tab(['DT', 'Dificuldade', 'Exemplo'], [['8', 'Fácil', 'pular uma poça'], ['12', 'Normal', 'quase tudo'], ['15', 'Complexo', 'Liberação Máxima'], ['18', 'Difícil', 'expandir o domínio'], ['20', 'Muito improvável', 'decapitar alguém'], ['21+', 'Quase impossível', '']]) +
        sub('DT padrão de cada coisa') +
        tab(['O que', 'DT'], [['Ataque físico (soco, corte, arremesso)', '**Velocidade do alvo** (12 se não tiver)'], ['Ativar técnica inata', '12'], ['Fortificar ou imbuir', '12'], ['Invocar Shikigami', '12'],
          ['Barreira simples ou cortina', '12'], ['Liberação Máxima', '15'], ['Expansão de Domínio', '18'], ['Técnica Máxima', '18'], ['Barreira Vazia ou Pura', '20'], ['Estabilizar sangramento (Intelecto)', '16'], ['Se soltar de Congelado (Físico)', '16']]) +
        sub('Dados naturais (só os dois dados, sem somar nada)') +
        tab(['Saiu', 'O que acontece'], [['**20**, e na mesa também **8+8** e **9+9**', 'Crítico: passa em qualquer DT. Soco e arma sem tabela dão **dano dobrado**. Golpe fortificado vira **Flash Negro**. Técnica pode ter crítico maior (ex.: 18 a 20) se o mestre combinar.'], ['**2**', 'Falha crítica: erra mesmo que a soma passasse, e algo ruim acontece.']]) +
        p('**Ajuda** (fora do combate): quem ajuda soma o atributo dele no teste de quem faz. A DT não muda.') +
        ex('Exemplo', ['Murillo (Físico 4) tenta arrombar uma porta de madeira, DT 12. Rola 2d10 = 9, soma 4 = **13**. Passou.', 'Se tivesse saído 1 e 1 (**2 natural**), falhava mesmo somando, e o mestre inventa o problema.']);
    }],
    ['turno', '戦', 'Turno e ações', function () {
      return p('A ordem é pela **Velocidade**, sem rolar iniciativa: o mais rápido começa. Empate rola 2d10. Quem é mais rápido pode esperar e agir depois, nunca antes. **Rodada** é todo mundo agir uma vez (uns 6 segundos).') +
        p('Na sua vez, escolha um destes pacotes: **1 principal + 1 complementar**, ou **2 complementares**, ou **1 completa**. Ação livre não conta.') +
        tab(['Tipo', 'Exemplos'], [
          ['**Principal**', 'atacar; usar técnica inata; barreira (menos domínio); anti-domínio; se curar; derrubar (Físico contra a Agilidade do alvo); desarmar'],
          ['**Complementar**', 'andar mais (**+2 m por Agilidade**); técnica de suporte; invocar shikigami; levantar; preparar uma ação; sacar arma; fortificar ou imbuir; ajudar'],
          ['**Completa**', 'expandir domínio; Técnica Máxima; **correr** (dobra o deslocamento); manobra; investida (3 m ou mais do alvo); **golpe de Arte Marcial**'],
          ['**Livre**', 'falar, gritar, soltar algo, se abaixar, provocar']]) +
        p('**Deslocamento** = metade da Velocidade, sem teste. O mapa já conta isso (Normal, Andar mais e Correr no painel da peça).') +
        p('No site, cada botão mostra quanto gasta e o cartão **Ações da vez** conta o que sobrou: o que não cabe não sai.') +
        p('**Emboscada**: rodada surpresa em que só quem sabia age. **Chegou atrasado**: age quando chega e depois entra na ordem.');
    }],
    ['ataque', '的', 'Ataque e reação', function () {
      return '<ol class="lv-p"><li>' + forte('Escolha o alvo (no site: toque na sua peça, escolha a ação e toque nele).') + '</li>' +
        '<li>' + forte('**Teste de ataque**: 2d10 + atributo (Físico no soco e na arma, Jujutsu na técnica). A DT é a **Velocidade do alvo** com as condições.') + '</li>' +
        '<li>' + forte('**Reação** do alvo, se puder: **Desviar** (2d10 + Agilidade) ou **Bloquear** (2d10 + Físico). A DT da reação é o **total do ataque**. **Empate é da reação.**') + '</li>' +
        '<li>' + forte('Não reagiu ou a reação falhou: entra o **dano** e o efeito.') + '</li></ol>' +
        tab(['Situação', 'O que muda'], [
          ['Alvo **Imobilizado** ou **Paralisado**', 'Velocidade 0: acerta sem chance de desvio e o dano ganha **+1 dado**'],
          ['**Ataque de oportunidade** (alvo distraído, você oculto)', 'sem desvio e **sempre crítico** se acertar'],
          ['Você em lugar **mais alto**', '**+1** no ataque'],
          ['Alvo **invisível**', '**-4** no seu ataque'],
          ['Alvo **inconsciente**', '**+4** no ataque; corpo a corpo que acerta é crítico'],
          ['**Contra-atacar** (depois de desviar ou bloquear)', 'ataca de volta, mas **perde o próximo turno**; não dá pra fazer dois seguidos'],
          ['**Intervir** (proteger aliado)', '2d10 + Agilidade contra o total do ataque que quer parar; perde o próximo turno; uma vez por rodada'],
          ['**Reforçar** (gastar PEA no corpo)', 'reduz o dano em até 5, 10 ou 20 PEA, conforme seu teste ficou abaixo, igual ou acima do ataque']]) +
        p('**Liberação de carga**: técnica carregada ou de concentração sai no começo de qualquer turno depois, **sem rolar o teste de novo**, e não custa o próximo turno. No site, a forma "Carrega" e as limitações **Concentração** e **Carregamento** fazem isso: o primeiro toque rola e paga, o botão vira **Soltar** quando a vez passa. No Carregamento, cada rodada esperando sobe o dano uma categoria.') +
        ex('Exemplo', ['Gal (Jujutsu 4) usa a Prisão num NPC de Velocidade 12. Rola 2d10 = 10, +4 = **14**: acertou.', 'O NPC (Agilidade 2) tenta desviar: precisa de **14** ou mais. Rola 11, +2 = **13**: não deu. Entra o dano e ele fica Imobilizado.', 'Se o NPC tirasse 12 nos dados (12 + 2 = 14), empatava e **desviava**.']);
    }],
    ['dano', '撃', 'Dano', function () {
      return tab(['De onde vem', 'Dano'], [
        ['Soco, chute, arma fora da tabela', '**Físico d4** (Físico 3 = 3d4)'],
        ['Arma da tabela', 'o dado dela (arma branca soma o Físico no site)'],
        ['Fortificar o punho', '**+1 dado a cada 6 PEA** (até 18 PEA)'],
        ['Fortificar a arma', '**+1 dado a cada 9 PEA** (até 18 PEA)'],
        ['**Flash Negro** (crítico fortificado)', '**Liberação x 3 + PEA aplicado**, dobrado pelo crítico, no lugar do golpe'],
        ['Crítico desarmado', '**dobro**'],
        ['Queda', '1 por metro'],
        ['Liberação Máxima', 'tudo dobra (dano, alcance, duração); crítico não dobra de novo']]) +
        sub('Dano de técnica (efeito Dano Direto)') +
        tab(['Vezes que escolheu', '1', '2', '3', '4', '5', '6', '7'], [['Dano Direto', '2d6', '2d10', '3d8', '3d12', '4d10', '4d12', '5d12'], ['Dano Contínuo (por turno)', '1d6', '2d6', '2d10', '2d12', '', '', '']], 'lv-t-n') +
        sub('Tipos que deixam condição') +
        tab(['Tipo', 'Deixa'], [['Perfurante', '**Sangrando** por 3 turnos'], ['Explosivo', '**Queimando 3º grau** por 3 turnos'], ['Amaldiçoado', 'qualquer dano feito com energia; é o que machuca maldição']]) +
        p('**Dano massivo**: 60 ou mais num golpe só que zera o PV mata na hora, sem volta.') +
        ex('Exemplo', ['Alguém com Físico 3 fortifica o soco com 12 PEA: 3d4 + 2 dados = **5d4**.', 'Se o alvo estiver Imobilizado, mais 1 dado: **6d4**.', 'Com 20 natural, vira Flash Negro: Liberação 4 x 3 + 12 = 24, dobrado = **48**.']);
    }],
    ['cond', '縛', 'Condições por nível', function () {
      var C = [
        ['1', 'Molhado', 'fogo pela metade; elétrico e gelo **+50%**', 'faz a conta'],
        ['1', 'Queimando 1º grau', '**2d6** de fogo no começo da vez, até apagar', 'rola sozinho'],
        ['1', 'Queimando (ácido)', '**2d6+5** por vez, estraga equipamento fraco', ''],
        ['1', 'Eletrificado', '**2d8** por vez; roupa de metal dobra', 'rola sozinho'],
        ['1', 'Envenenado', '**2d6** por vez e **-2** no Físico', 'rola e desconta'],
        ['1', 'Sangrando', '**2d6** por vez até estabilizar (Intelecto DT 16, ação complementar)', 'botão Estabilizar'],
        ['1', 'Atordoado', 'teste de Agilidade vira DT 20; Velocidade **-4**', 'desconta'],
        ['1', 'Oculto', 'precisam te achar (Intelecto); seu ataque é de oportunidade', ''],
        ['1', 'Cego', '**-2** nos testes de Intelecto de percepção', 'desconta'],
        ['1', 'Surdo', 'falha em tudo que depende de ouvir', ''],
        ['1', 'Derrubado', 'Velocidade **-3**; gasta ação complementar pra levantar', 'botão Levantar'],
        ['2', 'Queimando 2º grau', '**2d10** por vez', ''],
        ['2', 'Congelado', 'não anda nem age, Velocidade 0; Físico DT 16 por rodada pra sair; leva **+1d10** de impacto', 'trava e Se soltar'],
        ['2', 'Sufocando', 'não fala nem corre; Físico DT 12 (+2 por rodada); 3 falhas desmaia', 'rola sozinho'],
        ['2', 'Imobilizado', 'não anda, não age, não reage; Velocidade 0; dano nele **+1 dado**; Físico pra se soltar', 'trava e Se soltar'],
        ['2', 'Confuso', 'Velocidade **-2**; Intelecto DT 14 ou age no 1d6 do mestre', 'desconta e rola sozinho'],
        ['2', 'Alucinado', 'Intelecto DT 15 no começo da vez ou age errado', 'rola sozinho'],
        ['2', 'Invisível', 'ataque nele **-4**; o dele é de oportunidade', ''],
        ['2', 'Amedrontado', '**-1** em todo teste (3 turnos se não disser)', 'desconta'],
        ['3', 'Queimando 3º grau', '**2d12** por vez', ''],
        ['3', 'Inconsciente', 'não age nem reage; ataque nele **+4**; corpo a corpo é crítico; acorda com dano', ''],
        ['3', 'Paralisado', 'igual ao Imobilizado, mas sem teste pra sair', 'trava'],
        ['4', 'Sem braço', '**-3** no Físico e no que usa os dois braços', 'desconta'],
        ['4', 'Sem perna', 'Velocidade pela metade sem apoio', 'desconta'],
        ['4', 'Selado', 'só algo de fora tira', 'trava']];
      return p('O **nível** mede o peso da condição. Na técnica, o efeito **Aplicar Condição** paga pelo nível: escolher o efeito 2 vezes dá uma condição de nível 2 (Imobilizado) ou duas de nível 1 (Sangrando e Derrubado).') +
        tab(['Nível', 'Condição', 'O que faz', 'No site'], C, 'lv-t-c') +
        ex('Exemplo', ['Prisão com **Aplicar Condição x2**: Imobilizado (nível 2). Com **x3**, dava Imobilizado + Sangrando (2 + 1).', 'O dano por turno entra no **começo da vez** de quem tem a condição, a partir da rodada seguinte ao golpe. No site, o Próximo turno do mestre rola sozinho.']);
    }],
    ['marcial', '拳', 'Golpes marciais', function () {
      return p('A **Arte Marcial** é pra quem **não tem técnica inata**: Restrição Celestial Completa, Restrição Inativa, Sem Inata ou Absurdo. Quem tem inata usa técnicas, não golpes marciais.') +
        p('A Arte Marcial é o **estilo** (Boxe, Capoeira, Muay Thai, inventado). Os **golpes** ficam dentro dele: o Jab, o Gancho, a Rasteira. "Boxe" sozinho não é golpe.') +
        sub('Como funciona') +
        tab(['', 'Golpe marcial'], [['Custo pra criar', '**2 PM** cada golpe (não usa PT)'], ['Efeitos', '**2 de graça** (pode repetir o mesmo). Cada efeito a mais pede **1 limitação**'],
          ['Melhorar depois', '**+1 PM**: tira uma limitação ou ganha mais um efeito de graça'], ['Gasto pra usar', '**nenhum PEA** (a limitação Exaustão cobra PE)'],
          ['Alcance', '**corpo a corpo** ou o da arma'], ['Duração dos efeitos', '**1 turno**'], ['Ação', '**completa** (usa o turno todo)'], ['Acerto', '2d10 + **Físico** contra a Velocidade do alvo']]) +
        sub('O que pode e o que não pode') +
        lista(['**Pode**: dano, vários golpes, derrubar, sangrar, cegar, confundir, prender, empurrar, desarmar, pegar todos em volta, se esconder, se fortalecer.',
          '**Não pode**: gastar PEA, alcançar longe (só corpo a corpo ou a arma), virar reação sem o efeito **Contra-ataque**, durar mais de 1 turno sem **Aumentar Duração**.',
          '**Sem Dano Direto, não tira PV**: um golpe só de Derrubar derruba e pronto. (É como o site lê o livro: o dano é um dos efeitos.)',
          'Crítico desarmado **dobra o dano**. Alvo Imobilizado dá **+1 dado**, como em qualquer golpe.']) +
        sub('Efeitos') +
        tab(['Efeito', 'O que faz', 'Cada vez a mais'], [
          ['**Dano Direto**', 'desarmado **Físico d4**; com arma, o dano da arma', '**+2** no dano'],
          ['**Múltiplos Golpes**', 'mais um golpe de Dano Direto, com **-4** no acerto', 'mais um, -4 acumulando'],
          ['**Reposicionar**', 'move você ou o alvo **2 m**', '+2 m'],
          ['**Quebra de Guarda**', 'se acertar, o alvo **não reage**; você tem **-2** no acerto', ''],
          ['**Derrubar**', 'alvo **Derrubado**', ''], ['**Romper**', 'alvo **Sangrando**', ''], ['**Desorientar**', 'alvo **Cego** ou **Surdo**', ''], ['**Confusão**', 'alvo **Confuso**', ''],
          ['**Imobilizar**', 'alvo **Imobilizado**, mas **você também** fica', ''],
          ['**Múltiplos Alvos**', 'pega **todos** colados em você', ''], ['**Aumentar Duração**', '**+1 turno** nos efeitos', '+1 turno'],
          ['**Melhoria Física**', '**+1** em Físico, Agilidade ou Velocidade por um tempo', '+1'],
          ['**Desarmar**', 'o alvo solta um item', 'mais um item'], ['**Contra-ataque**', 'pode usar como reação ativa', ''], ['**Ocultar-se**', 'termina **Oculto**', ''],
          ['**Potencial Finalizador**', 'com 20 natural em alvo do mesmo grau ou menor, pode finalizar', ''], ['**Personalizado**', 'o que o mestre aprovar', '']]) +
        sub('Limitações') +
        tab(['Limitação', 'O que custa'], [['**Exaustão**', '**2 PE** por uso (+1 PE cada vez a mais)'], ['**Preparação**', 'só sai no fim do seu turno seguinte (+1 turno cada vez); anula o Contra-ataque'],
          ['**Tempo de Recarga**', 'espera **2 turnos** pra usar de novo (+2 cada vez)'], ['**Risco**', 'se errar, o alvo age contra você na hora'], ['**Dependência**', 'precisa de arma, objeto ou lugar certo'],
          ['**Alvo Específico**', 'só num tipo de alvo'], ['**Imprecisão**', 'no 1d6, sai 1 e falha (1-2, 1-3... cada vez a mais)'], ['**Uso Limitado**', 'uma vez por combate']]) +
        sub('Exemplos (Físico 4, desarmado)') +
        ex('Jab Duplo: Dano Direto + Múltiplos Golpes (2 PM)', ['Dois socos de **4d4**. O primeiro usa o seu acerto, o segundo o mesmo **-4**.', 'Contra Velocidade 12: tirou **17** no acerto, os dois entram (17 e 13). Tirou **14**, só o primeiro (o segundo fica 10).']) +
        ex('Gancho Derrubador: Dano Direto + Derrubar (2 PM)', ['**4d4** e o alvo cai: Velocidade -3 e gasta ação pra levantar. Na sua próxima vez ele está mais fácil de acertar.']) +
        ex('Cruzado Pesado: Dano Direto x3 + Quebra de Guarda, com Exaustão e Tempo de Recarga (2 PM)', ['4 efeitos: 2 de graça e 2 pagos com limitação.', '**4d4 + 4** de dano, **-2** no acerto. Se passar, o alvo não desvia nem bloqueia. Custa **2 PE** e só volta depois de **2 turnos**.']) +
        ex('Chave de Braço: Imobilizar + Aumentar Duração (2 PM)', ['**Sem dano.** O alvo fica Imobilizado **2 turnos**, e você também, segurando.', 'Enquanto isso os aliados acertam ele sem rolar contra Velocidade (é 0) e com **+1 dado**.']) +
        ex('Varredura: Dano Direto + Múltiplos Alvos + Derrubar (3 PM)', ['3 efeitos: ou uma limitação (Uso Limitado, por exemplo) ou +1 PM pra ter o terceiro de graça.', 'Todo mundo colado em você leva **4d4** e cai.']) +
        p('Na ficha: aba **Maestria**, cartão **Arte marcial**. Marque os efeitos e as limitações do golpe: o site mostra o dano, o custo em PM e o que ele faz no ataque.');
    }],
    ['tec', '術', 'Técnicas', function () {
      return tab(['Toda técnica começa com', ''], [['Custo', '**10 PEA e 1 PE**'], ['Alcance', '**2 m** (pode usar menos)'], ['Duração dos efeitos', '**2 turnos**'], ['Efeitos', '**2 de graça**; cada um a mais pede **1 limitação**'], ['Criar', '**1 PT**; +1 PT tira uma limitação ou dá mais um efeito']]) +
        sub('Efeitos') +
        tab(['Efeito', 'O que faz'], [['**Dano Direto**', '2d6 e sobe (tabela em Dano)'], ['**Dano Contínuo**', '1d6 por turno e sobe'], ['**Aplicar Condição**', 'condições somando o nível igual às vezes que escolheu'],
          ['**Incapacitador**', '**-1** na Velocidade do alvo por vez'], ['**Buff**', '**+1** num atributo ou na Velocidade por vez'], ['**Aumentar Alcance**', '**+2 m** por vez'], ['**Aumentar Duração**', '**+2 turnos** por vez'],
          ['**Área de Efeito**', 'pega todos no alcance, menos quem usa'], ['**Carregamento**', '1 turno de carga por vez; cada turno carregando sobe outro efeito'], ['**Teletransporte**', 'leva um alvo pra dentro do alcance'],
          ['**Conjurar Equipamento**', 'arma amaldiçoada do seu grau, por um tempo'], ['**Invocação Múltipla**', 'vários shikigamis de uma vez'], ['**Resistência**, **Sensorial**, **Cadáver**, **Personalizado**', 'com o mestre']]) +
        sub('Limitações') +
        tab(['Limitação', 'O que custa'], [['**Custo Aumentado**', '**+4 PEA** (+2 cada vez a mais)'], ['**Exaustão**', '**+2 PE** (+1 cada vez)'], ['**Drenagem**', '**2 PEA por turno** enquanto durar (+1 cada vez)'],
          ['**Concentração**', 'ativa agora e **sai no começo do turno seguinte** (+1 turno cada vez)'], ['**Tempo de Recarga**', '**2 turnos** sem usar (+1 cada vez)'], ['**Recuo**', 'você leva parte do que fez'],
          ['**Alcance Limitado**', 'só no toque'], ['**Dependência**', 'precisa de um gatilho'], ['**Imprecisão**', '1 no 1d6 erra'], ['**Instável**, **Efeito Colateral**, **Alvo Específico**', 'com o mestre']]) +
        sub('Evoluir') +
        tab(['', 'Como'], [['**Técnica Máxima**', '6 PM em Liberação e 2 PT; **+8 PEA, +3 PE**, recarga 6; ganha **+4 efeitos**; ação completa DT 18; só uma'],
          ['**Liberação Máxima**', 'Liberação 4; paga o **dobro**, tudo **dobra**; uma vez por combate; DT 15 (o botão já rola 2d10 + Jujutsu)'], ['**Reversão**', 'com Energia Reversa, 1 PT: a versão oposta; dano direto faz **2x em maldição e 1,5x em mestiço**']]) +
        ex('Exemplo de técnica com formas', ['Inversão: **Empurrar** (sem dano, joga 3 quadrados) ou **Carregada** (Concentração: rola e paga agora, solta na vez seguinte, Imobilizado 2 turnos e Sangramento 2 turnos). No site, cada forma vira um botão.']);
    }],
    ['dominio', '領', 'Domínio e barreiras', function () {
      return p('**Expansão de Domínio** traz o domínio inato pra fora num domo. Sinal de mão, falar o nome em voz alta, **ação completa**, **DT 18** de Jujutsu. Raio padrão **40 m**.') +
        tab(['Tipo', 'Custo', 'Recarga da inata'], [['Letal de Efeito Imediato', '**16 PEA e 4 PE** por turno', '8 turnos'], ['Letal de Terreno', '**22 PEA e 6 PE** por rodada', '8 turnos'], ['Não letal', '**20 PEA e 4 PE** por rodada', '6 turnos'],
          ['Letal incompleta, Efeito Imediato', '**20 PEA e 10 PE** por turno', ''], ['Letal incompleta, Terreno', '**25 PEA e 14 PE** por rodada', '']]) +
        tab(['', 'Letal', 'Não letal', 'Incompleta'], [['Acerto garantido', '**sim**: todo ataque do dono acerta, sem rolar e sem desvio', 'não', 'Efeito Imediato sim; Terreno não (rola a cada ataque)'],
          ['120% de potencial pro dono', 'sim', 'sim', 'sim'], ['Efeito pronto', 'sim (dano ou condição que o jogador propõe e o mestre aprova)', 'regras que todos dentro seguem', 'Efeito Imediato não; Terreno sim'],
          ['Maestria em Barreira', '3 (incompleta) ou 4 (completa)', '', 'tamanho fixo 20 m']]) +
        lista(['Dentro do domínio com barreira, **só o dono usa a técnica inata**. Outras técnicas amaldiçoadas ainda valem.',
          '**Domínio Simples** (Anti-Domínio 1): 8 PEA e 2 PE por rodada, **cancela o acerto garantido** (o dono tem que rolar pra te acertar). Não usa técnica enquanto liga. 2 turnos de recarga.',
          '**Colisão**: os dois rolam Jujutsu DT 18 pra expandir. Depois, **grau maior vence**; completa vence incompleta; no mesmo grau, ganha o **maior dado** (empate: 3x 1d10). **Mais de 3** domínios juntos: todos se desfazem.',
          '**Tamanho**: menor é mais forte na colisão. 10 m **+5**, 26 m **+2**, 32 m **+1**, 40 m **0**, 70 m **-1**, 100 m **-2**, 190 m **-5**. Com 10 m some no fim do turno; com 190 m o efeito cai pela metade.']) +
        sub('Barreiras') +
        tab(['Barreira', 'Maestria', 'Custo', 'Tamanho', 'DT pra romper'], [['Simples', '1', '4 PEA por turno', '5 m', '15'], ['Cortina', '2', '6 PEA por turno', '30 m', '18 (12 pelo lado fraco)'],
          ['Vazia', '5', '16 PEA e 2 PE por rodada', 'infinita por dentro', ''], ['Pura', '6', '25 PEA e 4 PE por rodada', '100 m', '']]) +
        p('No site: o cartão Expansão de Domínio da aba **Técnicas** abre com Barreiras 3 (só incompleta) e 4 (completa e não letal). Tem modelos tirados dos exemplos do livro pra começar. Monte o domínio (com cor, padrão ou imagem sua) e use o botão **Expandir** na aba Combate ou no Agir com do mapa. O mapa de todo mundo troca pro tema do domínio e o aviso em cima mostra o que ele faz. Falhou no teste, não gasta.');
    }],
    ['status', '命', 'PV, PEA, PE e morte', function () {
      return tab(['', 'Regra'], [['**PEA**', 'não zera: o mínimo é **1** (maldição e Restrição podem zerar; maldição com PEA 0 morre)'], ['**PE** zerado', '**desmaia 2 rodadas** e volta com metade'],
          ['PV zerado', '**Reflexão Pré-Morte**: 3 turnos inconsciente; a cada turno, Intelecto **DT 18** pra voltar com o PV cheio (Humano ou Shimuriano, uma vez só)'],
          ['Dano massivo', '**60 ou mais** num golpe que zera: morte sem volta'], ['Recuperar', 'PV com cura, item ou hospital; PEA e PE no descanso']]) +
        sub('Curar') +
        tab(['Como', 'Cura', 'Custo'], [['Energia Reversa (PV)', '**1d20 + Jujutsu**', 'PEA igual ao que curou'], ['Energia Reversa (PE)', '**1d6 + Jujutsu**', '2x o que curou em PEA'],
          ['Mestiço com Liberação 5', 'troca até **20 PEA** por PV', ''], ['Maldição', 'troca PEA por PV (ação principal); Grau 4 até 5, Grau 3 até 15, Grau 2 até 20, Grau 1 até 25', ''],
          ['Restrição (sem energia)', '**2 PV** por turno (4 abaixo da metade)', '']]);
    }],
    ['cena', '造', 'Cenário', function () {
      return p('Quebrar algo: ataque (Físico ou Jujutsu) contra a DT. Se o dano de um golpe só passar do PV, quebrou.') +
        tab(['Coisa', 'DT', 'PV'], [['Janela', '6', '1'], ['Fita adesiva', '5', '1'], ['Corda fina', '6', '3'], ['Móvel (mesa, cadeira)', '9', '6'], ['Cadeado simples', '9', '5'], ['Parede de gesso', '10', '8'], ['Corda grossa', '10', '8'],
          ['Porta de madeira', '12', '12'], ['Grade leve', '12', '12'], ['Carro (lataria)', '13', '30'], ['Poste', '15', '22'], ['Corrente grossa', '15', '18'], ['Pilar de pedra', '16', '30'], ['Grade pesada', '16', '22'],
          ['Algemas', '17', '12'], ['Gaiola de metal', '17', '30'], ['Cofre pequeno', '18', '30'], ['Porta blindada', '18', '30']], 'lv-t-n') +
        tab(['Arma comum', 'DT', 'PV'], [['Leve de madeira', '10', '10'], ['Leve de metal', '10', '15'], ['Média de madeira', '12', '12'], ['Média de metal', '15', '20'], ['Pesada de madeira', '15', '15'], ['Pesada de metal', '18', '30']], 'lv-t-n') +
        p('Jogar alguém contra a parede pode dar dano a mais. Cobertura sobe a DT de quem te ataca.');
    }]
  ];
  APP.livroSecoes = SECOES.map(function (s) { return s[0]; });

  APP.telas.livro = function (r) {
    var at = SECOES.filter(function (s) { return s[0] === r.aba; })[0] || SECOES[0], logado = APP.estado.modo === 'ok';
    return '<div class="guia livro">' +
      '<h1 class="guia-t">Regras do livro</h1>' +
      '<p class="guia-i">Camellia RPG 2ª edição, resumido em tabelas. Na dúvida, vale o que o mestre decidir.</p>' +
      '<nav class="lv-nav" aria-label="Partes">' + SECOES.map(function (s) {
        return '<a class="chip' + (s === at ? ' on' : '') + '" href="#/livro/' + s[0] + '"' + (s === at ? ' aria-current="page"' : '') + '>' + h(s[2]) + '</a>';
      }).join('') + '</nav>' +
      U.cartao(at[1], h(at[2]), at[3](), 'lv-c') +
      '<p class="centro"><a class="bt fan" href="#/">' + (logado ? 'Voltar pras fichas' : 'Voltar pra entrada') + '</a></p></div>';
  };
})(window);
