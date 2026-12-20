/* Combate ao vivo pra todo mundo: vez de quem (botão no canto), alvo com a DT pra acertar (só quem está no mapa),
   reação de quem foi atacado (Desviar ou Bloquear) e aviso no topo quando alguém rola.
   No mapa: tocar numa peça abre o que dá pra fazer nela, e cada rolagem aparece grande no meio (palco),
   com efeito pelo tipo de habilidade e um rastro de quem fez até quem levou. */
(function (g) {
  'use strict';
  var APP = g.APP, R = g.REGRAS, D = g.DADOS, A = APP.acoes, U = APP.ui, h = APP.h, n = R.n;
  var $ = APP.$;

  function C() { var c = APP.estado.combate; return c && c.ordem && c.ordem.length ? c : null; }
  function eu() { return APP.estado.user ? APP.estado.user.uid : ''; }
  function nomeIni(o) { return APP.gm && APP.mestre.nomes[o.id] ? APP.mestre.nomes[o.id] : (APP.ficha(o.id) ? APP.nome(APP.ficha(o.id), o.id) : o.nome); }
  /* fichas deste aparelho que a pessoa controla (jogador: as dele; mestre: todas) */
  function controla(id) { var f = APP.ficha(id); return !!f && APP.pode(f); }
  function minhaVez(o) { var f = o && APP.ficha(o.id); return !!f && f.dono === eu() && (f.tipo === 'pj' || APP.gm); }

  /* ---------- quem pode ser alvo e a DT: só quem está no mapa ---------- */
  function pecas() {
    var T = APP.estado.tokens || {};
    /* objeto do mestre não é alvo, e o jogador não alcança o que está na névoa */
    return Object.keys(T).map(function (k) { return { tk: k, t: T[k] }; })
      .filter(function (o) { return o.t.tipo !== 'obj' && (APP.gm || (!o.t.oculto && (!APP.naNevoa || (o.t.dono === eu() && !APP.visaoJog) || !APP.naNevoa(o.t)))); })
      .sort(function (a, b) { return (a.t.em || 0) - (b.t.em || 0); });
  }
  /* peça do mapa de uma ficha (ou "tk:ID" pra peça avulsa) */
  APP.pecaDe = function (aid) {
    if (!aid) return null;
    var T = APP.estado.tokens || {};
    if (String(aid).indexOf('tk:') === 0) { var k = String(aid).slice(3); return T[k] ? { tk: k, t: T[k] } : null; }
    return pecas().filter(function (o) { return o.t.ficha === aid; })[0] || null;
  };
  APP.alvos = function (id) {
    var l = [], visto = {};
    pecas().forEach(function (o) {
      var t = o.t, aid = t.ficha || 'tk:' + o.tk;
      if (aid === id || visto[aid]) return; visto[aid] = true;
      var f = t.ficha && APP.ficha(t.ficha);
      l.push({ id: aid, tk: o.tk, nome: f ? APP.nome(f, t.ficha) : (t.nome || 'Peça'), pub: String(t.nome || (f && f.d.nome) || 'Peça').slice(0, 40), dt: APP.dtDe(aid) });
    });
    return l;
  };
  /* DT pra acertar = Velocidade do alvo com as condições (0 se Imobilizado, -3 se Derrubado...). Sem ver a ficha, usa a que a peça carrega ou a da iniciativa. */
  APP.dtDe = function (aid) {
    var f = APP.ficha(aid);
    if (f) return R.velAtual(f.d, APP.c(aid).vel);
    var p = APP.pecaDe(aid);
    if (p && typeof p.t.dt === 'number') return p.t.dt;
    var o = (C() ? C().ordem : []).filter(function (x) { return x.id === aid; })[0];
    return o ? n(o.vel) : null;
  };
  function preso(aid) {
    var f = APP.ficha(aid); if (f) return !!(f.d.cond && f.d.cond.imobilizado);
    var p = APP.pecaDe(aid); return !!(p && p.t.preso === true);
  }
  /* alvo escolhido por esta ficha: {id, nome, dt} ou null */
  APP.alvoDe = function (id) {
    var E = APP.estado, aid = (E.alvos || {})[id]; if (!aid) return null;
    var a = APP.alvos(id).filter(function (x) { return x.id === aid; })[0]; if (!a) return null;
    var outra = (E.dtOutra || {})[id];
    return { id: a.id, tk: a.tk, nome: a.nome, pub: a.pub, dt: outra !== undefined && outra !== null ? outra : a.dt, propria: a.dt, outra: outra !== undefined && outra !== null };
  };

  /* cartão Alvo na aba Combate */
  APP.abas.alvo = function (id) {
    var l = APP.alvos(id);
    if (!l.length) return U.cartao('的', 'Alvo', '<p class="nota">Só dá pra atacar quem está no mapa. Ponha as peças no mapa e escolha aqui, ou toque direto na peça lá no mapa.</p><a class="bt fan mini" href="#/mapa">Abrir o mapa</a>', 'alvo-cartao');
    var a = APP.alvoDe(id), sel = a ? a.id : '';
    var chips = '<button class="chip' + (sel ? '' : ' on') + '" data-a="alvo" data-v="">Ninguém</button>' + l.map(function (x) {
      return '<button class="chip alvo-c' + (x.id === sel ? ' on' : '') + '" data-a="alvo" data-v="' + h(x.id) + '" data-key="al' + h(x.id) + '">' + h(x.nome) +
        (x.dt !== null ? ' <small>DT ' + x.dt + '</small>' : '') + '</button>';
    }).join('');
    var corpo = '<div class="chips alvos">' + chips + '</div>';
    if (a) {
      corpo += '<div class="dt-l"><p><span>DT pra acertar</span><b>' + (a.dt === null ? '?' : a.dt) + '</b><small>' +
        (a.outra ? 'combinada com o mestre' : preso(a.id) ? h(a.nome) + ' está Imobilizado' : a.dt === null ? 'velocidade desconhecida' : 'velocidade de ' + h(a.nome)) + '</small></p>' +
        '<label class="campo curto"><span>Outra DT</span><input class="in" type="text" inputmode="numeric" data-a-mudar="dt-outra" value="' + (a.outra ? a.dt : '') + '" placeholder="—"></label></div>' +
        (preso(a.id) ? '<p class="nota">Imobilizado: o ataque acerta sozinho, ele não pode reagir e o dano ganha +1 dado.</p>' : '') +
        APP.atkChips(id) +
        '<p class="nota mini">Agora golpe e técnica de ataque viram ataque completo em ' + h(a.nome) + ': rola o acerto contra a DT e, se acertar, rola o dano e já tira da ficha dele, com condição e dano por turno. Ele ainda pode desviar ou bloquear. Os testes de atributo saem como ataque sem dano.</p>';
    } else corpo += '<p class="nota mini">Escolha quem atacar (só quem está no mapa) pra ver a DT. O ataque é 2d10 + atributo e acerta com a Velocidade do alvo ou mais.</p>';
    return U.cartao('的', 'Alvo', corpo, 'alvo-cartao', U.q('g-reacao', 'reações'));
  };
  A.alvo = function (v, x, el) {
    var E = APP.estado, id = APP.fichaDe(el);
    E.alvos = Object.assign({}, E.alvos); E.dtOutra = Object.assign({}, E.dtOutra);
    if (v) E.alvos[id] = v; else delete E.alvos[id];
    delete E.dtOutra[id];
    APP.render();
  };
  A['dt-outra'] = function (v, x, el) {
    var E = APP.estado, id = APP.fichaDe(el), s = String(v || '').trim();
    E.dtOutra = Object.assign({}, E.dtOutra);
    if (s === '' || !isFinite(Number(s))) delete E.dtOutra[id]; else E.dtOutra[id] = Math.max(0, Math.round(Number(s)));
    APP.render();
  };
  /* opções de rolagem com o alvo: ataque leva a DT; dano e técnica só marcam em quem. Vai pra mesa o nome que todos veem. */
  APP.comAlvo = function (id, acao, opt) {
    var a = APP.alvoDe(id); opt = opt || {}; opt.acao = acao;
    if (a) opt.alvo = acao === 'ataque' ? { id: a.id, nome: a.pub, dt: a.dt === null ? undefined : a.dt } : { id: a.id, nome: a.pub };
    return opt;
  };

  /* chave de uma rolagem, igual em todo aparelho (o id do banco só existe depois de gravar) */
  function chave(r) { return String(r.uid || '').replace(/\W/g, '').slice(0, 16) + '_' + n(r.em); }
  APP.marca = chave;
  /* a reação (Desviar, Bloquear) e o dano que entra sozinho no alvo ficam no ataque.js */

  /* ---------- aviso no topo quando alguém rola ---------- */
  var vistos = null, tPop;
  APP.aoRolagens = function (l) {
    if (!vistos) { vistos = {}; l.forEach(function (r) { vistos[chave(r)] = true; }); return; }
    var novos = l.filter(function (r) { var k = chave(r); var nv = !vistos[k]; vistos[k] = true; return nv && r.uid !== eu(); });
    if (!novos.length) return;
    novos.sort(function (a, b) { return b.em - a.em; });
    novos.forEach(function (x) { if (APP.resolver) APP.resolver(x); });
    /* Vampirismo e compra da loja só vão pro histórico (e pro aviso de quem cura), não cobrem o golpe no meio da tela */
    novos = novos.filter(function (x) { return x.acao !== 'vamp' && x.acao !== 'compra'; });
    if (!novos.length) { APP.render(); return; }
    /* no meio da tela, o golpe que este aparelho tem que responder (área: vários de uma vez), senão o mais novo */
    var r = novos.filter(function (x) { return APP.pendente && APP.pendente(x); })[0] || novos[0], meu = !!(APP.pendente && APP.pendente(r));
    if (APP.palco(r, { meu: meu, mais: novos.length - 1 })) { if (meu && navigator.vibrate) try { navigator.vibrate([60, 40, 60]); } catch (e) { } return; }
    var E = APP.estado, antes = E.pop && E.pop.r !== r ? E.pop.mais + 1 : 0;
    E.pop = { r: r, mais: novos.length - 1 + antes, meu: meu };
    APP.efeito(r.critico ? 'flash' : meu ? 'dano' : 'rolar');
    if (meu && navigator.vibrate) try { navigator.vibrate([60, 40, 60]); } catch (e) { }
    clearTimeout(tPop); tPop = setTimeout(function () { fecharPop(); APP.render(); }, meu ? 25000 : 7000);
  };
  APP.fecharPop = function (k) { fecharPop(k); };
  function fecharPop(k) {
    var E = APP.estado;
    if (E.pop && (!k || chave(E.pop.r) === k)) { E.pop = null; clearTimeout(tPop); }
    if (k && E.palco && chave(E.palco.r) === k) E.palco.meu = false;
  }
  APP.popHtml = function () {
    var P = APP.estado.pop; if (!P || APP.estado.modo !== 'ok') return '';
    var r = P.r;
    return '<div class="pop-c rol' + (r.critico ? ' crit' : '') + (P.meu ? ' meu' : '') + '" data-key="p' + h(chave(r)) + '">' +
      '<button class="pop-v" data-a="pop-ver">' + APP.rolTot(r) +
      '<span class="rol-txt"><b>' + h(r.quem) + '</b> <span>' + h(r.titulo) + '</span>' + APP.rolAlvo(r) +
      (APP.golpeResumo && APP.golpeResumo(r) ? '<small class="rol-g">' + h(APP.golpeResumo(r)) + '</small>' : '') +
      (r.efeito ? '<small class="rol-ef">' + h(r.efeito) + '</small>' : '') + (P.mais ? '<small>+' + P.mais + ' rolage' + (P.mais > 1 ? 'ns' : 'm') + '</small>' : '') + '</span></button>' +
      '<button class="pop-x" data-a="pop-fechar" aria-label="Fechar">×</button>' +
      (P.meu ? APP.reacaoHtml(r) : '') + '</div>';
  };
  A['pop-ver'] = function () {
    var P = APP.estado.pop; if (!P) return;
    fecharPop();
    APP.abrir({ tipo: 'rolagem', r: P.r, critico: P.r.critico, outro: true });
  };
  A['pop-fechar'] = function () { fecharPop(); APP.render(); };

  /* ---------- vez de quem ---------- */
  APP.aoCombate = function (c, antes) {
    if (!c || !c.ordem || !c.ordem.length) return;
    var o = c.ordem[n(c.turno)], oa = antes && antes.ordem && antes.ordem[n(antes.turno)];
    if (o && minhaVez(o) && (!oa || oa.id !== o.id || n(antes.rodada) !== n(c.rodada))) {
      setTimeout(function () { APP.toast('Sua vez: ' + nomeIni(o) + '!'); }, 30);
      if (navigator.vibrate) try { navigator.vibrate(80); } catch (e) { }
    }
  };
  APP.vezHtml = function () {
    var c = C(), r = APP.rota(); if (!c || APP.estado.modo !== 'ok' || r.tela === 'cel') return '';
    var o = c.ordem[n(c.turno)] || c.ordem[0], minha = minhaVez(o);
    var fim = APP.gm && o && APP.vezTerminou && APP.vezTerminou(o.id);
    return '<button class="vez-b' + (minha ? ' minha' : '') + '" data-a="vez-ver" data-key="vz"><i aria-hidden="true">巡</i><span><small>Rodada ' + n(c.rodada, 1) + (fim ? ' · terminou a vez' : '') + '</small><b>' +
      (minha ? 'Sua vez: ' : 'Vez de ') + h(nomeIni(o)) + '</b></span></button>';
  };
  A['vez-ver'] = function () { APP.abrir({ tipo: 'mesa-viva' }); };
  /* no mapa a iniciativa fica no canto de cima: toca pra abrir a ordem; tocar em alguém leva o mapa até a peça */
  APP.iniMapaHtml = function () {
    var c = C(); if (!c || APP.estado.modo !== 'ok') return '';
    var E = APP.estado, t = n(c.turno), o = c.ordem[t] || c.ordem[0], minha = minhaVez(o), ab = !!E.iniMapa;
    var html = '<div class="tab-ini tab-ui' + (ab ? ' aberta' : '') + '" data-key="tini">' +
      '<button class="tab-ini-b' + (minha ? ' minha' : '') + '" data-a="ini-mapa" aria-expanded="' + ab + '"><i aria-hidden="true">巡</i><span><small>Rodada ' + n(c.rodada, 1) + ' · iniciativa</small><b>' +
      (minha ? 'Sua vez: ' : 'Vez de ') + h(nomeIni(o)) + '</b></span></button>';
    if (ab) {
      html += '<ol class="tab-ini-l">' + c.ordem.map(function (x, i) {
        var p = APP.pecaDe(x.id), foto = p && APP.img(p.t.foto), nm = nomeIni(x);
        return '<li data-key="im' + h(x.id) + '"><button class="' + (i === t ? 'vez' : '') + (minhaVez(x) ? ' eu' : '') + '" data-a="ini-ir" data-v="' + h(x.id) + '"' + (p ? '' : ' disabled') + '>' +
          '<span class="ini-n">' + (i + 1) + '</span><span class="tab-ini-f">' + (foto ? '<img src="' + foto + '" alt="">' : h(String(nm).charAt(0).toUpperCase())) + '</span>' +
          '<b>' + h(nm) + '</b><small>' + n(x.vel) + '</small></button></li>';
      }).join('') + '</ol>' + (APP.gm && A['ini-prox'] ? '<button class="bt mini pri" data-a="ini-prox">Próximo turno</button>' : '');
    }
    return html + '</div>';
  };
  A['ini-mapa'] = function () { APP.estado.iniMapa = !APP.estado.iniMapa; APP.render(); };
  APP.folhas['mesa-viva'] = function () {
    var E = APP.estado, c = C(), html = '<h3 class="folha-t">' + (c ? 'Combate <small>rodada ' + n(c.rodada, 1) + '</small>' : 'Mesa ao vivo') + '</h3>';
    if (c) {
      html += '<ol class="ini">' + c.ordem.map(function (o, i) {
        return '<li class="ini-i' + (i === n(c.turno) ? ' vez' : '') + '" data-key="v' + h(o.id) + '"><span class="ini-n">' + (i + 1) + '</span>' +
          '<div class="ini-t"><b>' + h(nomeIni(o)) + '</b>' + (minhaVez(o) ? '<small>você</small>' : '') + '</div><span class="ini-vel-l">' + n(o.vel) + '</span></li>';
      }).join('') + '</ol><p class="nota mini">Ordem pela Velocidade, a maior age primeiro.</p>';
      if (APP.gm && A['ini-prox']) html += '<button class="bt pri" data-a="ini-prox">Próximo turno</button>';
    } else html += '<p class="nota">Sem combate agora.</p>';
    return html + '<h4 class="folha-sub">Últimas rolagens</h4>' + APP.feed(E.rolagens, 25);
  };

  /* cartão com as últimas rolagens na aba Combate */
  APP.abas.mesaViva = function () {
    return U.cartao('賽', 'Rolagens da mesa', APP.feed(APP.estado.rolagens, 5) + '<button class="bt fan mini" data-a="vez-ver">Ver tudo</button>');
  };

  /* ---------- efeito pelo tipo de habilidade ---------- */
  /* tema: kanji grande no palco e a cor e o jeito das partículas (CSS .t-TEMA) */
  var TEMAS = {
    flash: { k: '黒閃', nome: 'Flash Negro' }, desvio: { k: '避', nome: 'Desvio' }, bloqueio: { k: '盾', nome: 'Bloqueio' },
    corrente: { k: '鎖', nome: 'Correntes' }, espinho: { k: '棘', nome: 'Espinhos' }, sangue: { k: '血', nome: 'Sangue' },
    fogo: { k: '炎', nome: 'Fogo' }, gelo: { k: '氷', nome: 'Gelo' }, raio: { k: '雷', nome: 'Raio' }, veneno: { k: '毒', nome: 'Veneno' },
    corte: { k: '斬', nome: 'Corte' }, sombra: { k: '影', nome: 'Sombra' }, cura: { k: '癒', nome: 'Cura' },
    impacto: { k: '撃', nome: 'Impacto' }, energia: { k: '呪', nome: 'Energia' }, dado: { k: '賽', nome: 'Dado' }
  };
  APP.TEMAS_FX = TEMAS;
  /* o nome e o texto da habilidade dizem o tema (o nome vale mais que o texto) */
  var PISTAS = [
    ['corrente', /corrent|pris[aã]o|prend|amarr|grilh|algem/],
    ['espinho', /espinh|farp|agulh|estaca|perfur|lan[cç]a/],
    ['sangue', /sangu|sangr|hemo/],
    ['fogo', /fogo|chama|queim|incend|brasa|explo|katon/],
    ['gelo', /gelo|congel|frio|neve|geada/],
    ['raio', /raio|el[eé]tric|trov|rel[aâ]mp|choque|raiton/],
    ['veneno', /venen|t[oó]xic|[aá]cid|corros|podr/],
    ['corte', /corte|cortar|l[aâ]mina|espada|katana|navalh|vento|tornado|f[uū]u?ton/],
    ['sombra', /sombra|escurid|trevas|shikigami|invoca/],
    ['cura', /\bcura|curar|revers|regener/],
    ['energia', /gravit/],
    ['impacto', /esmag|soco|chute|golpe|impact|punho|pancad|empurr|martel|doton|terra|rocha|pedra/]
  ];
  APP.fxDe = function (r, o) {
    if (r.fx && TEMAS[r.fx]) return r.fx;
    if ((o && o.flash) || /flash negro/i.test(r.titulo)) return 'flash';
    if (r.acao === 'reacao') return /bloque/i.test(r.titulo) ? 'bloqueio' : 'desvio';
    var txts = [r.titulo, r.efeito];
    for (var i = 0; i < txts.length; i++) {
      var s = String(txts[i] || '').toLowerCase();
      for (var j = 0; j < PISTAS.length; j++) if (PISTAS[j][1].test(s)) return PISTAS[j][0];
    }
    return r.acao === 'ataque' || r.acao === 'dano' ? 'impacto' : r.acao === 'uso' ? 'energia' : 'dado';
  };

  /* ---------- palco: a rolagem grande no meio do mapa ---------- */
  var tPalco, tSai;
  function noMapa() { return APP.rota().tela === 'mapa' && APP.estado.modo === 'ok'; }
  /* devolve false fora do mapa (aí vale a folha ou o aviso do topo) */
  APP.palco = function (r, o) {
    if (!noMapa()) return false;
    var E = APP.estado; o = o || {};
    var tema = APP.fxDe(r, o), k = chave(r) + ':' + r.em;
    E.palco = { r: r, k: k, tema: tema, meu: !!o.meu, falha: !!o.falha, flash: !!o.flash, extra: o.extra || '', mais: o.mais || 0 };
    var de = APP.pecaDe(r.ficha), para = r.alvoId ? APP.pecaDe(r.alvoId) : null;
    if (de || para) {
      E.fxMapa = (E.fxMapa || []).concat([{ k: k, de: de ? de.tk : '', para: para ? para.tk : '', tema: tema, ok: r.ok !== false }]).slice(-4);
      setTimeout(function () { E.fxMapa = (E.fxMapa || []).filter(function (x) { return x.k !== k; }); APP.render(); }, 2400);
    }
    clearTimeout(tPalco); clearTimeout(tSai);
    tPalco = setTimeout(function () { sairPalco(k); }, o.meu ? 25000 : r.critico || o.flash ? 5500 : 4500);
    APP.efeito(r.critico || o.flash ? 'flash' : o.meu || (r.acao === 'ataque' && r.ok) ? 'dano' : 'rolar');
    APP.render();
    return true;
  };
  /* o golpe é pra este aparelho responder: segura o palco aberto com os botões */
  APP.palcoFixar = function (k) {
    var P = APP.estado.palco; if (!P || chave(P.r) !== k) return;
    P.meu = true; clearTimeout(tPalco); tPalco = setTimeout(function () { sairPalco(P.k); }, 26000); APP.render();
  };
  function sairPalco(k) {
    var E = APP.estado; if (!E.palco || (k && E.palco.k !== k)) return;
    E.palco.sai = true; APP.render();
    clearTimeout(tSai); tSai = setTimeout(function () { if (E.palco && E.palco.sai) { E.palco = null; APP.render(); } }, 360);
  }
  function particulas(q) { var s = ''; for (var i = 0; i < q; i++) s += '<i style="--i:' + i + '"></i>'; return s; }
  APP.fxPart = particulas;
  APP.palcoHtml = function () {
    var P = APP.estado.palco; if (!P || !noMapa()) return '';
    var r = P.r, T = TEMAS[P.tema] || TEMAS.dado, res = '', cls = '';
    if (r.acao === 'ataque' && r.dt !== undefined) { res = (r.ok ? 'Acertou' : 'Errou') + ' · DT ' + h(r.dt); cls = r.ok ? ' deu' : ' naodeu'; }
    else if (r.acao === 'reacao' && r.dt !== undefined) { res = (r.ok ? 'Conseguiu' : 'Não deu') + ' · contra ' + h(r.dt); cls = r.ok ? ' deu' : ' naodeu'; }
    else if (r.acao === 'soltar' && r.dt !== undefined) { res = (r.ok ? (r.condT > 0 ? 'Soltou uma · falta ' + h(r.condT) : 'Se soltou') : 'Continua preso') + ' · DT ' + h(r.dt); cls = r.ok ? ' deu' : ' naodeu'; }
    else if (r.acao === 'teste' && r.dt !== undefined) { res = (r.ok ? 'Conseguiu' : 'Não deu') + ' · DT ' + h(r.dt); cls = r.ok ? ' deu' : ' naodeu'; }
    var selo = P.flash || P.tema === 'flash' ? '<span class="k">黒閃</span> Flash Negro' : r.critico ? 'Crítico' : P.falha || / · falha crítica/.test(r.texto) ? 'Falha crítica' : '';
    var quem = '<b>' + h(r.quem) + '</b>' + (r.alvo ? (r.acao === 'reacao' || r.acao === 'soltar' ? ' <span>contra</span> ' : ' <span>' + (r.acao === 'ataque' ? 'ataca' : 'em') + '</span> ') + '<b>' + h(r.alvo) + '</b>' : '');
    return '<div class="palco-c t-' + P.tema + (r.critico ? ' crit' : '') + cls + (P.meu ? ' meu' : '') + (P.sai ? ' sai' : '') + '" data-key="pl' + h(P.k) + '" data-a="palco-fechar" role="status">' +
      '<div class="pl-fx" aria-hidden="true">' + particulas(12) + '<b class="pl-k">' + T.k + '</b></div>' +
      '<p class="pl-quem">' + quem + '</p>' +
      '<p class="pl-tit">' + h(r.titulo) + '</p>' +
      '<p class="pl-tot">' + (r.acao === 'uso' ? '<span class="k">' + T.k + '</span>' : h(r.total)) + '</p>' +
      (selo ? '<p class="pl-selo">' + selo + '</p>' : '') +
      (res ? '<p class="pl-res">' + res + '</p>' : '') +
      (APP.golpeResumo && APP.golpeResumo(r) ? '<p class="pl-dano">' + h(APP.golpeResumo(r)) + '</p>' : '') +
      (r.efeito ? '<p class="pl-ef">' + h(r.efeito) + '</p>' : '') +
      '<p class="pl-extra">' + h(r.texto) + (r.danoTxt ? ' · Dano: ' + h(r.danoTxt) : '') + (P.extra && P.extra !== r.texto ? ' · ' + h(P.extra) : '') + '</p>' +
      (P.mais ? '<p class="pl-mais">+' + P.mais + ' rolage' + (P.mais > 1 ? 'ns' : 'm') + ' no histórico</p>' : '') +
      (APP.reacaoHtml ? APP.reacaoHtml(r) : '') + '</div>';
  };
  A['palco-fechar'] = function () { var P = APP.estado.palco; if (P && !P.meu) sairPalco(P.k); };

  /* ---------- agir pelo mapa: tocar na peça e escolher o que fazer nela ---------- */
  function vezChave() { var c = C(); return c ? n(c.rodada) + ':' + n(c.turno) : ''; }
  /* quem pode agir: fichas que a pessoa controla com peça no mapa (ou, sem peça, a própria ficha de jogador) */
  function atores(alvoId) {
    var E = APP.estado, l = [], visto = {};
    pecas().forEach(function (o) {
      var fid = o.t.ficha; if (!fid || fid === alvoId || visto[fid] || !controla(fid)) return;
      visto[fid] = true; l.push(fid);
    });
    if (!l.length) Object.keys(E.fichas).forEach(function (fid) { var f = E.fichas[fid]; if (fid !== alvoId && f.tipo === 'pj' && f.dono === eu() && controla(fid)) l.push(fid); });
    return l;
  }
  function atorPadrao(l) {
    var E = APP.estado, c = C(), o = c && c.ordem[n(c.turno)];
    if (E.ator && l.indexOf(E.ator) >= 0 && E.atorVez === vezChave()) return E.ator;
    if (o && l.indexOf(o.id) >= 0) return o.id;
    var meu = l.filter(function (fid) { var f = APP.ficha(fid); return f.tipo === 'pj' && f.dono === eu(); })[0];
    return meu || (E.ator && l.indexOf(E.ator) >= 0 ? E.ator : l[0]);
  }
  /* acerto do golpe: atributo escolhido por ficha (Físico se ninguém escolheu) */
  function atkDe(fid) { return (APP.estado.atkAttr || {})[fid] || 'fisico'; }
  APP.atkChips = function (fid) {
    var c = APP.c(fid), at = atkDe(fid);
    return '<div class="chips atk" role="group" aria-label="Acerto com">' + '<span class="nota mini">Acerto com</span>' + D.ATRIBUTOS.map(function (a) {
      return '<button class="chip mini' + (a.id === at ? ' on' : '') + '" data-a="atk-attr" data-v="' + a.id + '" data-key="ak' + a.id + '">' + a.curto + ' ' + c.attr[a.id] + '</button>';
    }).join('') + '</div>';
  };
  A['atk-attr'] = function (v, x, el) { var E = APP.estado, id = APP.fichaDe(el); E.atkAttr = Object.assign({}, E.atkAttr); E.atkAttr[id] = v; APP.render(); };
  APP.agirHtml = function (tk, t) {
    if (t.tipo === 'obj') return '';
    var alvoId = t.ficha || 'tk:' + tk, l = atores(alvoId); if (!l.length) return '';
    var E = APP.estado, ator = atorPadrao(l), f = APP.ficha(ator), c = APP.c(ator), d = f.d, dt = APP.dtDe(alvoId);
    var aba = E.agirAba || 'ataque', av = h(alvoId), tv = R.travas(d);
    /* longe demais pra essa ação: fica apagada, com a distância */
    var sDe = function (v) { var p = String(v).split(':'), a = p.slice(1).join(':'); return p[0] === 'golpe' ? { tipo: 'golpe', qual: a } : p[0] === 'flash' ? { tipo: 'golpe', qual: 'punho' } : p[0] === 'usar' ? { tipo: 'tec', id: p[1], forma: p[2] || '' } : p[0] === 'fisica' ? { tipo: 'fisica', id: a } : p[0] === 'marcial' ? { tipo: 'marcial', id: a } : p[0] === 'rev' || p[0] === 'cura' || p[0] === 'lua' || p[0] === 'saque' || p[0] === 'romper' ? { tipo: p[0] } : null; };
    var bt = function (v, cls, corpo, off) {
      var s = sDe(v), lg = s && APP.longe ? APP.longe(ator, alvoId, s) : '';
      if (lg) { off = true; corpo = corpo.replace(/<\/small>$/, ' · ' + h(lg) + '</small>'); if (corpo.indexOf('<small>') < 0) corpo += ' <small>' + h(lg) + '</small>'; }
      if (s && APP.acTag) corpo += APP.acTag(ator, s);
      return '<button class="' + cls + '"' + (off ? ' disabled' : ' data-a="agir" data-v="' + h(v) + '" data-n="' + av + '"') + '>' + corpo + '</button>';
    };
    var html = '<div class="tp-agir" data-f="' + h(ator) + '">';
    if (l.length > 1) html += '<div class="tp-atores" role="group" aria-label="Quem age">' + l.map(function (fid) {
      return '<button class="chip' + (fid === ator ? ' on' : '') + '" data-a="agir-ator" data-v="' + h(fid) + '" data-key="ag' + h(fid) + '">' + h(APP.nome(APP.ficha(fid), fid)) + '</button>';
    }).join('') + '</div>';
    html += '<p class="tp-dt">' + (l.length > 1 ? '' : '<b>' + h(APP.nome(f, ator)) + '</b> em ') + 'DT pra acertar <b>' + (dt === null ? '?' : dt) + '</b>' +
      (preso(alvoId) ? ' <span class="tag">Imobilizado</span>' : APP.temCond && APP.temCond(alvoId, 'agarrado') ? ' <span class="tag">Agarrado</span>' : '') + '</p>';
    if (tv.agir) {
      return html + '<p class="trava"><b>' + h(APP.nome(f, ator)) + '</b> está ' + h(tv.por.map(APP.nomeCond).join(' e ')) + ': não ataca nem usa técnica.</p>' +
        (APP.condHtml ? APP.condHtml(ator) : '') + '</div>';
    }
    html += '<div class="tp-abas seg">' + [['ataque', 'Atacar'], ['tec', 'Técnica'], ['fisico', 'Físico']].map(function (a) {
      return '<button class="seg-b' + (aba === a[0] ? ' on' : '') + '" data-a="agir-aba" data-v="' + a[0] + '" aria-pressed="' + (aba === a[0]) + '">' + a[1] + '</button>';
    }).join('') + '</div>';
    if (aba === 'ataque') {
      var armas = R.lista(d.equip).filter(function (it) { return it.dado && R.rolar(it.dado); }), mais = preso(alvoId) ? 1 : 0;
      html += APP.atkChips(ator) + '<div class="tp-lista">' + bt('golpe:punho', 'bt pri', 'Soco <small>' + h(R.maisDados(c.desarmado, mais)) + '</small>') +
        armas.map(function (it) { return bt('golpe:' + it.id, 'bt', h(it.nome || 'Arma') + ' <small>' + h(R.maisDados(R.armaDado(it), Math.floor(c.fort / 9) + mais)) + '</small>'); }).join('') +
        R.lista(d.marcial).map(function (gm) { var mi = R.marcial(gm, d, c.soco), o = R.marcialTxt(Object.assign({}, mi, { dado: mi.dado ? R.maisDados(mi.dado, mais) : '' })).slice(0, 4);
          if (!mi.area) o.push('Arte Marcial'); return bt('marcial:' + gm.id, 'bt', h(gm.nome || 'Golpe marcial') + ' <small>' + h(o.join(' · ')) + '</small>'); }).join('') +
        '</div>' + (APP.maisAgir ? APP.maisAgir(ator, bt) : '') + (APP.flashNota ? APP.flashNota(c) : '') +
        '<p class="nota mini">Rola o acerto (2d10 + ' + h((D.ATRIBUTOS.filter(function (a) { return a.id === atkDe(ator); })[0] || {}).nome || '') + ') contra a DT. Se acertar, já rola o dano e tira do alvo.' +
        (c.fort ? ' Fortificado com ' + c.fort + ' PEA.' : '') + (mais ? ' Alvo Imobilizado: +1 dado.' : '') + '</p>' +
        '<details class="tp-teste"><summary>Só o teste de acerto</summary><div class="at-bts">' + D.ATRIBUTOS.map(function (at) { return bt('teste:' + at.id, 'at-bt', '<small>' + at.curto + '</small><b>' + c.attr[at.id] + '</b>'); }).join('') + '</div></details>';
    } else if (aba === 'tec' && tv.tec) {
      html += '<p class="trava"><b>' + h(APP.nome(f, ator)) + '</b> está ' + h(tv.por.map(APP.nomeCond).join(' e ')) + ': não usa técnica nem Jujutsu. Ainda dá pra atacar e usar o Físico.</p>';
    } else if (aba === 'tec') {
      var tecs = R.lista(d.tecnicas);
      html += tecs.length ? '<div class="tp-lista">' + tecs.map(function (t2) {
        var tc = c.tecnicas[t2.id], rc = APP.recargaTxt ? APP.recargaTxt(ator, 't' + t2.id) : '';
        return APP.tecFormas(ator, t2).map(function (x) {
          var info = x.info, falta = info.precisa && !(APP.temCond && APP.temCond(alvoId, info.precisa));
          var o = x.carga === 'pronta' ? [] : [tc.pea + ' PEA'];
          if (rc && x.carga !== 'pronta') return '<button class="bt" disabled>' + h(x.nome) + ' <small>' + h(rc) + '</small></button>';
          if (x.carga && x.carga !== 'pronta') {
            o.push(APP.cargaTxt(ator, x));
            return x.carga === 'espera' ? '<button class="bt" disabled>' + h(x.nome) + ' <small>' + h(o.join(' · ')) + '</small></button>' : bt('usar:' + x.v, 'bt fan', (APP.cargaVerbo ? APP.cargaVerbo(x) : 'Carregar ') + h(x.nome) + ' <small>' + h(o.join(' · ')) + '</small>');
          }
          if (info.ataque) o.push(info.dado || 'sem dano'); if (info.area) o.push('área ' + info.area + ' m' + (info.centro === 'eu' ? ' em volta' : '')); if (info.uso === 'protege') o.push('protege ' + (l.length > 1 ? 'quem usa' : 'você')); if (info.uso === 'nada') o.push('só avisa'); if (info.cond) o.push(APP.nomeCond(info.cond) + ' ' + info.condT + 't'); if (info.cont) o.push(info.cont.nome + ' ' + info.cont.t + 't'); if (info.empurra) o.push('empurra ' + info.empurra);
          if (falta) o.push('só em alvo ' + APP.nomeCond(info.precisa));
          return bt('usar:' + x.v, 'bt' + (info.ataque ? (x.carga === 'pronta' ? ' pri' : '') : ' fan'), (x.carga === 'pronta' ? 'Soltar ' : '') + h(x.nome) + ' <small>' + h(o.join(' · ')) + '</small>', falta);
        }).join('');
      }).join('') + '</div><p class="nota mini">Técnica de ataque rola o acerto (Jujutsu) e, se acertar, aplica tudo no alvo. A que protege fica ligada em quem usou e anula técnica de Jujutsu que acertar. As outras só gastam e avisam a mesa.</p>' : '<p class="nota">Nenhuma técnica nesta ficha.</p>';
    } else {
      var bb = String(t.bar || '').split('|'), bn = Number(bb[2]) && (R.BARR[bb[0]] || {}).nome;
      html += '<div class="tp-lista">' + D.FISICAS.map(function (a) { return bt('fisica:' + a.id, 'bt', h(a.nome) + ' <small>' + h(a.txt) + '</small>'); }).join('') +
        (bn ? bt('romper', 'bt', 'Romper a ' + h(bn) + ' <small>DT ' + Number(bb[2]) + ' · Físico ou Jujutsu, o maior</small>') : '') + '</div>' +
        '<p class="nota mini">Acerto com Físico (2d10 + ' + c.attr.fisico + ') contra a DT. Ele ainda pode desviar ou bloquear.</p>';
    }
    return html + '</div>';
  };
  var PODE = { teste: true, golpe: true, flash: true, usar: true, fisica: true, marcial: true, rev: true, cura: true, lua: true, saque: true, romper: true };
  A.agir = function (v, alvoId, el) {
    var E = APP.estado, ator = APP.fichaDe(el), p = String(v).split(':'), tipo = p[0], arg = p.slice(1).join(':');
    if (!PODE[tipo] || !controla(ator) || !alvoId) return;
    E.alvos = Object.assign({}, E.alvos); E.alvos[ator] = alvoId;
    E.dtOutra = Object.assign({}, E.dtOutra); delete E.dtOutra[ator];
    if (tipo === 'fisica' || tipo === 'marcial') APP.atacar(ator, alvoId, { tipo: tipo, id: arg });
    else if (tipo === 'rev' || tipo === 'cura' || tipo === 'lua' || tipo === 'saque') APP.atacar(ator, alvoId, { tipo: tipo });
    else if (tipo === 'romper') APP.atacar(ator, alvoId, { tipo: 'romper' });
    else if (A[tipo]) A[tipo](arg, undefined, el);
    APP.render();
  };
  A['agir-aba'] = function (v) { APP.estado.agirAba = v; APP.render(); };
  A['agir-ator'] = function (v) { var E = APP.estado; E.ator = v; E.atorVez = vezChave(); APP.render(); };

  APP.aposDesenhar.push(function () {
    APP.remendar($('#vez'), APP.vezHtml());
    APP.remendar($('#pop'), APP.popHtml());
    $('#pop').classList.toggle('on', !!APP.estado.pop);
    var pl = $('#palco'); if (pl) { if (!noMapa() && APP.estado.palco) APP.estado.palco = null; APP.remendar(pl, APP.palcoHtml()); pl.classList.toggle('on', !!APP.estado.palco); }
  });
})(window);
