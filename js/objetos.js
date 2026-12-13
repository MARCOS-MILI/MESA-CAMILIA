/* Objetos que o mestre põe por cima do mapa (corpo, sangue, itens, fogo...). Arte própria em SVG, vista de cima,
   num quadrado de 64 por 64. OBJETOS.lista = [{id, nome}]. OBJETOS.url(id) devolve a imagem (feita uma vez só). */
(function (g) {
  'use strict';
  var SANGUE = '#7a0618', SANGUE2 = '#a3102a';
  function gotas(cx, cy, n, raio, s, cor) {
    var o = '';
    for (var i = 0; i < n; i++) {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0; var a = s / 4294967296 * Math.PI * 2;
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0; var d = raio * (.55 + s / 4294967296 * .6);
      o += '<circle cx="' + (cx + Math.cos(a) * d).toFixed(1) + '" cy="' + (cy + Math.sin(a) * d).toFixed(1) + '" r="' + (1 + (i % 3)) + '" fill="' + cor + '"/>';
    }
    return o;
  }
  var ARTE = {
    corpo: ['Corpo', '<ellipse cx="34" cy="36" rx="24" ry="15" fill="' + SANGUE + '" opacity=".75"/>' +
      '<g transform="rotate(-24 32 32)"><rect x="22" y="24" width="20" height="16" rx="6" fill="#2b2e3a" stroke="#0b0c10" stroke-width="2"/>' +
      '<circle cx="47" cy="32" r="6.5" fill="#c9a98a" stroke="#0b0c10" stroke-width="2"/><path d="M42 27q7-6 11 2" fill="#1b1410"/>' +
      '<rect x="24" y="17" width="14" height="5" rx="2.5" fill="#2b2e3a" stroke="#0b0c10" stroke-width="2" transform="rotate(-20 31 19)"/>' +
      '<rect x="26" y="41" width="14" height="5" rx="2.5" fill="#2b2e3a" stroke="#0b0c10" stroke-width="2" transform="rotate(25 33 43)"/>' +
      '<rect x="6" y="25" width="18" height="6" rx="3" fill="#1d2130" stroke="#0b0c10" stroke-width="2"/><rect x="7" y="33" width="17" height="6" rx="3" fill="#1d2130" stroke="#0b0c10" stroke-width="2" transform="rotate(12 15 36)"/></g>' +
      gotas(30, 34, 7, 26, 5, SANGUE2)],
    sangue: ['Sangue', '<path d="M30 14c8-2 12 6 18 6s10 8 4 14 2 12-6 14-10 6-18 2-14-2-12-10-8-10-2-16 8-10 14-10z" fill="' + SANGUE + '" opacity=".88"/>' +
      '<path d="M28 22c5-1 8 3 12 4s5 6 1 9-4 8-10 7-9 0-9-6 1-13 6-14z" fill="' + SANGUE2 + '" opacity=".7"/>' + gotas(32, 32, 10, 28, 9, SANGUE)],
    poca: ['Poça de sangue', '<ellipse cx="32" cy="33" rx="27" ry="22" fill="' + SANGUE + '" opacity=".9"/><ellipse cx="27" cy="28" rx="14" ry="9" fill="' + SANGUE2 + '" opacity=".6"/>' +
      '<ellipse cx="22" cy="24" rx="5" ry="2.5" fill="#fff" opacity=".18"/>'],
    pegadas: ['Pegadas', '<g fill="' + SANGUE + '" opacity=".85"><ellipse cx="20" cy="50" rx="4" ry="6.5"/><ellipse cx="31" cy="38" rx="4" ry="6.5"/><ellipse cx="23" cy="25" rx="4" ry="6.5"/><ellipse cx="35" cy="13" rx="4" ry="6.5"/></g>'],
    escombros: ['Escombros', '<path d="M8 40l10-12 12 4 8-10 12 8 6 14-10 10-18 2-16-6z" fill="#4a4a52" stroke="#16161b" stroke-width="2"/>' +
      '<path d="M18 30l9 6-4 9-9-3z" fill="#6a6a74" stroke="#16161b" stroke-width="2"/><path d="M38 24l10 6-5 8-8-4z" fill="#5c5c66" stroke="#16161b" stroke-width="2"/>' +
      '<path d="M30 44l8-2 3 7-8 3z" fill="#77777f" stroke="#16161b" stroke-width="2"/><circle cx="12" cy="20" r="3" fill="#5c5c66"/><circle cx="52" cy="50" r="2.5" fill="#5c5c66"/>'],
    cratera: ['Cratera', '<ellipse cx="32" cy="32" rx="28" ry="26" fill="#1a1712"/><ellipse cx="32" cy="32" rx="22" ry="20" fill="#0d0b08" stroke="#3a3328" stroke-width="3"/>' +
      '<ellipse cx="34" cy="34" rx="11" ry="9" fill="#050403"/><path d="M6 30l-4-3M58 20l5-4M50 56l4 5M12 54l-5 4" stroke="#3a3328" stroke-width="3"/>'],
    caixa: ['Caixa', '<rect x="10" y="10" width="44" height="44" rx="2" fill="#7a5a3a" stroke="#2a1c10" stroke-width="3"/>' +
      '<path d="M10 24h44M10 40h44" stroke="#2a1c10" stroke-width="2.5"/><path d="M12 12l40 40M52 12l-40 40" stroke="#5b4028" stroke-width="3"/>'],
    barril: ['Barril', '<circle cx="32" cy="32" r="22" fill="#6b4a2c" stroke="#1d140d" stroke-width="3"/><circle cx="32" cy="32" r="16" fill="none" stroke="#3a3b40" stroke-width="3"/>' +
      '<circle cx="32" cy="32" r="8" fill="#5b4028"/><path d="M14 32h36" stroke="#1d140d" stroke-width="2" opacity=".5"/>'],
    mesa: ['Mesa', '<rect x="6" y="14" width="52" height="36" rx="3" fill="#6e4f33" stroke="#1d140d" stroke-width="3"/><path d="M6 26h52M6 38h52" stroke="#4a3522" stroke-width="1.5"/>' +
      '<rect x="20" y="22" width="12" height="9" fill="#e9e3d2" transform="rotate(-8 26 26)"/><circle cx="44" cy="32" r="4" fill="#d9d4c5" stroke="#555" stroke-width="1.5"/>'],
    cadeira: ['Cadeira', '<rect x="18" y="20" width="28" height="26" rx="3" fill="#5b4434" stroke="#1d140d" stroke-width="3"/><rect x="18" y="12" width="28" height="7" rx="2" fill="#4a3626" stroke="#1d140d" stroke-width="3"/>'],
    porta: ['Porta', '<rect x="4" y="28" width="56" height="8" fill="#2a2d36" stroke="#0b0c10" stroke-width="2"/><rect x="14" y="27" width="36" height="10" fill="#7a5a3a" stroke="#2a1c10" stroke-width="2"/>' +
      '<path d="M14 32A36 36 0 0 1 50 -4" fill="none" stroke="#e6e1d2" stroke-width="1.5" stroke-dasharray="4 3" opacity=".6" transform="translate(0 0)"/><circle cx="45" cy="32" r="2" fill="#f0c867"/>'],
    carro: ['Carro', '<rect x="4" y="16" width="56" height="32" rx="10" fill="#3a4250" stroke="#0a0a10" stroke-width="3"/><rect x="14" y="20" width="14" height="24" rx="3" fill="#14161e"/>' +
      '<rect x="38" y="20" width="10" height="24" rx="3" fill="#14161e"/><rect x="28" y="19" width="10" height="26" fill="#4a5466"/><circle cx="6" cy="22" r="2.5" fill="#ff3048"/><circle cx="6" cy="42" r="2.5" fill="#ff3048"/>' +
      '<circle cx="58" cy="22" r="2.5" fill="#fffbe8"/><circle cx="58" cy="42" r="2.5" fill="#fffbe8"/>'],
    arvore: ['Árvore', '<circle cx="35" cy="36" r="24" fill="#000" opacity=".45"/><circle cx="32" cy="32" r="24" fill="#1c3524"/><circle cx="27" cy="27" r="16" fill="#24452e"/><circle cx="22" cy="22" r="7" fill="#2f5a3a"/>'],
    fogo: ['Fogo', '<circle cx="32" cy="34" r="26" fill="#ff6a1f" opacity=".22"/><path d="M32 6c6 10 18 14 16 30-1 12-10 20-16 20S15 48 15 36c0-9 7-12 8-20 4 4 6 8 6 12 3-6 2-14 3-22z" fill="#ff5a1f"/>' +
      '<path d="M32 22c4 8 10 10 9 21-1 7-5 11-9 11s-9-4-9-11c0-5 4-7 5-12 2 2 3 4 3 7 2-4 1-10 1-16z" fill="#ffb03a"/><ellipse cx="32" cy="46" rx="5" ry="6" fill="#fff2b0"/>'],
    barreira: ['Barreira (cortina)', '<circle cx="32" cy="32" r="28" fill="#1a0f2e" opacity=".75"/><circle cx="32" cy="32" r="27" fill="none" stroke="#9461ff" stroke-width="3" stroke-dasharray="7 5"/>' +
      '<circle cx="32" cy="32" r="18" fill="none" stroke="#6a6cff" stroke-width="1.5" opacity=".7"/><path d="M32 10v44M10 32h44" stroke="#9461ff" stroke-width="1" opacity=".4"/>'],
    talisma: ['Talismã', '<rect x="22" y="6" width="20" height="52" rx="1" fill="#efe6cf" stroke="#8a7a5a" stroke-width="2" transform="rotate(8 32 32)"/>' +
      '<g transform="rotate(8 32 32)" stroke="#c22a2a" stroke-width="3" fill="none"><circle cx="32" cy="18" r="5"/><path d="M32 26v22M26 34h12M27 42l10 0"/></g>'],
    arma: ['Arma (lâmina)', '<g transform="rotate(-35 32 32)"><rect x="29.5" y="2" width="5" height="40" rx="2" fill="#d6dbe6" stroke="#4a5060" stroke-width="1.5"/>' +
      '<path d="M32 2l2.5 5h-5z" fill="#eef2f8"/><rect x="24" y="42" width="16" height="4" rx="1" fill="#b8902a" stroke="#3b2a0a" stroke-width="1.5"/><rect x="29.5" y="46" width="5" height="15" rx="2" fill="#2a1c30" stroke="#0b0c10" stroke-width="1.5"/></g>'],
    bolsa: ['Bolsa', '<rect x="14" y="20" width="36" height="32" rx="8" fill="#4a3a5a" stroke="#14101a" stroke-width="3"/><path d="M24 20c0-10 16-10 16 0" fill="none" stroke="#14101a" stroke-width="4"/>' +
      '<rect x="20" y="32" width="24" height="12" rx="3" fill="#3a2e48" stroke="#14101a" stroke-width="2"/>'],
    papel: ['Documento', '<rect x="14" y="10" width="30" height="40" fill="#e9e3d2" stroke="#6b6558" stroke-width="2" transform="rotate(-10 29 30)"/>' +
      '<rect x="22" y="14" width="30" height="40" fill="#f4efe2" stroke="#6b6558" stroke-width="2" transform="rotate(6 37 34)"/>' +
      '<g transform="rotate(6 37 34)" stroke="#6b6558" stroke-width="2"><path d="M27 22h20M27 28h20M27 34h14M27 40h18"/></g><circle cx="46" cy="46" r="4" fill="#c22a2a" opacity=".8"/>'],
    chave: ['Chave', '<g transform="rotate(-30 32 32)"><circle cx="20" cy="32" r="9" fill="none" stroke="#f0c867" stroke-width="5"/><rect x="28" y="29.5" width="28" height="5" fill="#f0c867"/>' +
      '<rect x="46" y="34" width="4" height="7" fill="#f0c867"/><rect x="52" y="34" width="4" height="5" fill="#f0c867"/></g>'],
    celular: ['Celular', '<rect x="20" y="10" width="24" height="44" rx="5" fill="#14161e" stroke="#3a3d4a" stroke-width="2.5"/><rect x="23" y="15" width="18" height="32" rx="1.5" fill="#3d8bff" opacity=".55"/>' +
      '<path d="M26 22l12 18M38 22l-12 18" stroke="#fff" stroke-width="1" opacity=".5"/>'],
    vela: ['Vela', '<circle cx="32" cy="32" r="22" fill="#ffc27a" opacity=".18"/><circle cx="32" cy="34" r="9" fill="#e9e3d2" stroke="#8a826e" stroke-width="2"/><circle cx="32" cy="34" r="3" fill="#ffb03a"/><circle cx="32" cy="34" r="1.3" fill="#fff"/>'],
    marca: ['Ponto de interesse', '<circle cx="32" cy="32" r="26" fill="#ff2a45" opacity=".16"/><circle cx="32" cy="32" r="18" fill="none" stroke="#ff2a45" stroke-width="3" stroke-dasharray="6 4"/>' +
      '<path d="M32 16v20" stroke="#fff" stroke-width="6" stroke-linecap="round"/><circle cx="32" cy="46" r="3.5" fill="#fff"/>']
  };
  var LISTA = Object.keys(ARTE).map(function (id) { return { id: id, nome: ARTE[id][0] }; });
  var urls = {};
  function svg(id) {
    var a = ARTE[id] || ARTE.marca;
    return '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64">' + a[1] + '</svg>';
  }
  g.OBJETOS = {
    lista: LISTA,
    por: function (id) { return ARTE[id] ? { id: id, nome: ARTE[id][0] } : null; },
    svg: svg,
    url: function (id) {
      if (!ARTE[id]) id = 'marca';
      if (!urls[id]) urls[id] = URL.createObjectURL(new Blob([svg(id)], { type: 'image/svg+xml' }));
      return urls[id];
    }
  };
})(window);
