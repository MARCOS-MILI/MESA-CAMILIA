/* Toque pra explicar: o que cada habilidade do sistema faz, em poucas linhas e com palavras próprias.
   geral: true quer dizer que é só a ideia, sem os números do livro (o mestre completa pelo site, em mesa/ajuda). */
(function (g) {
  'use strict';
  var APP = g.APP, A = APP.acoes, h = APP.h;

  var T = {
    /* Liberação de Energia */
    'm-liberacao-1': { t: 'Manipular energia amaldiçoada', x: 'A base de tudo. O personagem sente e controla a própria energia amaldiçoada: reforça o corpo, fortifica golpes e usa técnicas.' },
    'm-liberacao-2': { t: 'Punho Divergente', x: 'Golpe com impacto atrasado. Na hora: (Físico)d4. No começo da próxima vez do alvo: mais um impacto igual ao PEA que você pôs no golpe. Esse segundo não dá pra evitar se o soco acertou ou se ele bloqueou com o corpo. No site: marque Punho Divergente junto do Fortificar e ataque com o soco.' },
    'm-liberacao-3': { t: 'Propriedade de Aura', x: 'Custa 1 PM (escolha no cartão Propriedade de Aura, na aba Maestria). A energia ganha uma característica própria (elétrica, áspera, densa, explosiva) que vale nas técnicas de luta e não é segurada por reforço simples. O uso combina com o mestre. Se ela rouba vida, ponha a % no cartão: o golpe fortificado de contato devolve essa parte do dano em PV. Com +1 PT dá pra criar uma técnica simples ligada a ela.' },
    'm-liberacao-4': { t: 'Liberação Máxima', x: 'Uma vez por combate, com teste DT 15. A técnica gasta o dobro de PEA e PE, e todos os valores dela dobram (dano, alcance, duração). Liga no botão Liberação Máxima da aba Combate.' },
    'm-liberacao-5': { t: 'Domina a Energia Reversa', x: 'Pra quem tem Energia Reversa: cura os outros pelo toque e fere maldições (2d10 + Jujutsu, custa o mesmo em PEA; maldição leva o dobro, mestiço 1,5x). Mestiço não tem Energia Reversa: no lugar, troca até 20 PEA por PV, sem teste. No site: botões Curar o alvo e Energia positiva no cartão Golpe e no Agir com do mapa; Regenerar pro mestiço.' },
    'm-liberacao-6': { t: 'Técnica Máxima', x: 'Pede Liberação 6 e Grau 1 ou mais. Só uma por personagem, custa 2 PT. Gasta +8 PEA e +3 PE, tem recarga de 6 turnos e ganha +4 efeitos grátis.' },
    'm-liberacao-7': { t: 'Fast Casting', x: 'Pede Grau Especial e Jujutsu alto. Uma vez por combate: carregar e soltar a técnica no máximo no mesmo turno (recarga dobra), usar a mesma técnica várias vezes num teste só pagando metade, ou abrir a expansão por um instante só pro efeito imediato (custo dobrado, ninguém reage).' },

    /* Anti-Domínio */
    'm-antidominio-1': { t: 'Domínio Simples', x: '8 PEA e 2 PE por rodada. Cancela o acerto garantido: quem expandiu tem que rolar pra te acertar. Enquanto está ligado você não usa técnica. Ao desligar, 2 turnos de recarga.' },
    'm-antidominio-2': { t: 'Domínio Simples: Saque Rápido', x: 'Com o Domínio Simples ligado e uma arma cortante, ataca sozinho quem entra na área (+3 PE). Pra reagir a esse ataque, a DT é 18. Depois desliga e fica 4 turnos em recarga. O raio e os cortes crescem com o grau (Grau 4: 2 m e 1 corte). No site: botão Saque Rápido no Status (e no Agir com), com o Domínio Simples ligado e uma arma branca na Bolsa; corta todo mundo no raio.' },
    'm-antidominio-3': { t: 'Nova técnica anti-domínio', x: 'Escolhe mais uma técnica anti-domínio, por exemplo a Cesta de Vime Vazia (8 PEA e 2 PE por rodada, segura o efeito extra da expansão, mas não ataca nem usa técnica). No site: escolha na Maestria (Amplificação, Cesta de Vime ou Pétala Decadente) e o botão aparece no Status.' },
    'm-antidominio-4': { t: 'Domínio Simples: Lua Nebulosa', x: '+10 PEA além do custo. Reveste uma lâmina de energia e, se o inimigo está no raio, avança e corta com o dano da arma +10. Ao acertar, desliga e fica 4 turnos em recarga. No site: botão Lua Nebulosa, com alvo escolhido.' },
    'm-antidominio-5': { t: 'Saque Rápido: Luar da Noite', x: 'Defesa: dentro da área, ataque de energia contra você é desviado (como o Instinto Automático). Fora dela, o dano de energia cai pela metade. Custa o do Domínio Simples +2 PE por rodada. Recarga de 6 turnos. No site: botão Luar da Noite no Status, com o Domínio Simples ligado; o desvio e a metade saem sozinhos.' },
    'm-antidominio-6': { t: 'Nova técnica anti-domínio', x: 'Escolhe mais uma técnica anti-domínio da lista do livro (no site, na Maestria).', geral: true },
    'm-antidominio-7': { t: 'Saque Rápido no potencial máximo', x: 'O Saque Rápido no topo: 15 m de raio e 1d6 cortes críticos.' },

    /* Barreiras */
    'm-barreiras-1': { t: 'Barreira Simples', x: '4 PEA por turno, 5 m, DT 15 pra romper. Protege quem está dentro. Cada metro a menos: +1 na DT e -1 PEA (até +3); cada metro a mais, o contrário. No site: botão Barreira Simples no Status, com o campo dos metros; a peça ganha o anel no mapa e paga sozinha na sua vez.' },
    'm-barreiras-2': { t: 'Cortina', x: '6 PEA por turno, 30 m. Esconde a área de quem não é feiticeiro e faz noite, o que obriga maldição a aparecer. DT 18 do lado forte e 12 do fraco. Dá pra pôr condições por voto (quem é barrado por voto rompe com DT 20). No site: botão Cortina no Status (DT 18; o lado fraco e os votos ficam com o mestre).' },
    'm-barreiras-3': { t: 'Expansão de Domínio incompleta', x: 'Pede Semi-Grau 1. Ação completa, DT 18. A de efeito imediato vira só o domo preto (120% e acerto garantido, sem o efeito pronto). A de terreno tem o efeito, mas sem acerto garantido, com 20 m fixos. Custa mais PE que a completa.' },
    'm-barreiras-4': { t: 'Expansão de Domínio completa', x: 'Pede Grau Especial. Ação completa, DT 18. Acerto garantido (sem rolar, sem desvio) e 120% de potencial pro dono, e só ele usa técnica inata lá dentro. Efeito imediato: 16 PEA e 4 PE por turno. Terreno: 22 PEA e 6 PE por rodada. Raio de 40 m. Depois, 8 turnos sem técnica inata.' },
    'm-barreiras-5': { t: 'Barreira Vazia', x: '16 PEA e 2 PE por rodada. Uma dimensão vazia que você molda por dentro (mudar: Jujutsu DT 18). Não dá os bônus da expansão. No site: botão Barreira Vazia no Status, e Moldar rola o Jujutsu DT 18.' },
    'm-barreiras-6': { t: 'Barreira Pura', x: '25 PEA e 4 PE por rodada, 100 m, invisível. Não impede a passagem, mas o dano de espíritos lá dentro cai pela metade, e os testes de Jujutsu ficam 2 mais fáceis pra feiticeiros e 2 mais difíceis pra maldições. No site: botão Barreira Pura no Status; golpe de maldição em quem está dentro já sai pela metade.' },

    /* Shikigamis */
    'm-shikigami-1': { t: 'Criar shikigami simples [1]', x: 'Cria o primeiro shikigami, no estágio Simples. Invocar custa 6 PEA e 2 PE, e ele tem 1 ação. Se for destruído, fica 6 turnos sem voltar.' },
    'm-shikigami-2': { t: 'Evoluir pra complexo [1]', x: 'O shikigami 1 vira Complexo: +1 PA, mais PV e PE, 2 ações. Invocar passa a custar 10 PEA e 2 PE.' },
    'm-shikigami-3': { t: 'Criar shikigami simples [2]', x: 'Cria um segundo shikigami, no estágio Simples. Pede Grau 2.' },
    'm-shikigami-4': { t: 'Evoluir pra complexo [2]', x: 'O shikigami 2 vira Complexo. Pede Grau 2.' },
    'm-shikigami-5': { t: 'Evoluir pra massivo', x: 'Um dos shikigamis vira Massivo: ainda mais PV e PE, 3 ações. Invocar custa 16 PEA e 4 PE. Pede Grau 1.' },
    'm-shikigami-6': { t: 'Evoluir pra massivo', x: 'O outro shikigami também vira Massivo. Pede Grau Especial.' },

    /* condições */
    'c-imobilizado': { t: 'Imobilizado', x: 'Velocidade e deslocamento zero, não age. Todo dano nele é indefensável, inevitável e ganha +1 dado. No começo da rodada ele testa Físico pra se soltar (a DT é a de quem prendeu).' },
    'c-congelado': { t: 'Congelado', x: 'Velocidade e deslocamento zero, não age. Quem acerta põe +1d10 de impacto. No começo da rodada testa Físico DT 16 pra se soltar. Se estava Molhado, dura o dobro.' },
    'c-paralisado': { t: 'Paralisado', x: 'Igual ao Imobilizado (Velocidade zero, não age, +1 dado no dano nele), mas não tem teste pra sair: só quando a causa acaba.' },
    'c-anulado': { t: 'Anulado', x: 'Não é do livro, é do site. A energia dele está cortada: não usa técnica inata nem habilidade de Jujutsu. Ainda anda, soca e usa arma. Vem de técnica que anula (ex.: um campo que incapacita o Jujutsu).', geral: true },
    'c-agarrado': { t: 'Agarrado', x: 'Não é do livro, é do site. Preso pelo corpo de alguém: a peça não sai do lugar. Testa Físico pra se soltar. Vem da ação física Agarrar.', geral: true },
    'c-atordoado': { t: 'Atordoado', x: 'Velocidade -4. Todo teste de Agilidade (Desviar inclusive) é contra DT 20, não importa o ataque.' },
    'c-caido': { t: 'Derrubado', x: 'Velocidade -3. Pra levantar, gasta a ação complementar no começo da vez.' },
    'c-confuso': { t: 'Confuso', x: 'Velocidade -2. No começo da vez, Intelecto DT 14. Se falhar, o mestre rola 1d6: 1 ou 2 ataca um aliado, 3 ou 4 não faz nada, 5 ou 6 ataca o inimigo mais perto. No site: o teste e o 1d6 rolam sozinhos no começo da vez.' },
    'c-alucinado': { t: 'Alucinado', x: 'Age normal, mas no começo da vez testa Intelecto DT 15. Se falhar, age de forma errada (o mestre decide como). No site: o teste rola sozinho.' },
    'c-sufocando': { t: 'Sufocando', x: 'Não fala nem corre. No começo da vez, Físico DT 12, e a DT sobe 2 a cada teste. Com 3 falhas, desmaia (Inconsciente). No site: o teste rola sozinho e conta as falhas.' },
    'c-sembraco': { t: 'Sem braço', x: 'Perdeu um membro superior: -3 nos testes de Físico e no que usa os dois braços (o site desconta no Físico).' },
    'c-semperna': { t: 'Sem perna', x: 'Perdeu um membro inferior: Velocidade pela metade (arredonda pra cima) sem apoio.' },
    'c-selado': { t: 'Selado', x: 'Preso num selamento: não anda, não age, não reage. Só algo de fora tira.' },
    'c-lento': { t: 'Lento', x: 'Não é do livro, é do site: Velocidade -2. Serve pro Golpe Incapacitador (Velocidade -2 por 4 turnos) e pra técnica com Incapacitador.', geral: true },
    'c-amedrontado': { t: 'Amedrontado', x: '-1 em todos os testes até o medo passar. Se a habilidade não diz o tempo: até fugir, enfrentar o medo com um bom resultado, ou 3 turnos.' },
    'c-cego': { t: 'Cego', x: '-2 nos testes de percepção com Intelecto. Não vê o que está acontecendo.' },
    'c-envenenado': { t: 'Envenenado', x: '2d6 de dano no começo de cada vez e -2 nos testes de Físico. O Sangue Predador do Mestiço é 2d10 por turno, por 4 turnos.' },
    'c-sangrando': { t: 'Sangrando', x: 'Perde 2d6 PV no começo de cada vez até estabilizar: ação complementar, Intelecto DT 16. Dano perfurante deixa Sangrando por 3 turnos.' },
    'c-queimando': { t: 'Queimando', x: 'Dano de fogo no começo de cada vez até apagar: 1º grau 2d6, 2º grau 2d10, 3º grau 2d12. Ácido é 2d6+5. Dano explosivo deixa Queimando 3º grau por 3 turnos. Na técnica, o "Dano por turno" vira o dado do Queimando.' },
    'c-eletrificado': { t: 'Eletrificado', x: '2d8 de dano elétrico por turno. Roupa de metal dobra.' },
    'c-molhado': { t: 'Molhado', x: 'Fogo nele tira metade. Elétrico e gelo tiram 50% a mais. Deixa rastro. No site: o golpe com efeito de fogo, raio ou gelo e o dano por turno de Queimando e Eletrificado já saem com a conta.' },
    'c-surdo': { t: 'Surdo', x: 'Não ouve e falha em teste que precisa ouvir.' },
    'c-oculto': { t: 'Oculto', x: 'Os inimigos precisam passar em Intelecto (DT do ambiente) pra achar. Ataque de quem está oculto é ataque de oportunidade: não dá pra desviar e é crítico se acertar.' },
    'c-invisivel': { t: 'Invisível', x: 'Não dá pra ver sem habilidade especial. Ataque contra ele tem -4 (no site, +4 na DT). Ataque dele é de oportunidade.' },
    'c-inconsciente': { t: 'Inconsciente', x: 'Não age nem reage. Ataque contra ele tem +4 (no site, -4 na DT) e corpo a corpo que acerta é crítico. Acorda se levar dano.' },
    'c-desmaiado': { t: 'Desmaiado', x: 'PE chegou a 0. Desmaia por 2 rodadas e volta com metade do PE. Fica inconsciente: não age nem reage.' },
    'c-premorte': { t: 'Pré-Morte', x: 'PV chegou a 0: Reflexão Pré-Morte, inconsciente por 3 turnos. No começo de cada turno, Intelecto DT 18 pra voltar com o PV cheio (uma vez só). Só Humano e Shimuriano têm. Um golpe só de 60 ou mais mata direto. No site: o teste rola sozinho no começo da vez.' },

    /* golpe */
    'g-soco': { t: 'Soco', x: 'Ataque desarmado: (Físico)d4. Acerta se o ataque (2d10 + atributo) for igual ou maior que a Velocidade do alvo; aí ele pode reagir.' },
    'g-fortificar': { t: 'Fortificar', x: 'Gasta até 18 PEA pra reforçar o golpe. No punho, +1 dado a cada 6 PEA. Na arma, +1 dado a cada 9 PEA.' },
    'g-flash': { t: 'Flash Negro', x: 'Não é um botão: acontece sozinho quando um golpe fortificado (soco ou arma) tira crítico no acerto: 10+10 e, pela regra da mesa, 8+8 ou 9+9 (3% por golpe). O dano vira (3 × Liberação + PEA usado pra fortificar) × 2, no lugar do dano do golpe. O alvo perde 5 PE e você recupera 5. No primeiro da cena, 120% de potencial (+1 em todos os atributos) até o fim do combate. O primeiro da vida sobe 1 na Visualização da alma. Cada Flash Negro tira 1 turno de qualquer recarga sua. Técnica só dá Flash Negro se o mestre combinou (campo na aba Técnicas).' },
    'g-limax': { t: 'Liberação Máxima', x: 'Pede Liberação 4. Uma vez por combate. O botão já rola o teste (2d10 + Jujutsu contra DT 15): passou, liga; não passou, não liga e dá pra tentar de novo. Ligada, a técnica gasta o dobro de PEA e PE, e todos os valores dobram.' },
    'g-cura': { t: 'Cura reversa', x: 'Pra quem tem Energia Reversa. 1d20 + Jujutsu de PV, gastando o mesmo tanto em PEA. Ou 1d6 + Jujutsu de PE, gastando o dobro. Técnica em recarga ganha o botão Energia Reversa: Jujutsu DT 18 tira a recarga; falhou, Intelecto DT 19; falhou de novo, 12 turnos sem técnica e 18 sem domínio. Curandeiro soma 1d12 de graça (avançada 1d20, e cura os outros). Maldição e Mestiço com Liberação 5 têm o Regenerar: PEA vira PV, sem teste. Restrição Amaldiçoada regenera sozinha no começo da vez.' },
    'g-reacao': { t: 'Reações', x: 'Desviar: 2d10 + Agilidade. Bloquear: 2d10 + Físico. A DT é o resultado do ataque, e no empate a reação ganha. Contra-atacar e Intervir custam o próximo turno.' },
    'g-reforcar': { t: 'Reforçar', x: 'Reação passiva: reforça o corpo onde o golpe vai bater. 2d10 + Jujutsu contra o resultado do ataque: abaixo, até 5 PEA; empatado, até 10; acima, até 20; no crítico, até 25 e cada PEA tira 2 de dano. O PEA gasto é o dano que sai. Só falha na falha crítica. No site: aparece na reação depois que o golpe tirou PV, e o PV volta sozinho.' },
    'g-manobras': { t: 'Manobras', x: 'Ações do livro que pedem atributo mínimo e custam PE (Restrição Amaldiçoada usa todas). No site: as de golpe ficam em Manobra no próximo golpe (cartão Golpe e Agir com), as de reação aparecem junto do Desviar, e Hipervelocidade, Instinto Automático, Passos Fantasma e Dash ficam no Status. Usar uma manobra é ação completa.' },
    'g-imbuir': { t: 'Imbuir', x: 'Na arma amaldiçoada: até 18 PEA, +1 no acerto a cada 9. Não junta com o Fortificar. No site: o controle Imbuir aparece quando tem arma amaldiçoada na Bolsa e paga a cada golpe com ela.' },

    /* técnicas e limitações */
    't-base': { t: 'Técnica', x: 'Criar custa 1 PT. Base: 10 PEA, 1 PE, 2 m, 2 turnos e 2 efeitos grátis. Cada efeito a mais pede uma limitação. Os PT vêm da Liberação (1 PT por nível).' },
    't-alcance': { t: 'Alcance e Duração', x: 'Cada Aumentar Alcance dá +2 m. Cada Aumentar Duração dá +2 turnos. Os dois contam como efeito.' },
    't-melhoria': { t: 'Melhoria', x: 'Gasta +1 PT na técnica pra ganhar 1 efeito grátis (ou tirar uma limitação).' },
    't-max': { t: 'Técnica Máxima', x: 'Liberação 6 e Grau 1 ou mais. Só uma, 2 PT. +8 PEA, +3 PE, recarga de 6 turnos e +4 efeitos grátis.' },
    't-reversao': { t: 'Reversão', x: 'Versão invertida da técnica, feita com Energia Reversa. Custa 1 PT e precisa ter Energia Reversa.' },
    'l-custo': { t: 'Custo de energia', x: 'A técnica gasta mais PEA: +4 na primeira, +2 em cada uma depois. Libera +1 efeito cada.' },
    'l-exaustao': { t: 'Exaustão', x: 'A técnica gasta mais PE: +2 na primeira, +1 depois. Libera +1 efeito cada.' },
    'l-drenagem': { t: 'Drenagem', x: 'Enquanto a técnica dura, gasta PEA todo turno: 2 na primeira, +1 depois. Libera +1 efeito cada.' },
    'l-recarga': { t: 'Recarga', x: 'Depois de usar, espera turnos pra usar de novo: 2 na primeira, +1 depois. Libera +1 efeito cada.' },
    'l-outras': { t: 'Outras limitações', x: 'Personalizada: um custo ou condição que o mestre aprova (ex.: perder PV). Instável: pode sair do controle e pegar aliados. Dependência: só funciona se outra coisa já aconteceu. Cada uma libera +1 efeito.' }
  };
  var GRUPOS = {
    cond: { t: 'Condições', k: ['c-imobilizado', 'c-congelado', 'c-paralisado', 'c-agarrado', 'c-anulado', 'c-atordoado', 'c-caido', 'c-confuso', 'c-alucinado', 'c-sufocando', 'c-lento', 'c-amedrontado', 'c-cego', 'c-envenenado', 'c-sangrando', 'c-queimando', 'c-eletrificado', 'c-molhado', 'c-surdo', 'c-oculto', 'c-invisivel', 'c-sembraco', 'c-semperna', 'c-selado', 'c-inconsciente', 'c-desmaiado', 'c-premorte'] },
    golpe: { t: 'Golpe', k: ['g-soco', 'g-fortificar', 'g-imbuir', 'g-flash', 'g-limax', 'g-cura', 'g-reacao', 'g-reforcar', 'g-manobras'] },
    tec: { t: 'Técnicas', k: ['t-base', 't-alcance', 't-melhoria', 't-max', 't-reversao'] },
    lim: { t: 'Limitações', k: ['l-custo', 'l-exaustao', 'l-drenagem', 'l-recarga', 'l-outras'] }
  };
  APP.AJUDA = T;

  /* botão "?" pra pôr no canto de um cartão ou do lado de um título */
  APP.ui.q = function (v, rot) {
    return '<button class="q-bt" data-a="ajuda" data-v="' + h(v) + '" aria-label="O que é ' + h(rot || '') + '">?</button>';
  };

  function texto(k) { var m = APP.estado.ajuda || {}; return typeof m[k] === 'string' && m[k].trim() ? m[k] : null; }

  APP.folhas.ajuda = function (F) {
    var gr = GRUPOS[F.grupo], ks = gr ? gr.k : [F.k];
    var corpo = ks.filter(function (k) { return T[k]; }).map(function (k) {
      var e = T[k], mestre = texto(k);
      var tag = mestre ? ' <i class="tag">do mestre</i>' : '';
      return '<section class="aj" data-key="aj' + h(k) + '">' + (gr ? '<h4>' + h(e.t) + tag + '</h4>' : tag ? '<h4>' + tag + '</h4>' : '') +
        '<p>' + h(mestre || e.x).replace(/\n/g, '<br>') + '</p>' +
        (!mestre && e.geral ? '<p class="nota mini">Resumo geral, sem os números do livro.' + (APP.gm ? ' Toque em Completar pra pôr a regra da mesa.' : ' O mestre pode completar.') + '</p>' : '') +
        (APP.gm ? '<button class="bt link" data-a="ajuda-editar" data-v="' + h(k) + '">' + (mestre ? 'Mudar' : 'Completar') + '</button>' : '') + '</section>';
    }).join('');
    return '<h3 class="folha-t">' + h(gr ? gr.t : (T[F.k] || {}).t || 'Ajuda') + '</h3><div class="ajs">' + corpo + '</div>';
  };
  APP.folhas['ajuda-editar'] = function (F) {
    var e = T[F.k] || {}, atual = texto(F.k);
    return '<h3 class="folha-t">' + h(e.t) + '</h3>' +
      '<p class="nota mini">O que você escrever aqui aparece pra mesa toda no lugar do resumo.</p>' +
      '<textarea class="in" id="aj-txt" rows="6">' + h(atual || e.x || '') + '</textarea>' +
      '<div class="linha"><button class="bt fan" data-a="ajuda-voltar">Cancelar</button><button class="bt pri" data-a="ajuda-salvar">Salvar</button></div>' +
      (atual ? '<button class="bt link" data-a="ajuda-padrao">Voltar ao resumo padrão</button>' : '');
  };

  A.ajuda = function (v) {
    v = String(v || '');
    APP.abrir(v.indexOf('g:') === 0 ? { tipo: 'ajuda', grupo: v.slice(2) } : { tipo: 'ajuda', k: v });
  };
  A['ajuda-editar'] = function (k) { if (APP.gm) APP.abrir({ tipo: 'ajuda-editar', k: k, volta: APP.estado.folha }); };
  A['ajuda-voltar'] = function () { var F = APP.estado.folha; APP.abrir(F && F.volta ? F.volta : null); };
  function gravar(k, v) {
    var F = APP.estado.folha, o = {}; o[k] = v;
    APP.estado.ajuda = Object.assign({}, APP.estado.ajuda); if (v === null) delete APP.estado.ajuda[k]; else APP.estado.ajuda[k] = v;
    APP.abrir(F && F.volta ? F.volta : null);
    APP.banco.ajuda(o).then(function () { APP.toast(v === null ? 'Voltou ao resumo padrão.' : 'Explicação salva pra mesa.'); },
      function (e) { APP.toast('Não salvou: ' + (e.code || e.message)); });
  }
  A['ajuda-salvar'] = function () {
    var F = APP.estado.folha, el = APP.$('#aj-txt'); if (!F || !el || !APP.gm) return;
    gravar(F.k, el.value.trim().slice(0, 1500) || null);
  };
  A['ajuda-padrao'] = function () { var F = APP.estado.folha; if (F && APP.gm) gravar(F.k, null); };
})(window);
