/* Alcance, área e mira no mapa.
   Alcance de cada ação em quadrados (técnica: o alcance dela; arma de tiro: o do texto; soco, arma branca e ação física: do lado).
   Tocar no próprio personagem abre "Agir com ele": escolhe a ação e o mapa acende quem dá pra atingir (no alcance, com a condição
   que a técnica pede); tocar num aceso ataca. Técnica em área em volta de quem usa sai direto, em todo mundo dentro dela. */
(function (g) {
  'use strict';
  var APP = g.APP, R = g.REGRAS, D = g.DADOS, A = APP.acoes, h = APP.h, n = R.n;

  function eu() { return APP.estado.user ? APP.estado.user.uid : ''; }
  function local() { return !!APP.banco && APP.banco.tipo === 'local'; }
  /* quem age: uma ficha, ou o shikigami no mapa ('tk:ID', manda quem manda na ficha de quem invocou) */
  function controla(id) { var f = APP.ficha(id); if (f) return APP.pode(f); return !!(APP.shDe && APP.shDe(id)); }
  function nomeAtor(id) { var f = APP.ficha(id); if (f) return APP.nome(f, id); var sh = APP.shDe && APP.shDe(id); return sh ? sh.s.nome || 'Shikigami' : 'Peça'; }
  function shAcao(s) {
    var f = APP.ficha(s.fid), sh = f && f.d.shikigamis && f.d.shikigamis[s.sid]; if (!sh) return null;
    return s.acao === 'golpe' ? null : R.shikigami(sh).pre.filter(function (a) { return a.id === s.acao; })[0] || null;
  }
  function tam(t) { return Math.max(1, Math.min(4, Math.round(t.tam || 1))); }
  function metrosQ() { var m = APP.mapaAtual ? APP.mapaAtual() : null; return Math.max(1, n(m && m.quad, 2)); }
  /* metros em quadrados (pelo menos 1: do lado) e quadrados em metros */
  APP.quadrados = function (m) { return m > 0 ? Math.max(1, Math.ceil(m / metrosQ() - 1e-9)) : 1; };
  APP.metros = function (q) { return String(q * metrosQ()).replace('.', ',') + ' m'; };
  /* distância em quadrados entre duas peças (1 = do lado; conta o tamanho da peça) */
  function distT(a, b) {
    var ax = Math.round(n(a.x)), ay = Math.round(n(a.y)), bx = Math.round(n(b.x)), by = Math.round(n(b.y)), na = tam(a), nb = tam(b);
    var dx = Math.max(0, ax - (bx + nb - 1), bx - (ax + na - 1)), dy = Math.max(0, ay - (by + nb - 1), by - (ay + na - 1));
    return Math.max(dx, dy);
  }
  APP.distancia = function (a, b) { var p = APP.pecaDe(a), q = APP.pecaDe(b); return p && q ? distT(p.t, q.t) : null; };

  /* s: {tipo: 'golpe', qual, flash} | {tipo: 'tec', id} | {tipo: 'fisica', id} → {q, txt, area (quadrados), eu} */
  APP.alcance = function (ator, s) {
    var f = APP.ficha(ator), r = { q: 1, txt: 'corpo a corpo', area: 0, eu: false };
    if (s && s.tipo === 'sh') { var sa = shAcao(s); if (sa && sa.alcance > 0) { r.q = APP.quadrados(sa.alcance); r.txt = sa.alcance + ' m'; } return r; }
    if (!f || !s) return r;
    if (s.tipo === 'romper') { r.q = 999; r.txt = 'na borda da barreira'; return r; }
    /* Lua Nebulosa avança até o alvo no raio do Saque Rápido; o Saque pega todo mundo em volta */
    if (s.tipo === 'lua' || s.tipo === 'saque') {
      var sq = R.saque(f.d, APP.c(ator)); r.q = APP.quadrados(sq.m); r.txt = sq.m + ' m';
      if (s.tipo === 'saque') { r.area = r.q; r.eu = true; r.areaM = sq.m; }
      return r;
    }
    if (s.tipo === 'golpe' && s.qual && s.qual !== 'punho') {
      var it = f.d.equip && f.d.equip[s.qual], m = R.alcanceArma(it);
      if (m) { r.q = APP.quadrados(m); r.txt = m + ' m'; }
    } else if (s.tipo === 'tec') {
      var t = f.d.tecnicas && f.d.tecnicas[s.id]; if (!t) return r;
      var info = R.tecAlvo(t, f.d, s.forma), mt = R.tecnica(t, { limax: !!(f.d.combate && f.d.combate.limax) }).alcance;
      r.q = APP.quadrados(mt); r.txt = r.q > 1 ? mt + ' m' : 'corpo a corpo';
      if (info.area) { r.area = APP.quadrados(info.area); r.eu = info.centro === 'eu'; r.areaM = info.area; }
      if (info.presos) { r.presos = true; r.eu = true; r.txt = 'todos que prendeu'; }
      /* forma que ainda vai carregar: não precisa de alvo */
      var fx = s.forma && APP.tecFormas ? APP.tecFormas(ator, t, s.id).filter(function (y) { return y.forma === s.forma; })[0] : null;
      if (fx && fx.carga && fx.carga !== 'pronta') { r.eu = true; r.txt = 'carregar'; }
    } else if (s.tipo === 'marcial') {
      var gm = f.d.marcial && f.d.marcial[s.id], mi = gm && R.marcial(gm, f.d, (APP.c(ator) || {}).soco);
      if (mi && mi.area) { r.area = APP.quadrados(mi.area); r.eu = true; r.areaM = mi.area; r.txt = 'todos em volta'; }
    } else if (s.tipo === 'teste') r.q = 999;
    return r;
  };
  /* quem está dentro da área: em volta de quem usa (centro null) ou do alvo escolhido. [{id, d}] */
  APP.naArea = function (ator, centro, metros) {
    var c = APP.pecaDe(centro || ator); if (!c) return [];
    var q = APP.quadrados(metros);
    return (APP.alvos(ator) || []).map(function (a) { var p = APP.pecaDe(a.id); return p ? { id: a.id, d: distT(c.t, p.t) } : null; })
      .filter(function (x) { return x && x.d <= q; }).sort(function (a, b) { return a.d - b.d; });
  };
  /* por que não dá pra fazer isso nesse alvo agora ('' = dá) */
  APP.longe = function (ator, aid, s) {
    var al = APP.alcance(ator, s); if (al.eu) return '';
    var d = APP.distancia(ator, aid); if (d === null || d <= al.q) return '';
    return 'longe: ' + APP.metros(d) + ', alcance ' + al.txt;
  };

  /* ---------- agir com o próprio personagem ---------- */
  function acaoDe(v) {
    var p = String(v || '').split(':'), arg = p.slice(1).join(':');
    if (p[0] === 'golpe') return { tipo: 'golpe', qual: arg || 'punho' };
    if (p[0] === 'flash') return { tipo: 'golpe', qual: 'punho' };
    if (p[0] === 'usar') return { tipo: 'tec', id: p[1], forma: p[2] || '' };
    if (p[0] === 'fisica') return { tipo: 'fisica', id: arg };
    if (p[0] === 'marcial') return { tipo: 'marcial', id: arg };
    if (p[0] === 'rev' || p[0] === 'cura' || p[0] === 'lua' || p[0] === 'saque') return { tipo: p[0] };
    return null;
  }
  function nomeAcao(fid, s) {
    if (s.tipo === 'sh') { var sa = shAcao(s); return nomeAtor(fid) + ': ' + (sa ? sa.nome : 'Golpe'); }
    var f = APP.ficha(fid);
    if (s.tipo === 'tec') { var t = (f.d.tecnicas || {})[s.id] || {}; return APP.nomeForma ? APP.nomeForma(t, s.forma && t.formas && t.formas[s.forma]) : t.nome || 'Técnica'; }
    if (s.tipo === 'fisica') return (D.FISICAS.filter(function (a) { return a.id === s.id; })[0] || {}).nome || 'Ação';
    if (s.tipo === 'marcial') return ((f.d.marcial || {})[s.id] || {}).nome || 'Golpe marcial';
    if (s.tipo === 'rev') return 'Energia Reversa';
    if (s.tipo === 'lua') return 'Lua Nebulosa';
    if (s.tipo === 'saque') return 'Saque Rápido';
    if (s.tipo === 'cura') return 'Cura reversa';
    if (s.flash) return 'Flash Negro';
    return s.qual === 'punho' ? 'Soco' : (((f.d.equip || {})[s.qual] || {}).nome || 'Arma');
  }
  /* quem é "meu" no mapa: personagem do jogador; pro mestre, o NPC (no modo local, só o personagem) */
  function padraoCom(t) {
    if (t.fsh) return true;
    var f = APP.ficha(t.ficha); if (!f) return false;
    return (f.tipo === 'pj' && f.dono === eu()) || (APP.gm && f.tipo === 'npc' && !local());
  }
  APP.painelAgir = function (tk, t) {
    if (t.tipo === 'obj' || !APP.agirHtml) return '';
    var E = APP.estado, nele = APP.agirHtml(tk, t), sh = t.fsh && controla('tk:' + tk), com = sh || (t.ficha && controla(t.ficha));
    if (!com) return nele;
    var modo = E.agirModo && E.agirModoTk === tk ? E.agirModo : padraoCom(t) || !nele ? 'com' : 'nele';
    if (!nele) modo = 'com';
    var seg = nele ? '<div class="tp-modo seg">' + [['com', 'Agir com ' + (sh ? nomeAtor('tk:' + tk) : APP.nome(APP.ficha(t.ficha), t.ficha))], ['nele', 'Agir nele']].map(function (b) {
      return '<button class="seg-b' + (modo === b[0] ? ' on' : '') + '" data-a="agir-modo" data-v="' + b[0] + '" aria-pressed="' + (modo === b[0]) + '">' + h(b[1]) + '</button>';
    }).join('') + '</div>' : '';
    return seg + (modo === 'com' ? (sh ? APP.shAgirHtml(tk) : APP.meuAgirHtml(t.ficha)) : nele);
  };
  /* agir com o shikigami: golpe (Físico, dano Físico d4, sem gastar PE) ou ação pré-definida (1 PE por efeito) */
  APP.shAgirHtml = function (tk) {
    var sh = APP.shDe(tk); if (!sh) return '';
    var t = sh.t, nome = sh.s.nome || 'Shikigami', sc = sh.sc;
    var bt = function (v, cls, corpo) { return '<button class="' + cls + '" data-a="sh-mira" data-v="' + h(tk) + '|' + h(v) + '">' + corpo + '</button>'; };
    var html = '<div class="tp-agir tp-meu" data-f="' + h(sh.fid) + '"><p class="tp-dt">Escolha o que <b>' + h(nome) + '</b> faz. Ele age na vez de ' + h(APP.nome(sh.f, sh.fid)) + ': um movimento e uma ação. PE ' + sc.atual.pe + '/' + sc.pe + '.</p>';
    var tv = Object.keys(t.cond || {}).filter(function (c) { var x = D.CONDICOES.filter(function (k) { return k.id === c; })[0]; return x && x.trava && x.trava.agir; });
    if (tv.length) return html + '<p class="trava"><b>' + h(nome) + '</b> está ' + h(tv.map(APP.nomeCond).join(' e ')) + ': não ataca agora.</p></div>';
    html += '<div class="tp-lista">' + bt('golpe', 'bt pri', 'Golpe <small>' + h(sc.golpe) + ' · corpo a corpo · Físico</small>') +
      sc.pre.map(function (a) { return bt(a.id, 'bt' + (a.ataque ? '' : ' fan'), h(a.nome) + ' <small>' + h(APP.shPreResumo ? APP.shPreResumo(a) : a.custo + ' PE') + '</small>'); }).join('') + '</div>';
    if (!sc.pre.length) html += '<p class="nota mini">Sem ação pré-definida. Crie na aba Extras da ficha de quem invocou.</p>';
    return html + '</div>';
  };
  A['sh-mira'] = function (v) {
    var E = APP.estado, p = String(v).split('|'), sh = APP.shDe(p[0]); if (!sh) return;
    var ator = 'tk:' + sh.tk, s = { tipo: 'sh', fid: sh.fid, sid: sh.sid, acao: p[1] }, sa = shAcao(s);
    if (p[1] !== 'golpe' && !sa) return;
    /* ação que não ataca (suporte): sai na hora, sem alvo */
    if (sa && !sa.ataque) { APP.atacar(ator, null, s); APP.sel = null; APP.render(); return; }
    var alc = APP.alcance(ator, s);
    E.mira = { ator: ator, s: s, alc: alc, nome: nomeAcao(ator, s) };
    APP.sel = null; E.agirAba = null;
    if (!alvosMira().some(function (a) { return a.ok; })) APP.toast('Ninguém no alcance de ' + E.mira.nome + ' (' + alc.txt + '). Chegue mais perto.');
    APP.render();
  };
  A['agir-modo'] = function (v) { var E = APP.estado; E.agirModo = v; E.agirModoTk = APP.sel; E.agirAba = null; APP.render(); };

  APP.meuAgirHtml = function (fid) {
    var E = APP.estado, f = APP.ficha(fid), c = APP.c(fid), d = f.d, tv = R.travas(d), aba = E.agirAba || 'ataque', nome = APP.nome(f, fid);
    var bt = function (v, cls, corpo, a) { return '<button class="' + cls + '" data-a="' + (a || 'mira') + '" data-v="' + h(v) + '">' + corpo + '</button>'; };
    var tg = function (s) { return APP.acTag ? APP.acTag(fid, s) : ''; };
    var html = '<div class="tp-agir tp-meu" data-f="' + h(fid) + '">' + (APP.acoesHtml ? APP.acoesHtml(fid, true) : '') + '<p class="tp-dt">Escolha o que <b>' + h(nome) + '</b> faz. Depois o mapa mostra em quem dá pra usar.</p>';
    if (tv.agir) return html + '<p class="trava"><b>' + h(nome) + '</b> está ' + h(tv.por.map(APP.nomeCond).join(' e ')) + ': não ataca nem usa técnica.</p></div>';
    html += '<div class="tp-abas seg">' + [['ataque', 'Atacar'], ['tec', 'Técnica'], ['fisico', 'Físico']].map(function (a) {
      return '<button class="seg-b' + (aba === a[0] ? ' on' : '') + '" data-a="agir-aba" data-v="' + a[0] + '" aria-pressed="' + (aba === a[0]) + '">' + a[1] + '</button>';
    }).join('') + '</div>';
    /* Fortificar: quanto PEA vai no soco ou na arma (o mesmo da ficha) */
    var fort = '<label class="fort"><span>Fortificar <b>' + c.fort + '</b> PEA · punho +' + Math.floor(c.fort / 6) + ', arma +' + Math.floor(c.fort / 9) + ' dado</span><input type="range" min="0" max="18" step="1" value="' + c.fort + '" data-k="combate.fort" data-t="num" aria-label="PEA pra fortificar"></label>' + (APP.divHtml ? APP.divHtml(c, d) : '') + (APP.golpeMaisHtml ? APP.golpeMaisHtml(c, d) : '');
    if (aba === 'ataque') {
      var armas = R.lista(d.equip).filter(function (it) { return it.dado && R.rolar(it.dado); });
      html += (APP.atkChips ? APP.atkChips(fid) : '') + fort + '<div class="tp-lista">' + bt('golpe:punho', 'bt pri', 'Soco <small>' + h(c.desarmado) + ' · corpo a corpo</small>' + tg({ tipo: 'golpe', qual: 'punho' })) +
        armas.map(function (it) { var m = R.alcanceArma(it); return bt('golpe:' + it.id, 'bt', h(it.nome || 'Arma') + ' <small>' + h(R.maisDados(R.armaDado(it), Math.floor(c.fort / 9))) + ' · ' + (m ? m + ' m' : 'corpo a corpo') + '</small>' + tg({ tipo: 'golpe', qual: it.id })); }).join('') +
        R.lista(d.marcial).map(function (gm) { var mi = R.marcial(gm, d, c.soco), o = R.marcialTxt(mi).slice(0, 4), ps = APP.marcialPrep ? APP.marcialPrep(fid, gm.id) : '', rc = APP.recargaTxt ? APP.recargaTxt(fid, 'm' + gm.id) : '';
          if (rc || ps === 'espera') return '<button class="bt" disabled>' + h(gm.nome || 'Golpe marcial') + ' <small>' + h(rc || 'preparando, sai quando a vez passar') + '</small></button>';
          if (!mi.area) o.splice(1, 0, 'corpo a corpo');
          return bt('marcial:' + gm.id, 'bt' + (ps === 'pronta' ? ' pri' : ''), (ps === 'carregar' ? 'Preparar ' : ps === 'pronta' ? 'Soltar ' : '') + h(gm.nome || 'Golpe marcial') + ' <small>' + h(o.join(' · ')) + ' · Arte Marcial</small>' + tg({ tipo: 'marcial', id: gm.id })); }).join('') +
        '</div>' + (APP.maisAgir ? APP.maisAgir(fid, function (v, cls, corpo) { return bt(v, cls, corpo + tg({ tipo: v })); }) : '') + (APP.flashNota ? APP.flashNota(c) : '');
    } else if (aba === 'tec' && tv.tec) {
      html += '<p class="trava"><b>' + h(nome) + '</b> está ' + h(tv.por.map(APP.nomeCond).join(' e ')) + ': não usa técnica nem Jujutsu.</p>';
    } else if (aba === 'tec') {
      var tecs = R.lista(d.tecnicas), bqd = APP.domBloqueia && APP.domBloqueia(fid);
      if (!bqd && tecs.some(function (t) { return R.tecAlvo(t, d).comGolpe; })) html += fort;
      if (bqd) { html += '<p class="trava">Dentro do domínio de <b>' + h(bqd) + '</b>: só o dono usa técnica inata.' + (d.dominio && d.dominio.nome ? ' Dá pra expandir o seu e colidir.' : '') + '</p>'; tecs = []; }
      html += bqd ? '' : tecs.length ? '<div class="tp-lista">' + tecs.map(function (t) {
        var tc = c.tecnicas[t.id], al = APP.alcance(fid, { tipo: 'tec', id: t.id }), rc = APP.recargaTxt ? APP.recargaTxt(fid, 't' + t.id) : '';
        return APP.tecFormas(fid, t).map(function (x) {
          var info = x.info, o = x.carga === 'pronta' ? [] : [tc.pea + ' PEA'], tag = tg({ tipo: 'tec', id: t.id, forma: x.forma }), vb = APP.cargaVerbo ? APP.cargaVerbo(x) : '';
          if (rc && x.carga !== 'pronta') return '<button class="bt" disabled>' + h(x.nome) + ' <small>' + h(rc) + '</small></button>';
          if (x.carga === 'espera') return '<button class="bt" disabled>' + h(x.nome) + ' <small>' + h(APP.cargaTxt(fid, x)) + '</small></button>';
          if (!info.ataque) {
            o.push(x.carga ? APP.cargaTxt(fid, x) : info.uso === 'protege' ? 'protege ' + h(nome) : 'só avisa');
            return bt(x.v, 'bt fan', vb + h(x.nome) + ' <small>' + o.join(' · ') + '</small>' + tag, 'usar');
          }
          if (x.carga && x.carga !== 'pronta') {
            o.push(APP.cargaTxt(fid, x));
            return bt('usar:' + x.v, 'bt fan', vb + h(x.nome) + ' <small>' + h(o.join(' · ')) + '</small>' + tag);
          }
          if (info.dado) o.push(x.carga === 'pronta' && x.modo && x.modo.tipo === 'carga' ? APP.cargaTxt(fid, x).split(' · ').pop() : info.dado); else o.push('sem dano');
          o.push(info.presos ? 'todos que você prendeu' : info.area ? 'área ' + info.area + ' m' + (info.centro === 'eu' ? ' em volta' : '') : al.txt);
          if (info.cond) o.push(APP.nomeCond(info.cond) + ' ' + info.condT + 't'); if (info.cont) o.push(info.cont.nome + ' ' + info.cont.t + 't'); if (info.empurra) o.push(info.borda && info.area ? 'joga pra borda' : 'joga ' + info.empurra);
          if (info.precisa) o.push('só em alvo ' + APP.nomeCond(info.precisa));
          return bt('usar:' + x.v, 'bt' + (x.carga === 'pronta' ? ' pri' : ''), (x.carga === 'pronta' ? 'Soltar ' : '') + h(x.nome) + ' <small>' + h(o.join(' · ')) + '</small>' + tag);
        }).join('');
      }).join('') + '</div><p class="nota mini">Área em volta de você e a que pega todos que você prendeu saem na hora. As outras: escolha e toque no alvo aceso.</p>' : '<p class="nota">Nenhuma técnica nesta ficha.</p>';
      if (APP.domBotaoHtml && d.dominio && d.dominio.nome) html += '<div class="dom-usar">' + APP.domBotaoHtml(fid) + '</div>';
    } else {
      html += '<div class="tp-lista">' + D.FISICAS.map(function (a) { return bt('fisica:' + a.id, 'bt', h(a.nome) + ' <small>corpo a corpo · ' + h(a.txt) + '</small>' + tg({ tipo: 'fisica', id: a.id })); }).join('') + '</div>';
    }
    return html + '</div>';
  };

  /* modo mira: quem dá pra atingir com a ação escolhida */
  function alvosMira() {
    var M = APP.estado.mira; if (!M) return [];
    var f = APP.ficha(M.ator), t = M.s.tipo === 'tec' && f && (f.d.tecnicas || {})[M.s.id], info = t ? R.tecAlvo(t, f.d, M.s.forma) : null;
    return (APP.alvos(M.ator) || []).map(function (a) {
      var d = APP.distancia(M.ator, a.id), x = { id: a.id, tk: a.tk, nome: a.nome, d: d, ok: true, motivo: '' };
      if (d === null || d > M.alc.q) { x.ok = false; x.motivo = a.nome + ' está longe' + (d === null ? '' : ': ' + APP.metros(d)) + '. O alcance é ' + M.alc.txt + '.'; }
      else if (info && info.precisa && !(APP.temCond && APP.temCond(a.id, info.precisa))) { x.ok = false; x.motivo = M.nome + ' só funciona em alvo ' + APP.nomeCond(info.precisa) + '.'; }
      return x;
    });
  }
  APP.miraInfo = function () {
    var M = APP.estado.mira; if (!M) return null;
    if (!controla(M.ator) || !APP.pecaDe(M.ator)) { APP.estado.mira = null; return null; }
    var por = {}; alvosMira().forEach(function (x) { por[x.tk] = x; });
    var p = APP.pecaDe(M.ator);
    return { ator: M.ator, tk: p.tk, t: p.t, q: M.alc.q, area: M.alc.area, por: por };
  };
  A.mira = function (v, x, el) {
    var E = APP.estado, fid = APP.fichaDe(el), s = acaoDe(v); if (!s || !controla(fid)) return;
    var alc = APP.alcance(fid, s);
    /* forma que carrega: o primeiro toque só carrega, sem alvo */
    var fx = s.tipo === 'tec' && APP.tecFormas ? APP.tecFormas(fid, APP.ficha(fid).d.tecnicas[s.id] || {}, s.id).filter(function (x) { return x.forma === (s.forma || ''); })[0] : null;
    var ps = s.tipo === 'marcial' && APP.marcialPrep ? APP.marcialPrep(fid, s.id) : '';
    if ((fx && fx.carga && fx.carga !== 'pronta') || (ps && ps !== 'pronta')) { APP.atacar(fid, null, s); APP.sel = null; APP.render(); return; }
    if ((alc.area && alc.eu) || alc.presos) {
      var r = APP.atacar(fid, null, s);
      if (r) { E.mira = null; APP.sel = null; }
      APP.render(); return;
    }
    E.mira = { ator: fid, s: s, alc: alc, nome: nomeAcao(fid, s) };
    APP.sel = null; E.agirAba = null;
    if (!alvosMira().some(function (a) { return a.ok; })) APP.toast('Ninguém no alcance de ' + E.mira.nome + ' (' + alc.txt + '). Chegue mais perto.');
    APP.render();
  };
  A['mira-x'] = function () { APP.estado.mira = null; APP.render(); };
  APP.miraBarHtml = function () {
    var M = APP.estado.mira; if (!M) return '';
    var l = alvosMira(), ok = l.filter(function (a) { return a.ok; });
    return '<div class="mira-bar tab-ui" role="status" data-key="mira"><p><b>' + h(M.nome) + '</b> · ' + (M.alc.area ? 'área de ' + M.alc.areaM + ' m no alvo · ' : '') + 'alcance ' + h(M.alc.txt) + '<br>' +
      (ok.length ? 'Toque em quem está aceso: ' + h(ok.map(function (a) { return a.nome; }).join(', ')) + '.' : 'Ninguém no alcance. Arraste ' + h(nomeAtor(M.ator)) + ' pra mais perto.') + '</p>' +
      '<button class="bt mini" data-a="mira-x">Cancelar</button></div>';
  };
  /* toque numa peça durante a mira: ataca se der, senão diz por quê */
  APP.miraToque = function (tk) {
    var E = APP.estado, M = E.mira; if (!M) return false;
    if (!tk) return true;
    var t = (E.tokens || {})[tk]; if (!t || t.tipo === 'obj') return true;
    var aid = t.ficha || 'tk:' + tk;
    if (aid === M.ator) { APP.toast('Toque em quem você quer atingir.'); return true; }
    var a = alvosMira().filter(function (x) { return x.id === aid; })[0];
    if (!a || !a.ok) { APP.toast(a ? a.motivo : 'Não dá pra atingir essa peça.'); return true; }
    E.mira = null;
    E.alvos = Object.assign({}, E.alvos); E.alvos[M.ator] = aid;
    E.dtOutra = Object.assign({}, E.dtOutra); delete E.dtOutra[M.ator];
    APP.atacar(M.ator, aid, M.s);
    return true;
  };
})(window);
