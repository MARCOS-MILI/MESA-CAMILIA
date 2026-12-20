/* Ações da vez, reações, recarga e a explicação do combate (livro: Seu turno, Reações, Limitações).
   Na sua vez: 1 Principal + 1 Complementar, ou 2 Complementares, ou 1 Completa. Livres não contam.
   Conta em d.combate.ac = {r, ini, p, c, k, mov, so, sh, txt, fim} (r = rodada, ini = o combate): outra rodada ou outro combate zera.
   Só vale no combate e pra quem está na iniciativa. Jogador: só na própria vez e dentro do que sobra (senão avisa e não faz).
   Mestre: faz e só avisa na barra. Soltar carga ou concentração é livre e vale no começo de qualquer vez depois (livro).
   Contra-atacar (depois de Desviar ou Bloquear que deu): o alvo não reage, quem contra-ataca perde a próxima vez
   (d.combate.perde = {r, ini}) e não faz dois seguidos (d.combate.cta, sai quando ele age numa vez normal).
   Tempo de Recarga: d.recarga.{t + técnica | m + golpe} = {r, ate, c}: volta na rodada ate. Uso Limitado: ate enorme.
   Explicação do combate (aula): abre sozinha na rodada 1 (uma vez por combate em cada aparelho) ou quando o mestre manda (mesa/combate.aula). */
(function (g) {
  'use strict';
  var APP = g.APP, R = g.REGRAS, D = g.DADOS, A = APP.acoes, h = APP.h, n = R.n;
  var NOME = { p: 'Principal', c: 'Complementar', k: 'Completa', pc: 'Principal + Complementar', l: 'Livre', so: 'Livre', sh: 'Ação do shikigami', contra: 'Reação' };

  function cb() { var c = APP.estado.combate; return c && c.ordem && c.ordem.length ? c : null; }
  function rod() { var c = cb(); return c ? n(c.rodada, 1) : 0; }
  function ini() { var c = cb(); return c && c.ini ? String(c.ini) : ''; }
  function idx(fid) { var c = cb(); if (!c) return -1; for (var i = 0; i < c.ordem.length; i++) if (c.ordem[i].id === fid) return i; return -1; }
  function naOrdem(fid) { return idx(fid) >= 0; }
  function daVez(fid) { var c = cb(); return !!c && idx(fid) === n(c.turno); }
  function acDe(fid) {
    var f = APP.ficha(fid), a = f && f.d.combate && f.d.combate.ac;
    return a && n(a.r) === rod() && String(a.ini || '') === ini() ? a : { r: rod(), ini: ini() };
  }
  function perdeu(fid) { var f = APP.ficha(fid), p = f && f.d.combate && f.d.combate.perde; return !!p && n(p.r) === rod() && String(p.ini || '') === ini(); }
  /* a próxima vez de quem contra-atacou: ainda nesta rodada se ele vem depois de quem está agindo, senão na próxima */
  function proxVez(fid) { var c = cb(); return idx(fid) > n(c && c.turno) ? rod() : rod() + 1; }
  function guerreador(d) { return /guerread/i.test(String(d.espec || '')); }
  /* recarga: 0 pronta, -1 uma vez por combate (já usou), N turnos que faltam */
  function recDe(fid, k) {
    var f = APP.ficha(fid), x = f && f.d.recarga && f.d.recarga[k];
    if (!x || !rod() || String(x.c || '') !== ini()) return 0;
    if (n(x.ate) >= 1e6) return -1;
    return R.recargaFalta(x, rod());
  }
  /* recarga que começa agora (nT turnos; 1e9 = uma vez por combate) */
  APP.recargaPor = function (nT) { return { r: rod(), ate: nT >= 1e6 ? 1e9 : rod() + nT + 1, c: ini() }; };
  APP.recargaTxt = function (fid, k) {
    var q = recDe(fid, k);
    return q === -1 ? 'uma vez por combate: já usou' : q ? 'recarga: falta' + (q > 1 ? 'm ' + q + ' turnos' : ' 1 turno') : '';
  };

  /* que ação é: t = 'p', 'c', 'k', 'pc' (golpe fortificado), 'l' (livre), 'so' (se soltar, uma por rodada), 'sh' (shikigami), 'contra'.
     chk = recarga que trava; rec/recN/uso1 = recarga que começa depois de usar */
  function tipoDe(fid, s) {
    var f = APP.ficha(fid); if (!f || !s) return null;
    var d = f.d, c = APP.c(fid), q = null;
    if (s.contra) return { t: 'contra', nome: 'Contra-ataque' };
    if (s.tipo === 'golpe') {
      var it = s.qual && s.qual !== 'punho' && d.equip && d.equip[s.qual];
      /* golpe com manobra: Ação Completa (livro) */
      var mbG = d.combate && d.combate.manobra, MG = mbG && R.manobras(d, c, 'g').indexOf(mbG) >= 0 ? R.MANOBRAS[mbG] : null;
      q = MG ? { t: 'k', nome: MG.nome } : { t: c.fort > 0 && !guerreador(d) ? 'pc' : 'p', nome: it ? it.nome || 'Arma' : 'Soco' };
    } else if (s.tipo === 'tec') {
      var t = d.tecnicas && d.tecnicas[s.id]; if (!t) return null;
      var fm = s.forma && t.formas && t.formas[s.forma] ? s.forma : '', nome = APP.nomeForma ? APP.nomeForma(t, fm ? t.formas[fm] : null) : t.nome || 'Técnica';
      var ce = APP.cargaEstado ? APP.cargaEstado(fid, s.id, fm) : null, info = R.tecAlvo(t, d, fm), k = 't' + s.id;
      if (ce && ce.estado !== 'carregar') q = { t: 'l', nome: 'Soltar ' + nome, solta: true, rec: k, recN: info.recarga };
      else q = { t: t.max ? 'k' : info.ataque ? 'p' : 'c', nome: nome, chk: k, rec: ce ? '' : k, recN: info.recarga };
    } else if (s.tipo === 'marcial') {
      var gm = d.marcial && d.marcial[s.id]; if (!gm) return null;
      var ps = APP.marcialPrep ? APP.marcialPrep(fid, s.id) : '', mi = R.marcial(gm, d, c.soco), u1 = n(gm.lim && gm.lim.uso) > 0, km = 'm' + s.id;
      if (ps && ps !== 'carregar') q = { t: 'l', nome: 'Soltar ' + (gm.nome || 'golpe'), solta: true, rec: km, recN: mi.recarga, uso1: u1 };
      else q = { t: 'k', nome: gm.nome || 'Golpe marcial', chk: km, rec: ps ? '' : km, recN: mi.recarga, uso1: u1 };
    } else if (s.tipo === 'fisica') q = { t: 'p', nome: (D.FISICAS.filter(function (x) { return x.id === s.id; })[0] || {}).nome || 'Ação física' };
    else if (s.tipo === 'cura') q = { t: 'p', nome: 'Cura reversa' };
    else if (s.tipo === 'rev') q = { t: 'p', nome: 'Energia Reversa' };
    else if (s.tipo === 'lua') q = { t: 'p', nome: 'Lua Nebulosa' };
    else if (s.tipo === 'barreira') q = { t: 'p', nome: (R.BARR[s.id] || {}).nome || 'Barreira' };
    else if (s.tipo === 'romper') q = { t: 'p', nome: 'Romper barreira' };
    else if (s.tipo === 'manobra' && R.MANOBRAS[s.id]) {
      /* manobra do Status (Ação Completa): Dash e Passos Fantasma entram na recarga ao usar; Hipervelocidade e Instinto, quando acabam */
      var Mn = R.MANOBRAS[s.id], kx = 'x' + s.id;
      q = { t: 'k', nome: Mn.nome, chk: kx, rec: s.id === 'dash' || s.id === 'fantasma' ? kx : '', recN: Mn.rec };
    }
    else if (s.tipo === 'anti') q = { t: 'p', nome: s.id === 'luar' ? 'Luar da Noite' : (R.ANTI[s.id] || {}).nome || 'Anti-Domínio' };
    else if (s.tipo === 'domsimples') q = { t: 'p', nome: 'Domínio Simples' };
    else if (s.tipo === 'expandir') q = { t: 'k', nome: 'Expansão de Domínio' };
    else if (s.tipo === 'invocar') q = { t: 'c', nome: 'Invocar shikigami' };
    else if (s.tipo === 'levantar') q = { t: 'c', nome: 'Levantar' };
    else if (s.tipo === 'estabilizar') q = { t: 'c', nome: 'Estabilizar' };
    else if (s.tipo === 'soltar') q = { t: 'so', nome: 'Se soltar' };
    else if (s.tipo === 'sh') q = { t: 'sh', sid: s.sid, nome: 'Shikigami' };
    return q;
  }

  /* por que não dá ('' = dá). a: as ações da vez (pra testar uma troca, como Andar mais virar Correr) */
  function barra(fid, q, a) {
    if (!q || !naOrdem(fid)) return '';
    var f = APP.ficha(fid), nm = APP.nome(f, fid), cb0 = f.d.combate || {};
    if (q.chk) { var rq = recDe(fid, q.chk); if (rq) return q.nome + (rq === -1 ? ' é uma vez por combate e já foi.' : ' está em recarga: falta' + (rq > 1 ? 'm ' + rq + ' turnos.' : ' 1 turno.')); }
    if (q.t === 'contra') return cb0.cta ? nm + ' já contra-atacou: não dá dois contra-ataques seguidos.' : '';
    if (q.solta) return '';
    if (perdeu(fid)) return nm + ' perdeu esta vez (contra-atacou antes).';
    if (!daVez(fid)) return 'Não é a vez de ' + nm + '. Fora da vez, só reagir.';
    a = a || acDe(fid);
    if (q.t === 'l') return '';
    if (q.t === 'so') return n(a.so) ? nm + ' já tentou se soltar nesta rodada (uma vez por rodada).' : '';
    if (q.t === 'sh') return a.sh && a.sh[q.sid] ? 'Esse shikigami já agiu nesta vez (uma ação por turno).' : '';
    if (R.acCabe(a, q.t)) return '';
    if (q.t === 'pc' && R.acCabe(a, 'p')) return 'Fortificar gasta a Complementar, e ela já foi. Zere o Fortificar pra bater só com a Principal.';
    var fl = R.acFalta(a);
    return q.nome + ' gasta ' + (q.t === 'pc' ? 'a Principal e a Complementar' : 'a ' + NOME[q.t]) + '. ' + nm + (fl ? ' só tem ' + fl + '.' : ' já usou as ações da vez.');
  }
  /* jogador: barra com aviso; mestre: faz e só avisa na barra de ações */
  function porta(fid, q, a) {
    var e = barra(fid, q, a); if (!e) return true;
    if (APP.gm) { APP.estado.acAviso = { fid: fid, txt: e, em: Date.now() }; return true; }
    APP.toast(e); return false;
  }
  function gastar(fid, q) {
    if (!q || !naOrdem(fid)) return;
    var f = APP.ficha(fid); if (!f || !APP.pode(f)) return;
    var o = {}, a = Object.assign({}, acDe(fid)), cb0 = f.d.combate || {};
    a.r = rod(); a.ini = ini();
    if (q.t === 'p' || q.t === 'pc') a.p = n(a.p) + 1;
    if (q.t === 'c' || q.t === 'pc') a.c = n(a.c) + 1;
    if (q.t === 'k') a.k = n(a.k) + 1;
    if (q.t === 'so') a.so = 1;
    if (q.t === 'sh') { a.sh = Object.assign({}, a.sh); a.sh[q.sid] = 1; }
    if (q.t === 'contra') { o['d.combate.cta'] = true; o['d.combate.perde'] = { r: proxVez(fid), ini: ini() }; }
    else {
      if (cb0.cta && !q.solta && daVez(fid)) o['d.combate.cta'] = null;
      a.txt = ((a.txt ? a.txt + ' · ' : '') + q.nome + (q.t !== 'l' && q.t !== 'so' && q.t !== 'sh' ? ' (' + NOME[q.t].toLowerCase() + ')' : '')).slice(-160);
      o['d.combate.ac'] = a;
    }
    if (q.rec && (n(q.recN) > 0 || q.uso1)) o['d.recarga.' + q.rec] = { r: rod(), ate: q.uso1 ? 1e9 : rod() + n(q.recN) + 1, c: ini() };
    APP.mexer(fid, o);
  }

  /* ---------- passa por aqui tudo que gasta ação ---------- */
  var dentro = false, mexidas = 0;
  var mexer0 = APP.mexer, rolagem0 = APP.rolagem;
  APP.mexer = function () { mexidas++; return mexer0.apply(this, arguments); };
  APP.rolagem = function () { mexidas++; return rolagem0.apply(this, arguments); };
  function rodar(fid, q, fn, self, args, ok) {
    if (!porta(fid, q)) return null;
    var m0 = mexidas, r; dentro = true;
    try { r = fn.apply(self, args); } finally { dentro = false; }
    if (ok(r, m0)) gastar(fid, q);
    return r;
  }
  var atacar0 = APP.atacar;
  APP.atacar = function (ator, aid, s) {
    if (dentro || !s) return atacar0.apply(this, arguments);
    var fid = s.tipo === 'sh' ? s.fid : ator, q = tipoDe(fid, s);
    if (!q) return atacar0.apply(this, arguments);
    return rodar(fid, q, atacar0, this, arguments, function (r) { return !!r; });
  };
  var expandir0 = APP.expandir;
  if (expandir0) APP.expandir = function (fid) {
    if (dentro) return expandir0.apply(this, arguments);
    return rodar(fid, tipoDe(fid, { tipo: 'expandir' }), expandir0, this, arguments, function (r) { return !!r; });
  };
  /* botões da ficha: conta se o toque mexeu na ficha ou rolou */
  function embrulhar(nomeA, qDe, fidDe) {
    var f0 = A[nomeA]; if (!f0) return;
    A[nomeA] = function (v, x, el) {
      if (dentro) return f0.apply(this, arguments);
      var fid = fidDe ? fidDe() : APP.fichaDe(el), q = fid ? qDe(fid, v) : null;
      if (!q) return f0.apply(this, arguments);
      return rodar(fid, q, f0, this, arguments, function (r, m0) { return mexidas > m0; });
    };
  }
  embrulhar('usar', function (fid, v) { var p = String(v).split(':'); return tipoDe(fid, { tipo: 'tec', id: p[0], forma: p[1] || '' }); });
  embrulhar('golpe', function (fid, v) { return tipoDe(fid, { tipo: 'golpe', qual: v }); });
  embrulhar('marcial', function (fid, v) { return tipoDe(fid, { tipo: 'marcial', id: v }); });
  embrulhar('cura', function (fid) { return tipoDe(fid, { tipo: 'cura' }); });
  embrulhar('invocar', function (fid) { return tipoDe(fid, { tipo: 'invocar' }); });
  embrulhar('levantar', function (fid) { return tipoDe(fid, { tipo: 'levantar' }); });
  embrulhar('barreira', function (fid, v) { var f = APP.ficha(fid); return v === 'moldar' || (f && f.d.combate && f.d.combate.barreira === v) ? null : tipoDe(fid, { tipo: 'barreira', id: v }); });
  embrulhar('anti', function (fid, v) { var f = APP.ficha(fid); return v === 'saque' || v === 'lua' || (f && f.d.combate && f.d.combate[v]) ? null : tipoDe(fid, { tipo: 'anti', id: v }); });
  embrulhar('manobra', function (fid, v) { var f = APP.ficha(fid); return v !== 'dash' && f && f.d.combate && f.d.combate[v] ? null : tipoDe(fid, { tipo: 'manobra', id: v }); });
  embrulhar('dom-simples', function (fid) { var f = APP.ficha(fid); return f && f.d.combate && f.d.combate.domSimples ? null : tipoDe(fid, { tipo: 'domsimples' }); });
  embrulhar('soltar', function (fid, k) { var cd = D.CONDICOES.filter(function (x) { return x.id === k; })[0]; return cd ? tipoDe(fid, { tipo: cd.sair ? 'estabilizar' : 'soltar' }) : null; });
  embrulhar('troca-ok', function (fid) { var F = APP.estado.folha; return F && F.t ? tipoDe(fid, { tipo: 'tec', id: F.t }) : null; }, function () { var F = APP.estado.folha; return F && F.tipo === 'troca' ? F.id : ''; });

  /* Andar mais (Complementar) e Correr (Completa) no painel da peça */
  var mov0 = A['mov-modo'];
  if (mov0) A['mov-modo'] = function (modo) {
    var t = APP.estado.tokens && APP.estado.tokens[APP.sel], fid = t && t.ficha, f = fid && APP.ficha(fid);
    if (!f || !APP.pode(f) || !naOrdem(fid)) return mov0.apply(this, arguments);
    var m = modo === 'comp' || modo === 'correr' ? modo : '', a = Object.assign({}, acDe(fid));
    if ((a.mov || '') === m) return mov0.apply(this, arguments);
    var q = m ? { t: m === 'comp' ? 'c' : 'k', nome: m === 'comp' ? 'Andar mais' : 'Correr' } : null;
    if (q && !porta(fid, q, Object.assign({}, a, { mov: '' }))) return;
    var r = mov0.apply(this, arguments);
    a.mov = m; a.r = rod(); a.ini = ini();
    APP.mexer(fid, { 'd.combate.ac': a });
    return r;
  };

  /* ---------- etiqueta do custo nos botões ---------- */
  APP.acTag = function (fid, s) {
    var q = tipoDe(fid, s); if (!q) return '';
    var t = q.t === 'so' || q.t === 'contra' ? 'l' : q.t === 'sh' ? 'p' : q.t;
    var rot = q.t === 'pc' ? 'Principal + Compl.' : q.t === 'so' ? '1 por rodada' : q.solta ? 'Livre' : NOME[q.t];
    return ' <i class="ac-t ac-' + t + '">' + h(rot) + '</i>';
  };

  /* ---------- barra "Ações da vez" (aba Combate e Agir com) ---------- */
  APP.acoesHtml = function (fid, mapa) {
    if (!naOrdem(fid)) return '';
    var f = APP.ficha(fid); if (!f) return '';
    var a = acDe(fid), u = R.acUsado(a), vez = daVez(fid), pd = perdeu(fid), cb0 = f.d.combate || {}, fl = R.acFalta(a);
    var est = function (t, q) { return q ? 'usado' : vez && !pd && R.acCabe(a, t) ? 'ok' : 'nao'; };
    var b = function (t, rot, q) { return '<span class="acs-b ' + est(t, q) + '">' + rot + (q > 1 ? ' ×' + q : '') + '</span>'; };
    var sit = pd ? 'Perdeu esta vez (contra-atacou).' : !vez ? 'Fora da vez: só reagir (Desviar, Bloquear).' : fl ? 'Sobrou: ' + fl + '.' : 'Usou tudo. Livres (falar, soltar objeto) ainda dá.';
    var av = APP.estado.acAviso, avt = APP.gm && av && av.fid === fid && Date.now() - av.em < 90000 ? av.txt : '';
    var corpo = '<div class="acs-l">' + b('p', 'Principal', u.p) + b('c', 'Complementar', u.c) + '<i class="acs-ou">ou</i>' + b('k', 'Completa', u.k) + '</div>' +
      '<p class="acs-sit' + (vez && !pd ? ' vez' : '') + '">' + h(sit) + '</p>' +
      (a.txt ? '<p class="nota mini">Usou: ' + h(a.txt) + '</p>' : '') +
      (cb0.cta ? '<p class="nota mini">Contra-atacou: o próximo contra-ataque só depois de uma vez normal.</p>' : '') +
      (avt ? '<p class="aviso-erro">' + h(avt) + ' (no mestre só avisa)</p>' : '') +
      '<div class="linha">' + '<button class="bt mini link" data-a="aula-ver">Como funciona o turno</button>' +
      (vez && !pd && APP.pode(f) && !APP.gm && !a.fim ? '<button class="bt mini" data-a="ac-fim" data-v="' + h(fid) + '">Terminei a vez</button>' : '') +
      (a.fim && vez ? '<span class="tag">terminou a vez</span>' : '') +
      (APP.gm && (u.p || u.c || u.k || pd || a.so) ? '<button class="bt mini" data-a="ac-liberar" data-v="' + h(fid) + '">Liberar ações</button>' : '') + '</div>';
    return mapa ? '<div class="acs acs-mapa" data-key="acs">' + corpo + '</div>' : APP.ui.cartao('動', 'Ações da vez', corpo, 'acs-c');
  };
  A['ac-liberar'] = function (fid) { if (!APP.gm || !fid) return; APP.estado.acAviso = null; APP.mexer(fid, { 'd.combate.ac': null, 'd.combate.perde': null }); APP.render(); };
  A['ac-fim'] = function (fid) {
    var f = APP.ficha(fid); if (!f || !APP.pode(f) || !naOrdem(fid)) return;
    var a = Object.assign({}, acDe(fid), { r: rod(), ini: ini(), fim: true });
    APP.mexer(fid, { 'd.combate.ac': a }); APP.enviar(fid); APP.toast('Pronto: o mestre vê que você terminou a vez.'); APP.render();
  };
  /* quem está na vez já terminou (o mestre vê no botão da vez) */
  APP.vezTerminou = function (fid) { var a = naOrdem(fid) && acDe(fid); return !!(a && a.fim); };

  /* ---------- contra-ataque: depois do Desviar ou Bloquear que deu ---------- */
  APP.contraOferecer = function (def, r) {
    var f = APP.ficha(def); if (!f || !APP.pode(f) || !r || !r.ficha || !naOrdem(def)) return;
    if ((f.d.combate || {}).cta) return;
    APP.estado.contra = { def: def, alvo: r.ficha, quem: String(r.quem || 'quem atacou').slice(0, 40), ate: Date.now() + 30000 };
    setTimeout(function () { var C = APP.estado.contra; if (C && C.ate <= Date.now()) { APP.estado.contra = null; APP.render(); } }, 30500);
    APP.render();
  };
  APP.contraHtml = function () {
    var C = APP.estado.contra; if (!C || C.ate < Date.now()) return '';
    var f = APP.ficha(C.def); if (!f) return '';
    var d = f.d, c = APP.c(C.def), arma = R.lista(d.equip).filter(function (it) { return it.dado && R.rolar(it.dado) && !R.alcanceArma(it); })[0];
    var gms = R.lista(d.marcial).filter(function (gm) { return n(gm.ef && gm.ef.contra) > 0 && !n(gm.lim && gm.lim.preparacao); });
    return '<div class="contra-c" data-key="ct"><p><b>' + h(APP.nome(f, C.def)) + ' se livrou!</b> Contra-atacar ' + h(C.quem) + '? Ele não reage, mas você perde a próxima vez.</p><div class="linha">' +
      '<button class="bt pri" data-a="contra" data-v="golpe:punho">Soco <small>' + h(c.desarmado) + '</small></button>' +
      (arma ? '<button class="bt" data-a="contra" data-v="golpe:' + h(arma.id) + '">' + h(arma.nome || 'Arma') + '</button>' : '') +
      gms.map(function (gm) { return '<button class="bt" data-a="contra" data-v="marcial:' + h(gm.id) + '">' + h(gm.nome || 'Golpe') + '</button>'; }).join('') +
      '<button class="bt link" data-a="contra-x">Não</button></div></div>';
  };
  A.contra = function (v) {
    var C = APP.estado.contra; if (!C) return;
    var p = String(v).split(':'), s = p[0] === 'marcial' ? { tipo: 'marcial', id: p[1], contra: true } : { tipo: 'golpe', qual: p[1] || 'punho', contra: true };
    APP.estado.contra = null;
    APP.atacar(C.def, C.alvo, s);
    APP.render();
  };
  A['contra-x'] = function () { APP.estado.contra = null; APP.render(); };

  /* ---------- explicação animada do combate ---------- */
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { } return null; }
  function minhaFicha() {
    var c = cb(); if (!c) return null;
    var o = c.ordem.filter(function (x) { var f = APP.ficha(x.id); return f && f.tipo === 'pj' && APP.estado.user && f.dono === APP.estado.user.uid; })[0];
    return o ? o.id : null;
  }
  function telas() {
    var fid = minhaFicha(), f = fid && APP.ficha(fid), c = f && APP.c(fid), nm = f ? APP.nome(f, fid) : '';
    var vel = c ? R.velAtual(f.d, c.vel) : 0, desl = Math.ceil(vel / 2), agi = c ? Math.max(0, c.attr.agilidade) : 0;
    return [
      { k: '戦', t: 'Começou o combate', l: ['A ordem sai da <b>Velocidade</b>: quem tem mais age primeiro.', '<b>Rodada</b> é todo mundo agir uma vez (uns 6 segundos na história). <b>Turno</b> é a vez de cada um.', 'Na sua vez, o botão do canto avisa: <b>Sua vez</b>.'] },
      { k: '巡', t: 'Na sua vez, escolha um', l: ['<span class="aula-cb"><b>Principal</b> + <b>Complementar</b></span>', '<span class="aula-cb">ou <b>2 Complementares</b></span>', '<span class="aula-cb">ou <b>1 Completa</b></span>',
        'Ações <b>livres</b> não contam: falar, gritar, soltar um objeto.', 'Andar até metade da Velocidade é de graça' + (c ? ': <b>' + desl + ' m</b> pra ' + h(nm) : '') + '.'] },
      { k: '拳', t: 'Principal', l: ['<b>Atacar</b>: soco, arma ou técnica de ataque.', '<b>Empurrar, agarrar, derrubar</b>.', '<b>Carregar ou concentrar</b> uma técnica.', '<b>Domínio Simples</b> e <b>cura</b> com Energia Reversa.'] },
      { k: '術', t: 'Complementar', l: ['<b>Andar mais</b>: +2 m por Agilidade' + (c ? ' (<b>+' + 2 * agi + ' m</b>)' : '') + '.', '<b>Técnica que não ataca</b>: proteção, suporte, troca.', '<b>Invocar shikigami</b>, <b>levantar</b>, <b>estabilizar</b>.',
        '<b>Fortificar</b> o golpe também é Complementar: soco fortificado gasta as duas.'] },
      { k: '領', t: 'Completa', l: ['<b>Expansão de Domínio</b> e <b>Técnica Máxima</b>.', '<b>Golpe de Arte Marcial</b>.', '<b>Correr</b>: dobra o deslocamento.'] },
      { k: '避', t: 'Fora da sua vez', l: ['Te atacaram? <b>Desviar</b> (Agilidade) ou <b>Bloquear</b> (Físico) contra o número do ataque. Empate é seu.', 'Deu certo? Pode <b>contra-atacar</b>: o outro não reage, mas você <b>perde a próxima vez</b>. Dois seguidos não dá.',
        'Preso? <b>Se soltar</b> é uma tentativa por rodada.'] },
      { k: '動', t: 'No site', l: ['Cada botão diz quanto gasta: <i class="ac-t ac-p">Principal</i> <i class="ac-t ac-c">Complementar</i> <i class="ac-t ac-k">Completa</i>.', 'A barra <b>Ações da vez</b> mostra o que sobrou.',
        'Técnica com <b>Concentração</b> ou <b>Carregamento</b>: paga agora e solta no começo de uma vez depois, sem rolar de novo.', '<b>Recarga</b> conta sozinha. Tocar em <b>Como funciona o turno</b> abre isto de novo.'] }
    ];
  }
  var timer = null;
  function agendar() {
    clearTimeout(timer);
    var E = APP.estado; if (!E.aula || !E.aula.auto) return;
    var reduz = g.matchMedia && g.matchMedia('(prefers-reduced-motion: reduce)').matches;
    timer = setTimeout(function () { var X = APP.estado.aula; if (!X || !X.auto) return; if (X.i < telas().length - 1) { X.i++; APP.render(); agendar(); } }, reduz ? 12000 : 8500);
  }
  function abrirAula(auto) { APP.estado.aula = { i: 0, auto: auto !== false }; APP.render(); agendar(); }
  APP.aulaHtml = function () {
    var X = APP.estado.aula; if (!X) return '';
    var T = telas(), i = Math.max(0, Math.min(T.length - 1, n(X.i))), s = T[i], ult = i === T.length - 1;
    return '<div class="aula-c" data-key="aula' + i + '" role="dialog" aria-modal="true" aria-label="Como funciona o combate">' +
      '<div class="aula-k" aria-hidden="true">' + s.k + '</div><p class="aula-n">' + (i + 1) + ' de ' + T.length + '</p><h2>' + h(s.t) + '</h2>' +
      '<ul class="aula-l">' + s.l.map(function (x, j) { return '<li style="--i:' + j + '">' + x + '</li>'; }).join('') + '</ul>' +
      (X.auto && !ult ? '<div class="aula-bar" aria-hidden="true"><i></i></div>' : '') +
      (ult ? '<label class="chk aula-auto"><input type="checkbox" class="aula-auto-i"' + (ls('cam:aulaAuto') !== '0' ? ' checked' : '') + '><span>Mostrar no começo de todo combate</span></label>' : '') +
      '<div class="aula-bts"><button class="bt" data-a="aula-voltar"' + (i ? '' : ' disabled') + '>Voltar</button>' +
      '<button class="bt pri" data-a="' + (ult ? 'aula-x' : 'aula-prox') + '">' + (ult ? 'Entendi' : 'Próximo') + '</button></div>' +
      (ult ? '' : '<button class="bt link aula-pular" data-a="aula-x">Pular</button>') + '</div>';
  };
  A['aula-ver'] = function () { abrirAula(false); };
  A['aula-prox'] = function () { var X = APP.estado.aula; if (!X) return; X.i = Math.min(telas().length - 1, X.i + 1); X.auto = false; clearTimeout(timer); APP.render(); };
  A['aula-voltar'] = function () { var X = APP.estado.aula; if (!X) return; X.i = Math.max(0, X.i - 1); X.auto = false; clearTimeout(timer); APP.render(); };
  A['aula-x'] = function () { APP.estado.aula = null; clearTimeout(timer); APP.render(); };
  document.addEventListener('change', function (e) { if (e.target && e.target.classList && e.target.classList.contains('aula-auto-i')) ls('cam:aulaAuto', e.target.checked ? '1' : '0'); });
  /* abre sozinha no aparelho dos jogadores: na rodada 1, vez do primeiro, uma vez por combate; ou quando o mestre manda pra todos (até 5 minutos depois).
     No mestre (que ainda está montando a iniciativa) só pelo botão */
  function checarAula() {
    var c = cb(), E = APP.estado; if (!c || E.modo !== 'ok' || E.aula) return;
    var k = 'cam:aula:' + (c.ini || 'x');
    if (!APP.gm && ls('cam:aulaAuto') !== '0' && n(c.rodada, 1) === 1 && n(c.turno) === 0 && !ls(k)) { ls(k, '1'); setTimeout(function () { abrirAula(true); }, 0); return; }
    if (n(c.aula) && String(c.aula) !== ls('cam:aulaVista') && Date.now() - n(c.aula) < 300000) { ls('cam:aulaVista', String(c.aula)); setTimeout(function () { abrirAula(true); }, 0); }
  }
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && APP.estado.aula) A['aula-x'](); });

  APP.aposDesenhar.push(function () {
    var el = document.getElementById('aula');
    if (el) { APP.remendar(el, APP.aulaHtml()); el.classList.toggle('on', !!APP.estado.aula); }
    var ct = document.getElementById('contra');
    if (ct) { var x = APP.contraHtml(); APP.remendar(ct, x); ct.classList.toggle('on', !!x); }
    checarAula();
  });
})(window);
