/* Tela inicial e abas da ficha. Visual próprio (talismãs, selos e energia), não imita a ficha de papel. */
(function (g) {
  'use strict';
  var APP = g.APP, R = g.REGRAS, D = g.DADOS, A = APP.acoes, h = APP.h, n = R.n;
  /* efeito no mapa da técnica (temas em combate.js) */
  var FX_OPS = [['', 'Automático'], ['corrente', 'Correntes'], ['espinho', 'Espinhos'], ['sangue', 'Sangue'], ['fogo', 'Fogo'], ['gelo', 'Gelo'], ['raio', 'Raio'],
    ['veneno', 'Veneno'], ['corte', 'Corte'], ['sombra', 'Sombra'], ['cura', 'Cura'], ['impacto', 'Impacto'], ['energia', 'Energia']];

  /* ---------- peças reaproveitadas (extras.js e mestre.js usam) ---------- */
  var U = APP.ui = {};
  U.cartao = function (kanji, titulo, corpo, cls, canto) {
    return '<section class="cartao ' + (cls || '') + '">' +
      '<h2 class="tit"><span class="selo" aria-hidden="true">' + kanji + '</span><span class="tit-t">' + titulo + '</span>' + (canto ? '<span class="tit-c">' + canto + '</span>' : '') + '</h2>' +
      corpo + '</section>';
  };
  U.campo = function (rot, k, v, o) {
    o = o || {};
    return '<label class="campo' + (o.cls ? ' ' + o.cls : '') + '"><span>' + rot + '</span><input class="in" data-k="' + k + '" value="' + h(v) + '"' +
      (o.num ? ' type="number" inputmode="numeric" data-t="num"' + (o.min !== undefined ? ' min="' + o.min + '"' : '') + (o.max !== undefined ? ' max="' + o.max + '"' : '') : ' type="text" autocomplete="off"') +
      (o.ph ? ' placeholder="' + h(o.ph) + '"' : '') + (o.lista ? ' list="' + o.lista + '"' : '') + '></label>';
  };
  U.area = function (rot, k, v, ph) {
    return '<label class="campo"><span>' + rot + '</span><textarea class="in" rows="3" data-k="' + k + '"' + (ph ? ' placeholder="' + h(ph) + '"' : '') + '>' + h(v) + '</textarea></label>';
  };
  U.sel = function (rot, k, v, ops, num) {
    return '<label class="campo"><span>' + rot + '</span><select class="in" data-k="' + k + '"' + (num ? ' data-t="num"' : '') + '>' +
      ops.map(function (o) { return '<option value="' + h(o[0]) + '"' + (String(o[0]) === String(v) ? ' selected' : '') + '>' + h(o[1]) + '</option>'; }).join('') + '</select></label>';
  };
  U.chk = function (rot, k, v, dis) {
    return '<label class="chk' + (dis ? ' off' : '') + '"><input type="checkbox" data-k="' + k + '" data-t="bool"' + (v ? ' checked' : '') + (dis ? ' disabled' : '') + '><span>' + rot + '</span></label>';
  };
  U.passo = function (k, v, min, max, rot) {
    return '<div class="passo" data-min="' + min + '" data-max="' + max + '"' + (rot ? ' aria-label="' + h(rot) + '"' : '') + '>' +
      '<button class="passo-b" data-a="passo" data-v="' + k + '" data-n="-1" aria-label="menos"' + (v <= min ? ' disabled' : '') + '>−</button>' +
      '<b class="passo-v">' + h(v) + '</b>' +
      '<button class="passo-b" data-a="passo" data-v="' + k + '" data-n="1" aria-label="mais"' + (v >= max ? ' disabled' : '') + '>+</button></div>';
  };
  U.barra = function (rec, atual, total) {
    var p = total > 0 ? Math.max(0, Math.min(1, atual / total)) : 0;
    return '<div class="barra ' + rec + (p <= 0.25 ? ' baixa' : '') + '"><i style="transform:scaleX(' + p.toFixed(3) + ')"></i></div>';
  };
  U.conta = function (rot, gasto, total) {
    return '<span class="conta' + (gasto > total ? ' estourou' : gasto === total ? ' cheia' : '') + '">' + rot + ' <b>' + gasto + '</b>/' + total + '</span>';
  };
  U.avisos = function (l) {
    if (!l || !l.length) return '';
    return '<ul class="avisos">' + l.map(function (a) { return '<li>' + h(a) + '</li>'; }).join('') + '</ul>';
  };
  U.retrato = function (d, cls) {
    var im = APP.img(d.foto);
    return '<div class="retrato ' + (cls || '') + '">' + (im ? '<img src="' + im + '" alt="">' : '<span>' + h((d.nome || '?').trim().charAt(0).toUpperCase() || '?') + '</span>') + '</div>';
  };
  U.miniBarras = function (c) {
    return '<div class="mini-b">' + (c.semPV ? '' : U.barra('pv', c.atual.pv, c.pv)) + U.barra('pea', c.atual.pea, c.pea) + U.barra('pe', c.atual.pe, c.pe) + '</div>';
  };
  U.linhaFicha = function (id, f, extra) {
    var c = APP.c(id), d = f.d;
    return '<a class="fc" href="#/f/' + h(id) + '" data-key="fc' + h(id) + '">' + U.retrato(d) +
      '<div class="fc-t"><b>' + h(APP.nome(f, id)) + '</b><small>' + h(c.esp.nome) + ' · ' + h(c.grau.nome) + (f.tipo === 'npc' ? ' · NPC' : '') + (extra || '') + '</small>' +
      U.miniBarras(c) + '</div></a>';
  };
  U.subtitulo = function (c, d) {
    return [c.esp.nome, c.grau.nome, d.pec !== 'nenhuma' ? c.pec.nome : ''].filter(Boolean).join(' · ');
  };

  A.passo = function (k, delta, el) {
    var id = APP.fichaDe(el), f = APP.ficha(id); if (!f) return;
    var w = el.closest('.passo'), min = Number(w.getAttribute('data-min')), max = Number(w.getAttribute('data-max'));
    var cur = APP.pegar(f.d, k);
    if ((cur === undefined || cur === '') && /^equip\.[^.]+\.(espaco|q)$/.test(k)) cur = 1; /* item antigo sem espaço conta 1 */
    var v = R.clamp(n(cur) + Number(delta), min, max);
    APP.set(id, k, v);
  };

  /* ---------- tela inicial ---------- */
  APP.telas.inicio = function () {
    var E = APP.estado, uid = E.user.uid, ids = Object.keys(E.fichas).filter(function (id) { var f = E.fichas[id]; return !APP.visaoJog || f.visivel || (f.dono === uid && f.tipo === 'pj'); });
    ids.sort(function (a, b) { return String(APP.nome(E.fichas[a], a)).localeCompare(String(APP.nome(E.fichas[b], b))); });
    var minhas = ids.filter(function (id) { return E.fichas[id].dono === uid && E.fichas[id].tipo === 'pj'; });
    var outras = ids.filter(function (id) { return minhas.indexOf(id) < 0 && E.fichas[id].tipo === 'pj'; });
    var npcs = ids.filter(function (id) { return E.fichas[id].tipo === 'npc'; });
    var local = APP.banco.tipo === 'local';
    var lista = function (l, vazio) { return l.length ? '<div class="lista-f">' + l.map(function (id) { return U.linhaFicha(id, E.fichas[id]); }).join('') + '</div>' : '<p class="nota">' + vazio + '</p>'; };
    var bts = '<div class="linha bts">' +
      '<button class="bt pri" data-a="nova" data-v="pj">+ Nova ficha</button>' +
      '<label class="bt fan arq">Importar<input type="file" accept=".json,application/json" data-arquivo="importar" hidden></label></div>';
    var html = '<div class="inicio"><a class="guia-l" href="#/guia"><i aria-hidden="true">?</i>Como usar o site, pra jogador e mestre</a>' +
      '<a class="guia-l" href="#/livro"><i aria-hidden="true">§</i>Regras do livro: DT, ataque, condições, golpes marciais</a>';
    html += U.cartao('呪', APP.gm && !local ? 'Fichas da mesa' : 'Suas fichas', bts + lista(minhas, 'Nenhuma ficha ainda. Crie a sua ou importe um arquivo.'), 'principal',
      local ? '<span class="tag">local</span>' : '');
    if (outras.length) html += U.cartao('人', APP.gm ? 'Jogadores' : 'Outros personagens', lista(outras, ''));
    if (npcs.length || APP.gm) html += U.cartao('鬼', 'NPCs e maldições', (APP.gm ? '<div class="linha bts"><button class="bt fan" data-a="nova" data-v="npc">+ NPC</button><button class="bt fan" data-a="nova" data-v="npc-maldicao">+ Maldição</button></div>' : '') + lista(npcs, 'Nenhum NPC.'));
    if (E.combate && E.combate.ordem && E.combate.ordem.length && APP.telas.iniciativaLeitura) html += APP.telas.iniciativaLeitura();
    html += U.cartao('賽', 'Rolagens da mesa', APP.feed(E.rolagens, 15), 'rol-c');
    if (local && g.BANCO.configurado()) html += '<p class="nota centro"><button class="bt link" data-a="usar-google">Entrar com o Google pra jogar com a mesa</button></p>';
    return html + '</div>';
  };
  A['usar-google'] = function () { APP.usarGoogle(); };

  /* ---------- ficha ---------- */
  var ABAS = [
    ['combate', '戦', 'Combate'], ['ficha', '体', 'Ficha'], ['tecnicas', '術', 'Técnicas'],
    ['maestria', '極', 'Maestria'], ['extras', '式', 'Extras'], ['bolsa', '具', 'Bolsa']
  ];
  APP.telas.ficha = function (id, aba) {
    var f = APP.ficha(id), c = APP.c(id), d = f.d, pode = APP.pode(f);
    if (!ABAS.some(function (a) { return a[0] === aba; })) aba = 'combate';
    var corpo = (APP.abas[aba] || APP.abas.combate)(id, f, c, d);
    return '<div class="ficha" data-f="' + h(id) + '">' +
      '<header class="ficha-topo">' + U.retrato(d, 'grande') +
      '<div class="ficha-id"><h1>' + h(APP.nome(f, id)) + '</h1><p>' + h(U.subtitulo(c, d)) + '</p>' +
      '<div class="ficha-num"><span>VEL <b>' + c.vel + '</b></span><span>LIB <b>' + c.lib + '</b></span>' + (c.ear ? '<span class="ear">反転</span>' : '') + '</div>' +
      (pode ? (aba === 'ficha' ? '<a class="bt mini editar on" href="#/f/' + h(id) + '/combate">Pronto</a>'
        : '<a class="bt mini editar" href="#/f/' + h(id) + '/ficha"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16v4zM14 6l4 4"/></svg>Editar ficha</a>') : '') + '</div>' +
      '<div class="ficha-k" aria-hidden="true">呪</div></header>' +
      '<nav class="abas" role="tablist">' + ABAS.map(function (a) {
        return '<a class="aba' + (a[0] === aba ? ' on' : '') + '" role="tab" href="#/f/' + h(id) + '/' + a[0] + '"><i aria-hidden="true">' + a[1] + '</i><span>' + a[2] + '</span></a>';
      }).join('') + '</nav>' +
      (pode ? '' : '<p class="nota centro">Você está só olhando esta ficha.</p>') +
      '<fieldset class="aba-corpo"' + (pode ? '' : ' disabled') + '>' + corpo + '</fieldset></div>';
  };

  function tg(id, s) { return APP.acTag ? APP.acTag(id, s) : ''; }
  /* botões de usar a técnica: um por forma; Concentrar, Carregar ou Soltar quando ela espera; recarga trava; cada um com o tipo de ação */
  function usarBts(id, t) {
    var fs = APP.tecFormas ? APP.tecFormas(id, t) : [{ v: t.id, forma: '', carga: '' }], tem = R.lista(t.formas).length;
    var rc = APP.recargaTxt ? APP.recargaTxt(id, 't' + t.id) : '';
    var rx = APP.c(id).ear && ((APP.ficha(id).d.recarga || {})['t' + t.id] || {}).ate < 1e6 ? '<button class="bt mini rev" data-a="cura" data-v="rec:t' + h(t.id) + '">Energia Reversa <small>Jujutsu DT 18 tira a recarga</small>' + tg(id, { tipo: 'cura' }) + '</button>' : '';
    if (rc && !fs.some(function (x) { return x.carga === 'pronta'; })) return '<button class="bt mini" data-a="usar" data-v="' + h(t.id) + '" disabled>Recarga <small>' + h(rc) + '</small></button>' + rx;
    if (!tem && !fs[0].carga) return '<button class="bt pri" data-a="usar" data-v="' + h(t.id) + '">Usar' + (APP.acTag ? APP.acTag(id, { tipo: 'tec', id: t.id }) : '') + '</button>';
    return '<span class="usar-f">' + fs.map(function (x) {
      var vb = APP.cargaVerbo ? APP.cargaVerbo(x) : '', base = tem ? (t.formas[x.forma] || {}).nome || 'Forma' : '', rot = h(base ? vb + base : vb.trim() || 'Usar');
      if (x.carga === 'espera') return '<button class="bt mini" data-a="usar" data-v="' + h(x.v) + '" disabled>' + (base ? h(base) : x.modo && x.modo.tipo === 'conc' ? 'Concentrando' : 'Carregando') + ' <small>' + h(APP.cargaTxt(id, x)) + '</small></button>';
      return '<button class="bt mini' + (x.carga === 'pronta' || !tem ? ' pri' : '') + '" data-a="usar" data-v="' + h(x.v) + '">' + rot +
        (x.carga && x.carga !== 'pronta' && !base ? ' <small>' + h(APP.cargaTxt(id, x)) + '</small>' : '') + (APP.acTag ? APP.acTag(id, { tipo: 'tec', id: t.id, forma: x.forma }) : '') + '</button>';
    }).join('') + '</span>';
  }
  /* ---------- aba Combate ---------- */
  var NOME_REC = { pv: 'PV', pea: 'PEA', pe: 'PE' };
  APP.abas.combate = function (id, f, c, d) {
    var cb = d.combate || {};
    var st = ['pv', 'pea', 'pe'].filter(function (r) { return !(r === 'pv' && c.semPV); }).map(function (r) {
      return '<div class="st st-' + r + '" data-key="st-' + r + '">' +
        '<div class="st-cab"><span class="st-nome">' + NOME_REC[r] + '</span>' +
        '<button class="st-num" data-a="valor" data-v="' + r + '" aria-label="Mudar ' + NOME_REC[r] + '"><b>' + c.atual[r] + '</b><small>/' + c[r] + '</small></button></div>' +
        U.barra(r, c.atual[r], c[r]) +
        '<div class="st-bts">' + [-5, -1, 1, 5].map(function (x) {
          return '<button class="bt mini' + (x < 0 ? ' menos' : '') + '" data-a="st" data-v="' + r + '" data-n="' + x + '">' + (x > 0 ? '+' : '−') + Math.abs(x) + '</button>';
        }).join('') + '</div></div>';
    }).join('');
    var lm = c.lib >= 4 ? '<button class="chip lm' + (cb.limax ? ' on' : '') + '" data-a="limax">解放 Liberação Máxima' + (cb.limax ? ': ligada' : ' <small>teste DT 15</small>') + '</button>' : '';
    lm += '<button class="chip pot' + (cb.potencial ? ' on' : '') + '" data-a="potencial" aria-pressed="' + !!cb.potencial + '">120% de potencial' + (cb.potencial ? ': +1 em todos os atributos' : '') + '</button>';
    /* Domínio Simples (Anti-Domínio 1): 8 PEA e 2 PE por rodada, anula o acerto garantido, trava as técnicas; 2 turnos de recarga */
    if (n(d.maestria && d.maestria.antidominio) >= 1) {
      lm += n(cb.domSimplesRec) > 0 && !cb.domSimples ? '<button class="chip dom" disabled>Domínio Simples: recarga de ' + n(cb.domSimplesRec) + ' turno' + (n(cb.domSimplesRec) > 1 ? 's' : '') + '</button>' :
        '<button class="chip dom' + (cb.domSimples ? ' on' : '') + '" data-a="dom-simples" aria-pressed="' + !!cb.domSimples + '">' + (cb.domSimples ? 'Domínio Simples ligado: acerto garantido não vale em você. Desligar' : 'Domínio Simples <small>8 PEA · 2 PE por rodada</small>' + tg(id, { tipo: 'domsimples' })) + '</button>';
    }
    lm += antiHtml(id, c, d, cb) + barHtml(id, d, cb) + mbHtml(id, c, d, cb);
    var html = APP.subiuHtml(id) + (APP.atualizarHtml ? APP.atualizarHtml(id) : '') + (APP.acoesHtml ? APP.acoesHtml(id) : '') + U.cartao('命', 'Status', (APP.travaHtml ? APP.travaHtml(id) : '') + '<div class="sts">' + st + '</div>' + lm, 'status');
    if (APP.dominiosHtml) html += APP.dominiosHtml(id);

    var conds = D.CONDICOES.map(function (k) {
      return '<button class="chip' + (d.cond && d.cond[k.id] ? ' on' : '') + '" data-a="cond" data-v="' + k.id + '">' + k.nome + '</button>';
    }).join('');
    html += U.cartao('縛', 'Condições', (APP.condHtml ? APP.condHtml(id) : '') + '<div class="chips">' + conds + '</div>' + U.campo('Outras', 'condExtra', d.condExtra, { ph: 'ex.: veneno 2 turnos' }), '', U.q('g:cond', 'cada condição'));

    var tests = D.ATRIBUTOS.map(function (at) {
      return '<button class="at-bt" data-a="teste" data-v="' + at.id + '"><small>' + at.curto + '</small><b>' + c.attr[at.id] + '</b></button>';
    }).join('');
    if (APP.abas.alvo) html += APP.abas.alvo(id);
    var al = APP.alvoDe && APP.alvoDe(id);
    html += U.cartao('試', al ? 'Testes contra ' + h(al.nome) : 'Testes', '<div class="at-bts">' + tests + '</div>' +
      '<div class="linha fim"><span class="nota">2d10 + atributo + bônus. Crítico: 10+10, 9+9 ou 8+8 (regra da mesa).</span>' + U.campo('Bônus', 'combate.bonus', n(cb.bonus), { num: true, cls: 'curto' }) + '</div>');

    var armas = R.lista(d.equip).filter(function (it) { return it.dado && R.rolar(it.dado); });
    var extraArma = Math.floor(c.fort / 9), extraPunho = Math.floor(c.fort / 6);
    var golpe = '<div class="golpe">' +
      '<label class="fort"><span>Fortificar <b>' + c.fort + '</b> PEA</span><input type="range" min="0" max="18" step="1" value="' + c.fort + '" data-k="combate.fort" data-t="num" aria-label="PEA pra fortificar"></label>' +
      (APP.divHtml ? APP.divHtml(c, d) : '') + APP.golpeMaisHtml(c, d) +
      '<p class="nota">Punho +' + extraPunho + ' dado' + (extraPunho === 1 ? '' : 's') + ' · arma +' + extraArma + ' dado' + (extraArma === 1 ? '' : 's') + '</p>' +
      '<div class="golpe-bts"><button class="bt pri" data-a="golpe" data-v="punho">Soco <small>' + c.desarmado + '</small>' + tg(id, { tipo: 'golpe', qual: 'punho' }) + '</button>' +
      armas.map(function (it) { return '<button class="bt" data-a="golpe" data-v="' + h(it.id) + '">' + h(it.nome || 'Arma') + ' <small>' + h(R.maisDados(R.armaDado(it), extraArma)) + '</small>' + tg(id, { tipo: 'golpe', qual: it.id }) + '</button>'; }).join('') +
      R.lista(d.marcial).map(function (gm) {
        var rc = APP.recargaTxt ? APP.recargaTxt(id, 'm' + gm.id) : '', ps = APP.marcialPrep ? APP.marcialPrep(id, gm.id) : '';
        if (rc) return '<button class="bt" disabled>' + h(gm.nome || 'Golpe marcial') + ' <small>' + h(rc) + '</small></button>';
        if (ps === 'espera') return '<button class="bt" disabled>' + h(gm.nome || 'Golpe marcial') + ' <small>preparando, sai quando a vez passar</small></button>';
        return '<button class="bt' + (ps === 'pronta' ? ' pri' : '') + '" data-a="marcial" data-v="' + h(gm.id) + '">' + (ps === 'carregar' ? 'Preparar ' : ps === 'pronta' ? 'Soltar ' : '') + h(gm.nome || 'Golpe marcial') +
          ' <small>' + h(R.marcial(gm, d, c.soco).dado) + ' · Arte Marcial</small>' + tg(id, { tipo: 'marcial', id: gm.id }) + '</button>';
      }).join('') +
      '</div>' +
      APP.flashNota(c) + '</div>';
    golpe += revHtml(id, c, d);
    html += U.cartao('拳', 'Golpe', golpe, '', U.q('g:golpe', 'soco, Fortificar e Flash Negro'));

    var tecs = R.lista(d.tecnicas);
    var lt = tecs.length ? '<ul class="usar">' + tecs.map(function (t) {
      var tc = c.tecnicas[t.id];
      return '<li data-key="u' + h(t.id) + '"><div><b>' + h(t.nome || 'Técnica') + '</b><small>' + tc.pea + ' PEA · ' + tc.pe + ' PE' + (tc.drenagem ? ' · ' + tc.drenagem + '/turno' : '') + ' · ' + tc.alcance + ' m · ' + tc.duracao + ' t' + (t.dado ? ' · ' + h(t.dado) : '') +
        (t.pvCusto && R.rolar(t.pvCusto) ? ' · perde ' + h(t.pvCusto) + ' PV' : '') + (n(t.trocaPV) > 0 ? ' · ' + n(t.trocaPV) + ' PV = 1 PEA' : '') +
        (tc.recarga ? ' · recarga ' + tc.recarga : '') + (tc.conc ? ' · Concentração ' + tc.conc : '') + (tc.imprecisao ? ' · Imprecisão ' + tc.imprecisao : '') + '</small></div>' + usarBts(id, t) + '</li>';
    }).join('') + '</ul>' : '<p class="nota">Nenhuma técnica. Crie na aba Técnicas.</p>';
    var bqd = APP.domBloqueia && APP.domBloqueia(id);
    if (bqd) lt = '<p class="trava">Dentro do domínio de <b>' + h(bqd) + '</b>: só o dono usa técnica inata.</p>' + lt;
    if (APP.domBotaoHtml && d.dominio && d.dominio.nome) lt += '<div class="dom-usar">' + APP.domBotaoHtml(id) + '</div>';
    html += U.cartao('術', d.inata && d.inata.nome ? h(d.inata.nome) : 'Técnicas', lt);
    if (APP.abas.combateExtras) html += APP.abas.combateExtras(id, f, c, d);
    if (APP.abas.mesaViva && APP.banco.tipo !== 'local') html += APP.abas.mesaViva();
    if (c.avisos.length) html += U.cartao('注', 'Conferir', U.avisos(c.avisos), 'aviso');
    return html;
  };

  A.st = function (rec, delta, el) {
    var id = APP.fichaDe(el); delta = Number(delta);
    APP.status(id, rec, delta, delta < 0 && rec !== 'pv');
  };
  A.valor = function (rec, x, el) {
    APP.abrir({ tipo: 'valor', id: APP.fichaDe(el), rec: rec });
    setTimeout(function () { var i = APP.$('#valor'); i && i.focus(); }, 80);
  };
  A['valor-aplicar'] = function (sinal) {
    var F = APP.estado.folha, v = Math.abs(n((APP.$('#valor') || {}).value));
    if (!F || !v) { APP.toast('Digite quanto.'); return; }
    if (APP.status(F.id, F.rec, Number(sinal) * v, Number(sinal) < 0 && F.rec !== 'pv')) A.fechar();
  };
  A['valor-cheio'] = function () {
    var F = APP.estado.folha; if (!F) return;
    var o = {}; o['d.dano.' + F.rec] = 0;
    if (F.rec === 'pv') o['d.cond.premorte'] = null;
    if (F.rec === 'pe') o['d.cond.desmaiado'] = null;
    APP.mexer(F.id, o); A.fechar();
  };
  A.cond = function (k, x, el) {
    var id = APP.fichaDe(el), f = APP.ficha(id), o = {}, tem = !!(f.d.cond && f.d.cond[k]);
    o['d.cond.' + k] = tem ? null : true;
    if (tem && f.d.condT && f.d.condT[k]) o['d.condT.' + k] = null;
    if (tem && APP.semLigados) APP.semLigados(f.d, k, o);
    APP.mexer(id, o); APP.enviar(id); if (APP.pecasJa) APP.pecasJa();
  };
  A.potencial = function (x, y, el) {
    var id = APP.fichaDe(el), f = APP.ficha(id), on = !(f.d.combate && f.d.combate.potencial);
    APP.set(id, 'combate.potencial', on);
    APP.toast(on ? '120% de potencial: +1 em todos os atributos até o fim do combate.' : '120% de potencial desligado.');
  };
  /* Anti-Domínio além do Domínio Simples: Saque Rápido (2), Lua Nebulosa (4), Luar da Noite (5) e a escolhida nos níveis 3 e 6 */
  function antiHtml(id, c, d, cb) {
    var b = '', sq = R.saque(d, c);
    if (cb.domSimples) {
      if (R.anti(d, 'saque')) b += '<button class="chip dom" data-a="anti" data-v="saque">Saque Rápido <small>+3 PE · ' + sq.m + ' m · ' + sq.cortes + ' corte' + (sq.cortes === '1' ? '' : 's') + (sq.crit ? ' crítico' + (sq.cortes === '1' ? '' : 's') : '') + '</small></button>';
      if (R.anti(d, 'lua')) b += '<button class="chip dom" data-a="anti" data-v="lua">Lua Nebulosa <small>+10 PEA · arma +10 no alvo a ' + sq.m + ' m</small>' + tg(id, { tipo: 'lua' }) + '</button>';
      if (R.anti(d, 'luar')) b += '<button class="chip dom' + (cb.luar ? ' on' : '') + '" data-a="anti" data-v="luar" aria-pressed="' + !!cb.luar + '">' + (cb.luar ? 'Luar da Noite ligado: técnica a ' + sq.m + ' m é desviada, mais longe só metade. Desligar' : 'Luar da Noite <small>+2 PE por rodada</small>' + tg(id, { tipo: 'anti', id: 'luar' })) + '</button>';
    }
    ['amplif', 'cesta', 'petala'].forEach(function (k) {
      if (!R.anti(d, k)) return;
      var M = R.ANTI[k];
      b += '<button class="chip dom' + (cb[k] ? ' on' : '') + '" data-a="anti" data-v="' + k + '" aria-pressed="' + !!cb[k] + '">' + M.nome + (cb[k] ? ' ligada: ' + M.txt + '. Desligar' : ' <small>' + M.pea + ' PEA · ' + M.pe + ' PE por rodada</small>' + tg(id, { tipo: 'anti', id: k })) + '</button>';
    });
    return b;
  }
  /* Técnicas de Barreira: um botão por barreira que a Maestria abre (1 Simples, 2 Cortina, 5 Vazia, 6 Pura); uma ligada por vez */
  function barHtml(id, d, cb) {
    var nv = n(d.maestria && d.maestria.barreiras), b = '';
    Object.keys(R.BARR).forEach(function (k) {
      var B = R.barreira(d, k), on = cb.barreira === k; if (nv < B.nv) return;
      b += '<button class="chip bar' + (on ? ' on' : '') + '" data-a="barreira" data-v="' + k + '" aria-pressed="' + on + '">' + B.nome + (on ? ' ligada' + (B.m ? ', ' + B.m + ' m' : '') + (B.dt ? ', DT ' + B.dt + ' pra romper' : '') + ': ' + B.txt + '. Desfazer' :
        ' <small>' + B.pea + ' PEA' + (B.pe ? ' · ' + B.pe + ' PE' : '') + ' por turno' + (B.m ? ' · ' + B.m + ' m' : '') + '</small>' + tg(id, { tipo: 'barreira', id: k })) + '</button>';
    });
    if (cb.barreira === 'vazia') b += '<button class="chip bar" data-a="barreira" data-v="moldar">Moldar a Barreira Vazia <small>Jujutsu DT 18</small></button>';
    if (nv >= 1) b += '<div class="grade2">' + U.campo('Barreira Simples (metros)', 'combate.barM', n(cb.barM) || 5, { num: true, min: 2, max: 15 }) + '<p class="nota mini">Cada metro a menos: +1 na DT pra romper e −1 PEA por turno. A mais: o contrário.</p></div>';
    return b;
  }
  /* manobras do Status: Hipervelocidade, Instinto Automático e Passos Fantasma ligam; Dash é na hora */
  function mbHtml(id, c, d, cb) {
    return R.manobras(d, c).filter(function (k) { var M = R.MANOBRAS[k]; return M.k === 'l' || M.k === 'a'; }).map(function (k) {
      var M = R.MANOBRAS[k], on = k !== 'dash' && !!cb[k], rc = !on && APP.recargaTxt ? APP.recargaTxt(id, 'x' + k) : '';
      if (rc) return '<button class="chip mb" disabled>' + M.nome + ': ' + h(rc) + '</button>';
      return '<button class="chip mb' + (on ? ' on' : '') + '" data-a="manobra" data-v="' + k + '" aria-pressed="' + on + '">' + M.nome +
        (on ? ' ligado: ' + M.txt + (k === 'hiper' ? '. Desligar' : '') : ' <small>' + M.pe + ' PE · ' + M.txt + '</small>' + tg(id, { tipo: 'manobra', id: k })) + '</button>';
    }).join('');
  }
  A.manobra = function (v, x, el) {
    var id = APP.fichaDe(el), f = APP.ficha(id), c = APP.c(id), cb = f.d.combate || {}, M = R.MANOBRAS[v];
    if (!M || R.manobras(f.d, c).indexOf(v) < 0) return;
    if (v === 'hiper' && cb.hiper) { APP.mexer(id, { 'd.combate.hiper': null, 'd.recarga.xhiper': APP.recargaPor ? APP.recargaPor(M.rec) : null }); APP.toast('Hipervelocidade desligada: recarga de ' + M.rec + ' turnos.'); return; }
    if ((v !== 'dash' && cb[v]) || (APP.recargaTxt && APP.recargaTxt(id, 'x' + v))) return;
    if (c.atual.pe < M.pe) { APP.toast(M.nome + ' gasta ' + M.pe + ' PE e só tem ' + c.atual.pe + '.'); return; }
    var o = { 'd.dano.pe': c.pe - (c.atual.pe - M.pe) }, rod = Math.max(1, Math.round(n(APP.estado.combate && APP.estado.combate.rodada)));
    if (c.atual.pe === M.pe) o['d.cond.desmaiado'] = true;
    if (v === 'dash') {
      var t = R.teste(c.attr.agilidade, n(cb.bonus) + R.penal(f.d, 'agilidade')), ok = !t.falha && (t.critico || t.total >= 15), txt = 'Agilidade ' + t.texto + ' contra DT 15. ';
      if (ok) { var t2 = R.teste(c.attr.agilidade, 0); o['d.combate.dash'] = { r: rod, m: t2.total }; txt += 'Anda mais ' + t2.total + ' m nesta rodada (2d10 + Agilidade: ' + t2.texto + ').'; } else txt += 'Não saiu. Gastou 4 PE.';
      APP.mexer(id, o);
      return APP.rolagem(id, 'Dash', { total: t.total, texto: txt, critico: t.critico, falha: t.falha }, { acao: 'teste', fx: 'energia' });
    }
    o['d.combate.' + v] = v === 'instinto' ? rod : true;
    APP.mexer(id, o); APP.efeito('gasto');
    APP.toast(M.nome + ' (−' + M.pe + ' PE): ' + M.txt + '.');
  };
  A.barreira = function (v, x, el) {
    var id = APP.fichaDe(el), f = APP.ficha(id), c = APP.c(id), cb = f.d.combate || {};
    if (v === 'moldar') {
      var t = R.teste(c.attr.jujutsu, n(cb.bonus) + R.penal(f.d, 'jujutsu')), ok = !t.falha && (t.critico || t.total >= 18);
      return APP.rolagem(id, 'Barreira Vazia: moldar', { total: t.total, texto: 'Jujutsu ' + t.texto + ' contra DT 18. ' + (ok ? 'Moldou a dimensão.' : 'Não conseguiu mudar a dimensão.'), critico: t.critico, falha: t.falha }, { acao: 'teste' });
    }
    var B = R.barreira(f.d, v); if (!B) return;
    if (cb.barreira === v) { APP.set(id, 'combate.barreira', null); APP.toast(B.nome + ' desfeita.'); return; }
    if (n(f.d.maestria && f.d.maestria.barreiras) < B.nv) return;
    if (c.atual.pea - B.pea < (c.livreDoMinimo ? 0 : 1)) { APP.toast('PEA insuficiente pra ' + B.nome + ' (' + B.pea + ').'); return; }
    if (c.atual.pe < B.pe) { APP.toast('PE insuficiente pra ' + B.nome + ' (' + B.pe + ').'); return; }
    APP.mexer(id, { 'd.dano.pea': c.pea - (c.atual.pea - B.pea), 'd.dano.pe': c.pe - (c.atual.pe - B.pe), 'd.combate.barreira': v });
    APP.efeito('gasto');
    APP.toast(B.nome + ': −' + B.pea + ' PEA' + (B.pe ? ', −' + B.pe + ' PE' : '') + '. ' + B.txt.charAt(0).toUpperCase() + B.txt.slice(1) + (B.m ? ' (' + B.m + ' m em volta, aparece no mapa)' : '') + '. Paga de novo a cada vez sua.');
  };
  A.anti = function (v, x, el) {
    var id = APP.fichaDe(el), f = APP.ficha(id), c = APP.c(id), cb = f.d.combate || {}, M = R.ANTI[v];
    if (v === 'saque' || v === 'lua') {
      var al = v === 'lua' && APP.alvoDe && APP.alvoDe(id);
      if (v === 'lua' && !al) { APP.toast('Escolha o alvo (no mapa ou no cartão Alvo) pra Lua Nebulosa.'); return; }
      APP.atacar(id, al ? al.id : null, { tipo: v }); return;
    }
    if (v === 'luar') {
      if (cb.luar) { APP.mexer(id, { 'd.combate.luar': null, 'd.combate.domSimples': null, 'd.combate.domSimplesRec': 6 }); APP.toast('Luar da Noite desligado: o Domínio Simples cai e fica 6 turnos em recarga.'); return; }
      if (!cb.domSimples || !R.anti(f.d, 'luar')) return;
      if (c.atual.pe < 2) { APP.toast('PE insuficiente pro Luar da Noite (2).'); return; }
      APP.mexer(id, { 'd.dano.pe': c.pe - (c.atual.pe - 2), 'd.combate.luar': true });
      APP.toast('Luar da Noite: −2 PE. Técnica de energia contra você, dentro da área, é desviada; de fora, só metade do dano. +2 PE por rodada.'); return;
    }
    if (!M || !R.anti(f.d, v)) return;
    if (cb[v]) { APP.set(id, 'combate.' + v, null); APP.toast(M.nome + ' desligada.'); return; }
    if (c.atual.pea - M.pea < (c.livreDoMinimo ? 0 : 1)) { APP.toast('PEA insuficiente pra ' + M.nome + ' (' + M.pea + ').'); return; }
    if (c.atual.pe < M.pe) { APP.toast('PE insuficiente pra ' + M.nome + ' (' + M.pe + ').'); return; }
    var o = { 'd.dano.pea': c.pea - (c.atual.pea - M.pea), 'd.dano.pe': c.pe - (c.atual.pe - M.pe) }; o['d.combate.' + v] = true;
    APP.mexer(id, o); APP.efeito('gasto');
    APP.toast(M.nome + ': −' + M.pea + ' PEA, −' + M.pe + ' PE. ' + M.txt.charAt(0).toUpperCase() + M.txt.slice(1) + '. Paga de novo a cada rodada, na sua vez.');
  };
  A['dom-simples'] = function (x, y, el) {
    var id = APP.fichaDe(el), f = APP.ficha(id), c = APP.c(id), cb = f.d.combate || {};
    if (cb.domSimples) { var rc = cb.luar ? 6 : 2; APP.mexer(id, { 'd.combate.domSimples': null, 'd.combate.luar': null, 'd.combate.domSimplesRec': rc }); APP.toast('Domínio Simples desligado: ' + rc + ' turnos de recarga.'); return; }
    if (n(cb.domSimplesRec) > 0) return;
    if (c.atual.pea - 8 < (c.livreDoMinimo ? 0 : 1)) { APP.toast('PEA insuficiente pro Domínio Simples (8).'); return; }
    if (c.atual.pe < 2) { APP.toast('PE insuficiente pro Domínio Simples (2).'); return; }
    APP.mexer(id, { 'd.dano.pea': c.pea - (c.atual.pea - 8), 'd.dano.pe': c.pe - (c.atual.pe - 2), 'd.combate.domSimples': true, 'd.combate.domSimplesRec': null });
    APP.efeito('gasto');
    APP.toast('Domínio Simples: −8 PEA, −2 PE. O acerto garantido de domínio não vale em você, e técnica amaldiçoada fica travada. Paga de novo a cada rodada, na sua vez.');
  };
  A.limax = function (x, y, el) {
    var id = APP.fichaDe(el), f = APP.ficha(id), cb = f.d.combate || {}, C = APP.estado.combate, ini = C && C.ordem && C.ordem.length ? String(C.ini || 'x') : '';
    /* livro: uma vez por combate */
    if (!cb.limax && ini && cb.limaxUsou === ini && !APP.gm) { APP.toast('A Liberação Máxima é uma vez por combate, e já foi usada.'); return; }
    if (cb.limax) { APP.set(id, 'combate.limax', false); APP.toast('Liberação Máxima desligada.'); return; }
    /* livro: ativar pede teste DT 15 (2d10 + Jujutsu). Não passou: não liga e a vez do combate continua valendo */
    var res = R.teste(APP.c(id).attr.jujutsu, n(cb.bonus) + R.penal(f.d, 'jujutsu')), ok = !res.falha && (res.critico || res.total >= 15);
    APP.rolagem(id, 'Liberação Máxima', { total: res.total, texto: 'Ativar (JUJ): ' + res.texto + ' contra DT 15. ' + (ok ? 'Ativou: a técnica gasta o dobro de PEA e PE e dobra tudo.' : 'Não ativou.'), critico: res.critico, falha: res.falha }, { acao: 'teste' });
    if (!ok) { APP.toast('Liberação Máxima: ' + res.total + ' contra DT 15, não ativou.'); return; }
    if (ini) APP.set(id, 'combate.limaxUsou', ini);
    APP.set(id, 'combate.limax', true);
  };
  A.teste = function (at, x, el) {
    var id = APP.fichaDe(el), c = APP.c(id), f = APP.ficha(id), nome = D.ATRIBUTOS.filter(function (a) { return a.id === at; })[0].nome;
    var al = APP.alvoDe && APP.alvoDe(id), bonus = n(f.d.combate && f.d.combate.bonus) + R.penal(f.d, at);
    if (al) APP.rolarTeste(id, 'Ataque com ' + nome, c.attr[at], bonus, APP.comAlvo(id, 'ataque'));
    else APP.rolarTeste(id, 'Teste de ' + nome, c.attr[at], bonus, { acao: 'teste' });
  };
  /* o que a técnica faz, pra mesa ver junto da rolagem (NPC não manda: o mestre guarda o segredo) */
  function efeitoTec(f, t) {
    if (f.tipo !== 'pj') return '';
    var s = String(t.texto || t.efeitos || '').replace(/\s+/g, ' ').trim();
    return s.length > 300 ? s.slice(0, 297) + '...' : s;
  }
  function opcoes(id, acao, o) { return APP.comAlvo ? APP.comAlvo(id, acao, o) : Object.assign(o, { acao: acao }); }
  /* Fortificar (e Imbuir, na arma amaldiçoada, quando não fortifica) pagam a cada golpe */
  function pagarFort(id, c, imb) {
    var q = c.fort + n(imb); if (!q) return true;
    return APP.status(id, 'pea', -q, true);
  }
  /* o golpe sem rolar: dado, nome, bônus do Flash Negro e texto (o ataque.js usa no ataque completo) */
  function golpePrep(id, qual, flash) {
    var f = APP.ficha(id), c = APP.c(id);
    /* Punho Divergente (Liberação 2): o soco fica só no Físico d4 e o PEA do Fortificar vira impacto na vez seguinte do alvo */
    var div = (!qual || qual === 'punho') && c.fort > 0 && c.lib >= 2 && !!(f.d.combate && f.d.combate.div);
    var expr = div ? c.soco : c.desarmado, nome = div ? 'Punho Divergente' : 'Soco', bonus = 0, it = null;
    if (qual && qual !== 'punho') {
      it = f.d.equip && f.d.equip[qual]; if (!it) return null;
      /* dano da arma com melhorias e bônus amaldiçoado; fortificar soma dado */
      expr = R.maisDados(R.armaDado(it), Math.floor(c.fort / 9)); nome = it.nome || 'Arma';
      /* arma branca soma o Físico de quem usa (livro); arma de tiro não */
      if (R.armaBranca(it)) bonus = c.attr.fisico;
    }
    /* acerto: melhoria, arma pesada sem Físico, arma amaldiçoada acima do grau, Forjador */
    var mn = R.manuseio(it, c, f.d), gr = R.armaGrau(it);
    /* Imbuir (arma amaldiçoada, sem Fortificar): +1 no acerto a cada 9 PEA, até 18 */
    var imb = gr && !c.fort ? Math.min(18, n(f.d.combate && f.d.combate.imbuir)) : 0;
    var extra = (div && !flash ? 'Punho Divergente: ' + c.fort + ' de impacto no começo da próxima vez do alvo (não dá pra evitar se o soco acertou ou se ele bloqueou). ' : c.fort ? 'Fortificado com ' + c.fort + ' PEA. ' : '') + (bonus ? 'Arma branca: + Físico ' + bonus + '. ' : '') +
      (gr ? (gr.dado ? 'Amaldiçoada ' + gr.nome + ': +' + gr.dado + '. ' : gr.nome + ' (fere maldição). ') : '') + (mn.txt ? 'Acerto: ' + mn.txt + '. ' : '') + (imb >= 9 ? 'Imbuída com ' + imb + ' PEA: +' + Math.floor(imb / 9) + ' no acerto. ' : '');
    var au = R.aura(f.d, c); if (au) extra += au.txt + ' ';
    /* Flash Negro: o dano é (3 × Liberação + PEA do fortificar) × 2, no lugar do dano do golpe */
    if (flash) { extra = 'Flash Negro (crítico fortificado): (3 × Liberação ' + c.lib + ' + ' + c.fort + ' PEA) × 2 = ' + c.flash + ', no lugar do dano do golpe. O alvo perde 5 PE e quem acertou recupera 5. ' + extra; expr = String(c.flash); }
    return { expr: expr, nome: (flash ? 'Flash Negro: ' : '') + nome, bonus: flash ? 0 : bonus, extra: extra.trim(), atk: mn.atk + Math.floor(imb / 9), imb: imb >= 9 ? imb : 0, fx: au ? au.fx : '', div: div && !flash ? c.fort : 0 };
  }
  APP.golpePrep = golpePrep;
  APP.divHtml = function (c, d) {
    if (c.lib < 2) return '';
    var on = !!(d.combate && d.combate.div);
    return '<label class="chk div"><input type="checkbox" data-k="combate.div" data-t="bool"' + (on ? ' checked' : '') + '> <span>Punho Divergente no soco' + (on && c.fort ? ': ' + c.soco + ' agora e ' + c.fort + ' na vez seguinte do alvo' : '') + '</span></label>';
  };
  APP.pagarFort = pagarFort;
  /* junto do Fortificar: a manobra do próximo golpe (as que a ficha cumpre) e o Imbuir, se tiver arma amaldiçoada */
  APP.golpeMaisHtml = function (c, d) {
    var cb = d.combate || {}, l = R.manobras(d, c, 'g'), b = '';
    if (l.length) {
      var M = R.MANOBRAS[cb.manobra];
      b += U.sel('Manobra no próximo golpe', 'combate.manobra', l.indexOf(cb.manobra) >= 0 ? cb.manobra : '', [['', 'Nenhuma']].concat(l.map(function (k) { return [k, R.MANOBRAS[k].nome + ' (' + R.MANOBRAS[k].pe + ' PE)']; }))) +
        (M && l.indexOf(cb.manobra) >= 0 ? '<p class="nota mini">' + M.txt.charAt(0).toUpperCase() + M.txt.slice(1) + '. Ação completa, sai uma vez.</p>' : '');
    }
    if (R.lista(d.equip).some(function (it) { return R.armaGrau(it); })) {
      var im = Math.min(18, n(cb.imbuir));
      b += '<label class="fort"><span>Imbuir <b>' + im + '</b> PEA · +' + Math.floor(im / 9) + ' no acerto da arma amaldiçoada' + (c.fort && im ? ' (não junta com o Fortificar)' : '') + '</span><input type="range" min="0" max="18" step="9" value="' + im + '" data-k="combate.imbuir" data-t="num" aria-label="PEA pra imbuir"></label>';
    }
    return b;
  };
  APP.efeitoTec = efeitoTec;
  /* golpe sem alvo: rola o acerto e o dano juntos. 20 natural com golpe fortificado vira Flash Negro; sem fortificar, dano dobrado */
  function golpe(id, qual) {
    var al = APP.alvoDe && APP.alvoDe(id);
    if (al && APP.atacar) { APP.atacar(id, al.id, { tipo: 'golpe', qual: qual }); return; }
    var f = APP.ficha(id), c = APP.c(id), lm = !!(f.d.combate && f.d.combate.limax), gp = golpePrep(id, qual, false);
    if (!gp) return;
    var at = (APP.estado.atkAttr || {})[id] || 'fisico', nomeAt = (D.ATRIBUTOS.filter(function (x) { return x.id === at; })[0] || {}).curto || at;
    var res = R.teste(c.attr[at], n(f.d.combate && f.d.combate.bonus) + R.penal(f.d, at) + n(gp.atk));
    var flash = res.critico && c.fort > 0;
    if (flash) gp = golpePrep(id, qual, true);
    if (!pagarFort(id, c, gp.imb)) return;
    var rd = R.rolar(gp.expr); if (!rd) return;
    var txt = rd.texto;
    if (gp.bonus) { rd.total += gp.bonus; txt = txt.replace(/ = -?\d+$/, '') + ' + ' + gp.bonus + ' = ' + rd.total; }
    if (lm && !flash) { rd.total *= 2; txt += ' × 2 = ' + rd.total; }
    else if (res.critico && !flash) { rd.total *= 2; txt += ' × 2 (crítico) = ' + rd.total; }
    res.texto = 'Acerto (' + nomeAt + '): ' + res.texto;
    APP.rolagem(id, gp.nome, res, { acao: 'teste', dano: Math.max(0, rd.total), danoTxt: txt, flash: flash, extra: gp.extra, de: null, fx: flash ? '' : gp.fx || 'impacto' });
    if (flash) APP.flashFeito(id);
  }
  A.golpe = function (qual, x, el) { golpe(APP.fichaDe(el), qual); };
  /* subiu de grau (o mestre subiu na Mesa): o que ganhou, o que liberou e o que falta distribuir */
  APP.subiuHtml = function (id) {
    var f = APP.ficha(id), s = f && f.d.subiu; if (!s || !APP.pode(f)) return '';
    var c = APP.c(id), d0 = JSON.parse(JSON.stringify(f.d)); d0.grau = n(s.de);
    var c0 = R.calc(d0), nv0 = n(c0.grau.nivel), nv = n(c.grau.nivel);
    var mais = [['PV', c.semPV ? 0 : c.pv - c0.pv], ['PEA', c.pea - c0.pea], ['PE', c.pe - c0.pe], ['PM', c.pm.total - c0.pm.total], ['PA', c.pa.total - c0.pa.total]]
      .filter(function (x) { return x[1]; }).map(function (x) { return '<b>' + (x[1] > 0 ? '+' : '') + x[1] + '</b> ' + x[0]; });
    var novo = [];
    if (nv0 < 4 && nv >= 4 && !c.esp.maldicao) novo.push('Especialização Técnica liberada (aba Maestria)');
    D.MAESTRIAS.forEach(function (m) { m.niveis.forEach(function (lv, i) { if (lv.grau && lv.grau > nv0 && lv.grau <= nv) novo.push(m.nome + ' ' + (i + 1) + ' liberado: ' + lv.t); }); });
    var pa = c.pa.total - c.pa.gasto, pm = c.pm.total - c.pm.gasto, falta = [];
    if (pa > 0) falta.push('<a class="bt mini" href="#/f/' + h(id) + '/ficha">Distribuir ' + pa + ' PA</a>');
    if (pm > 0) falta.push('<a class="bt mini" href="#/f/' + h(id) + '/maestria">Distribuir ' + pm + ' PM</a>');
    return U.cartao('昇', 'Subiu pra ' + h(c.grau.nome), '<p>' + (mais.length ? 'Ganhou ' + mais.join(' · ') + '.' : 'Nada muda na conta com esse grau.') + '</p>' +
      (novo.length ? '<ul class="subiu-n">' + novo.map(function (x) { return '<li>' + h(x) + '</li>'; }).join('') + '</ul>' : '') +
      (falta.length ? '<p class="nota">PV, PEA e PE já subiram. Falta escolher onde pôr os pontos:</p><div class="linha bts">' + falta.join('') + '</div>' : '<p class="nota">Tudo distribuído.</p>') +
      '<button class="bt fan mini" data-a="subiu-ok">Entendi</button>', 'subiu');
  };
  A['subiu-ok'] = function (x, y, el) { var id = APP.fichaDe(el); APP.mexer(id, { 'd.subiu': null }); };
  /* Flash Negro não é escolha: sai sozinho no 20 natural do golpe fortificado (livro, Fortificar) */
  /* no Agir com do mapa (aba Atacar): Energia Reversa no alvo (Liberação 5) e, com o Domínio Simples ligado, Saque Rápido e Lua Nebulosa */
  APP.maisAgir = function (fid, bt) {
    var f = APP.ficha(fid), c = APP.c(fid); if (!f || !c) return '';
    var J = c.attr.jujutsu, d = f.d, ds = d.combate && d.combate.domSimples, sq = R.saque(d, c), b = '';
    if (c.ear && (c.lib >= 5 || R.curandeiro(d) === '1d20')) b += bt('cura', 'bt rev', 'Curar com Energia Reversa <small>toque, 1d20+' + J + '</small>');
    if (c.ear && c.lib >= 5) b += bt('rev', 'bt rev', 'Energia positiva <small>2d10+' + J + ' · corpo a corpo · fere maldição</small>');
    if (ds && R.anti(d, 'saque')) b += bt('saque', 'bt dom', 'Saque Rápido <small>' + sq.m + ' m em volta · +3 PE</small>');
    if (ds && R.anti(d, 'lua')) b += bt('lua', 'bt dom', 'Lua Nebulosa <small>' + sq.m + ' m · arma +10 · +10 PEA</small>');
    return b ? '<div class="tp-lista">' + b + '</div>' : '';
  };
  APP.flashNota = function (c) {
    return '<p class="nota flash-n"><span class="k">黒閃</span> <b>Flash Negro</b>: sai sozinho quando o golpe fortificado (soco ou arma) tira crítico no acerto (10+10, 9+9 ou 8+8). ' +
      (c.fort ? 'Agora daria (3 × ' + c.lib + ' + ' + c.fort + ') × 2 = <b>' + c.flash + '</b>, no lugar do dano do golpe.' : 'Sem fortificar não tem Flash Negro.') + '</p>';
  };
  /* Flash Negro acertou: +5 PE pra quem acertou, 120% de potencial (o primeiro da cena) e +1 na Visualização da alma (o primeiro da vida) */
  APP.flashFeito = function (id) {
    var f = APP.ficha(id); if (!f) return;
    var d = f.d, o = {}, av = d.almaVis || {}, msg = ['+5 PE'];
    APP.status(id, 'pe', 5, false);
    if (!(d.combate && d.combate.potencial)) { o['d.combate.potencial'] = true; msg.push('120% de potencial (+1 em todos os atributos até o fim do combate)'); }
    if (!av.flash) {
      o['d.almaVis.flash'] = true;
      if (!av.reforcar) { o['d.almaVis.reforcar'] = true; msg.push('Visualização da alma 1'); }
      else if (!av.contorno) { o['d.almaVis.contorno'] = true; msg.push('Visualização da alma 2'); }
    }
    /* tira 1 turno de qualquer recarga (o shikigami destruído volta antes) */
    R.lista(d.shikigamis).forEach(function (sh) {
      if (!sh.destruido || !n(sh.recarga)) return;
      var q = 'd.shikigamis.' + sh.id + '.';
      if (n(sh.recarga) <= 1) { o[q + 'recarga'] = null; o[q + 'destruido'] = false; } else o[q + 'recarga'] = n(sh.recarga) - 1;
      msg.push((sh.nome || 'Shikigami') + ': recarga −1');
    });
    /* Tempo de Recarga das técnicas e golpes (Uso Limitado não conta) */
    Object.keys(d.recarga || {}).forEach(function (k) {
      var x = d.recarga[k]; if (!x || n(x.ate) >= 1e6 || !R.recargaFalta(x, (APP.estado.combate || {}).rodada)) return;
      o['d.recarga.' + k + '.ate'] = n(x.ate) - 1; msg.push('recarga −1');
    });
    if (n(d.combate && d.combate.domRec) > 0) { o['d.combate.domRec'] = n(d.combate.domRec) <= 1 ? null : n(d.combate.domRec) - 1; msg.push('domínio: recarga −1'); }
    if (n(d.combate && d.combate.domSimplesRec) > 0) o['d.combate.domSimplesRec'] = n(d.combate.domSimplesRec) <= 1 ? null : n(d.combate.domSimplesRec) - 1;
    APP.mexer(id, o);
    APP.toast('Flash Negro! ' + APP.nome(f, id) + ': ' + msg.join(' · ') + '. Tira 1 turno de qualquer recarga.');
  };
  /* golpe de Arte Marcial: com alvo, ataque completo (Físico contra a DT); sem alvo, só rola o dano */
  A.marcial = function (gid, x, el) {
    var id = APP.fichaDe(el), f = APP.ficha(id), gm = f && f.d.marcial && f.d.marcial[gid]; if (!gm) return;
    var al = APP.alvoDe && APP.alvoDe(id), mi = R.marcial(gm, f.d, APP.c(id).soco), ps = APP.marcialPrep ? APP.marcialPrep(id, gid) : '';
    if (ps === 'pronta' && !al && !mi.area) { APP.toast('Escolha o alvo (no mapa ou no cartão Alvo) pra soltar ' + (gm.nome || 'o golpe') + '.'); return; }
    if ((al || mi.area || ps === 'carregar' || ps === 'espera') && APP.atacar) { APP.atacar(id, al ? al.id : null, { tipo: 'marcial', id: gid }); return; }
    APP.rolarExpr(id, gm.nome || 'Golpe marcial', mi.dado, opcoes(id, 'dano', { extra: 'Arte Marcial (ação completa).', de: null }));
  };
  /* Energia Reversa (e a regeneração de Mestiço e Maldição). 20: 1d20+Jujutsu PV, custa o que curar (Curandeiro soma um dado de graça).
     6: 1d6+Jujutsu PE, custa o dobro. pea: PEA vira PV sem teste, até o limite. rec:CHAVE: tira a recarga da técnica (Jujutsu DT 18;
     falhou, Intelecto DT 19; falhou de novo, 12 turnos sem técnica e 18 sem domínio) */
  A.cura = function (tipo, x, el) {
    var id = APP.fichaDe(el), c = APP.c(id), f = APP.ficha(id); if (!f || !c) return;
    var d = f.d, o = {}, nm = APP.nome(f, id), min = c.livreDoMinimo ? 0 : 1, pv0 = n(d.dano && d.dano.pv);
    if (tipo === 'pea') {
      var lim = R.regenLimite(d, c); if (!lim) return;
      var q = Math.min(lim, c.pv - c.atual.pv, c.atual.pea - 1);
      if (c.atual.pv >= c.pv) { APP.toast(nm + ' já está com o PV cheio.'); return; }
      if (q <= 0) { APP.toast('Sem PEA pra regenerar' + (d.especie === 'maldicao' ? ' (PEA zerado mata a maldição).' : '.')); return; }
      o['d.dano.pea'] = c.pea - (c.atual.pea - q); o['d.dano.pv'] = pv0 - q;
      if (c.atual.pv + q > 0) o['d.cond.premorte'] = null;
      APP.mexer(id, o);
      return APP.rolagem(id, 'Regeneração', { total: q, texto: q + ' PEA viraram ' + q + ' PV, sem teste' + (lim < Infinity ? ' (até ' + lim + ' por vez)' : '') }, { fx: 'cura' });
    }
    if (!c.ear) return;
    if (String(tipo).indexOf('rec:') === 0) {
      var k = String(tipo).slice(4), rc = d.recarga && d.recarga[k], tn = k[0] === 't' ? ((d.tecnicas || {})[k.slice(1)] || {}).nome || 'a técnica' : 'o golpe';
      if (!rc) return;
      var t1 = R.teste(c.attr.jujutsu, R.penal(d, 'jujutsu')), ok1 = !t1.falha && (t1.critico || t1.total >= 18), t2 = null, ok2 = false;
      if (ok1) o['d.recarga.' + k] = null;
      else {
        t2 = R.teste(c.attr.intelecto, R.penal(d, 'intelecto')); ok2 = !t2.falha && (t2.critico || t2.total >= 19);
        if (!ok2) o['d.combate.revQueima'] = 18;
      }
      APP.mexer(id, o);
      var txt = 'Jujutsu ' + t1.texto + ' contra DT 18. ' + (ok1 ? 'Anulou a recarga de ' + tn + '.' : 'Falhou: Intelecto ' + t2.texto + ' contra DT 19. ' +
        (ok2 ? 'Resistiu, a recarga continua.' : 'Cérebro danificado: 12 turnos sem técnica e 18 sem expandir o domínio.'));
      APP.toast(nm + ': ' + txt);
      return APP.rolagem(id, 'Energia Reversa: recarga', { total: (t2 || t1).total, texto: txt, critico: (t2 || t1).critico, falha: (t2 || t1).falha }, { acao: 'teste' });
    }
    var pe = tipo === '6', r = R.rolar((pe ? '1d6+' : '1d20+') + c.attr.jujutsu), custo = pe ? r.total * 2 : r.total;
    var sobra = c.atual.pea - custo;
    if (sobra < min) { APP.toast('PEA insuficiente pra essa cura (' + custo + ').'); return; }
    var cu = !pe && R.curandeiro(d), bon = cu ? R.rolar(cu) : null, q2 = r.total + (bon ? bon.total : 0);
    o['d.dano.pea'] = c.pea - sobra;
    if (pe) o['d.dano.pe'] = Math.max(0, n(d.dano && d.dano.pe) - r.total);
    else { o['d.dano.pv'] = Math.max(0, pv0 - q2); if (c.atual.pv + q2 > 0) o['d.cond.premorte'] = null; }
    APP.mexer(id, o);
    APP.rolagem(id, pe ? 'Energia Reversa: PE' : 'Cura reversa', { total: q2, texto: r.texto + (bon ? ' + Curandeiro ' + bon.texto : '') + (pe ? ' PE' : ' PV') + ' · custou ' + custo + ' PEA' }, { fx: 'cura' });
  };
  /* Liberação 5 com Energia Reversa: curar o alvo pelo toque ou ferir com energia positiva (os dois passam pelo ataque) */
  A.rev = function (v, x, el) {
    var id = APP.fichaDe(el), al = APP.alvoDe && APP.alvoDe(id);
    if (!al) { APP.toast('Escolha o alvo (no mapa ou no cartão Alvo).'); return; }
    APP.atacar(id, al.id, { tipo: v === 'outro' ? 'cura' : 'rev' });
  };
  /* botões da Energia Reversa e da regeneração por espécie, no cartão Golpe */
  function revHtml(id, c, d) {
    var b = [], J = c.attr.jujutsu, cu = R.curandeiro(d), lim = R.regenLimite(d, c), tc = tg(id, { tipo: 'cura' });
    if (c.ear) {
      b.push('<button class="bt rev" data-a="cura" data-v="20">Cura reversa 1d20+' + J + (cu ? ' <small>+' + cu + ' de graça (Curandeiro)</small>' : '') + tc + '</button>');
      b.push('<button class="bt rev" data-a="cura" data-v="6">PE 1d6+' + J + ' <small>custa o dobro</small>' + tc + '</button>');
      if (c.lib >= 5 || cu === '1d20') b.push('<button class="bt rev" data-a="rev" data-v="outro">Curar o alvo <small>toque, 1d20+' + J + '</small>' + tc + '</button>');
      if (c.lib >= 5) b.push('<button class="bt rev" data-a="rev" data-v="atk">Energia positiva no alvo <small>2d10+' + J + ', custa o dano em PEA</small>' + tg(id, { tipo: 'rev' }) + '</button>');
    }
    if (lim) b.push('<button class="bt rev" data-a="cura" data-v="pea">Regenerar <small>PEA vira PV' + (lim < Infinity ? ', até ' + lim : '') + '</small>' + tc + '</button>');
    return b.length ? '<div class="linha bts">' + b.join('') + '</div>' : '';
  }
  /* técnica: confere PEA e PE, paga e devolve o objeto pro APP.mexer (ou o erro). */
  function pagar(c, tc, o) {
    var minimo = c.livreDoMinimo ? 0 : 1;
    if (c.atual.pea - tc.pea < minimo) return 'PEA insuficiente: precisa de ' + tc.pea + (minimo ? ' e sobrar 1' : '') + '.';
    if (c.atual.pe - tc.pe < 0) return 'PE insuficiente: precisa de ' + tc.pe + '.';
    var ape = c.atual.pe - tc.pe;
    o['d.dano.pea'] = c.pea - (c.atual.pea - tc.pea);
    o['d.dano.pe'] = c.pe - ape;
    if (ape === 0 && c.atual.pe > 0) o['d.cond.desmaiado'] = true;
    return '';
  }
  /* troca de PV por PEA: quanto PEA dá pra recuperar no máximo (sempre sobra 1 PV) */
  function trocaMax(t, c, tc) {
    var por = Math.max(1, n(t.trocaPV)), lim = n(t.trocaMax) > 0 ? n(t.trocaMax) : 999;
    var falta = c.pea - (c.atual.pea - tc.pea);
    return Math.max(0, Math.min(lim, falta, Math.floor((c.atual.pv - 1) / por)));
  }
  /* paga a técnica (PEA, PE e o PV que ela custa). Devolve {erro} ou {o, extra, pv} pro APP.mexer */
  function pagarTec(id, tid) {
    var f = APP.ficha(id), c = APP.c(id), t = f.d.tecnicas[tid], tc = c.tecnicas[tid], o = {};
    var erro = pagar(c, tc, o); if (erro) return { erro: erro };
    var extra = 'Gastou ' + tc.pea + ' PEA e ' + tc.pe + ' PE.', pv = t.pvCusto ? R.rolar(t.pvCusto) : null;
    if (pv && pv.total > 0) {
      var r = R.mudar(f.d, c, 'pv', -pv.total, false);
      o['d.dano.pv'] = r.dano;
      if (r.eventos.indexOf('premorte') >= 0) o['d.cond.premorte'] = true;
      extra += ' Perdeu ' + pv.total + ' PV' + (/d/.test(pv.expr) ? ' (' + pv.texto + ')' : '') + '.';
    }
    return { o: o, extra: extra, pv: pv };
  }
  APP.pagarTec = pagarTec;
  A.usar = function (v, x, el) {
    var pv0 = String(v).split(':'), tid = pv0[0], forma = pv0[1] || '';
    var id = APP.fichaDe(el), f = APP.ficha(id), c = APP.c(id), t = f.d.tecnicas[tid], tc = c.tecnicas[tid];
    if (!t) return;
    if (forma && !(t.formas && t.formas[forma])) forma = '';
    var tv = R.travas(f.d), info = R.tecAlvo(t, f.d, forma), s = { tipo: 'tec', id: tid, forma: forma };
    if (tv.tec) { APP.toast(APP.nome(f, id) + ' está ' + APP.nomeCond(tv.por.filter(function (k) { return k !== 'agarrado'; })[0] || tv.por[0]) + ': não pode usar técnica agora.'); return; }
    var bq = APP.domBloqueia && APP.domBloqueia(id);
    if (bq) { APP.toast('Dentro da Expansão de Domínio de ' + bq + ', só o dono usa técnica inata. Soco, arma e Físico ainda dá.'); return; }
    /* forma que carrega, Concentração ou Carregamento: carregar não precisa de alvo; soltar precisa (a de ataque) */
    var fx = APP.tecFormas ? APP.tecFormas(id, t, tid).filter(function (y) { return y.forma === forma; })[0] : null, soltando = false;
    if (fx && fx.carga && !info.ataque) {
      if (fx.carga === 'carregar') { APP.carregarTec(id, s); return; }
      if (fx.carga === 'espera') { APP.toast(fx.nome + ' ainda está em concentração: solta quando a vez passar.'); return; }
      soltando = true;
    } else if (fx && fx.carga) {
      var al0 = APP.alvoDe && APP.alvoDe(id);
      if (fx.carga !== 'pronta' || al0 || (info.area && info.centro === 'eu')) APP.atacar(id, fx.carga === 'pronta' && al0 ? al0.id : null, s);
      else APP.toast('Escolha o alvo (no mapa ou no cartão Alvo) pra soltar ' + fx.nome + '.');
      return;
    }
    var erro = soltando ? '' : pagar(c, tc, {});
    if (erro) { APP.toast(erro); return; }
    if (n(t.trocaPV) > 0 && !soltando) {
      var mx = trocaMax(t, c, tc);
      if (!mx) { APP.toast(c.atual.pv <= 1 ? 'Com 1 PV não dá pra trocar.' : 'O PEA já está cheio.'); return; }
      APP.abrir({ tipo: 'troca', id: id, t: tid, q: mx });
      return;
    }
    var al = APP.alvoDe && APP.alvoDe(id);
    if (APP.atacar && info.ataque && info.area && info.centro === 'eu') { APP.atacar(id, null, s); return; }
    if (al && APP.atacar && info.ataque) { APP.atacar(id, al.id, s); return; }
    var pg = soltando ? { o: {}, extra: 'Concentração solta (já paga).', pv: null } : pagarTec(id, tid), o = pg.o, extra = pg.extra, pv = pg.pv;
    if (soltando) o['d.carga.' + tid] = null;
    else if (info.imprecisao && APP.imprecisa) { APP.mexer(id, o); if (APP.imprecisa(id, t.nome || 'Técnica', info.imprecisao, t.fx)) return; o = {}; }
    var prot = info.uso === 'protege' && APP.protecaoLigar && APP.protecaoLigar(id, tid, o);
    APP.mexer(id, o);
    var lm = !!(f.d.combate && f.d.combate.limax), nome = t.nome || 'Técnica', ef = efeitoTec(f, t);
    if (prot) extra = (nome + ' ligada: anula ' + (prot.anula === 'tudo' ? 'qualquer golpe' : 'técnica de Jujutsu') + ' que acertar' + (prot.protUsos === 1 ? ' (uma vez)' : '') + (prot.protT ? ', ' + prot.protT + ' turnos' : ', até desligar') +
      (prot.contra ? ', e devolve em quem atacou' : '') + (prot.emSi ? '. Quem usa fica ' + APP.nomeCond(prot.emSi) + ' por ' + prot.emSiT + ' turno' + (prot.emSiT > 1 ? 's' : '') : '') + '. ' + extra).trim();
    if (t.dado && R.rolar(t.dado)) APP.rolarExpr(id, nome, t.dado, info.ataque ? opcoes(id, 'dano', { dobrar: lm, extra: extra, de: null, efeito: ef, fx: t.fx }) : { acao: 'uso', extra: extra, efeito: ef, fx: t.fx });
    else {
      APP.rolagem(id, nome, { total: 0, texto: extra }, opcoes(id, 'uso', { efeito: ef, quieto: true, fx: t.fx }));
      APP.toast(soltando ? nome + ': soltou a concentração.' : nome + ': -' + tc.pea + ' PEA, -' + tc.pe + ' PE' + (pv && pv.total > 0 ? ', -' + pv.total + ' PV' : '') + '.'); APP.efeito(pv && pv.total > 0 ? 'dano' : 'gasto');
    }
    avisoFim(o);
  };
  function avisoFim(o) {
    var m = o['d.cond.premorte'] ? 'PV zerado: Reflexão Pré-Morte, 3 turnos.' : o['d.cond.desmaiado'] ? 'PE zerado: desmaia por 2 rodadas.' : '';
    if (m) setTimeout(function () { APP.toast(m); }, 60);
  }
  APP.folhas.troca = function (F) {
    var f = APP.ficha(F.id), c = APP.c(F.id), t = f && f.d.tecnicas[F.t]; if (!t) return '';
    var tc = c.tecnicas[F.t], mx = trocaMax(t, c, tc), q = Math.max(0, Math.min(mx, n(F.q))), por = Math.max(1, n(t.trocaPV));
    var bt = function (d, r) { return '<button class="bt mini" data-a="troca-q" data-v="' + d + '">' + r + '</button>'; };
    return '<div class="sangra"><h3 class="folha-t">' + h(t.nome || 'Técnica') + ' <small>' + por + ' PV = 1 PEA</small></h3>' +
      '<p class="sangra-n" data-key="tq"><b>' + q + '</b> PEA</p>' +
      '<div class="rapidos">' + bt(-5, '−5') + bt(-1, '−1') + bt(1, '+1') + bt(5, '+5') + bt(999, 'Tudo') + '</div>' +
      '<p class="nota">Perde <b>' + (q * por) + ' PV</b> (fica com ' + (c.atual.pv - q * por) + ') e recupera ' + q + ' PEA' +
      (tc.pea || tc.pe ? '. Custo da técnica: ' + tc.pea + ' PEA e ' + tc.pe + ' PE' : '') + '. Máximo agora: ' + mx + '.</p>' +
      '<div class="linha"><button class="bt fan" data-a="fechar">Cancelar</button>' +
      '<button class="bt pri" data-a="troca-ok"' + (q ? '' : ' disabled') + '>Usar</button></div></div>';
  };
  A['troca-q'] = function (v) {
    var F = APP.estado.folha; if (!F || F.tipo !== 'troca') return;
    var f = APP.ficha(F.id), c = APP.c(F.id), t = f.d.tecnicas[F.t], mx = trocaMax(t, c, c.tecnicas[F.t]);
    F.q = Math.max(1, Math.min(mx, n(v) === 999 ? mx : n(F.q) + n(v))); APP.render();
  };
  A['troca-ok'] = function () {
    var F = APP.estado.folha; if (!F || F.tipo !== 'troca') return;
    var id = F.id, f = APP.ficha(id), c = APP.c(id), t = f.d.tecnicas[F.t], tc = c.tecnicas[F.t];
    var q = Math.min(trocaMax(t, c, tc), n(F.q)), por = Math.max(1, n(t.trocaPV)), o = {};
    if (q < 1) return;
    var erro = pagar(c, tc, o); if (erro) { APP.toast(erro); return; }
    o['d.dano.pea'] = Math.max(0, o['d.dano.pea'] - q);
    o['d.dano.pv'] = n(f.d.dano && f.d.dano.pv) + q * por;
    APP.mexer(id, o);
    APP.estado.folha = null;
    APP.rolagem(id, t.nome || 'Técnica', { total: 0, texto: 'Trocou ' + (q * por) + ' PV por ' + q + ' PEA' + (tc.pe ? ' e gastou ' + tc.pe + ' PE' : '') + '.' }, { acao: 'uso', efeito: efeitoTec(f, t), quieto: true, fx: t.fx });
    APP.toast((t.nome || 'Técnica') + ': -' + (q * por) + ' PV, +' + q + ' PEA' + (tc.pe ? ', -' + tc.pe + ' PE' : '') + '.');
    APP.efeito('dano');
    APP.render();
    avisoFim(o);
  };

  /* ---------- aba Ficha ---------- */
  APP.abas.ficha = function (id, f, c, d) {
    var esp = Object.keys(D.ESPECIES).map(function (k) { return [k, D.ESPECIES[k].nome]; });
    var pecs = Object.keys(D.PECULIARIDADES).map(function (k) { return [k, D.PECULIARIDADES[k].nome]; });
    var graus = c.graus.map(function (gr, i) { return [i, gr.nome]; });
    var ident = '<div class="foto-l">' + U.retrato(d, 'grande') +
      '<label class="bt fan arq">Trocar foto<input type="file" accept="image/*" data-arquivo="foto" hidden></label>' +
      (APP.img(d.foto) ? '<button class="bt fan" data-a="foto-tirar">Tirar</button>' : '') + '</div>' +
      '<div class="grade2">' + U.campo('Nome', 'nome', d.nome) + U.campo('Jogador', 'jogador', d.jogador) +
      U.sel('Espécie', 'especie', d.especie, esp) + U.sel('Grau', 'grau', c.gi, graus, true) +
      (c.esp.tipos ? U.sel('Classificação', 'malTipo', d.malTipo || '', [['', 'Escolher...']].concat(Object.keys(c.esp.tipos).map(function (k) { return [k, c.esp.tipos[k].nome]; }))) : '') +
      U.sel('Peculiaridade', 'pec', d.pec, pecs) + U.campo('Escola técnica', 'escola', d.escola, { ph: 'Tóquio, Kyoto, independente...' }) +
      U.campo('Clã', 'cla', d.cla) + '</div>';
    if (c.pec.gemeo) ident += '<div class="grade2">' + U.campo('PEA do gêmeo', 'gemeo.pea', n(d.gemeo && d.gemeo.pea), { num: true, min: 0 }) + (d.pec === 'gemeo' ? U.chk('O gêmeo morreu', 'gemeo.morto', d.gemeo && d.gemeo.morto) : '') + '</div>';
    if (c.esp.nucleos) ident += U.campo('Núcleos', 'nucleos', n(d.nucleos, 1), { num: true, min: 0 });
    ident += U.chk('Energia Amaldiçoada Reversa' + (c.earPermitida ? '' : ' (não disponível)'), 'ear', d.ear, !c.earPermitida && !d.ear);
    ident += '<div class="resumos">' + (c.esp.resumo ? '<p><b>' + h(c.esp.tipo ? c.esp.tipo.nome : c.esp.nome) + ':</b> ' + h(c.esp.resumo) + '</p>' : '') +
      (c.pec.resumo ? '<p><b>' + h(c.pec.nome) + ':</b> ' + h(c.pec.resumo) + '</p>' : '') + '</div>';
    var html = APP.subiuHtml(id) + U.cartao('名', 'Quem é', ident);

    var ats = D.ATRIBUTOS.map(function (at) {
      var bruto = n(d.attr[at.id], 1), ef = c.attr[at.id], lim = c.limites[at.id];
      var acima = lim && ef - (c.potencial && ef > 0 ? 1 : 0) > lim;
      return '<div class="at" data-key="at-' + at.id + '"><div class="at-n"><b>' + at.nome + '</b><small>' + at.bonus + ' por ponto · limite ' + (lim || 'livre') + '</small></div>' +
        (ef !== bruto ? '<span class="at-ef" title="valor usado nas contas">' + ef + '</span>' : '') +
        '<div class="' + (acima ? 'acima' : '') + '">' + U.passo('attr.' + at.id, bruto, 1, 20, at.nome) + '</div></div>';
    }).join('');
    html += U.cartao('体', 'Atributos', ats, '', U.conta('PA', c.pa.gasto, c.pa.total));

    var tot = '<div class="totais">' + (c.semPV ? '' : '<div class="tot pv"><small>PV</small><b>' + c.pv + '</b></div>') +
      '<div class="tot pea"><small>PEA</small><b>' + c.pea + '</b></div><div class="tot pe"><small>PE</small><b>' + c.pe + '</b></div>' +
      '<div class="tot"><small>VEL</small><b>' + c.vel + '</b></div><div class="tot"><small>Bagagem</small><b>' + c.carga + '/' + c.bagagem + '</b></div></div>';
    html += U.cartao('力', 'Totais', tot);

    var trocas = '<p class="nota">Cada troca custa 1 PM: +10 PV, +10 PEA ou +2 PE.</p><div class="trocas">' +
      ['pv', 'pea', 'pe'].map(function (r) { return '<div class="troca"><span>' + NOME_REC[r] + '</span>' + U.passo('trocas.' + r, n(d.trocas[r]), 0, 30, 'Trocas ' + NOME_REC[r]) + '</div>'; }).join('') + '</div>';
    html += U.cartao('換', 'Trocas', trocas, '', U.conta('PM', c.pm.gasto, c.pm.total));

    var aj = '<p class="nota">Pra bônus de item, voto, mestre ou regra que a ficha não conta.</p><div class="grade3">' +
      [['pv', 'PV'], ['pea', 'PEA'], ['pe', 'PE'], ['vel', 'Velocidade'], ['pa', 'PA'], ['pm', 'PM'], ['pt', 'PT']].map(function (x) { return U.campo(x[1], 'ajuste.' + x[0], n(d.ajuste[x[0]]), { num: true }); }).join('') +
      U.campo('Dano na alma', 'alma', n(d.alma), { num: true, min: 0 }) + '</div>';
    html += '<details class="cartao dobra"><summary class="tit"><span class="selo" aria-hidden="true">調</span><span class="tit-t">Ajustes</span></summary>' + aj + '</details>';

    if (APP.gm) {
      var gm = U.chk('Visível pros jogadores', 'visivel', f.visivel).replace('data-k="visivel"', 'data-raiz="visivel"');
      if (f.tipo === 'npc') gm += '<button class="bt fan" data-a="esconder-nome">' + (APP.mestre.nomes[id] ? 'Mostrar o nome real' : 'Esconder o nome (aparece "Desconhecido")') + '</button>';
      html += U.cartao('師', 'Mestre', gm);
    }
    html += '<div class="linha bts fim"><button class="bt fan" data-a="exportar">Baixar arquivo da ficha</button>' +
      '<label class="bt fan arq">Carregar arquivo nesta ficha<input type="file" accept=".json,application/json" data-arquivo="carregar" hidden></label>' +
      '<button class="bt perigo" data-a="apagar-ficha">Apagar ficha</button></div>';
    if (c.avisos.length) html += U.cartao('注', 'Conferir', U.avisos(c.avisos), 'aviso');
    return html;
  };
  A.foto = function (arq, x, el) {
    var id = APP.fichaDe(el);
    APP.reduzirFoto(arq).then(function (url) { APP.set(id, 'foto', url); }, function (e) { APP.toast(e.message); });
  };
  A['foto-tirar'] = function (x, y, el) { APP.set(APP.fichaDe(el), 'foto', ''); };
  A.exportar = function (x, y, el) {
    var id = APP.fichaDe(el), f = APP.ficha(id);
    var blob = new Blob([JSON.stringify(R.exportar(f.d, f.tipo), null, 1)], { type: 'application/json' });
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob);
    a.download = (f.d.nome || 'ficha').replace(/[^\wÀ-ú -]+/g, '').trim() + ' ficha.json';
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  };
  /* troca o que está na ficha pelo arquivo (ficha pronta), sem mudar dono, peça no mapa nem o combate de agora (PV perdido, condições) */
  var carregado = null;
  A.carregar = function (arq, x, el) {
    var id = APP.fichaDe(el); if (!arq || !id) return;
    var leitor = new FileReader();
    leitor.onload = function () {
      var r;
      try { r = R.importar(JSON.parse(leitor.result)); } catch (e) { APP.toast(e.message || 'Arquivo inválido.'); return; }
      carregado = { id: id, d: r.d, avisos: r.avisos };
      APP.abrir({ tipo: 'confirmar', titulo: 'Trocar esta ficha pelo arquivo?', texto: 'A ficha vira o que está no arquivo (' + (r.d.nome || 'sem nome') + '). Continuam: quem é o dono, a peça no mapa, PV e PEA gastos, condições e efeitos de agora.', acao: 'carregar-ok', v: id, botao: 'Trocar' });
    };
    leitor.readAsText(arq);
  };
  A['carregar-ok'] = function (id) {
    APP.estado.folha = null;
    var f = APP.ficha(id), c = carregado; carregado = null;
    if (!f || !c || c.id !== id || !APP.pode(f)) return;
    ['dano', 'cond', 'condT', 'efeitos', 'protecao'].forEach(function (k) { if (f.d[k] !== undefined) c.d[k] = f.d[k]; else delete c.d[k]; });
    APP.mexer(id, { d: c.d }); APP.enviar(id); if (APP.pecasJa) APP.pecasJa();
    if (c.avisos.length) APP.abrir({ tipo: 'avisos', titulo: 'Ficha trocada. Confira:', lista: c.avisos, ir: '#/f/' + id });
    else APP.toast('Ficha trocada pelo arquivo.');
  };
  A['apagar-ficha'] = function (x, y, el) {
    var id = APP.fichaDe(el), f = APP.ficha(id);
    APP.abrir({ tipo: 'confirmar', titulo: 'Apagar ' + (f.d.nome || 'esta ficha') + '?', texto: 'Não dá pra desfazer. Se quiser guardar, baixe o arquivo antes.', acao: 'apagar-ok', v: id, botao: 'Apagar' });
  };
  A['apagar-ok'] = function (id) {
    APP.estado.folha = null;
    APP.banco.apagar(id).then(function () { APP.toast('Ficha apagada.'); APP.ir('#/'); }, function (e) { APP.toast('Não apagou: ' + (e.code || e.message)); });
  };
  A['esconder-nome'] = function (x, y, el) {
    var id = APP.fichaDe(el), f = APP.ficha(id), real = APP.mestre.nomes[id];
    var o = {};
    if (real) { APP.set(id, 'nome', real); o['nomes.' + id] = null; }
    else { o['nomes.' + id] = f.d.nome || 'NPC'; APP.set(id, 'nome', 'Desconhecido'); }
    APP.mestre.nomes = Object.assign({}, APP.mestre.nomes);
    if (real) delete APP.mestre.nomes[id]; else APP.mestre.nomes[id] = o['nomes.' + id];
    APP.banco.mestre('notas', o);
    APP.render();
  };

  /* ---------- listas (técnicas, golpes, votos, repertório, equipamento) ---------- */
  var MODELOS = {
    tecnicas: function () { return { nome: 'Nova técnica', efeitos: '', nEfeitos: 2, alcance: 0, duracao: 0, melhorias: 0, lim: { custo: 0, exaustao: 0, drenagem: 0, recarga: 0, outras: 0 }, max: false, reversao: false, dado: '', texto: '' }; },
    marcial: function () { return { nome: 'Golpe marcial', melhorias: 0, dado: '', texto: '', ef: { dano: 1 } }; },
    votos: function () { return { t: '' }; },
    repertorio: function () { return { t: '', b: 0, attr: 'intelecto' }; },
    equip: function () { return { nome: '', q: 1, espaco: 1, dado: '', pesada: false, texto: '' }; }
  };
  APP.modelos = MODELOS;
  A['item-novo'] = function (lista, x, el) {
    var id = APP.fichaDe(el), novo = R.novoId(), m = (MODELOS[lista] || function () { return {}; })();
    m.o = Date.now();
    APP.set(id, lista + '.' + novo, m);
    APP.novoItem = novo;
  };
  A['item-apagar'] = function (caminho, nome, el) {
    APP.abrir({ tipo: 'confirmar', titulo: 'Apagar ' + (nome || 'este item') + '?', texto: 'Some da ficha.', acao: 'item-apagar-ok', v: APP.fichaDe(el) + '|' + caminho, botao: 'Apagar' });
  };
  A['item-apagar-ok'] = function (v) { var p = v.split('|'); APP.estado.folha = null; APP.set(p[0], p[1], null); };
  function abrirNovo(itId) { var x = APP.novoItem === itId; if (x) APP.novoItem = null; return x ? ' open' : ''; }
  U.abrirNovo = abrirNovo;

  /* o que a técnica faz em quem ela acerta. Campo vazio = o site lê da descrição (e mostra o que achou) */
  function noAlvo(t, d, p) {
    var det = R.detectar(t, d), info = R.tecAlvo(t, d), tc = R.tecnica(t);
    var conds = [['', 'Nenhuma']].concat(D.CONDICOES.filter(function (x) { return !x.auto; }).map(function (x) { return [x.id, x.nome]; }));
    var atrs = D.ATRIBUTOS.map(function (a) { return [a.id, a.nome]; });
    function val(k) { return t[k] !== undefined && t[k] !== null ? t[k] : (det[k] !== undefined ? det[k] : ''); }
    function achou(k) { return (t[k] === undefined || t[k] === null) && det[k] !== undefined; }
    var lido = ['cond', 'precisa', 'empurra', 'contDado', 'contAte', 'uso', 'vamp', 'area', 'anula', 'contra', 'emSi', 'carga'].filter(achou);
    var usos = [['', 'Automático'], ['ataque', 'Ataca o alvo'], ['protege', 'Protege quem usa'], ['nada', 'Só gasta e avisa']];
    var diz = info.uso === 'protege' ? 'esta técnica protege quem usou: fica ligada e anula técnica de Jujutsu que acertar ele' + (info.protUsos ? ' (' + (info.protUsos === 1 ? 'uma vez' : info.protUsos + ' vezes') + ')' : '') + (info.protT ? ', por ' + info.protT + ' turnos' : ', até desligar') + '.' :
      info.ataque ? 'com alvo escolhido, esta técnica vira ataque: rola o acerto e, se acertar, aplica isto sozinho na ficha dele.' : 'esta técnica só gasta e avisa a mesa.';
    var gasta = t.max ? 'Completa' : info.ataque ? 'Principal' : 'Complementar';
    var espera = info.conc ? ' Com Concentração ' + info.conc + ', paga e rola agora e só solta ' + (info.conc > 1 ? info.conc + ' vezes' : '1 vez') + ' depois (soltar é livre).' :
      info.carga && info.ataque && info.dado ? ' Com Carregamento ' + info.carga + ', paga agora e solta numa vez depois: cada rodada carregando sobe o dano uma categoria (' + info.dado + ' vira ' + R.subirDano(info.dado, 1) + ').' : '';
    return '<div class="no-alvo"><h4 class="sub">O que ela faz no combate</h4>' +
      '<p class="nota mini">Hoje ' + diz + (lido.length ? ' <b>Lido da descrição</b>: confira e mude se precisar.' : '') + '</p>' +
      '<p class="nota mini">Gasta a ação <b>' + gasta + '</b> da vez.' + espera + (info.recarga ? ' Depois de usar, fica ' + info.recarga + ' turnos em recarga.' : '') + (info.imprecisao ? ' Imprecisão: no 1d6, até ' + info.imprecisao + ' falha.' : '') + '</p>' +
      U.campo('Carregamento (turnos que pode carregar; 0 = não carrega)', p + 'carga', n(val('carga')), { num: true, min: 0, max: 5 }) +
      '<div class="grade2">' + U.campo('Crítico a partir de (2d10; 0 = só 20)', p + 'critMin', n(t.critMin), { num: true, min: 0, max: 20 }) +
      U.chk('No crítico dá Flash Negro', p + 'flash', !!t.flash) + '</div>' +
      '<p class="nota mini">Combinado com o mestre. Crítico 18: sai com 18, 19 ou 20 na soma dos dois dados, ou 8+8 (7%, contra 3% do normal). Com Flash Negro, o crítico troca o dano por (3 × Liberação + PEA gasto) × 2, e vale o resto do Flash Negro (+5 PE, 120%).</p>' +
      '<div class="grade2">' + U.sel('O que faz', p + 'uso', t.uso || (det.uso && (t.uso === undefined || t.uso === null) ? det.uso : ''), usos) +
      (info.uso === 'protege' ? U.campo('Anula quantos ataques', p + 'protUsos', n(val('protUsos')), { num: true, min: 0, max: 9 }) : U.sel('Acerto com', p + 'atk', t.atk || 'jujutsu', atrs)) + '</div>' +
      (info.uso === 'protege' ? '<div class="grade2">' + U.campo('Turnos ligada', p + 'protT', info.protT, { num: true, min: 0, max: 20 }) +
        U.sel('Anula', p + 'anula', info.anula, [['tec', 'Só técnica de Jujutsu'], ['tudo', 'Qualquer golpe']]) + '</div>' +
        '<div class="grade2">' + U.sel('Devolve em quem atacou', p + 'contra', info.contra, [['', 'Não'], ['dano', 'Só o dado de dano']].concat(conds.slice(1).map(function (x) { return [x[0], 'Dano e ' + x[1]]; }))) + '</div>' +
        '<p class="nota mini">Anula quantos: 0 = sem limite. Turnos ligada: 0 = até desligar na ficha. Devolve: quando anula, quem atacou leva o dado desta técnica (e a condição) acertando sozinho.</p>' : '') +
      '<h4 class="sub">No alvo, quando acerta</h4>' +
      '<div class="grade2">' +
      U.sel('Condição que aplica', p + 'cond', val('cond'), conds) + '</div>' +
      '<div class="grade2">' + U.campo('Turnos da condição', p + 'condT', n(t.condT), { num: true, min: 0, max: 20 }) +
      U.sel('Só funciona em alvo', p + 'precisa', val('precisa'), [['', 'Qualquer um']].concat(conds.slice(1))) + '</div>' +
      '<p class="nota mini">Turnos em 0 = a duração da técnica (' + tc.duracao + ').</p>' +
      '<div class="grade3">' + U.campo('Dano por turno', p + 'contDado', val('contDado'), { ph: 'ex.: 2d10' }) +
      U.campo('Por quantos turnos', p + 'contT', val('contT') === '' ? 0 : n(val('contT')), { num: true, min: 0, max: 20 }) +
      U.campo('Nome', p + 'contNome', val('contNome'), { ph: 'ex.: Veneno' }) + '</div>' +
      '<div class="grade2">' + U.sel('Dano por turno dura', p + 'contAte', val('contAte'), [['', 'Os turnos acima']].concat(conds.slice(1).map(function (x) { return [x[0], 'Enquanto ' + x[1]]; }))) + '</div>' +
      '<div class="grade2">' + U.campo('Empurra (quadrados)', p + 'empurra', n(val('empurra')), { num: true, min: 0, max: 10 }) +
      U.campo('Rouba vida (%)', p + 'vamp', n(val('vamp')), { num: true, min: 0, max: 100 }) + '</div>' +
      '<div class="grade2">' + U.campo('Área (raio em m)', p + 'area', n(val('area')), { num: true, min: 0, max: 60 }) +
      U.sel('Centro da área', p + 'centro', info.centro || val('centro') || 'alvo', [['alvo', 'No alvo'], ['eu', 'Em volta de quem usa']]) + '</div>' +
      '<div class="linha bts"><button class="bt mini" data-a="tec-area" data-v="' + h(t.id) + '">Área de Efeito do livro: todos até ' + tc.alcance + ' m em volta</button></div>' +
      '<div class="grade2">' + U.sel('Soma o dano do golpe', p + 'comGolpe', t.comGolpe || '', [['', 'Não'], ['punho', 'Soco'], ['arma', 'Arma em mãos']].concat(R.lista(d.equip).filter(function (it) { return it.dado; }).map(function (it) { return [it.id, it.nome || 'Arma']; }))) +
      U.chk('Uma ordem pega todos que você prendeu', p + 'presos', info.presos) + '</div>' +
      '<div class="grade2">' + U.sel('Em quem usa, ao usar', p + 'emSi', val('emSi'), [['', 'Nada']].concat(conds.slice(1))) +
      U.campo('Turnos', p + 'emSiT', n(val('emSiT')), { num: true, min: 0, max: 20 }) + '</div>' +
      '<p class="nota mini">Área 0 = um alvo só. Com área, pega todo mundo dentro (cada um contra a própria DT) e, se o texto fala em borda, joga cada um até a borda. No livro, a Área de Efeito pega todos dentro do alcance da técnica, menos quem usa.</p>' +
      '<p class="nota mini">Soma o dano do golpe: a técnica sai junto com o soco ou a arma (dado da técnica + dano do golpe). Pega todos que você prendeu: uma ordem só, sem alcance, em todo mundo preso por você (ex.: todas as correntes esmagam juntas).</p>' +
      '<p class="nota mini">Rouba vida: quem usou recupera essa parte de todo PV que o alvo perder (50 = metade). Com condição, vale enquanto ela durar, de qualquer dano.</p></div>';
  }

  /* formas de usar a mesma técnica (ex.: só empurrar, ou carregar uma rodada e prender). Cada forma troca o que acontece no alvo */
  function formasHtml(t, p) {
    var conds = [['', 'Nenhuma']].concat(D.CONDICOES.filter(function (x) { return !x.auto; }).map(function (x) { return [x.id, x.nome]; }));
    var l = R.lista(t.formas).map(function (fm) {
      var q = p + 'formas.' + fm.id + '.';
      return '<div class="item forma" data-key="fm' + h(fm.id) + '">' + U.campo('Nome da forma', q + 'nome', fm.nome || '', { ph: 'ex.: Carregada' }) +
        '<div class="linha">' + U.chk('Carrega 1 rodada antes de soltar', q + 'carrega', !!fm.carrega) + U.chk('Sem dano', q + 'semDano', !!fm.semDano) + '</div>' +
        '<div class="grade2">' + U.sel('Condição', q + 'cond', fm.cond || '', conds) + U.campo('Turnos', q + 'condT', n(fm.condT), { num: true, min: 0, max: 20 }) + '</div>' +
        '<div class="grade3">' + U.campo('Dano por turno', q + 'contDado', fm.contDado || '', { ph: 'ex.: 2d6' }) + U.campo('Turnos', q + 'contT', n(fm.contT), { num: true, min: 0, max: 20 }) +
        U.campo('Nome', q + 'contNome', fm.contNome || '', { ph: 'ex.: Sangramento' }) + '</div>' +
        '<div class="grade2">' + U.campo('Empurra (quadrados)', q + 'empurra', n(fm.empurra), { num: true, min: 0, max: 10 }) +
        U.campo('Crítico a partir de (0 = o da técnica)', q + 'critMin', n(fm.critMin), { num: true, min: 0, max: 20 }) + '</div>' +
        '<div class="linha">' + U.chk('No crítico dá Flash Negro', q + 'flash', fm.flash === undefined ? !!t.flash : !!fm.flash) + '</div>' +
        '<button class="bt perigo mini" data-a="item-apagar" data-v="' + h(p + 'formas.' + fm.id) + '" data-n="' + h(fm.nome || 'esta forma') + '">Apagar forma</button></div>';
    }).join('');
    return '<div class="no-alvo"><h4 class="sub">Formas de usar</h4>' +
      '<p class="nota mini">Pra técnica que tem mais de um jeito de usar. Cada forma vira um botão no combate e troca o que acontece no alvo (o resto, como dado, alcance e custo, é o da técnica). ' +
      'Com "Carrega", o primeiro toque gasta e carrega; o botão vira Soltar na rodada seguinte, sem gastar de novo. Sem forma nenhuma, vale o bloco de cima.</p>' + l +
      '<button class="bt fan mini" data-a="item-novo" data-v="' + h(p + 'formas') + '">+ Forma de usar</button></div>';
  }

  /* Área de Efeito do livro: raio = alcance da técnica, em volta de quem usa */
  A['tec-area'] = function (tid, x, el) {
    var id = APP.fichaDe(el), f = APP.ficha(id), t = f && f.d.tecnicas && f.d.tecnicas[tid]; if (!t) return;
    var o = {}; o['d.tecnicas.' + tid + '.area'] = R.tecnica(t).alcance; o['d.tecnicas.' + tid + '.centro'] = 'eu';
    APP.mexer(id, o); APP.render();
  };

  /* ---------- aba Técnicas ---------- */
  APP.abas.tecnicas = function (id, f, c, d) {
    var html = U.cartao('生', 'Técnica inata', U.campo('Nome', 'inata.nome', d.inata.nome, { ph: 'nome da técnica' }) + U.area('Como funciona', 'inata.texto', d.inata.texto));
    var tecs = R.lista(d.tecnicas);
    var lista = tecs.map(function (t) {
      var tc = c.tecnicas[t.id], p = 'tecnicas.' + t.id + '.', L = t.lim || {};
      var lims = D.LIMITACOES.map(function (l) {
        return '<div class="lim"><span>' + l.nome + '<small>' + l.efeito + '</small></span>' + U.passo(p + 'lim.' + l.id, n(L[l.id]), 0, 12, l.nome) + '</div>';
      }).join('');
      return '<details class="tec' + (tc.usados > tc.efeitos ? ' estourou' : '') + '" data-key="t' + h(t.id) + '"' + abrirNovo(t.id) + '>' +
        '<summary><b>' + h(t.nome || 'Técnica') + (t.max ? ' <i class="tag max">máxima</i>' : '') + '</b>' +
        '<span class="tec-c">' + tc.pea + ' PEA · ' + tc.pe + ' PE · ' + tc.alcance + ' m · ' + tc.duracao + ' t' + (tc.recarga ? ' · recarga ' + tc.recarga : '') + (tc.drenagem ? ' · ' + tc.drenagem + ' PEA/turno' : '') + '</span>' +
        '<span class="tec-e">efeitos ' + tc.usados + '/' + tc.efeitos + ' · ' + tc.pt + ' PT</span></summary>' +
        '<div class="tec-corpo">' + U.campo('Nome', p + 'nome', t.nome) + U.area('Efeitos', p + 'efeitos', t.efeitos, 'ex.: Aplicar Condição x2, Vampirismo') +
        '<div class="grade2 passos">' +
        '<div class="lim"><span>Outros efeitos<small>sem contar alcance e duração</small></span>' + U.passo(p + 'nEfeitos', n(t.nEfeitos), 0, 30) + '</div>' +
        '<div class="lim"><span>Alcance<small>+2 m cada</small></span>' + U.passo(p + 'alcance', n(t.alcance), 0, 20) + '</div>' +
        '<div class="lim"><span>Duração<small>+2 turnos cada</small></span>' + U.passo(p + 'duracao', n(t.duracao), 0, 20) + '</div>' +
        '<div class="lim"><span>Melhorias<small>1 PT e +1 efeito cada</small></span>' + U.passo(p + 'melhorias', n(t.melhorias), 0, 20) + '</div></div>' +
        '<h4 class="sub">Limitações <small>' + tc.limitacoes + '</small>' + U.q('g:lim', 'cada limitação') + '</h4><div class="grade2 passos">' + lims + '</div>' +
        '<div class="linha">' + U.chk('Técnica Máxima', p + 'max', t.max) + U.chk('Reversão', p + 'reversao', t.reversao) + '</div>' +
        U.campo('Dado de dano', p + 'dado', t.dado, { ph: 'ex.: 2d10' }) +
        U.campo('PEA combinado com o mestre', p + 'peaFixo', t.peaFixo === undefined || t.peaFixo === null ? '' : t.peaFixo, { ph: 'vazio = conta da regra' }).replace('type="text"', 'type="text" inputmode="numeric"') +
        U.campo('PV que perde ao usar', p + 'pvCusto', t.pvCusto || '', { ph: 'ex.: 1d6 ou 3 (vazio = nada)' }) +
        '<div class="grade2">' + U.campo('Troca: PV por 1 PEA', p + 'trocaPV', n(t.trocaPV), { num: true, min: 0, max: 20 }) +
        U.campo('Máx. de PEA por uso', p + 'trocaMax', n(t.trocaMax), { num: true, min: 0, max: 999 }) + '</div>' +
        '<p class="nota mini">Troca em 0 = não troca. Com troca, o botão Usar pergunta quanto PEA recuperar e tira o PV sozinho, sempre deixando 1 PV.</p>' +
        U.area('Descrição', p + 'texto', t.texto) +
        noAlvo(t, d, p) + formasHtml(t, p) +
        U.sel('Efeito no mapa', p + 'fx', t.fx || '', FX_OPS) +
        '<p class="nota mini">No automático o site escolhe pelo nome e pela descrição da técnica.</p>' +
        '<button class="bt perigo mini" data-a="item-apagar" data-v="tecnicas.' + h(t.id) + '" data-n="' + h(t.nome) + '">Apagar técnica</button></div></details>';
    }).join('');
    html += U.cartao('術', 'Técnicas', '<p class="nota">Base: 10 PEA, 1 PE, 2 m, 2 turnos e 2 efeitos. Cada limitação libera +1 efeito. ' + U.q('g:tec', 'as regras de técnica') + '</p>' +
      '<div class="tecs">' + lista + '</div><button class="bt pri" data-a="item-novo" data-v="tecnicas">+ Nova técnica</button>', '', U.conta('PT', c.pt.gasto, c.pt.total));
    var av = c.avisos.filter(function (a) { return /técnica|Técnica|PT|efeitos|reversão/.test(a); });
    if (av.length) html += U.cartao('注', 'Conferir', U.avisos(av), 'aviso');
    if (APP.dominioCard) html += APP.dominioCard(id, f, c, d);
    return html;
  };

  /* ---------- aba Maestria ---------- */
  APP.abas.maestria = function (id, f, c, d) {
    var pm = '<ul class="pm-l">' + (c.pm.itens.length ? c.pm.itens.map(function (i) { return '<li><span>' + h(i.nome) + '</span><b>' + i.v + '</b></li>'; }).join('') : '<li><span>Nada gasto ainda</span></li>') + '</ul>';
    var html = U.cartao('極', 'Pontos de maestria', pm, '', U.conta('PM', c.pm.gasto, c.pm.total));
    D.MAESTRIAS.forEach(function (tr) {
      var nv = tr.id === 'liberacao' ? c.lib : n(d.maestria[tr.id]);
      var min = tr.id === 'liberacao' ? c.libIni : 0;
      var nivs = '<ol class="niveis">' + tr.niveis.map(function (lv, i) {
        var req = lv.grau ? D.GRAUS[lv.grau].nome : '';
        if (lv.jujutsu) req += (req ? ', ' : '') + 'Jujutsu ' + lv.jujutsu;
        return '<li class="' + (i < nv ? 'on' : '') + '" data-a="ajuda" data-v="m-' + tr.id + '-' + (i + 1) + '" role="button" tabindex="0"><span>' + h(lv.t) + '</span>' + (req ? '<small>' + h(req) + '</small>' : '') + '<i class="q-i" aria-hidden="true">?</i></li>';
      }).join('') + '</ol>';
      if (tr.id === 'antidominio' && nv >= 3) {
        var esc = [['', 'Escolher']].concat(['amplif', 'cesta', 'petala'].map(function (k) { return [k, R.ANTI[k].nome]; }));
        nivs += '<div class="grade2">' + U.sel('Escolhida no nível 3', 'antidom.a3', (d.antidom || {}).a3 || '', esc) + (nv >= 6 ? U.sel('Escolhida no nível 6', 'antidom.a6', (d.antidom || {}).a6 || '', esc) : '') + '</div>' +
          '<p class="nota mini">O botão de ligar aparece no Status. A Pétala Decadente é só de Zenin, Gojo ou Kamo (campo Clã).</p>';
      }
      html += U.cartao(tr.kanji, tr.nome, nivs, 'arvore', U.passo('maestria.' + tr.id, nv, min, tr.niveis.length, tr.nome));
    });
    /* Propriedade de Aura (Liberação 3, 1 PM): característica da energia que vale nos golpes */
    var au = d.aura || {};
    html += U.cartao('気', 'Propriedade de Aura', c.lib < 3 ? '<p class="nota">Abre com Liberação 3 (custa 1 PM): a energia ganha uma característica própria, como elétrica ou explosiva, que vale nos golpes.</p>' :
      '<p class="nota mini">Custa 1 PM. Vale no soco, na arma e no golpe marcial (aparece na rolagem e no mapa), e reforço simples não segura. O que ela faz, você combina com o mestre. O livro ainda deixa gastar +1 PT numa técnica simples ligada a ela (crie na aba Técnicas).</p>' +
      '<div class="grade2">' + U.sel('Característica', 'aura.tipo', au.tipo || '', [['', 'Nenhuma']].concat(D.AURAS.map(function (x) { return [x.id, x.nome]; }))) +
      U.campo('Nome', 'aura.nome', au.nome || '', { ph: 'ex.: Aura elétrica' }) + '</div>' +
      U.campo('O que faz (combinado com o mestre)', 'aura.efeito', au.efeito || '', { ph: 'ex.: o golpe dá um choque leve' }) +
      U.campo('Rouba vida no golpe fortificado (% do dano)', 'aura.vamp', n(au.vamp), { num: true, min: 0, max: 100 }) +
      '<p class="nota mini">0 = não rouba. Com 50, o soco ou a arma branca (corrente e chicote inclusos) fortificados devolvem metade do dano em PV, até o PV total. No alvo preso por uma técnica que já rouba vida, vale o maior dos dois, sem somar. Em maldição e Corpo Amaldiçoado não drena sozinho: o mestre decide.</p>', 'aura');
    html += U.cartao('専', 'Especialização', U.campo('Especialização técnica', 'espec', d.espec) + U.chk('Especialização avançada (2 PM, a partir do Semi-Grau 1)', 'especAv', d.especAv));
    var gm = R.lista(d.marcial).map(function (gl) {
      var p = 'marcial.' + gl.id + '.', mi = R.marcial(gl, d, c.soco), ef = gl.ef || {}, lm = gl.lim || {};
      var passos = function (lista, q, v) {
        return '<div class="grade2 passos mc-ef">' + lista.map(function (e) {
          return '<div class="lim"><span>' + h(e.nome) + '<small>' + h(e.txt) + '</small></span>' + U.passo(p + q + '.' + e.id, n(v[e.id]), 0, e.max, e.nome) + '</div>';
        }).join('') + '</div>';
      };
      var conta = 'efeitos ' + mi.efeitos + ' · ' + mi.livres + ' de graça · limitações ' + mi.lims;
      var faz = '<p class="mc-faz"><b>No ataque:</b> ' + h(R.marcialTxt(mi).join(' · ')) + '.</p>' +
        (mi.livro && mi.falta ? '<p class="aviso-erro">Faltam ' + mi.falta + ' limitação' + (mi.falta > 1 ? 'ões' : '') + ': cada efeito além dos de graça pede uma (ou +1 PM de melhoria).</p>' : '') +
        (!mi.livro ? '<p class="nota mini">Golpe sem efeitos marcados: vale o Dado escrito e o que o texto disser. Marque os efeitos abaixo pra seguir o livro.</p>' : '');
      var armas = [['', 'Desarmado (Físico d4)']].concat(R.lista(d.equip).filter(function (it) { return it.dado; }).map(function (it) { return [it.id, it.nome || 'Arma']; }));
      return '<details class="tec mc" data-key="m' + h(gl.id) + '"' + abrirNovo(gl.id) + '><summary><b>' + h(gl.nome || 'Golpe marcial') + '</b><span class="tec-c">' + h(R.marcialTxt(mi).slice(0, 3).join(' · ')) + '</span>' +
        '<span class="tec-e">' + (2 + n(gl.melhorias)) + ' PM · ' + conta + '</span></summary><div class="tec-corpo">' +
        '<div class="grade2">' + U.campo('Golpe', p + 'nome', gl.nome, { ph: 'ex.: Gancho' }) + U.sel('Com', p + 'arma', gl.arma || '', armas) + '</div>' + faz +
        '<h4 class="sub">Efeitos <small>' + conta + '</small></h4>' + passos(D.MARCIAL_EF, 'ef', ef) +
        '<h4 class="sub">Limitações</h4>' + passos(D.MARCIAL_LIM, 'lim', lm) +
        '<div class="linha"><span class="nota">Melhorias (custa ' + (2 + n(gl.melhorias)) + ' PM)</span>' + U.passo(p + 'melhorias', n(gl.melhorias), 0, 10) + '</div>' +
        (!mi.livro ? U.campo('Dado (golpe sem efeitos marcados)', p + 'dado', gl.dado, { ph: 'ex.: 2d6' }) : '') +
        U.area('Como funciona', p + 'texto', gl.texto) +
        '<div class="linha"><button class="bt perigo mini" data-a="item-apagar" data-v="marcial.' + h(gl.id) + '" data-n="' + h(gl.nome) + '">Apagar</button></div></div></details>';
    }).join('');
    html += U.cartao('武', 'Arte marcial', '<p class="nota">A Arte Marcial é o estilo (Boxe, Capoeira); cada golpe dela fica aqui. Golpe custa 2 PM e vem com 2 efeitos de graça; efeito a mais pede uma limitação, e +1 PM tira uma limitação ou dá mais um efeito. No combate ele aparece junto do Soco: acerta com Físico contra a DT, sem PEA, ação completa, efeito de 1 turno. Sem Dano Direto não tira PV.</p>' +
      '<p class="nota mini"><a href="#/livro/marcial">Regras e exemplos dos golpes marciais</a></p>' + gm + '<button class="bt fan" data-a="item-novo" data-v="marcial">+ Golpe marcial</button>');
    var alma = U.chk('Reforçar a própria alma', 'almaVis.reforcar', d.almaVis.reforcar) + U.chk('Ver o contorno da alma', 'almaVis.contorno', d.almaVis.contorno) +
      U.chk('Voto: Encarnação (4 PA em Intelecto, não ser Maldição)', 'encarnacao', d.encarnacao, c.esp.maldicao);
    html += U.cartao('魂', 'Alma', alma);
    var votos = R.lista(d.votos).map(function (v) {
      return '<div class="item curto" data-key="v' + h(v.id) + '">' + U.area('Voto', 'votos.' + v.id + '.t', v.t, 'o que promete e o que ganha') +
        '<button class="bt perigo mini" data-a="item-apagar" data-v="votos.' + h(v.id) + '" data-n="o voto">Apagar</button></div>';
    }).join('');
    html += U.cartao('誓', 'Votos vinculativos', votos + '<button class="bt fan" data-a="item-novo" data-v="votos">+ Voto</button>');
    var av = c.avisos.filter(function (a) { return /PM|maestria|Especialização|pede/.test(a); });
    if (av.length) html += U.cartao('注', 'Conferir', U.avisos(av), 'aviso');
    return html;
  };
  A['rolar-item'] = function (caminho, x, el) {
    var id = APP.fichaDe(el), f = APP.ficha(id), it = APP.pegar(f.d, caminho);
    if (it && it.dado) APP.rolarExpr(id, it.nome || 'Rolagem', caminho.indexOf('equip.') === 0 ? R.armaDado(it) : it.dado);
  };

  /* ---------- aba Bolsa ---------- */
  var GRAUS_ARMA = [['', 'Não']].concat(D.AMALD.map(function (x) { return [x.id, x.nome]; }));
  APP.abas.bolsa = function (id, f, c, d) {
    var eq = R.lista(d.equip).map(function (it) {
      var p = 'equip.' + it.id + '.', arma = it.dado && R.rolar(it.dado), tot = arma ? R.armaDado(it) : '', gr = R.armaGrau(it);
      var al = typeof it.alcance === 'number' ? it.alcance : R.alcanceArma(it);
      var mel = R.lista(it.melh).map(function (m) {
        return '<li data-key="em' + h(m.id) + '"><b>' + h(m.nome || 'Melhoria') + '</b> ' + h(m.efeito || '') +
          ' <button class="bt link mini" data-a="item-apagar" data-v="' + h(p + 'melh.' + m.id) + '" data-n="a melhoria ' + h(m.nome || '') + '" aria-label="Tirar melhoria">×</button></li>';
      }).join('');
      var tags = [gr ? (gr.id === 'semi' ? 'Semi-amaldiçoada' : 'Amaldiçoada ' + gr.nome) : '', it.feito ? 'Feita por quem joga' : '', it.loja ? 'Da loja' : '', n(it.bagagem) > 0 ? '+' + n(it.bagagem) + ' espaços na bagagem' : '']
        .filter(Boolean).map(function (t) { return '<span class="tag">' + h(t) + '</span>'; }).join('');
      return '<div class="item" data-key="e' + h(it.id) + '">' + (tags ? '<div class="chips">' + tags + '</div>' : '') +
        '<div class="grade2">' + U.campo('Item', p + 'nome', it.nome) + U.campo('Dano', p + 'dado', it.dado, { ph: 'ex.: 1d8+2' }) + '</div>' +
        (tot && tot !== String(it.dado).replace(/\s+/g, '') ? '<p class="nota mini">Dano com tudo: <b>' + h(tot) + '</b>' + (it.mais ? ' (Forjador: +' + n(it.mais) + ' dado)' : '') + '</p>' : '') +
        '<div class="linha"><span class="par"><span class="nota">Quantidade</span>' + U.passo(p + 'q', n(it.q, 1), 0, 99) + '</span><span class="par"><span class="nota">Espaço</span>' + U.passo(p + 'espaco', R.espacoDe(it), 0, 20) + '</span></div>' +
        '<div class="grade2">' + U.campo('Alcance (m, 0 = corpo a corpo)', p + 'alcance', al, { num: true, min: 0, max: 200 }) + U.sel('Amaldiçoada', p + 'grau', it.grau || '', GRAUS_ARMA) + '</div>' +
        '<div class="linha">' + U.chk('Pesada', p + 'pesada', it.pesada) + (arma ? U.chk('Arma branca (soma Físico)', p + 'branca', R.armaBranca(it)) : '') + '</div>' +
        (mel ? '<ul class="mel-l">' + mel + '</ul>' : '') +
        U.area('Detalhes', p + 'texto', it.texto) +
        '<div class="linha">' + (arma ? '<button class="bt" data-a="rolar-item" data-v="equip.' + h(it.id) + '">Rolar ' + h(tot) + '</button>' : '') +
        '<button class="bt perigo mini" data-a="item-apagar" data-v="equip.' + h(it.id) + '" data-n="' + h(it.nome) + '">Apagar</button></div></div>';
    }).join('');
    var din = '<div class="din"><b class="din-v">' + h(R.iene(d.dinheiro)) + '</b>' + U.campo('Quanto tem (¥)', 'dinheiro', n(d.dinheiro), { num: true, min: 0, cls: 'din-in' }) + '</div>' +
      '<a class="bt pri" href="#/loja" data-a="loja-com" data-v="' + h(id) + '">Abrir a loja com ' + h(APP.nome(f, id)) + '</a>';
    var html = U.cartao('円', 'Dinheiro', din, 'din-c');
    html += U.cartao('具', 'Equipamento', (c.lento ? '<p class="aviso-erro">Arma pesada com Físico menor que 5: acerto -3 (DT +3) e velocidade -2.</p>' : '') +
      (c.carga > c.bagagem ? '<p class="aviso-erro">Passou da bagagem: ' + c.carga + ' de ' + c.bagagem + ' espaços (3 + Físico' + (c.bagagem > 3 + c.attr.fisico ? ' + mochila' : '') + ').</p>' : '') + eq +
      '<button class="bt fan" data-a="item-novo" data-v="equip">+ Item</button> <a class="bt fan" href="#/loja/criar" data-a="loja-com" data-v="' + h(id) + '">Criar ou amaldiçoar item</a>', '', U.conta('Bagagem', c.carga, c.bagagem));
    var ats = D.ATRIBUTOS.map(function (a) { return [a.id, a.nome]; });
    var rep = R.lista(d.repertorio).map(function (r) {
      var p = 'repertorio.' + r.id + '.';
      return '<div class="item rep" data-key="r' + h(r.id) + '">' + U.campo('Repertório', p + 't', r.t, { ph: 'ex.: conhece laboratórios' }) +
        '<div class="linha">' + U.campo('Bônus', p + 'b', n(r.b), { num: true, cls: 'curto' }) + U.sel('Atributo', p + 'attr', r.attr || 'intelecto', ats) +
        '<button class="bt" data-a="rolar-rep" data-v="' + h(r.id) + '">Rolar</button>' +
        '<button class="bt perigo mini" data-a="item-apagar" data-v="repertorio.' + h(r.id) + '" data-n="o repertório">×</button></div></div>';
    }).join('');
    html += U.cartao('歴', 'Repertório', rep + '<button class="bt fan" data-a="item-novo" data-v="repertorio">+ Repertório</button>');
    html += U.cartao('記', 'Anotações', U.area('Notas', 'notas', d.notas, 'o que quiser lembrar'));
    return html;
  };
  A['rolar-rep'] = function (rid, x, el) {
    var id = APP.fichaDe(el), f = APP.ficha(id), c = APP.c(id), r = f.d.repertorio[rid]; if (!r) return;
    APP.rolarTeste(id, (r.t || 'Repertório').slice(0, 60), c.attr[r.attr || 'intelecto'], n(r.b) + R.penal(f.d, r.attr || 'intelecto'));
  };
})(window);
