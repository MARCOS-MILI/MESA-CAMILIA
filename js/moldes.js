/* Moldes de mapa da mesa: arte própria em SVG, vista de cima, inspirada em lugares do Japão.
   Cada quadrado tem 64 px. MOLDES.lista = [{id, nome, w, h}]. MOLDES.url(id) devolve o endereço da imagem
   (feita uma vez só e guardada). MOLDES.svg(id) devolve o texto do SVG (usado nos testes). */
(function (g) {
  'use strict';
  var C = 64;
  function px(v) { return Math.round(v * C * 10) / 10; }
  function sorte(s) { return function () { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }
  function at(o) { var s = ''; for (var k in o) s += ' ' + k + '="' + o[k] + '"'; return s; }

  /* camadas, de baixo pra cima: chão, sombra (borrada), corpo, topo, brilho (borrado), luz, texto */
  function Tela(w, h, semente) {
    this.w = w; this.h = h; this.r = sorte(semente);
    this.chao = []; this.sombra = []; this.corpo = []; this.topo = []; this.brilho = []; this.luz = []; this.texto = [];
  }
  var T = Tela.prototype;
  T.rect = function (c, x, y, w, h, cor, o) { this[c].push('<rect x="' + px(x) + '" y="' + px(y) + '" width="' + px(w) + '" height="' + px(h) + '" fill="' + cor + '"' + at(o || {}) + '/>'); return this; };
  T.circ = function (c, x, y, r, cor, o) { this[c].push('<circle cx="' + px(x) + '" cy="' + px(y) + '" r="' + px(r) + '" fill="' + cor + '"' + at(o || {}) + '/>'); return this; };
  T.elip = function (c, x, y, rx, ry, cor, o) { this[c].push('<ellipse cx="' + px(x) + '" cy="' + px(y) + '" rx="' + px(rx) + '" ry="' + px(ry) + '" fill="' + cor + '"' + at(o || {}) + '/>'); return this; };
  T.linha = function (c, x1, y1, x2, y2, cor, larg, o) { this[c].push('<line x1="' + px(x1) + '" y1="' + px(y1) + '" x2="' + px(x2) + '" y2="' + px(y2) + '" stroke="' + cor + '" stroke-width="' + larg + '"' + at(o || {}) + '/>'); return this; };
  T.txt = function (x, y, s, tam, cor, o) {
    this.texto.push('<text x="' + px(x) + '" y="' + px(y) + '" font-size="' + tam + '" fill="' + cor + '" font-family="Arial Narrow, Arial, Helvetica, sans-serif" font-weight="700" text-anchor="middle" dominant-baseline="middle" letter-spacing="3"' + at(o || {}) + '>' + s + '</text>');
  };
  T.svg = function () {
    var W = this.w * C, H = this.h * C;
    return '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '">' +
      '<defs>' +
      '<filter id="bl" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="10"/></filter>' +
      '<filter id="sb" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="5"/></filter>' +
      '<radialGradient id="vin" cx="50%" cy="50%" r="72%"><stop offset="55%" stop-color="#000" stop-opacity="0"/><stop offset="100%" stop-color="#000" stop-opacity=".5"/></radialGradient>' +
      '<pattern id="asf" width="96" height="96" patternUnits="userSpaceOnUse">' + grao(96, 40, '#ffffff', .05, 11) + grao(96, 30, '#000000', .25, 12) + '</pattern>' +
      '<pattern id="laj" width="32" height="32" patternUnits="userSpaceOnUse"><path d="M0 .5H32M.5 0V32" stroke="#000" stroke-opacity=".22" stroke-width="1"/></pattern>' +
      '<pattern id="piso" width="32" height="32" patternUnits="userSpaceOnUse"><path d="M0 .5H32M.5 0V32" stroke="#fff" stroke-opacity=".07" stroke-width="1"/></pattern>' +
      '<pattern id="telha" width="12" height="9" patternUnits="userSpaceOnUse"><path d="M0 8.5H12" stroke="#000" stroke-opacity=".45" stroke-width="2"/><path d="M0 2.5H12" stroke="#fff" stroke-opacity=".05" stroke-width="1"/></pattern>' +
      '<pattern id="cas" width="40" height="40" patternUnits="userSpaceOnUse">' + grao(40, 14, '#000000', .3, 21) + grao(40, 8, '#ffffff', .12, 22) + '</pattern>' +
      '<linearGradient id="agua" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#123049"/><stop offset="1" stop-color="#0b1d2e"/></linearGradient>' +
      '</defs>' +
      this.chao.join('') + '<g filter="url(#sb)">' + this.sombra.join('') + '</g>' + this.corpo.join('') + this.topo.join('') +
      '<g filter="url(#bl)">' + this.brilho.join('') + '</g>' + this.luz.join('') + this.texto.join('') +
      '<rect width="' + W + '" height="' + H + '" fill="url(#vin)"/></svg>';
  };
  function grao(lado, n, cor, op, s) {
    var r = sorte(s), o = '';
    for (var i = 0; i < n; i++) o += '<circle cx="' + Math.round(r() * lado) + '" cy="' + Math.round(r() * lado) + '" r="' + (0.6 + r() * 1.4).toFixed(1) + '" fill="' + cor + '" fill-opacity="' + op + '"/>';
    return o;
  }

  /* ---------- peças reaproveitadas ---------- */
  var TETO = ['#262836', '#2c2a35', '#232b33', '#2f2b2e', '#29303a', '#33303f', '#25252c'];
  T.predio = function (x, y, w, h, cor) {
    var r = this.r;
    cor = cor || TETO[Math.floor(r() * TETO.length)];
    this.rect('sombra', x + .22, y + .28, w, h, '#000', { opacity: '.7' });
    this.rect('corpo', x, y, w, h, cor, { stroke: '#05050a', 'stroke-width': 3 });
    this.rect('corpo', x + .16, y + .16, w - .32, h - .32, 'none', { stroke: '#fff', 'stroke-opacity': '.07', 'stroke-width': 2 });
    var k = Math.max(1, Math.round(w * h / 5));
    for (var i = 0; i < k; i++) {
      var ax = x + .35 + r() * Math.max(.1, w - 1.1), ay = y + .35 + r() * Math.max(.1, h - 1.1), t = r();
      if (t < .45) this.rect('topo', ax, ay, .5, .36, '#3a3d4a', { stroke: '#121319', 'stroke-width': 2 });
      else if (t < .65) this.circ('topo', ax + .3, ay + .3, .28, '#30333f', { stroke: '#121319', 'stroke-width': 2 });
      else if (t < .82) this.rect('topo', ax, ay, .8, .12, '#454959');
      else this.rect('topo', ax, ay, .42, .42, '#ffd78a', { opacity: '.28' });
    }
    return this;
  };
  T.neon = function (x, y, w, h, cor) {
    this.rect('brilho', x - .15, y - .15, w + .3, h + .3, cor, { opacity: '.9' });
    this.rect('luz', x, y, w, h, cor);
    if (w > .2 && h > .2) this.rect('luz', x + .06, y + .06, w - .12, h - .12, '#fff', { opacity: '.45' });
    return this;
  };
  T.poste = function (x, y, cor, forca) {
    this.circ('brilho', x, y, forca ? .6 : .8, cor || '#ffe0b0', { opacity: forca || '.3' });
    this.circ('luz', x, y, .11, '#fff5dc');
    return this;
  };
  T.arvore = function (x, y, rr, cores) {
    cores = cores || ['#1c3524', '#24452e', '#2f5a3a'];
    this.circ('sombra', x + .2, y + .26, rr, '#000', { opacity: '.6' });
    this.circ('corpo', x, y, rr, cores[0]);
    this.circ('corpo', x - rr * .2, y - rr * .2, rr * .66, cores[1]);
    this.circ('corpo', x - rr * .38, y - rr * .38, rr * .28, cores[2]);
    return this;
  };
  T.carro = function (x, y, dir, cor) {
    var v = dir === 'n' || dir === 's', w = v ? .82 : 1.6, h = v ? 1.6 : .82, x0 = x - w / 2, y0 = y - h / 2;
    this.rect('sombra', x0 + .1, y0 + .14, w, h, '#000', { opacity: '.7', rx: 10 });
    this.rect('corpo', x0, y0, w, h, cor, { rx: 10, stroke: '#0a0a10', 'stroke-width': 2 });
    if (v) this.rect('corpo', x0 + .12, y0 + (dir === 's' ? .85 : .3), w - .24, .45, '#14161e', { rx: 4 });
    else this.rect('corpo', x0 + (dir === 'e' ? .85 : .3), y0 + .12, .45, h - .24, '#14161e', { rx: 4 });
    var f = { n: [[x - .25, y0], [x + .25, y0]], s: [[x - .25, y0 + h], [x + .25, y0 + h]], e: [[x0 + w, y - .25], [x0 + w, y + .25]], w: [[x0, y - .25], [x0, y + .25]] }[dir];
    var b = { n: [[x - .25, y0 + h], [x + .25, y0 + h]], s: [[x - .25, y0], [x + .25, y0]], e: [[x0, y - .25], [x0, y + .25]], w: [[x0 + w, y - .25], [x0 + w, y + .25]] }[dir];
    var self = this;
    f.forEach(function (p) { self.circ('brilho', p[0], p[1], .35, '#fff1c4', { opacity: '.55' }); self.circ('luz', p[0], p[1], .07, '#fffbe8'); });
    b.forEach(function (p) { self.circ('luz', p[0], p[1], .07, '#ff3048'); self.circ('brilho', p[0], p[1], .2, '#ff3048', { opacity: '.6' }); });
    return this;
  };
  /* faixa de pedestre: listras em pé (atravessa rua vertical) ou deitadas (rua horizontal) */
  T.faixaV = function (x0, x1, y, alt) { for (var x = x0 + .12; x + .3 <= x1; x += .6) this.rect('chao', x, y, .3, alt, '#dcdee6', { opacity: '.82' }); };
  T.faixaH = function (y0, y1, x, larg) { for (var y = y0 + .12; y + .3 <= y1; y += .6) this.rect('chao', x, y, larg, .3, '#dcdee6', { opacity: '.82' }); };
  T.faixaD = function (x1, y1, x2, y2, larg) {
    var dx = x2 - x1, dy = y2 - y1, len = Math.sqrt(dx * dx + dy * dy), ang = Math.atan2(dy, dx) * 180 / Math.PI, s = '';
    for (var d = .25; d + .3 < len - .1; d += .6) s += '<rect x="' + px(d) + '" y="' + px(-larg / 2) + '" width="' + px(.3) + '" height="' + px(larg) + '" fill="#dcdee6" opacity=".72"/>';
    this.chao.push('<g transform="translate(' + px(x1) + ' ' + px(y1) + ') rotate(' + ang.toFixed(2) + ')">' + s + '</g>');
  };
  T.tracejado = function (x1, y1, x2, y2, cor, larg) {
    this.linha('chao', x1, y1, x2, y2, cor || '#d8dae2', larg || 3, { 'stroke-dasharray': '38 30', opacity: '.55' });
  };

  /* ---------- 1. Cruzamento de Shibuya ---------- */
  function shibuya() {
    var t = new Tela(30, 22, 7), r = t.r, i;
    t.rect('chao', 0, 0, 30, 22, '#1a1c24').rect('chao', 0, 0, 30, 22, 'url(#asf)');
    [[0, 0, 12, 10], [18, 0, 12, 10], [0, 15, 12, 7], [18, 15, 12, 7]].forEach(function (q) {
      t.rect('chao', q[0], q[1], q[2], q[3], '#2f313b', { stroke: '#4c4f5e', 'stroke-width': 4 });
      t.rect('chao', q[0], q[1], q[2], q[3], 'url(#laj)');
    });
    // marcas da rua
    [[2.3, 8.1], [16.9, 22]].forEach(function (y) {
      t.linha('chao', 15, y[0], 15, y[1], '#e6e7ee', 3, { opacity: '.6' });
      t.tracejado(13.5, y[0], 13.5, y[1]); t.tracejado(16.5, y[0], 16.5, y[1]);
    });
    [[0, 10.2], [19.8, 30]].forEach(function (x) {
      t.linha('chao', x[0], 12.5, x[1], 12.5, '#e6e7ee', 3, { opacity: '.6' });
      t.tracejado(x[0], 11.25, x[1], 11.25); t.tracejado(x[0], 13.75, x[1], 13.75);
    });
    t.linha('chao', 12, 8.2, 18, 8.2, '#e6e7ee', 5, { opacity: '.7' }); t.linha('chao', 12, 16.8, 18, 16.8, '#e6e7ee', 5, { opacity: '.7' });
    t.linha('chao', 10.2, 10, 10.2, 15, '#e6e7ee', 5, { opacity: '.7' }); t.linha('chao', 19.8, 10, 19.8, 15, '#e6e7ee', 5, { opacity: '.7' });
    t.faixaV(12, 18, 8.5, 1.3); t.faixaV(12, 18, 15.2, 1.3);
    t.faixaH(10, 15, 10.5, 1.3); t.faixaH(10, 15, 18.2, 1.3);
    t.faixaD(12.5, 10.4, 17.5, 14.6, 1.1); t.faixaD(17.5, 10.4, 12.5, 14.6, 1.1);
    // quarteirão da estação
    t.predio(.5, 2.8, 10.6, 2.9, '#2d2a34');
    for (i = 0; i < 4; i++) t.rect('topo', 1.2 + i * 2.5, 3.5, 1.9, .35, '#9fb4ff', { opacity: '.18' });
    t.txt(5.8, 4.75, 'ESTAÇÃO', 30, '#d6d8e4', { opacity: '.75' });
    t.predio(.5, 6.3, 4.8, 3, null);
    t.rect('chao', 5.9, 6.2, 5.4, 3.1, '#3a3b46', { stroke: '#555869', 'stroke-width': 2 });
    t.rect('chao', 5.9, 6.2, 5.4, 3.1, 'url(#laj)');
    t.arvore(7, 7.1, .75); t.arvore(10.2, 7.0, .7); t.arvore(6.9, 8.6, .5);
    t.rect('corpo', 8.2, 7.8, .65, .65, '#55596a', { stroke: '#1b1c24', 'stroke-width': 2 });
    t.circ('corpo', 8.52, 8.12, .2, '#7c8194');
    t.rect('corpo', 9.3, 8.7, 1.3, .3, '#5b4434'); t.rect('corpo', 7.6, 6.45, 1.3, .3, '#5b4434');
    t.txt(8.6, 9.05, 'PRAÇA', 16, '#b5b8c8', { opacity: '.6' });
    // telão e vizinhos
    t.predio(18.8, 5.5, 4.9, 3.6, '#262535'); t.predio(24.2, 5.5, 5.5, 3.6, null);
    t.predio(18.8, 2.7, 6.2, 2.4, null); t.predio(25.4, 2.7, 4.3, 2.4, null);
    t.neon(19, 8.75, 4.5, .28, '#56cfff'); t.neon(18.85, 5.7, .26, 3.1, '#a86bff');
    t.txt(21.2, 7.2, 'TELÃO', 22, '#9fdcff', { opacity: '.55' });
    t.neon(24.6, 8.8, 1.8, .2, '#ff3d7f');
    // embaixo
    t.predio(.5, 15.9, 5, 2.6, null); t.predio(5.9, 15.9, 5.4, 2.6, null);
    t.predio(.5, 19, 3.4, 2.8, null); t.predio(4.3, 19, 3.2, 2.8, null); t.predio(7.9, 19, 3.4, 2.8, null);
    t.neon(1, 15.95, 1.7, .18, '#ff3d7f'); t.neon(6.6, 15.95, 2.2, .18, '#ffd23d'); t.neon(11.05, 16.6, .2, 1.4, '#47ffb5');
    t.circ('sombra', 22.3, 18.9, 2.55, '#000', { opacity: '.7' });
    t.circ('corpo', 22.1, 18.6, 2.5, '#2b2a36', { stroke: '#05050a', 'stroke-width': 3 });
    t.circ('corpo', 22.1, 18.6, 1.9, 'none', { stroke: '#fff', 'stroke-opacity': '.08', 'stroke-width': 3 });
    t.circ('topo', 22.1, 18.6, .9, '#34333f', { stroke: '#15151c', 'stroke-width': 3 });
    t.circ('brilho', 22.1, 16.15, .5, '#ff5a7a', { opacity: '.7' }); t.rect('luz', 21.5, 15.95, 1.2, .16, '#ff7a93');
    t.predio(25.2, 15.9, 4.5, 2.7, null); t.predio(25.2, 19, 4.5, 2.8, null);
    t.neon(25.3, 15.95, 2.4, .18, '#56cfff');
    // postes
    [[11.4, 9.4], [18.6, 9.4], [11.4, 15.6], [18.6, 15.6], [11.5, 3.5], [11.5, 6.5], [18.5, 3.5], [18.5, 6.5],
      [3, 9.5], [7, 9.5], [23, 9.5], [27, 9.5], [3, 15.5], [7, 15.5], [23, 15.5], [27, 15.5], [11.5, 19], [18.5, 19]].forEach(function (p) { t.poste(p[0], p[1]); });
    // carros
    var cores = ['#c9ccd6', '#1f222a', '#7c1f2b', '#e8e4d8', '#2b3f66', '#d6b43c', '#3f4a3d'];
    [[12.75, 3.6, 'n'], [14.25, 6.4, 'n'], [15.75, 4.9, 's'], [17.25, 2.9, 's'], [12.75, 18.8, 'n'], [15.75, 20.6, 's'], [17.25, 18.3, 's'],
      [2.6, 10.6, 'e'], [6.9, 11.9, 'e'], [4.3, 13.1, 'w'], [8.4, 14.4, 'w'], [22.7, 10.6, 'e'], [27.3, 11.9, 'e'], [24.9, 14.4, 'w']].forEach(function (c) {
      t.carro(c[0], c[1], c[2], cores[Math.floor(r() * cores.length)]);
    });
    // trilho elevado por cima de tudo
    t.rect('sombra', 0, .6, 30, 1.95, '#000', { opacity: '.75' });
    t.rect('topo', 0, .35, 30, 1.85, '#3a3d48', { stroke: '#17181f', 'stroke-width': 4 });
    [.85, 1.7].forEach(function (y) {
      for (var x = .1; x < 30; x += .42) t.rect('topo', x, y - .28, .14, .56, '#2a2622');
      t.linha('topo', 0, y - .18, 30, y - .18, '#a2a7b4', 3); t.linha('topo', 0, y + .18, 30, y + .18, '#a2a7b4', 3);
    });
    for (i = 0; i < 4; i++) {
      var x0 = 2 + i * 3.75;
      t.rect('topo', x0, 1.4, 3.6, .62, '#c3c7d1', { rx: 9, stroke: '#1a1b22', 'stroke-width': 2 });
      t.rect('topo', x0 + .1, 1.67, 3.4, .08, '#8b5cff');
      t.rect('topo', x0 + .5, 1.52, .5, .14, '#8d919e'); t.rect('topo', x0 + 2.4, 1.52, .5, .14, '#8d919e');
    }
    t.circ('brilho', 17.6, 1.71, .45, '#fff1c4', { opacity: '.6' });
    return t;
  }

  /* ---------- 2. Estação de metrô ---------- */
  function metro() {
    var t = new Tela(26, 16, 3), r = t.r, x, i;
    t.rect('chao', 0, 0, 26, 16, '#141519');
    // paredes com anúncios
    t.rect('chao', 0, 0, 26, 1.3, '#202129'); t.rect('chao', 0, 14.7, 26, 1.3, '#202129');
    var ads = ['#ff3d7f', '#56cfff', '#ffd23d', '#a86bff', '#47ffb5'];
    for (x = 1; x < 25; x += 4.2) { t.neon(x, .25, 2.6, .55, ads[Math.floor(r() * ads.length)]); t.neon(x + 1, 15.2, 2.6, .55, ads[Math.floor(r() * ads.length)]); }
    // vias
    [1.3, 11.4].forEach(function (y0) {
      t.rect('chao', 0, y0, 26, 3.3, '#2a2724').rect('chao', 0, y0, 26, 3.3, 'url(#cas)');
      for (x = .1; x < 26; x += .7) t.rect('chao', x, y0 + .35, .26, 2.6, '#3b3027');
      t.linha('chao', 0, y0 + .95, 26, y0 + .95, '#a9aeba', 4); t.linha('chao', 0, y0 + 2.35, 26, y0 + 2.35, '#a9aeba', 4);
    });
    // plataforma
    t.rect('chao', 0, 4.6, 26, 6.8, '#3a3d48').rect('chao', 0, 4.6, 26, 6.8, 'url(#piso)');
    t.rect('chao', 0, 4.6, 26, .14, '#e6e7ee'); t.rect('chao', 0, 11.26, 26, .14, '#e6e7ee');
    t.rect('chao', 0, 4.95, 26, .28, '#e3b52f'); t.rect('chao', 0, 10.77, 26, .28, '#e3b52f');
    for (x = 3.5; x < 26; x += 4.5) {
      t.rect('sombra', x + .1, 7.55, .9, .9, '#000', { opacity: '.7' });
      t.rect('corpo', x, 7.5, .85, .85, '#565a68', { stroke: '#1c1d24', 'stroke-width': 3 });
      t.elip('brilho', x + .4, 6.2, 1.6, .5, '#dce8ff', { opacity: '.16' }); t.elip('brilho', x + .4, 9.7, 1.6, .5, '#dce8ff', { opacity: '.16' });
    }
    for (x = 5.6; x < 22; x += 4.5) { t.rect('corpo', x, 6.1, 1.5, .42, '#6b4f3a', { stroke: '#211810', 'stroke-width': 2 }); t.rect('corpo', x, 9.5, 1.5, .42, '#6b4f3a', { stroke: '#211810', 'stroke-width': 2 }); }
    // escadas
    [[.4, 6.2], [22.6, 6.2]].forEach(function (p) {
      t.rect('sombra', p[0] + .1, p[1] + .1, 3, 3.6, '#000', { opacity: '.6' });
      t.rect('corpo', p[0], p[1], 3, 3.6, '#2a2c35', { stroke: '#101116', 'stroke-width': 3 });
      for (i = 0; i < 9; i++) t.rect('corpo', p[0] + .15, p[1] + .2 + i * .37, 2.7, .12, '#4a4d5a');
      t.txt(p[0] + 1.5, p[1] - .3, 'SAÍDA', 18, '#7dffb9', { opacity: '.85' });
      t.rect('brilho', p[0] + .6, p[1] - .55, 1.8, .5, '#3dff9a', { opacity: '.4' });
    });
    // máquinas de bebida
    [[4.2, 5.4, '#56cfff'], [5.1, 5.4, '#ff3d7f'], [20.3, 10.0, '#ffd23d'], [21.2, 10.0, '#56cfff']].forEach(function (m) {
      t.rect('corpo', m[0], m[1], .8, .6, '#d9dbe3', { stroke: '#15161d', 'stroke-width': 2 });
      t.rect('brilho', m[0], m[1], .8, .6, m[2], { opacity: '.55' }); t.rect('luz', m[0] + .1, m[1] + .1, .6, .12, m[2]);
    });
    // trem parado na via de cima
    for (i = 0; i < 3; i++) {
      x = -.5 + i * 6.2;
      t.rect('sombra', x + .1, 1.75, 6, 2.6, '#000', { opacity: '.7' });
      t.rect('topo', x, 1.6, 6, 2.5, '#c3c7d1', { rx: 14, stroke: '#16171d', 'stroke-width': 3 });
      t.rect('topo', x + .2, 1.85, 5.6, .14, '#8b5cff'); t.rect('topo', x + .2, 3.72, 5.6, .14, '#8b5cff');
      t.rect('topo', x + .9, 2.4, 1.3, .9, '#9a9eab', { stroke: '#6d717c', 'stroke-width': 2 }); t.rect('topo', x + 3.8, 2.4, 1.3, .9, '#9a9eab', { stroke: '#6d717c', 'stroke-width': 2 });
    }
    t.circ('brilho', 18.2, 2.3, .5, '#fff1c4', { opacity: '.6' }); t.circ('brilho', 18.2, 3.4, .5, '#fff1c4', { opacity: '.6' });
    t.txt(13, 8.05, 'PLATAFORMA 2', 16, '#cfd2de', { opacity: '.35' });
    return t;
  }

  /* ---------- 3. Rua antiga de Kyoto ---------- */
  function kyoto() {
    var t = new Tela(24, 18, 5), r = t.r, x, y;
    t.rect('chao', 0, 0, 24, 18, '#17150f');
    // rua de pedra
    t.rect('chao', 9, 0, 6, 18, '#58534a');
    for (y = 0; y < 18; y += .55) for (x = 9; x < 15;) { var w = .5 + r() * .7; t.rect('chao', x, y, Math.min(w, 15 - x), .52, ['#6a645a', '#625c52', '#706a5f', '#5b564d'][Math.floor(r() * 4)], { stroke: '#3a3631', 'stroke-width': 2 }); x += w; }
    // viela
    t.rect('chao', 0, 12, 24, 2, '#4c483f').rect('chao', 0, 12, 24, 2, 'url(#cas)');
    // canal e salgueiros
    t.rect('chao', .3, 0, 1.9, 18, 'url(#agua)', { stroke: '#34322b', 'stroke-width': 4 });
    for (y = .5; y < 18; y += 1.3) t.linha('chao', .6 + r() * .6, y, 1.3 + r() * .6, y, '#6fb5e6', 2, { opacity: '.25' });
    t.rect('corpo', .1, 12.15, 2.3, 1.7, '#6a4a2e', { stroke: '#2a1b10', 'stroke-width': 3 });
    for (x = .25; x < 2.3; x += .32) t.linha('corpo', x, 12.2, x, 13.8, '#2a1b10', 2, { opacity: '.6' });
    [1.5, 5, 8.8, 15.5].forEach(function (yy) { t.arvore(2.8, yy, .9, ['#2a4b2a', '#3a6a3a', '#5a8c4a']); });
    // casas de madeira (machiya), cumeeira paralela à rua
    function casa(x0, y0, w0, h0) {
      t.rect('sombra', x0 + .2, y0 + .25, w0, h0, '#000', { opacity: '.7' });
      t.rect('corpo', x0, y0, w0, h0, '#2b2622', { stroke: '#0d0b09', 'stroke-width': 3 });
      t.rect('corpo', x0, y0, w0, h0, 'url(#telha)');
      t.linha('topo', x0 + w0 / 2, y0 + .1, x0 + w0 / 2, y0 + h0 - .1, '#5d554c', 6);
      if (r() < .4) { var gx = x0 + .3, gy = y0 + .3; t.rect('topo', gx, gy, 1.2, 1, '#2e4a2c', { stroke: '#0d0b09', 'stroke-width': 2 }); t.circ('topo', gx + .4, gy + .5, .18, '#8a8679'); }
    }
    function fileira(x0, w0, lado) {
      for (var yy = .2; yy < 17.8;) {
        if (yy > 11.6 && yy < 14) { yy = 14.2; continue; }
        var hh = Math.min(1.8 + r() * 1.4, (yy < 12 ? 11.8 : 17.8) - yy);
        if (hh < .9) { yy += hh + .1; continue; }
        casa(x0, yy, w0, hh); yy += hh + .12;
      }
      for (var yl = 1.6; yl < 17.5; yl += 3.6) if (yl < 11.5 || yl > 14.3) t.poste(lado, yl, '#ff6a3a', '.28');
    }
    fileira(3.6, 5.2, 8.85); fileira(15.2, 5.6, 15.15);
    t.predio(21.1, .3, 2.6, 5.2, '#2b2622'); t.predio(21.1, 6, 2.6, 5.7, '#29241f'); t.predio(21.1, 14.3, 2.6, 3.4, '#2b2622');
    t.arvore(13.4, 15.5, 1.1, ['#7a3552', '#b05a7c', '#e690ad']);
    t.circ('brilho', 13.4, 15.5, 1.2, '#ff9ec0', { opacity: '.18' });
    t.txt(12, 13.05, 'VIELA', 16, '#c8c0ae', { opacity: '.45' });
    return t;
  }

  /* ---------- 4. Santuário na mata ---------- */
  function santuario() {
    var t = new Tela(24, 20, 9), r = t.r, i, x, y;
    t.rect('chao', 0, 0, 24, 20, '#0d1810');
    t.rect('chao', 4.5, 2.5, 15, 15.5, '#8a8270', { rx: 90 }).rect('chao', 4.5, 2.5, 15, 15.5, 'url(#cas)', { rx: 90 });
    t.rect('chao', 10.9, 8.5, 2.2, 11.5, '#6b6558');
    for (y = 8.7; y < 20; y += .75) t.rect('chao', 11.05, y, 1.9, .6, '#8f897c', { stroke: '#4a463e', 'stroke-width': 2, rx: 4 });
    // árvores em volta da clareira
    for (i = 0; i < 140; i++) {
      x = r() * 24; y = r() * 20;
      var dx = (x - 12) / 7.8, dy = (y - 10.2) / 8.2;
      if (dx * dx + dy * dy < 1 || (x > 10 && x < 14 && y > 16)) continue;
      t.arvore(x, y, .7 + r() * .9, r() < .5 ? ['#13261a', '#1c3624', '#29492f'] : ['#16301c', '#214026', '#2f5534']);
    }
    // salão principal
    t.rect('sombra', 8.7, 3.8, 7, 4.8, '#000', { opacity: '.7' });
    t.rect('corpo', 8.2, 3.2, 7.6, 5.2, '#3a2a20', { stroke: '#120c08', 'stroke-width': 3 });
    t.rect('corpo', 8.6, 3.5, 6.8, 4.6, '#3c5a50', { stroke: '#18251f', 'stroke-width': 3 });
    t.rect('corpo', 8.6, 3.5, 6.8, 4.6, 'url(#telha)');
    t.linha('topo', 8.9, 5.8, 15.1, 5.8, '#6f9184', 8);
    t.linha('topo', 8.7, 3.6, 10.2, 5.8, '#2a4038', 3); t.linha('topo', 15.3, 3.6, 13.8, 5.8, '#2a4038', 3);
    t.linha('topo', 8.7, 8, 10.2, 5.8, '#2a4038', 3); t.linha('topo', 15.3, 8, 13.8, 5.8, '#2a4038', 3);
    t.rect('corpo', 10.6, 8.4, 2.8, .5, '#5b4434');
    // toriis
    [17.3, 14.2, 10.9].forEach(function (yy) {
      t.rect('sombra', 9.8, yy + .25, 4.6, .45, '#000', { opacity: '.7' });
      t.rect('topo', 9.6, yy, 4.8, .38, '#c22a2a', { stroke: '#3b0a0a', 'stroke-width': 3, rx: 4 });
      t.rect('topo', 9.95, yy + .5, 4.1, .2, '#a82222');
      t.circ('topo', 10.35, yy + .6, .27, '#1a1010'); t.circ('topo', 13.65, yy + .6, .27, '#1a1010');
      t.rect('brilho', 9.6, yy, 4.8, .38, '#ff3a3a', { opacity: '.35' });
    });
    // lanternas de pedra
    [[9.9, 12.3], [14.1, 12.3], [9.9, 15.6], [14.1, 15.6], [9.6, 9.3], [14.4, 9.3]].forEach(function (p) {
      t.rect('sombra', p[0] - .3, p[1] - .2, .7, .7, '#000', { opacity: '.6' });
      t.rect('corpo', p[0] - .35, p[1] - .35, .7, .7, '#8c8a84', { stroke: '#3b3a36', 'stroke-width': 3 });
      t.circ('brilho', p[0], p[1], .7, '#ffc27a', { opacity: '.45' }); t.circ('luz', p[0], p[1], .12, '#ffe7b8');
    });
    // guardiões, fonte e árvore sagrada
    t.rect('corpo', 9.5, 8.75, .55, .55, '#6f6d66', { stroke: '#2c2b28', 'stroke-width': 2 }); t.rect('corpo', 13.95, 8.75, .55, .55, '#6f6d66', { stroke: '#2c2b28', 'stroke-width': 2 });
    t.rect('corpo', 15.6, 11.6, 1.8, 1.2, '#5b4434', { stroke: '#1d140d', 'stroke-width': 3 }); t.rect('corpo', 15.85, 11.85, 1.3, .7, 'url(#agua)');
    t.arvore(6.6, 6.2, 1.9, ['#183420', '#22462b', '#2f5e38']);
    t.circ('topo', 6.6, 6.2, 1.05, 'none', { stroke: '#e9dfc2', 'stroke-width': 5, 'stroke-dasharray': '10 4' });
    for (i = 0; i < 6; i++) { var a = i * Math.PI / 3; t.rect('topo', 6.55 + Math.cos(a) * 1.05, 6.15 + Math.sin(a) * 1.05, .1, .22, '#fff'); }
    t.predio(16.4, 4.2, 2.4, 2, '#3a2a20');
    return t;
  }

  /* ---------- 5. Escola na serra ---------- */
  function escola() {
    var t = new Tela(28, 20, 13), r = t.r, i, x, y;
    t.rect('chao', 0, 0, 28, 20, '#13200f');
    t.rect('chao', 1.5, 1, 25, 17, '#2d3a24', { rx: 40 });
    // pátio de treino
    t.rect('chao', 9.5, 8.6, 14.5, 8.2, '#6e5f48').rect('chao', 9.5, 8.6, 14.5, 8.2, 'url(#cas)');
    t.rect('chao', 10, 9.1, 13.5, 7.2, 'none', { stroke: '#e6e1d2', 'stroke-width': 3, opacity: '.5' });
    t.circ('chao', 16.75, 12.7, 1.6, 'none', { stroke: '#e6e1d2', 'stroke-width': 3, opacity: '.5' });
    // caminhos
    t.rect('chao', 13.4, 6, 1.6, 2.6, '#7a7568'); t.rect('chao', 13.4, 16.8, 1.6, 3.2, '#7a7568');
    for (y = 17; y < 20; y += .36) t.rect('chao', 13.4, y, 1.6, .1, '#4d4a43');
    t.rect('chao', 7, 7.2, 2.5, 1.3, '#7a7568'); t.rect('chao', 20.4, 6.5, 1.4, 2.1, '#7a7568');
    // prédios de telhado tradicional
    function bloco(x0, y0, w0, h0) {
      t.rect('sombra', x0 + .3, y0 + .35, w0, h0, '#000', { opacity: '.75' });
      t.rect('corpo', x0, y0, w0, h0, '#262b30', { stroke: '#0a0c0e', 'stroke-width': 3 });
      t.rect('corpo', x0, y0, w0, h0, 'url(#telha)');
      if (w0 >= h0) t.linha('topo', x0 + .3, y0 + h0 / 2, x0 + w0 - .3, y0 + h0 / 2, '#5b636b', 7);
      else t.linha('topo', x0 + w0 / 2, y0 + .3, x0 + w0 / 2, y0 + h0 - .3, '#5b636b', 7);
    }
    bloco(3, 2, 12.5, 4); bloco(3, 6.4, 4, 7.5); bloco(18.6, 2.4, 7.4, 4); bloco(2.6, 14.6, 5, 3);
    t.txt(9.2, 1.45, 'PRÉDIO PRINCIPAL', 16, '#cbd2c0', { opacity: '.5' });
    t.txt(22.3, 1.9, 'DORMITÓRIO', 16, '#cbd2c0', { opacity: '.5' });
    // cerejeiras e mata
    [[8.6, 10.2], [8.3, 14.8], [25.2, 9.6], [25.4, 14.6], [17.6, 7.4], [11.4, 7.3]].forEach(function (p) {
      t.arvore(p[0], p[1], 1, ['#7a3552', '#b05a7c', '#e690ad']);
      for (i = 0; i < 6; i++) t.circ('chao', p[0] + (r() - .5) * 3, p[1] + (r() - .5) * 3, .05, '#f3b3c8', { opacity: '.8' });
    });
    for (i = 0; i < 90; i++) {
      x = r() * 28; y = r() * 20;
      if (x > 1.8 && x < 26.2 && y > 1.2 && y < 17.8) continue;
      t.arvore(x, y, .7 + r() * .8, ['#13261a', '#1c3624', '#29492f']);
    }
    [[9.4, 8.4], [23.9, 8.4], [9.4, 16.9], [23.9, 16.9], [14.2, 6.4]].forEach(function (p) { t.poste(p[0], p[1], '#ffd2a0'); });
    t.txt(16.75, 9.6, 'PÁTIO DE TREINO', 16, '#f0e8d6', { opacity: '.45' });
    return t;
  }

  /* ---------- 6. Beco de Shinjuku ---------- */
  function shinjuku() {
    var t = new Tela(22, 16, 17), r = t.r, i, x, y;
    t.rect('chao', 0, 0, 22, 16, '#1d1e25').rect('chao', 0, 0, 22, 16, 'url(#asf)');
    // avenida embaixo
    t.rect('chao', 0, 12.4, 22, .5, '#30323c'); t.rect('chao', 0, 12.9, 22, 3.1, '#191a21').rect('chao', 0, 12.9, 22, 3.1, 'url(#asf)');
    t.tracejado(0, 14.45, 22, 14.45); t.faixaV(5, 6.8, 13.05, 2.8);
    // quarteirões entre vielas
    var cols = [[0, 4.9], [6.7, 11.9], [13.5, 17.9], [19.5, 22]], rows = [[0, 5.1], [6.7, 12.3]];
    cols.forEach(function (c) {
      rows.forEach(function (rw) {
        for (y = rw[0] + .15; y < rw[1] - .5;) {
          var hh = Math.min(1.3 + r() * 1.4, rw[1] - .15 - y);
          for (x = c[0] + .15; x < c[1] - .5;) {
            var ww = Math.min(1.4 + r() * 1.6, c[1] - .15 - x);
            if (ww > .6 && hh > .6) t.predio(x, y, ww, hh, null);
            x += ww + .1;
          }
          y += hh + .1;
        }
      });
    });
    // letreiros de neon nas paredes que dão pra viela
    var neons = ['#ff2e88', '#33e1ff', '#ffe03d', '#ff4a3a', '#b46bff', '#4dffb0'];
    for (i = 0; i < 26; i++) {
      var cor = neons[Math.floor(r() * neons.length)];
      if (r() < .6) { x = [4.75, 6.75, 11.75, 13.55, 17.75, 19.55][Math.floor(r() * 6)]; y = .5 + r() * 11; if (y > 4.7 && y < 6.9) y += 2.4; t.neon(x, y, .18, .6 + r() * .9, cor); }
      else { y = [4.95, 6.75, 12.15][Math.floor(r() * 3)]; x = .4 + r() * 20.5; t.neon(x, y, .7 + r() * 1.2, .18, cor); }
    }
    // lanternas vermelhas, sacos de lixo e poças
    for (i = 0; i < 10; i++) { x = [5.8, 12.7, 18.7][i % 3]; y = .8 + r() * 11; t.poste(x + (r() < .5 ? -.55 : .55), y, '#ff4a30', '.3'); }
    for (i = 0; i < 9; i++) { x = [5.2, 12.2, 18.1][i % 3] + r() * .8; y = .5 + r() * 11.5; t.circ('corpo', x, y, .18 + r() * .1, '#0f1014', { stroke: '#2b2c33', 'stroke-width': 2 }); }
    for (i = 0; i < 6; i++) t.elip('brilho', [5.8, 12.7, 18.7][i % 3], 1 + r() * 10, .4, .8, neons[i % neons.length], { opacity: '.35' });
    // fios cruzando as vielas
    for (i = 0; i < 8; i++) { var cx = [5.8, 12.7, 18.7][i % 3], yy = 1 + r() * 10.5; t.linha('topo', cx - 1.2, yy, cx + 1.2, yy + (r() - .5) * 1.5, '#08080b', 2, { opacity: '.85' }); }
    [[3, 15.4, 'e'], [10.2, 13.6, 'w'], [16.4, 15.3, 'e']].forEach(function (c, k) { t.carro(c[0] + .3, c[1] - .25 + (c[2] === 'w' ? -.1 : 0), c[2], ['#d6b43c', '#c9ccd6', '#1f222a'][k]); });
    t.txt(13, 5.95, 'RAMEN', 14, '#ffe03d', { opacity: '.6' }); t.txt(3, 5.95, 'BAR', 14, '#33e1ff', { opacity: '.6' }); t.txt(19.6, 12.65, 'KARAOKÊ 24H', 13, '#ff2e88', { opacity: '.7' });
    return t;
  }

  /* ---------- 7. Hospital abandonado ---------- */
  function hospital() {
    var t = new Tela(24, 18, 23), r = t.r, i, x, y;
    t.rect('chao', 0, 0, 24, 18, '#0c0d0e');
    t.rect('chao', .5, .5, 23, 17, '#4c5551').rect('chao', .5, .5, 23, 17, 'url(#piso)');
    t.rect('chao', .5, 7.5, 23, 3, '#5d6a65');
    for (x = .5; x < 23.5; x += 1) t.linha('chao', x, 7.5, x, 10.5, '#000', 1, { opacity: '.15' });
    // manchas e sujeira
    for (i = 0; i < 26; i++) t.elip('chao', 1 + r() * 22, 1 + r() * 16, .3 + r() * 1.1, .2 + r() * .7, '#171a18', { opacity: (.15 + r() * .3).toFixed(2) });
    // paredes (sobra um vão como porta)
    var P = '#16191a', E = 11;
    function parede(x1, y1, x2, y2) { t.linha('topo', x1, y1, x2, y2, P, E, { 'stroke-linecap': 'square' }); }
    parede(.5, .5, 23.5, .5); parede(.5, 17.5, 23.5, 17.5); parede(.5, .5, .5, 17.5); parede(23.5, .5, 23.5, 17.5);
    [5, 10, 15.5, 19.5].forEach(function (xx) { parede(xx, .5, xx, 7.5); });
    [6, 12, 18].forEach(function (xx) { parede(xx, 10.5, xx, 17.5); });
    [[.5, 3.2], [5, 7.8], [10, 13.8], [15.5, 17.6], [19.5, 23.5]].forEach(function (s) { parede(s[0], 7.5, s[1], 7.5); });
    [[.5, 3.5], [6, 9], [12, 15.5], [18, 20.6]].forEach(function (s) { parede(s[0], 10.5, s[1], 10.5); });
    parede(21.8, 10.5, 23.5, 10.5);
    // camas
    function cama(x0, y0, vira) {
      var w = vira ? 1.9 : 1, h = vira ? 1 : 1.9;
      t.rect('sombra', x0 + .1, y0 + .12, w, h, '#000', { opacity: '.6' });
      t.rect('corpo', x0, y0, w, h, '#b9c1bd', { stroke: '#3b4240', 'stroke-width': 3 });
      t.rect('corpo', vira ? x0 + .1 : x0 + .15, vira ? y0 + .15 : y0 + .1, vira ? .45 : .7, vira ? .7 : .45, '#e5ebe8');
    }
    cama(1.2, 1.3); cama(2.8, 1.3); cama(6, 1.4, true); cama(7.4, 4.4, true); cama(1.3, 11.6); cama(3.2, 13.4, true);
    cama(13, 11.6); cama(14.6, 11.4); cama(16.2, 14.6, true);
    // recepção, macas, cadeiras de rodas e papéis
    t.rect('corpo', 11, 1.5, 3.6, .7, '#3a2f28', { stroke: '#120e0b', 'stroke-width': 3 }); t.rect('corpo', 13.9, 1.5, .7, 2.6, '#3a2f28', { stroke: '#120e0b', 'stroke-width': 3 });
    t.txt(12.6, 5.4, 'RECEPÇÃO', 15, '#d8e0dc', { opacity: '.35' });
    for (i = 0; i < 9; i++) t.rect('corpo', 20, 1.2 + i * .62, 3, .14, '#5a605d');
    t.txt(21.5, 6.85, 'ESCADA', 15, '#d8e0dc', { opacity: '.35' });
    [[8.4, 8.6], [17.2, 9.2]].forEach(function (p) { t.circ('corpo', p[0], p[1], .42, 'none', { stroke: '#8f9894', 'stroke-width': 5 }); t.rect('corpo', p[0] - .3, p[1] - .2, .6, .4, '#3b4240'); });
    t.rect('corpo', 3.6, 8.3, 2.1, .9, '#9aa39f', { stroke: '#3b4240', 'stroke-width': 3, transform: 'rotate(-12 ' + px(4.6) + ' ' + px(8.7) + ')' });
    for (i = 0; i < 40; i++) { x = 1 + r() * 22; y = 1 + r() * 16; t.rect('corpo', x, y, .2, .26, '#d9ddd2', { opacity: '.55', transform: 'rotate(' + Math.round(r() * 90) + ' ' + px(x) + ' ' + px(y) + ')' }); }
    for (i = 0; i < 14; i++) { x = 1 + r() * 22; y = 1 + r() * 16; t.rect('corpo', x, y, .55, .55, '#6f7773', { opacity: '.7', stroke: '#2b302e', 'stroke-width': 2, transform: 'rotate(' + Math.round(r() * 60) + ' ' + px(x) + ' ' + px(y) + ')' }); }
    // armários
    t.rect('corpo', 10.4, 11, .7, 2.4, '#5f6b74', { stroke: '#1d2226', 'stroke-width': 3 }); t.rect('corpo', 18.5, 15.4, 2.2, .7, '#5f6b74', { stroke: '#1d2226', 'stroke-width': 3 });
    // luzes: verde de saída e vermelho de emergência
    t.rect('brilho', 21.6, 9.4, 1.6, .8, '#3dff9a', { opacity: '.5' }); t.rect('luz', 21.9, 9.65, 1, .3, '#7dffb9');
    t.circ('brilho', 2, 9, 1.3, '#ff2a2a', { opacity: '.35' }); t.circ('luz', 2, 9, .1, '#ff8080');
    t.elip('brilho', 9, 9, 2.5, .8, '#d9fff0', { opacity: '.15' });
    return t;
  }

  /* ---------- 8. Em branco ---------- */
  /* ---------- 9. Escola Jujutsu de Tóquio (campus na mata, arte própria) ---------- */
  /* telhado tradicional visto de cima: cumeeira no lado comprido e quatro águas */
  T.casa = function (x, y, w, h, telha, aba) {
    var m = Math.min(w, h) / 2;
    this.rect('sombra', x + .3, y + .38, w, h, '#000', { opacity: '.75' });
    if (aba) this.rect('corpo', x - .25, y - .25, w + .5, h + .5, aba, { stroke: '#0a0806', 'stroke-width': 3, rx: 4 });
    this.rect('corpo', x, y, w, h, telha, { stroke: '#07080a', 'stroke-width': 3 });
    this.rect('corpo', x, y, w, h, 'url(#telha)');
    var a, b;
    if (w >= h) { a = [x + m, y + m]; b = [x + w - m, y + m]; } else { a = [x + m, y + m]; b = [x + m, y + h - m]; }
    var cor = '#000', o = { opacity: '.45' };
    this.linha('topo', x, y, a[0], a[1], cor, 3, o); this.linha('topo', x + (w >= h ? 0 : w), y + (w >= h ? h : 0), a[0], a[1], cor, 3, o);
    this.linha('topo', x + w, y + h, b[0], b[1], cor, 3, o); this.linha('topo', x + (w >= h ? w : 0), y + (w >= h ? 0 : h), b[0], b[1], cor, 3, o);
    this.linha('topo', a[0], a[1], b[0], b[1], '#8f9aa0', 7, { opacity: '.55' });
    return this;
  };
  T.lanterna = function (x, y) {
    this.rect('sombra', x - .25, y - .15, .6, .6, '#000', { opacity: '.6' });
    this.rect('corpo', x - .3, y - .3, .6, .6, '#8c8a84', { stroke: '#3b3a36', 'stroke-width': 3 });
    this.circ('brilho', x, y, .65, '#ffc27a', { opacity: '.45' }); this.circ('luz', x, y, .1, '#ffe7b8');
    return this;
  };
  T.torii = function (x, y, larg) {
    this.rect('sombra', x - larg / 2 + .2, y + .25, larg, .45, '#000', { opacity: '.7' });
    this.rect('topo', x - larg / 2, y, larg, .38, '#c22a2a', { stroke: '#3b0a0a', 'stroke-width': 3, rx: 4 });
    this.rect('topo', x - larg / 2 + .35, y + .5, larg - .7, .2, '#a82222');
    this.circ('topo', x - larg / 2 + .75, y + .6, .27, '#1a1010'); this.circ('topo', x + larg / 2 - .75, y + .6, .27, '#1a1010');
    this.rect('brilho', x - larg / 2, y, larg, .38, '#ff3a3a', { opacity: '.3' });
    return this;
  };
  function escolaJujutsu() {
    var t = new Tela(40, 30, 31), r = t.r, i, x, y;
    var SAKURA = ['#7a3552', '#b05a7c', '#e690ad'], MATA = [['#13261a', '#1c3624', '#29492f'], ['#16301c', '#214026', '#2f5534'], ['#112118', '#18301f', '#22402a']];
    t.rect('chao', 0, 0, 40, 30, '#0c160d');
    // clareira do campus
    t.rect('chao', 1.6, 1.2, 36.8, 23.4, '#27331f', { rx: 70 });
    t.rect('chao', 2.4, 2, 35.2, 21.8, '#2c3a23', { rx: 50 });
    // barreira em volta (cortina de talismãs)
    t.rect('chao', 1.3, .9, 37.4, 24, 'none', { rx: 74, stroke: '#9461ff', 'stroke-width': 4, 'stroke-dasharray': '6 22', opacity: '.45' });
    // pátio de cascalho com linhas rasteladas
    t.rect('chao', 12, 11.6, 16.2, 11.4, '#8a8270', { rx: 12 }).rect('chao', 12, 11.6, 16.2, 11.4, 'url(#cas)', { rx: 12 });
    for (y = 12.3; y < 22.8; y += .55) t.linha('chao', 12.5, y, 27.7, y, '#000', 1.5, { opacity: '.12' });
    // caminhos de pedra
    function caminho(x0, y0, w0, h0) {
      t.rect('chao', x0, y0, w0, h0, '#6f6a5e'); t.rect('chao', x0, y0, w0, h0, 'url(#laj)');
    }
    caminho(19, 9.4, 2, 15); caminho(10.8, 16.4, 1.4, 1.2); caminho(28.1, 11.2, 2, 1.4); caminho(28.1, 16.1, 2, 1.4); caminho(28.1, 20.4, 1.6, 1.2);
    caminho(11.6, 5.6, 1.6, 1.2); caminho(27, 5.6, 3.4, 1.2); caminho(8.2, 18.6, 1.4, 1.2);
    // escadaria e portão
    t.rect('chao', 18.4, 24.4, 3.2, 5.6, '#5b564c');
    for (y = 24.6; y < 30; y += .7) t.rect('chao', 18.55, y, 2.9, .56, '#8f897c', { stroke: '#4a463e', 'stroke-width': 2, rx: 4 });
    t.torii(20, 28.2, 5.2); t.torii(20, 26, 5);
    t.casa(16.6, 23, 6.8, 1.6, '#2a2420', '#3a2a20');
    t.rect('corpo', 19, 23.2, 2, 1.2, '#1a120c', { opacity: '.85' });
    t.txt(20, 22.3, 'PORTÃO', 15, '#efe8d6', { opacity: '.55' });
    // salão principal
    t.rect('chao', 12.6, 2.4, 14.8, 7.6, '#4a3626', { stroke: '#1d140d', 'stroke-width': 3 });
    t.rect('chao', 12.6, 2.4, 14.8, 7.6, 'url(#piso)');
    t.casa(13.4, 3, 13.2, 6.2, '#34514a', '#2a2018');
    t.rect('corpo', 18.6, 9.2, 2.8, .7, '#5b4434', { stroke: '#1d140d', 'stroke-width': 2 });
    t.txt(20, 1.55, 'SALÃO PRINCIPAL', 17, '#d7dccb', { opacity: '.6' });
    // árvore sagrada com corda
    t.arvore(10.2, 3.6, 1.8, ['#183420', '#22462b', '#2f5e38']);
    t.circ('topo', 10.2, 3.6, 1, 'none', { stroke: '#e9dfc2', 'stroke-width': 5, 'stroke-dasharray': '10 4' });
    // salas de aula (duas alas) e passarelas cobertas
    t.casa(2.8, 8.4, 8, 4.4, '#2b3036', '#3a2c22'); t.casa(2.8, 13.8, 8, 4.4, '#2b3036', '#3a2c22');
    t.rect('corpo', 6.4, 12.8, 1, 1, '#2b3036', { stroke: '#07080a', 'stroke-width': 2 });
    t.rect('corpo', 10.8, 6, 2.6, .9, '#2b3036', { stroke: '#07080a', 'stroke-width': 2 }); t.rect('corpo', 10.8, 6, 2.6, .9, 'url(#telha)');
    t.rect('corpo', 10.1, 6, .9, 2.6, '#2b3036', { stroke: '#07080a', 'stroke-width': 2 });
    t.txt(6.8, 10.6, 'SALAS DE AULA', 15, '#d7dccb', { opacity: '.6' });
    // depósito de paredes brancas
    t.rect('sombra', 3.7, 3.4, 3.6, 3.3, '#000', { opacity: '.7' });
    t.rect('corpo', 3.4, 3, 3.6, 3.3, '#d9d4c5', { stroke: '#2a2824', 'stroke-width': 3 });
    t.rect('corpo', 3.75, 3.35, 2.9, 2.6, '#3a3b40', { stroke: '#121214', 'stroke-width': 2 }); t.rect('corpo', 3.75, 3.35, 2.9, 2.6, 'url(#telha)');
    t.txt(5.2, 2.4, 'DEPÓSITO', 13, '#d7dccb', { opacity: '.55' });
    // dormitórios
    t.casa(30.2, 9.4, 7.4, 3.4, '#2f2b2e', '#3a2c22'); t.casa(30.2, 14.4, 7.4, 3.4, '#2f2b2e', '#3a2c22');
    for (i = 0; i < 5; i++) { t.rect('topo', 30.8 + i * 1.35, 12.95, .7, .3, '#ffd78a', { opacity: '.35' }); t.rect('topo', 30.8 + i * 1.35, 17.95, .7, .3, '#ffd78a', { opacity: '.35' }); }
    t.txt(33.9, 8.7, 'DORMITÓRIOS', 15, '#d7dccb', { opacity: '.6' });
    // dojô
    t.casa(30, 19.6, 6, 4, '#3b3430', '#4a3626');
    t.txt(33, 24.3, 'DOJÔ', 15, '#d7dccb', { opacity: '.6' });
    // lago com ponte vermelha
    t.elip('chao', 33.8, 4.6, 4.2, 2.6, '#1d2a1c');
    t.elip('chao', 33.8, 4.6, 3.7, 2.15, 'url(#agua)');
    for (i = 0; i < 14; i++) { var a2 = i / 14 * Math.PI * 2; t.circ('corpo', 33.8 + Math.cos(a2) * 3.9, 4.6 + Math.sin(a2) * 2.4, .18 + r() * .14, '#6f6d66', { stroke: '#2c2b28', 'stroke-width': 2 }); }
    t.rect('sombra', 32.2, 4.4, 3.4, .8, '#000', { opacity: '.6' });
    t.rect('topo', 32, 4.1, 3.6, .75, '#b8322a', { stroke: '#3b0a0a', 'stroke-width': 3, rx: 6 });
    t.linha('topo', 32.1, 4.2, 35.5, 4.2, '#e0574c', 3); t.linha('topo', 32.1, 4.75, 35.5, 4.75, '#e0574c', 3);
    [[31.4, 3.2], [36.3, 5.6], [34.8, 3.1]].forEach(function (p) { t.elip('topo', p[0], p[1], .2, .12, '#f08a3c', { opacity: '.85' }); });
    t.txt(33.8, 1.6, 'LAGO', 13, '#d7dccb', { opacity: '.5' });
    // campo de treino
    t.rect('chao', 2.6, 19.4, 9.4, 5.2, '#6e5f48', { rx: 10 }).rect('chao', 2.6, 19.4, 9.4, 5.2, 'url(#cas)', { rx: 10 });
    t.rect('chao', 3.1, 19.9, 8.4, 4.2, 'none', { stroke: '#e6e1d2', 'stroke-width': 3, opacity: '.45' });
    [[4.3, 21], [6.1, 21], [7.9, 21], [9.7, 21]].forEach(function (p) {
      t.circ('sombra', p[0] + .1, p[1] + .15, .3, '#000', { opacity: '.6' });
      t.circ('corpo', p[0], p[1], .28, '#7a5a3a', { stroke: '#2a1c10', 'stroke-width': 3 });
      t.rect('corpo', p[0] - .45, p[1] - .06, .9, .12, '#5b4434');
    });
    t.rect('corpo', 3.6, 23, 4.2, .45, '#5b4434', { stroke: '#1d140d', 'stroke-width': 2 });
    t.txt(7.3, 18.9, 'CAMPO DE TREINO', 14, '#efe8d6', { opacity: '.5' });
    // lanternas de pedra e luzes
    [[18.4, 11], [21.6, 11], [18.4, 15], [21.6, 15], [18.4, 19], [21.6, 19]].forEach(function (p) { t.lanterna(p[0], p[1]); });
    [[12.3, 11.4], [27.9, 11.4], [12.3, 22.8], [27.9, 22.8], [29.3, 8.8], [11, 18.9]].forEach(function (p) { t.poste(p[0], p[1], '#ffd2a0'); });
    t.txt(24.5, 17.2, 'PÁTIO', 16, '#f0e8d6', { opacity: '.4' });
    // cerejeiras
    [[14.2, 13.3], [25.8, 13.3], [14.2, 20.8], [25.8, 20.8], [28.6, 7.6], [11.6, 8.9], [24.4, 24.2], [15.6, 24.2], [37, 11.6], [12.8, 18]].forEach(function (p) {
      t.arvore(p[0], p[1], .95, SAKURA);
      for (i = 0; i < 6; i++) t.circ('chao', p[0] + (r() - .5) * 3, p[1] + (r() - .5) * 3, .05, '#f3b3c8', { opacity: '.8' });
    });
    // mata fechada em volta
    for (i = 0; i < 260; i++) {
      x = r() * 40; y = r() * 30;
      if ((x > 1.2 && x < 38.8 && y > .8 && y < 25) || (x > 17.2 && x < 22.8 && y > 22)) continue;
      t.arvore(x, y, .7 + r() * 1, MATA[Math.floor(r() * 3)]);
    }
    return t;
  }

  function branco() {
    var t = new Tela(24, 18, 1);
    t.rect('chao', 0, 0, 24, 18, '#15161c').rect('chao', 0, 0, 24, 18, 'url(#asf)');
    return t;
  }

  var FAZ = { jujutsu: escolaJujutsu, shibuya: shibuya, metro: metro, kyoto: kyoto, santuario: santuario, escola: escola, shinjuku: shinjuku, hospital: hospital, branco: branco };
  var LISTA = [
    { id: 'shibuya', nome: 'Cruzamento de Shibuya', w: 30, h: 22 },
    { id: 'jujutsu', nome: 'Escola Jujutsu de Tóquio', w: 40, h: 30 },
    { id: 'shinjuku', nome: 'Becos de Shinjuku', w: 22, h: 16 },
    { id: 'metro', nome: 'Estação de metrô', w: 26, h: 16 },
    { id: 'kyoto', nome: 'Rua antiga de Kyoto', w: 24, h: 18 },
    { id: 'santuario', nome: 'Santuário na mata', w: 24, h: 20 },
    { id: 'escola', nome: 'Escola na serra', w: 28, h: 20 },
    { id: 'hospital', nome: 'Hospital abandonado', w: 24, h: 18 },
    { id: 'branco', nome: 'Em branco', w: 24, h: 18 }
  ];
  var urls = {}, textos = {};
  function svg(id) { if (!FAZ[id]) id = 'branco'; return textos[id] || (textos[id] = FAZ[id]().svg()); }
  g.MOLDES = {
    C: C,
    lista: LISTA,
    por: function (id) { return LISTA.filter(function (m) { return m.id === id; })[0] || null; },
    svg: svg,
    url: function (id) {
      if (!FAZ[id]) id = 'branco';
      if (!urls[id]) urls[id] = URL.createObjectURL(new Blob([svg(id)], { type: 'image/svg+xml' }));
      return urls[id];
    }
  };
})(window);
