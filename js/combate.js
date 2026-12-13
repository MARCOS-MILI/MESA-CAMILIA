/* Combate ao vivo pra todo mundo: vez de quem (botão no canto), alvo com a DT pra acertar,
   reação de quem foi atacado (Desviar ou Bloquear) e aviso no topo quando alguém rola. */
(function (g) {
  'use strict';
  var APP = g.APP, R = g.REGRAS, A = APP.acoes, U = APP.ui, h = APP.h, n = R.n;
  var $ = APP.$;

  function C() { var c = APP.estado.combate; return c && c.ordem && c.ordem.length ? c : null; }
  function eu() { return APP.estado.user ? APP.estado.user.uid : ''; }
  function nomeIni(o) { return APP.gm && APP.mestre.nomes[o.id] ? APP.mestre.nomes[o.id] : (APP.ficha(o.id) ? APP.nome(APP.ficha(o.id), o.id) : o.nome); }
  /* fichas deste aparelho que a pessoa controla (jogador: as dele; mestre: todas) */
  function controla(id) { var f = APP.ficha(id); return !!f && APP.pode(f); }
  function minhaVez(o) { var f = o && APP.ficha(o.id); return !!f && f.dono === eu() && (f.tipo === 'pj' || APP.gm); }

  /* ---------- quem pode ser alvo e a DT ---------- */
  /* lista: quem está no combate e as fichas que dá pra ver, menos a própria */
  APP.alvos = function (id) {
    var E = APP.estado, l = [], visto = {};
    function por(aid, nome, pub) { if (aid === id || visto[aid]) return; visto[aid] = true; l.push({ id: aid, nome: nome, pub: pub, dt: APP.dtDe(aid) }); }
    (C() ? C().ordem : []).forEach(function (o) { por(o.id, nomeIni(o), APP.ficha(o.id) ? APP.ficha(o.id).d.nome || 'Sem nome' : o.nome); });
    Object.keys(E.fichas).forEach(function (fid) { por(fid, APP.nome(E.fichas[fid], fid), E.fichas[fid].d.nome || 'Sem nome'); });
    return l;
  };
  /* DT pra acertar = Velocidade do alvo (0 se ele está Imobilizado). Sem ver a ficha, usa a velocidade da iniciativa. */
  APP.dtDe = function (aid) {
    var f = APP.ficha(aid);
    if (f) return f.d.cond && f.d.cond.imobilizado ? 0 : APP.c(aid).vel;
    var o = (C() ? C().ordem : []).filter(function (x) { return x.id === aid; })[0];
    return o ? n(o.vel) : null;
  };
  function preso(aid) { var f = APP.ficha(aid); return !!(f && f.d.cond && f.d.cond.imobilizado); }
  /* alvo escolhido por esta ficha: {id, nome, dt} ou null */
  APP.alvoDe = function (id) {
    var E = APP.estado, aid = (E.alvos || {})[id]; if (!aid) return null;
    var a = APP.alvos(id).filter(function (x) { return x.id === aid; })[0]; if (!a) return null;
    var outra = (E.dtOutra || {})[id];
    return { id: a.id, nome: a.nome, pub: a.pub, dt: outra !== undefined && outra !== null ? outra : a.dt, propria: a.dt, outra: outra !== undefined && outra !== null };
  };

  /* cartão Alvo na aba Combate */
  APP.abas.alvo = function (id) {
    var l = APP.alvos(id); if (!l.length) return '';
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
        '<p class="nota mini">Agora o teste de atributo (abaixo) vira ataque contra ' + h(a.nome) + '. Se acertar, ele pode desviar ou bloquear. Golpe e técnica saem marcados nele.</p>';
    } else corpo += '<p class="nota mini">Escolha quem atacar pra ver a DT. O ataque é 2d10 + atributo e acerta com a Velocidade do alvo ou mais.</p>';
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

  /* ---------- reação ---------- */
  var ataques = {}, reagidos = {};
  function chave(r) { return String(r.id || (r.uid + ':' + r.em)); }
  /* botões Desviar e Bloquear pra quem foi acertado e controla a ficha do alvo */
  APP.reacaoHtml = function (r) {
    if (!r || r.acao !== 'ataque' || !r.ok || !r.alvoId || !controla(r.alvoId)) return '';
    var k = chave(r); ataques[k] = r;
    var f = APP.ficha(r.alvoId), c = APP.c(r.alvoId), nome = APP.nome(f, r.alvoId);
    if (reagidos[k]) return '<p class="nota reagiu">' + h(nome) + ' já reagiu.</p>';
    if (preso(r.alvoId)) return '<p class="nota">' + h(nome) + ' está Imobilizado: não dá pra reagir.</p>';
    return '<div class="reage"><p><b>' + h(nome) + '</b> pode reagir. Precisa de ' + n(r.total) + ' ou mais.</p><div class="linha">' +
      '<button class="bt" data-a="reagir" data-v="desviar" data-n="' + h(k) + '">Desviar <small>2d10+' + c.attr.agilidade + '</small></button>' +
      '<button class="bt" data-a="reagir" data-v="bloquear" data-n="' + h(k) + '">Bloquear <small>2d10+' + c.attr.fisico + '</small></button></div>' +
      '<button class="bt link" data-a="nao-reagir" data-n="' + h(k) + '">Não reagir</button></div>';
  };
  A.reagir = function (qual, k) {
    var r = ataques[k]; if (!r || reagidos[k] || !controla(r.alvoId)) return;
    reagidos[k] = true; fecharPop(k);
    var f = APP.ficha(r.alvoId), c = APP.c(r.alvoId), at = qual === 'bloquear' ? 'fisico' : 'agilidade';
    APP.rolarTeste(r.alvoId, qual === 'bloquear' ? 'Bloquear' : 'Desviar', c.attr[at], n(f.d.combate && f.d.combate.bonus),
      { acao: 'reacao', alvo: { id: r.ficha, nome: r.quem, dt: n(r.total) } });
    APP.estado.folha.de = null;
  };
  A['nao-reagir'] = function (x, k) { reagidos[k] = true; fecharPop(k); if (APP.estado.folha && APP.estado.folha.tipo === 'rolagem') APP.estado.folha = null; APP.render(); };

  /* ---------- aviso no topo quando alguém rola ---------- */
  var vistos = null, tPop;
  APP.aoRolagens = function (l) {
    if (!vistos) { vistos = {}; l.forEach(function (r) { vistos[chave(r)] = true; }); return; }
    var novos = l.filter(function (r) { var k = chave(r); var nv = !vistos[k]; vistos[k] = true; return nv && r.uid !== eu(); });
    if (!novos.length) return;
    novos.sort(function (a, b) { return b.em - a.em; });
    var r = novos[0], fa = r.alvoId && APP.ficha(r.alvoId), meu = r.acao === 'ataque' && r.ok && !!fa && fa.dono === eu() && controla(r.alvoId);
    var E = APP.estado, antes = E.pop && E.pop.r !== r ? E.pop.mais + 1 : 0;
    E.pop = { r: r, mais: novos.length - 1 + antes, meu: meu };
    APP.efeito(r.critico ? 'flash' : meu ? 'dano' : 'rolar');
    if (meu && navigator.vibrate) try { navigator.vibrate([60, 40, 60]); } catch (e) { }
    clearTimeout(tPop); tPop = setTimeout(function () { fecharPop(); APP.render(); }, meu ? 25000 : 7000);
  };
  function fecharPop(k) { var E = APP.estado; if (E.pop && (!k || chave(E.pop.r) === k)) { E.pop = null; clearTimeout(tPop); } }
  APP.popHtml = function () {
    var P = APP.estado.pop; if (!P || APP.estado.modo !== 'ok') return '';
    var r = P.r;
    return '<div class="pop-c rol' + (r.critico ? ' crit' : '') + (P.meu ? ' meu' : '') + '" data-key="p' + h(chave(r)) + '">' +
      '<button class="pop-v" data-a="pop-ver">' + APP.rolTot(r) +
      '<span class="rol-txt"><b>' + h(r.quem) + '</b> <span>' + h(r.titulo) + '</span>' + APP.rolAlvo(r) +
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
    return '<button class="vez-b' + (minha ? ' minha' : '') + '" data-a="vez-ver" data-key="vz"><i aria-hidden="true">巡</i><span><small>Rodada ' + n(c.rodada, 1) + '</small><b>' +
      (minha ? 'Sua vez: ' : 'Vez de ') + h(nomeIni(o)) + '</b></span></button>';
  };
  A['vez-ver'] = function () { APP.abrir({ tipo: 'mesa-viva' }); };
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

  APP.aposDesenhar.push(function () {
    APP.remendar($('#vez'), APP.vezHtml());
    APP.remendar($('#pop'), APP.popHtml());
    $('#pop').classList.toggle('on', !!APP.estado.pop);
  });
})(window);
