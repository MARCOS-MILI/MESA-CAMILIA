/* Mapa da mesa: fundo de um molde (moldes.js) ou foto do mestre, grade e peças com a foto do personagem.
   Um dedo arrasta a sua peça (o mestre arrasta todas) ou o mapa; dois dedos dão zoom; roda do mouse também.
   Ao soltar, a peça encaixa no quadrado e a nova posição vai pro banco. Durante o arrasto a tela não é redesenhada:
   o estado fica em APP.arrasto e a peça é movida direto no DOM. */
(function (g) {
  'use strict';
  var APP = g.APP, A = APP.acoes, h = APP.h, U = APP.ui, M = g.MOLDES, C = M.C;
  var Z_MIN = 0.15, Z_MAX = 2.5;
  APP.vista = null; APP.sel = null; APP.arrasto = null;

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function uid() { return APP.estado.user ? APP.estado.user.uid : ''; }
  function podeMover(t) { return !!t && (APP.gm || t.dono === uid()); }
  function tam(t) { return clamp(Math.round(t.tam || 1), 1, 4); }
  function assinatura(s) { s = s || ''; return s.length + ':' + s.slice(-24); }
  function erro(e) { APP.toast('Não salvou: ' + (e && (e.code || e.message) || 'erro')); }

  /* ---------- fundo ---------- */
  var fundoCache = { src: '', url: '' };
  function fundoURL(src) {
    if (fundoCache.src === src) return fundoCache.url;
    if (fundoCache.url) URL.revokeObjectURL(fundoCache.url);
    var b = atob(src.split(',')[1]), u = new Uint8Array(b.length);
    for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
    fundoCache = { src: src, url: URL.createObjectURL(new Blob([u], { type: 'image/jpeg' })) };
    return fundoCache.url;
  }
  APP.mapaAtual = function () {
    var m = APP.estado.mapa || {}, f = APP.estado.fundo;
    var base = { grade: m.grade !== false, quad: Number(m.quad) > 0 ? Number(m.quad) : 2 };
    if (m.molde === 'proprio' && f && APP.img(f.img)) {
      return Object.assign(base, { molde: 'proprio', nome: 'Fundo próprio', w: clamp(Math.round(m.w || 24), 4, 80), h: clamp(Math.round(m.h || 18), 4, 80), url: fundoURL(f.img) });
    }
    var mo = M.por(m.molde) || M.lista[0];
    return Object.assign(base, { molde: mo.id, nome: mo.nome, w: mo.w, h: mo.h, url: M.url(mo.id) });
  };

  /* ---------- vista (posição e zoom) ---------- */
  function tela() {
    var el = document.querySelector('.tab');
    return el ? el.getBoundingClientRect() : { left: 0, top: 52, width: innerWidth, height: innerHeight - 52 };
  }
  function tf(v) { return 'translate3d(' + v.x.toFixed(1) + 'px,' + v.y.toFixed(1) + 'px,0) scale(' + v.z.toFixed(4) + ')'; }
  function vistaInicial(m) {
    var s = tela(), W = m.w * C, H = m.h * C;
    var z = clamp(Math.max(Math.min(s.width / W, s.height / H), .6), Z_MIN, 1);
    var meu = lista().filter(function (o) { return o.t.dono === uid(); })[0];
    if (meu) {
      z = Math.max(z, .75);
      var cx = (meu.t.x + tam(meu.t) / 2) * C, cy = (meu.t.y + tam(meu.t) / 2) * C;
      return { x: s.width / 2 - cx * z, y: s.height / 2 - cy * z, z: z };
    }
    return { x: (s.width - W * z) / 2, y: (s.height - H * z) / 2, z: z };
  }
  function aplicarVista() {
    var mu = document.querySelector('.tab-mundo'); if (!mu) return;
    mu.style.transform = tf(APP.vista); mu.style.setProperty('--z', APP.vista.z.toFixed(4));
  }
  function zoomEm(cx, cy, k) {
    var v = APP.vista, r = tela(), z = clamp(v.z * k, Z_MIN, Z_MAX);
    var wx = (cx - r.left - v.x) / v.z, wy = (cy - r.top - v.y) / v.z;
    APP.vista = { x: cx - r.left - wx * z, y: cy - r.top - wy * z, z: z };
    aplicarVista();
  }

  /* ---------- peças ---------- */
  function lista() {
    var T = APP.estado.tokens || {};
    return Object.keys(T).map(function (id) { return { id: id, t: T[id] }; }).sort(function (a, b) { return (a.t.em || 0) - (b.t.em || 0); });
  }
  function nomeDe(t) { var f = t.ficha && APP.ficha(t.ficha); return f ? APP.nome(f, t.ficha) : (t.nome || 'Peça'); }
  function lugar(id, t, m) {
    var a = APP.arrasto, n = tam(t);
    if (a && a.id === id) return a.px;
    return { x: clamp(Math.round(t.x) || 0, 0, m.w - n) * C, y: clamp(Math.round(t.y) || 0, 0, m.h - n) * C };
  }
  function peca(id, t, m) {
    var n = tam(t), lado = n * C, f = t.ficha ? APP.ficha(t.ficha) : null, c = f && APP.pode(f) ? APP.c(t.ficha) : null;
    var nome = nomeDe(t), foto = APP.img(t.foto), p = lugar(id, t, m), barra = '';
    if (c && !c.semPV) barra = '<i class="tk-pv"><i style="transform:scaleX(' + (c.pv > 0 ? clamp(c.atual.pv / c.pv, 0, 1) : 0).toFixed(3) + ')"></i></i>';
    var cls = 'tk tk-' + (t.tipo === 'npc' || t.tipo === 'pj' ? t.tipo : 'peca') + (APP.sel === id ? ' sel' : '') + (t.oculto ? ' oculto' : '') +
      (podeMover(t) ? ' meu' : '') + (APP.arrasto && APP.arrasto.id === id ? ' arr' : '') + (c && !c.semPV && c.atual.pv <= 0 ? ' caido' : '') + (levou(id) ? ' levou' : '');
    return '<div class="' + cls + '" data-tk="' + h(id) + '" data-key="tk' + h(id) + '" style="width:' + lado + 'px;height:' + lado + 'px;transform:translate3d(' + p.x + 'px,' + p.y + 'px,0)">' +
      '<div class="tk-f">' + (foto ? '<img src="' + foto + '" alt="" draggable="false">' : '<span>' + h(nome.trim().charAt(0).toUpperCase() || '?') + '</span>') + '</div>' +
      barra + '<b class="tk-n">' + h(nome) + '</b></div>';
  }
  /* efeito de uma rolagem no mapa (combate.js põe em APP.estado.fxMapa): rastro de quem fez até quem levou e a explosão no alvo */
  function levou(id) { return (APP.estado.fxMapa || []).some(function (x) { return x.para === id && x.ok && x.de !== id; }); }
  function centro(id, m) {
    var t = APP.estado.tokens[id]; if (!t) return null;
    var p = lugar(id, t, m), r = tam(t) * C / 2;
    return { x: p.x + r, y: p.y + r };
  }
  function fxMapa(m) {
    return (APP.estado.fxMapa || []).map(function (x) {
      var a = x.de && centro(x.de, m), b = x.para && centro(x.para, m), s = '', c = b || a;
      if (a && b && x.de !== x.para) {
        var dx = b.x - a.x, dy = b.y - a.y;
        s += '<i class="fxm-rastro" style="width:' + Math.round(Math.sqrt(dx * dx + dy * dy)) + 'px;transform:translate3d(' + a.x + 'px,' + a.y + 'px,0) rotate(' + (Math.atan2(dy, dx) * 180 / Math.PI).toFixed(1) + 'deg)"></i>';
      }
      if (c) s += '<div class="fxm-alvo' + (x.ok ? '' : ' errou') + '" style="transform:translate3d(' + c.x + 'px,' + c.y + 'px,0)"><i class="fxm-anel"></i><div class="pl-fx">' + APP.fxPart(10) + '</div></div>';
      return '<div class="fxm t-' + h(x.tema) + '" data-key="fx' + h(x.k) + '">' + s + '</div>';
    }).join('');
  }
  function encaixe(a, m) {
    var t = APP.estado.tokens[a.id], n = t ? tam(t) : 1;
    return { x: clamp(Math.round(a.px.x / C), 0, m.w - n), y: clamp(Math.round(a.px.y / C), 0, m.h - n) };
  }
  /* régua do arrasto: linha de onde saiu, quadrado onde vai cair e a distância em metros */
  function regua(m) {
    var a = APP.arrasto, t = a && APP.estado.tokens[a.id]; if (!t) return '';
    var meio = tam(t) * C / 2, alvo = encaixe(a, m);
    var x1 = a.de.x * C + meio, y1 = a.de.y * C + meio, x2 = a.px.x + meio, y2 = a.px.y + meio;
    var q = Math.sqrt(Math.pow(alvo.x - a.de.x, 2) + Math.pow(alvo.y - a.de.y, 2)), metros = Math.round(q * m.quad * 2) / 2;
    return '<svg class="tab-linha" width="' + m.w * C + '" height="' + m.h * C + '" aria-hidden="true"><line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '"/></svg>' +
      '<div class="tk-alvo" style="width:' + tam(t) * C + 'px;height:' + tam(t) * C + 'px;transform:translate3d(' + alvo.x * C + 'px,' + alvo.y * C + 'px,0)"></div>' +
      '<b class="tab-m" style="transform:translate3d(' + x2 + 'px,' + (y2 - meio) + 'px,0)"><span>' + String(metros).replace('.', ',') + ' m</span></b>';
  }
  function moverPeca() {
    var a = APP.arrasto; if (!a) return;
    var el = document.querySelector('.tk[data-tk="' + a.id.replace(/"/g, '') + '"]');
    if (el) { el.style.transform = 'translate3d(' + a.px.x + 'px,' + a.px.y + 'px,0)'; el.classList.add('arr'); }
    var r = document.querySelector('.tab-r'); if (r) r.innerHTML = regua(APP.mapaAtual());
  }

  /* ---------- tela ---------- */
  APP.telas.mapa = function () {
    var m = APP.mapaAtual(), chave = m.molde + ':' + m.w + 'x' + m.h;
    if (!APP.vista || APP.vistaDe !== chave) { APP.vista = vistaInicial(m); APP.vistaDe = chave; }
    var v = APP.vista, W = m.w * C, H = m.h * C;
    if (APP.sel && !APP.estado.tokens[APP.sel]) APP.sel = null;
    return '<div class="tab" data-key="tab">' +
      '<div class="tab-mundo" style="width:' + W + 'px;height:' + H + 'px;transform:' + tf(v) + ';--z:' + v.z.toFixed(4) + '">' +
      '<img class="tab-fundo" src="' + m.url + '" alt="" draggable="false" width="' + W + '" height="' + H + '">' +
      (m.grade ? '<div class="tab-grade"></div>' : '') +
      '<div class="tab-r">' + regua(m) + '</div>' +
      lista().map(function (o) { return peca(o.id, o.t, m); }).join('') +
      '<div class="tab-fx">' + fxMapa(m) + '</div></div>' +
      barra(m) + painel(APP.sel && APP.estado.tokens[APP.sel]) + '</div>';
  };
  function barra(m) {
    return '<div class="tab-bar tab-ui">' +
      '<button class="bt mini pri" data-a="tab-pecas">+ Peça</button>' +
      (APP.gm ? '<button class="bt mini" data-a="tab-moldes">Mapa</button>' : '') +
      '<span class="tab-nome">' + h(m.nome) + '</span>' +
      '<button class="bt mini tab-z" data-a="tab-zoom" data-v="-1" aria-label="Afastar">−</button>' +
      '<button class="bt mini tab-z" data-a="tab-zoom" data-v="1" aria-label="Aproximar">+</button>' +
      '<button class="bt mini tab-z" data-a="tab-centro" aria-label="Centralizar"><svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="6" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="10" cy="10" r="2" fill="currentColor"/></svg></button></div>';
  }
  function painel(t) {
    if (!t) return '';
    var id = APP.sel, f = t.ficha ? APP.ficha(t.ficha) : null, c = f && APP.pode(f) ? APP.c(t.ficha) : null, pode = podeMover(t);
    /* no mapa só o PV tem botão; PEA e PE aparecem pra consulta (o resto fica na ficha) */
    var st = '';
    if (c) {
      var r0 = c.semPV ? 'pea' : 'pv', resto = ['pv', 'pea', 'pe'].filter(function (r) { return r !== r0 && !(r === 'pv' && c.semPV); });
      st = '<div class="tp-st"><span class="mc-r ' + r0 + '">' + r0.toUpperCase() + '</span><b>' + c.atual[r0] + '<small>/' + c[r0] + '</small></b>' +
        '<button class="bt mini menos" data-a="st" data-v="' + r0 + '" data-n="-1" aria-label="' + r0.toUpperCase() + ' menos 1">−</button>' +
        '<button class="bt mini" data-a="st" data-v="' + r0 + '" data-n="1" aria-label="' + r0.toUpperCase() + ' mais 1">+</button></div>' +
        '<p class="tp-resto">' + resto.map(function (r) { return '<span class="mc-r ' + r + '">' + r.toUpperCase() + '</span> ' + c.atual[r] + '/' + c[r]; }).join(' · ') + '</p>';
    }
    var foto = APP.img(t.foto), agir = APP.agirHtml ? APP.agirHtml(id, t) : '';
    return '<div class="tab-sel tab-ui' + (agir ? ' com-agir' : '') + '" data-key="tsel' + h(id) + '" role="region" aria-label="Peça selecionada">' +
      '<div class="tp-cab"><div class="tp-f">' + (foto ? '<img src="' + foto + '" alt="">' : '<span>' + h(nomeDe(t).charAt(0).toUpperCase()) + '</span>') + '</div>' +
      '<b>' + h(nomeDe(t)) + '</b>' + (t.oculto ? '<span class="tag">escondida</span>' : '') +
      '<button class="tp-x" data-a="tab-sel-x" aria-label="Fechar">×</button></div>' +
      (st ? '<div class="tp-sts" data-f="' + h(t.ficha) + '">' + st + '</div>' : '') + agir +
      '<div class="tp-bts">' +
      (pode ? '<button class="bt mini" data-a="tk-tam">Tamanho ' + tam(t) + '</button>' : '') +
      (pode ? '<label class="bt mini arq">Foto<input type="file" accept="image/*" data-arquivo="tk-foto" hidden></label>' : '') +
      (APP.gm ? '<button class="bt mini" data-a="tk-oculto">' + (t.oculto ? 'Mostrar' : 'Esconder') + '</button>' : '') +
      (f ? '<a class="bt mini" href="#/f/' + h(t.ficha) + '">Ficha</a>' : '') +
      (pode ? '<button class="bt mini perigo" data-a="tk-tirar">Tirar</button>' : '') +
      (!pode && !agir ? '<span class="nota mini">Só o dono ou o mestre mexe nesta peça.</span>' : '') +
      '</div></div>';
  }

  /* ---------- toque, arrasto e zoom ---------- */
  var P = {}, G = null;
  function pt(e) { return { x: e.clientX, y: e.clientY }; }
  function copia(v) { return { x: v.x, y: v.y, z: v.z }; }
  function dist(a, b) { return Math.sqrt(Math.pow(a.x - b.x, 2) + Math.pow(a.y - b.y, 2)); }
  function meio(a, b) { return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; }
  function cancelarArrasto() { if (APP.arrasto) { APP.arrasto = null; APP.render(); } }

  document.addEventListener('pointerdown', function (e) {
    var tab = e.target.closest && e.target.closest('.tab');
    if (!tab || e.target.closest('.tab-ui') || !APP.vista) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    P[e.pointerId] = pt(e);
    try { tab.setPointerCapture(e.pointerId); } catch (x) { /* sem captura */ }
    var ids = Object.keys(P);
    if (ids.length >= 2) {
      cancelarArrasto();
      G = { tipo: 'pinca', d0: dist(P[ids[0]], P[ids[1]]) || 1, v0: copia(APP.vista), m0: meio(P[ids[0]], P[ids[1]]) };
      return;
    }
    var tk = e.target.closest('.tk'), id = tk && tk.getAttribute('data-tk'), t = id && APP.estado.tokens[id];
    G = { tipo: t && podeMover(t) ? 'peca' : 'pan', id: id, toque: t ? id : null, p0: pt(e), v0: copia(APP.vista), moveu: false };
    if (G.tipo === 'peca') G.de = { x: Math.round(t.x) || 0, y: Math.round(t.y) || 0 };
  });
  window.addEventListener('pointermove', function (e) {
    if (!P[e.pointerId] || !G) return;
    P[e.pointerId] = pt(e);
    if (G.tipo === 'pinca') {
      var ids = Object.keys(P); if (ids.length < 2) return;
      var a = P[ids[0]], b = P[ids[1]], m = meio(a, b), r = tela();
      var z = clamp(G.v0.z * dist(a, b) / G.d0, Z_MIN, Z_MAX);
      var wx = (G.m0.x - r.left - G.v0.x) / G.v0.z, wy = (G.m0.y - r.top - G.v0.y) / G.v0.z;
      APP.vista = { x: m.x - r.left - wx * z, y: m.y - r.top - wy * z, z: z };
      aplicarVista(); return;
    }
    var dx = e.clientX - G.p0.x, dy = e.clientY - G.p0.y;
    if (!G.moveu && dx * dx + dy * dy < 49) return;
    G.moveu = true;
    if (G.tipo === 'pan') { APP.vista = { x: G.v0.x + dx, y: G.v0.y + dy, z: G.v0.z }; aplicarVista(); return; }
    if (!APP.estado.tokens[G.id]) { G = null; cancelarArrasto(); return; }
    APP.arrasto = { id: G.id, de: G.de, px: { x: G.de.x * C + dx / APP.vista.z, y: G.de.y * C + dy / APP.vista.z } };
    moverPeca();
  });
  function soltar(e) {
    if (!P[e.pointerId]) return;
    delete P[e.pointerId];
    if (!G) return;
    var restam = Object.keys(P);
    if (G.tipo === 'pinca') {
      G = restam.length === 1 ? { tipo: 'pan', p0: P[restam[0]], v0: copia(APP.vista), moveu: true } : restam.length ? G : null;
      return;
    }
    if (restam.length) return;
    var g0 = G; G = null;
    if (!g0.moveu) { APP.sel = g0.toque && APP.sel !== g0.toque ? g0.toque : null; APP.estado.agirAba = null; APP.render(); return; }
    if (g0.tipo !== 'peca' || !APP.arrasto) return;
    var a = APP.arrasto, alvo = encaixe(a, APP.mapaAtual()), t = APP.estado.tokens[a.id];
    APP.arrasto = null;
    if (t && (alvo.x !== t.x || alvo.y !== t.y)) {
      t.x = alvo.x; t.y = alvo.y;
      APP.banco.token(a.id, { x: alvo.x, y: alvo.y }).catch(erro);
    }
    APP.render();
  }
  window.addEventListener('pointerup', soltar);
  window.addEventListener('pointercancel', soltar);
  document.addEventListener('wheel', function (e) {
    var tab = e.target.closest && e.target.closest('.tab');
    if (!tab || e.target.closest('.tab-ui') || !APP.vista) return;
    e.preventDefault();
    zoomEm(e.clientX, e.clientY, Math.exp(-e.deltaY * 0.0015));
  }, { passive: false });

  /* ---------- ações ---------- */
  A['tab-zoom'] = function (v) { var r = tela(); zoomEm(r.left + r.width / 2, r.top + r.height / 2, Number(v) > 0 ? 1.25 : 0.8); };
  A['tab-centro'] = function () { APP.vista = vistaInicial(APP.mapaAtual()); aplicarVista(); };
  A['tab-sel-x'] = function () { APP.sel = null; APP.render(); };
  A['tab-pecas'] = function () { APP.abrir({ tipo: 'pecas' }); };
  A['tab-moldes'] = function () { if (APP.gm) APP.abrir({ tipo: 'moldes' }); };
  function selecionada() { return APP.sel && APP.estado.tokens[APP.sel]; }
  A['tk-tam'] = function () {
    var t = selecionada(); if (!podeMover(t)) return;
    var m = APP.mapaAtual(), n = tam(t) % 4 + 1, o = { tam: n };
    if (t.x > m.w - n) o.x = m.w - n;
    if (t.y > m.h - n) o.y = m.h - n;
    Object.assign(t, o); APP.render();
    APP.banco.token(APP.sel, o).catch(erro);
  };
  A['tk-oculto'] = function () {
    var t = selecionada(); if (!t || !APP.gm) return;
    t.oculto = !t.oculto; APP.render();
    APP.banco.token(APP.sel, { oculto: t.oculto }).catch(erro);
    APP.toast(t.oculto ? 'Escondida: só você vê.' : 'Agora todo mundo vê.');
  };
  A['tk-tirar'] = function () {
    var id = APP.sel, t = selecionada(); if (!podeMover(t)) return;
    APP.sel = null; delete APP.estado.tokens[id]; APP.render();
    APP.banco.apagarToken(id).catch(erro);
  };
  A['tk-foto'] = function (arq) {
    var id = APP.sel, t = selecionada(); if (!arq || !podeMover(t)) return;
    var f = t.ficha && APP.ficha(t.ficha);
    Promise.all([APP.reduzirImg(arq, 160, true, .8), f && APP.pode(f) ? APP.reduzirFoto(arq) : null]).then(function (r) {
      var o = { foto: r[0].url };
      if (r[1]) { APP.set(t.ficha, 'foto', r[1]); o.fotoDe = assinatura(r[1]); }
      Object.assign(t, o); APP.render();
      return APP.banco.token(id, o);
    }).catch(function (e) { APP.toast(e.message || 'Não consegui usar essa foto.'); });
  };

  /* lugar livre perto do meio da tela */
  function livre(n) {
    var m = APP.mapaAtual(), r = tela(), v = APP.vista || vistaInicial(m);
    var cx = Math.round((r.width / 2 - v.x) / v.z / C - n / 2), cy = Math.round((r.height / 2 - v.y) / v.z / C - n / 2);
    var ocupado = lista().map(function (o) { return { x: o.t.x, y: o.t.y, n: tam(o.t) }; });
    function bate(x, y) { return ocupado.some(function (o) { return x < o.x + o.n && o.x < x + n && y < o.y + o.n && o.y < y + n; }); }
    for (var raio = 0; raio < 8; raio++) {
      for (var dx = -raio; dx <= raio; dx++) for (var dy = -raio; dy <= raio; dy++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== raio) continue;
        var x = clamp(cx + dx, 0, m.w - n), y = clamp(cy + dy, 0, m.h - n);
        if (!bate(x, y)) return { x: x, y: y };
      }
    }
    return { x: clamp(cx, 0, m.w - n), y: clamp(cy, 0, m.h - n) };
  }
  function criar(doc) {
    var p = livre(doc.tam || 1);
    doc = Object.assign({ x: p.x, y: p.y, tam: 1, oculto: false, em: Date.now() }, doc);
    return APP.banco.criarToken(doc).then(function (id) {
      APP.estado.folha = null; APP.render();
      APP.toast(doc.foto ? 'Peça no mapa. Arraste pra mover.' : 'Peça no mapa. Toque nela e em Foto pra pôr a foto.');
    }, erro);
  }
  A['tk-ficha'] = function (fid) {
    var f = APP.ficha(fid); if (!f) return;
    var doc = {
      dono: f.tipo === 'pj' && f.dono ? f.dono : uid(), ficha: fid, nome: String(f.d.nome || 'Sem nome').slice(0, 40),
      foto: '', fotoDe: assinatura(f.d.foto), tipo: f.tipo === 'npc' ? 'npc' : 'pj'
    };
    Object.assign(doc, dtDe(f, fid));
    if (!APP.gm) doc.dono = uid();
    (APP.img(f.d.foto) ? APP.reduzirImg(f.d.foto, 160, true, .8).then(function (r) { return r.url; }, function () { return ''; }) : Promise.resolve(''))
      .then(function (foto) { doc.foto = foto; return criar(doc); });
  };
  A['pc-foto'] = function (arq) {
    APP.reduzirImg(arq, 160, true, .8).then(function (r) {
      if (APP.estado.folha && APP.estado.folha.tipo === 'pecas') { APP.estado.folha.foto = r.url; APP.render(); }
    }, function (e) { APP.toast(e.message); });
  };
  A['tk-avulsa'] = function () {
    var F = APP.estado.folha || {}, el = APP.$('#pc-nome'), nome = (el && el.value || '').trim().slice(0, 40);
    if (!nome) { APP.toast('Dê um nome pra peça.'); el && el.focus(); return; }
    criar({ dono: uid(), ficha: '', nome: nome, foto: F.foto || '', tipo: 'peca' });
  };

  /* ---------- mapa (só o mestre) ---------- */
  A['tab-molde'] = function (id) {
    if (!APP.gm) return;
    if (id === 'proprio' && !APP.estado.fundo) return;
    APP.estado.mapa = Object.assign({}, APP.estado.mapa, { molde: id }); APP.render();
    APP.banco.mapa({ molde: id }).catch(erro);
  };
  A['tab-grade'] = function (v) {
    APP.estado.mapa = Object.assign({}, APP.estado.mapa, { grade: !!v }); APP.render();
    APP.banco.mapa({ grade: !!v }).catch(erro);
  };
  A['tab-quad'] = function (v) {
    var q = clamp(Math.round(Number(String(v).replace(',', '.')) * 2) / 2 || 2, .5, 20);
    APP.estado.mapa = Object.assign({}, APP.estado.mapa, { quad: q }); APP.render();
    APP.banco.mapa({ quad: q }).catch(erro);
  };
  A['tab-colunas'] = function (v) {
    var f = APP.estado.fundo; if (!f) return;
    var w = clamp(Math.round(Number(v)) || 24, 4, 80), hh = clamp(Math.round(w * f.h / f.w), 4, 80);
    APP.estado.mapa = Object.assign({}, APP.estado.mapa, { w: w, h: hh }); APP.render();
    APP.banco.mapa({ w: w, h: hh }).catch(erro);
  };
  A['tab-fundo'] = function (arq) {
    if (!APP.gm || !arq) return;
    APP.toast('Preparando a imagem...');
    APP.reduzirImg(arq, 1600, false, .72).then(function (r) {
      return r.url.length > 900000 ? APP.reduzirImg(arq, 1200, false, .62) : r;
    }).then(function (r) {
      var w = clamp(Math.round(r.w / C), 8, 40), hh = clamp(Math.round(w * r.h / r.w), 4, 80);
      APP.estado.fundo = { img: r.url, w: r.w, h: r.h };
      APP.estado.mapa = Object.assign({}, APP.estado.mapa, { molde: 'proprio', w: w, h: hh });
      APP.estado.folha = null; APP.render();
      return APP.banco.fundo({ img: r.url, w: r.w, h: r.h }).then(function () { return APP.banco.mapa({ molde: 'proprio', w: w, h: hh }); });
    }).then(function () { APP.toast('Fundo novo no mapa.'); }, function (e) { APP.toast(e.message || 'Não consegui usar essa imagem.'); });
  };

  /* ---------- folhas ---------- */
  APP.folhas.pecas = function (F) {
    var E = APP.estado, ja = {};
    lista().forEach(function (o) { if (o.t.ficha) ja[o.t.ficha] = true; });
    var ids = Object.keys(E.fichas).filter(function (id) { return !ja[id] && (APP.gm || E.fichas[id].dono === uid()); });
    ids.sort(function (a, b) {
      var fa = E.fichas[a], fb = E.fichas[b];
      return (fa.tipo === fb.tipo ? 0 : fa.tipo === 'pj' ? -1 : 1) || String(APP.nome(fa, a)).localeCompare(String(APP.nome(fb, b)));
    });
    var fichas = ids.length ? '<div class="pcs">' + ids.map(function (id) {
      var f = E.fichas[id];
      return '<button class="pc" data-a="tk-ficha" data-v="' + h(id) + '" data-key="pc' + h(id) + '">' + U.retrato(f.d) +
        '<span><b>' + h(APP.nome(f, id)) + '</b><small>' + (f.tipo === 'npc' ? 'NPC' : 'Personagem') + '</small></span><i>Colocar</i></button>';
    }).join('') + '</div>' : '<p class="nota">' + (Object.keys(E.fichas).length ? 'As fichas que você pode pôr já estão no mapa.' : 'Crie a sua ficha primeiro, ou use uma peça avulsa aqui embaixo.') + '</p>';
    return '<h3 class="folha-t">Colocar no mapa</h3>' + fichas +
      '<h4 class="folha-st">Peça avulsa</h4>' +
      '<form class="pc-av" data-a-submit="tk-avulsa">' +
      '<div class="pc-prev">' + (F.foto ? '<img src="' + F.foto + '" alt="">' : '<span>?</span>') + '</div>' +
      '<input class="in" id="pc-nome" placeholder="Nome (ex.: carro, porta, maldição)" maxlength="40" autocomplete="off">' +
      '<div class="linha"><label class="bt fan arq">' + (F.foto ? 'Trocar foto' : 'Escolher foto') + '<input type="file" accept="image/*" data-arquivo="pc-foto" hidden></label>' +
      '<button class="bt pri" type="submit">Pôr no mapa</button></div></form>';
  };
  APP.folhas.moldes = function () {
    var m = APP.mapaAtual(), f = APP.estado.fundo;
    var cards = M.lista.map(function (mo) {
      return '<button class="molde' + (m.molde === mo.id ? ' on' : '') + '" data-a="tab-molde" data-v="' + mo.id + '" data-key="mo' + mo.id + '">' +
        '<img src="' + M.url(mo.id) + '" alt=""><span>' + h(mo.nome) + '</span></button>';
    }).join('');
    if (f && APP.img(f.img)) cards += '<button class="molde' + (m.molde === 'proprio' ? ' on' : '') + '" data-a="tab-molde" data-v="proprio" data-key="mo-proprio"><img src="' + fundoURL(f.img) + '" alt=""><span>Fundo próprio</span></button>';
    return '<h3 class="folha-t">Mapa da mesa</h3><div class="moldes">' + cards + '</div>' +
      '<label class="bt fan arq grande">Usar uma foto como fundo<input type="file" accept="image/*" data-arquivo="tab-fundo" hidden></label>' +
      '<div class="linha">' +
      (m.molde === 'proprio' ? '<label class="campo curto"><span>Colunas</span><input class="in" type="number" inputmode="numeric" min="4" max="80" value="' + m.w + '" data-a-mudar="tab-colunas"></label>' : '') +
      '<label class="campo curto"><span>Metros por quadrado</span><input class="in" type="number" inputmode="decimal" min="0.5" max="20" step="0.5" value="' + m.quad + '" data-a-mudar="tab-quad"></label>' +
      '<label class="chk"><input type="checkbox" data-a-chk="tab-grade"' + (m.grade ? ' checked' : '') + '><span>Grade</span></label></div>' +
      '<p class="nota mini">Trocar o mapa não mexe nas peças. Foto de fundo fica reduzida pra caber no banco.</p>';
  };

  /* ---------- peça acompanha a ficha (nome e foto) ---------- */
  var tSync, fazendo = {};
  function sincronizar() { clearTimeout(tSync); tSync = setTimeout(sincronizarJa, 300); }
  /* a peça leva a DT pra acertar (Velocidade, 0 se Imobilizado): quem não lê a ficha vê a DT por ela */
  function dtDe(f, fid) { var pr = !!(f.d.cond && f.d.cond.imobilizado); return { dt: pr ? 0 : APP.c(fid).vel, preso: pr }; }
  function sincronizarJa() {
    if (!APP.banco || APP.estado.modo !== 'ok') return;
    var T = APP.estado.tokens || {};
    Object.keys(T).forEach(function (id) {
      var t = T[id], f = t.ficha && APP.ficha(t.ficha);
      if (!f || !APP.pode(f) || !podeMover(t)) return;
      var o = {}, nome = String(f.d.nome || 'Sem nome').slice(0, 40), sig = assinatura(f.d.foto);
      if (t.nome !== nome) o.nome = nome;
      var dt = dtDe(f, t.ficha);
      if (t.dt !== dt.dt) o.dt = dt.dt;
      if ((t.preso === true) !== dt.preso) o.preso = dt.preso;
      if ((t.fotoDe || '') !== sig && !fazendo[id]) {
        if (!APP.img(f.d.foto)) { o.foto = ''; o.fotoDe = sig; }
        else {
          fazendo[id] = true;
          APP.reduzirImg(f.d.foto, 160, true, .8).then(function (r) { return APP.banco.token(id, { foto: r.url, fotoDe: sig }); })
            .catch(function () { }).then(function () { delete fazendo[id]; });
        }
      }
      if (Object.keys(o).length) APP.banco.token(id, o).catch(function () { });
    });
  }
  APP.aoFichas = sincronizar;
  APP.aoTokens = sincronizar;
  window.addEventListener('resize', function () { if (APP.rota().tela === 'mapa') APP.render(); });
})(window);
