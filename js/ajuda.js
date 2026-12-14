/* Toque pra explicar: o que cada habilidade do sistema faz, em poucas linhas e com palavras próprias.
   geral: true quer dizer que é só a ideia, sem os números do livro (o mestre completa pelo site, em mesa/ajuda). */
(function (g) {
  'use strict';
  var APP = g.APP, A = APP.acoes, h = APP.h;

  var T = {
    /* Liberação de Energia */
    'm-liberacao-1': { t: 'Manipular energia amaldiçoada', x: 'A base de tudo. O personagem sente e controla a própria energia amaldiçoada: reforça o corpo, fortifica golpes e usa técnicas.' },
    'm-liberacao-2': { t: 'Punho Divergente', x: 'Golpe em que a energia amaldiçoada chega um instante depois do punho. O alvo leva o soco e, logo depois, um segundo impacto de energia.', geral: true },
    'm-liberacao-3': { t: 'Propriedade de Aura', x: 'A energia do personagem ganha uma característica própria (por exemplo cortante, elétrica, pesada), que aparece na aura e nos golpes. Nesta mesa custa 1 PM a mais pra pegar.', geral: true },
    'm-liberacao-4': { t: 'Liberação Máxima', x: 'Uma vez por combate, com teste DT 15. A técnica gasta o dobro de PEA e PE, e todos os valores dela dobram (dano, alcance, duração). Liga no botão Liberação Máxima da aba Combate.' },
    'm-liberacao-5': { t: 'Domina a Energia Reversa', x: 'Pra quem tem Energia Reversa: passa a controlar ela de vez, curando com mais facilidade. Mestiço não tem Energia Reversa; no lugar, ganha a Regeneração Própria na Liberação 5 (troca até 20 PEA por PV, sem teste).', geral: true },
    'm-liberacao-6': { t: 'Técnica Máxima', x: 'Pede Liberação 6 e Grau 1 ou mais. Só uma por personagem, custa 2 PT. Gasta +8 PEA e +3 PE, tem recarga de 6 turnos e ganha +4 efeitos grátis.' },
    'm-liberacao-7': { t: 'Fast Casting', x: 'Usar técnicas mais rápido que o normal, quase sem preparo. Pede Grau Especial e 5 em Jujutsu.', geral: true },

    /* Anti-Domínio */
    'm-antidominio-1': { t: 'Domínio Simples', x: 'Cria uma área pequena em volta do personagem que anula o acerto garantido de uma Expansão de Domínio enquanto ele estiver dentro dela.', geral: true },
    'm-antidominio-2': { t: 'Domínio Simples: Saque Rápido', x: 'Domínio Simples feito pra contra-atacar: o que entra na área é atacado na hora, de forma automática.', geral: true },
    'm-antidominio-3': { t: 'Nova técnica anti-domínio', x: 'Escolhe mais uma técnica anti-domínio da lista do livro.', geral: true },
    'm-antidominio-4': { t: 'Domínio Simples: Lua Nebulosa', x: 'Variação mais avançada do Domínio Simples.', geral: true },
    'm-antidominio-5': { t: 'Saque Rápido: Luar da Noite', x: 'Versão mais forte do Saque Rápido.', geral: true },
    'm-antidominio-6': { t: 'Nova técnica anti-domínio', x: 'Escolhe mais uma técnica anti-domínio da lista do livro.', geral: true },
    'm-antidominio-7': { t: 'Saque Rápido no potencial máximo', x: 'O Saque Rápido no nível mais alto que existe.', geral: true },

    /* Barreiras */
    'm-barreiras-1': { t: 'Barreira Simples', x: 'Levanta uma barreira básica pra fechar ou proteger uma área.', geral: true },
    'm-barreiras-2': { t: 'Cortina', x: 'Cria a cortina, o véu escuro que esconde a área de quem está fora. Dá pra pôr condições de quem entra e quem sai.', geral: true },
    'm-barreiras-3': { t: 'Expansão de Domínio incompleta', x: 'Abre o domínio sem fechar a barreira. A técnica ganha força dentro dele, mas sem o acerto garantido completo. Pede Semi-Grau 1.', geral: true },
    'm-barreiras-4': { t: 'Expansão de Domínio completa', x: 'O domínio completo: prende quem está dentro e a técnica acerta garantido. Pede Grau Especial.', geral: true },
    'm-barreiras-5': { t: 'Barreira Vazia', x: 'Barreira contra domínio: cria um espaço vazio em volta do usuário que segura o acerto garantido de um domínio inimigo.', geral: true },
    'm-barreiras-6': { t: 'Barreira Pura', x: 'O nível mais alto de barreira.', geral: true },

    /* Shikigamis */
    'm-shikigami-1': { t: 'Criar shikigami simples [1]', x: 'Cria o primeiro shikigami, no estágio Simples. Invocar custa 6 PEA e 2 PE, e ele tem 1 ação. Se for destruído, fica 6 turnos sem voltar.' },
    'm-shikigami-2': { t: 'Evoluir pra complexo [1]', x: 'O shikigami 1 vira Complexo: +1 PA, mais PV e PE, 2 ações. Invocar passa a custar 10 PEA e 2 PE.' },
    'm-shikigami-3': { t: 'Criar shikigami simples [2]', x: 'Cria um segundo shikigami, no estágio Simples. Pede Grau 2.' },
    'm-shikigami-4': { t: 'Evoluir pra complexo [2]', x: 'O shikigami 2 vira Complexo. Pede Grau 2.' },
    'm-shikigami-5': { t: 'Evoluir pra massivo', x: 'Um dos shikigamis vira Massivo: ainda mais PV e PE, 3 ações. Invocar custa 16 PEA e 4 PE. Pede Grau 1.' },
    'm-shikigami-6': { t: 'Evoluir pra massivo', x: 'O outro shikigami também vira Massivo. Pede Grau Especial.' },

    /* condições */
    'c-imobilizado': { t: 'Imobilizado', x: 'Velocidade e deslocamento zero, não age. Todo dano nele é indefensável, inevitável e ganha +1 dado. No começo da rodada ele testa Físico pra se soltar.' },
    'c-anulado': { t: 'Anulado', x: 'A energia dele está cortada: não usa técnica inata nem habilidade de Jujutsu. Ainda anda, soca e usa arma. Vem de técnica que anula (ex.: um campo que incapacita o Jujutsu).', geral: true },
    'c-agarrado': { t: 'Agarrado', x: 'Preso pelo corpo de alguém: a peça não sai do lugar. Testa Físico pra se soltar. Vem da ação física Agarrar.', geral: true },
    'c-atordoado': { t: 'Atordoado', x: 'Zonzo: perde ações ou age mal enquanto durar.', geral: true },
    'c-caido': { t: 'Caído', x: 'No chão. Levantar gasta ação e fica mais fácil de acertar.', geral: true },
    'c-cego': { t: 'Cego', x: 'Não enxerga: erra mais e não vê os ataques vindo.', geral: true },
    'c-envenenado': { t: 'Envenenado', x: 'Leva dano de veneno a cada turno enquanto durar. O Sangue Predador do Mestiço é 2d10 por turno, por 4 turnos.', geral: true },
    'c-sangrando': { t: 'Sangrando', x: 'Perde PV a cada turno até estancar.', geral: true },
    'c-queimando': { t: 'Queimando', x: 'Leva dano de fogo a cada turno até apagar.', geral: true },
    'c-amedrontado': { t: 'Amedrontado', x: 'Com medo: vai pior nos testes e evita chegar perto do que dá medo.', geral: true },
    'c-lento': { t: 'Lento', x: 'Velocidade menor: age depois e anda menos.', geral: true },
    'c-desmaiado': { t: 'Desmaiado', x: 'PE chegou a 0. Desmaia por 2 rodadas e volta com metade do PE.' },
    'c-premorte': { t: 'Pré-Morte', x: 'PV chegou a 0: Reflexão Pré-Morte, 3 turnos. Só Humano e Shimuriano têm. Um golpe só de 60 ou mais mata direto.' },

    /* golpe */
    'g-soco': { t: 'Soco', x: 'Ataque desarmado: (Físico)d4. Acerta se o ataque (2d10 + atributo) for igual ou maior que a Velocidade do alvo; aí ele pode reagir.' },
    'g-fortificar': { t: 'Fortificar', x: 'Gasta até 18 PEA pra reforçar o golpe. No punho, +1 dado a cada 6 PEA. Na arma, +1 dado a cada 9 PEA.' },
    'g-flash': { t: 'Flash Negro', x: 'O golpe em que a energia acerta junto com o impacto, sem atraso. O dano vira (3 × Liberação + PEA usado pra fortificar) × 2.' },
    'g-limax': { t: 'Liberação Máxima', x: 'Pede Liberação 4. Uma vez por combate, com teste DT 15: a técnica gasta o dobro de PEA e PE, e todos os valores dobram.' },
    'g-cura': { t: 'Cura reversa', x: 'Pra quem tem Energia Reversa. 1d20 + Jujutsu de cura, gastando o mesmo tanto em PEA. Ou 1d6 + Jujutsu, gastando o dobro.' },
    'g-reacao': { t: 'Reações', x: 'Desviar: 2d10 + Agilidade. Bloquear: 2d10 + Físico. A DT é o resultado do ataque, e no empate a reação ganha. Contra-atacar e Intervir custam o próximo turno.' },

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
    cond: { t: 'Condições', k: ['c-imobilizado', 'c-agarrado', 'c-anulado', 'c-atordoado', 'c-caido', 'c-cego', 'c-envenenado', 'c-sangrando', 'c-queimando', 'c-amedrontado', 'c-lento', 'c-desmaiado', 'c-premorte'] },
    golpe: { t: 'Golpe', k: ['g-soco', 'g-fortificar', 'g-flash', 'g-limax', 'g-cura', 'g-reacao'] },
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
