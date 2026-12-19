/* Aba Extras: shikigamis e mechas. As contas ficam em REGRAS.shikigami e REGRAS.mecha. */
(function (g) {
  'use strict';
  var APP = g.APP, R = g.REGRAS, D = g.DADOS, A = APP.acoes, U = APP.ui, h = APP.h, n = R.n;

  APP.modelos.shikigamis = function () { return { nome: 'Shikigami', estagio: 0, attr: { jujutsu: 1, fisico: 1, agilidade: 1 }, dano: { pv: 0, pe: 0 }, invocado: false, destruido: false, texto: '' }; };
  APP.modelos.mechas = function () { return { nome: 'Mecha', nivel: 1, pot: 1, mob: 1, torso: 0, membros: 0, modulos: {}, armas: {}, texto: '' }; };

  function shBarras(s, sc) {
    return ['pv', 'pe'].map(function (r) {
      return '<div class="st st-' + r + ' compacto"><div class="st-cab"><span class="st-nome">' + r.toUpperCase() + '</span><b>' + sc.atual[r] + '<small>/' + sc[r] + '</small></b></div>' +
        U.barra(r, sc.atual[r], sc[r]) +
        '<div class="st-bts">' + [-5, -1, 1, 5].map(function (x) {
          return '<button class="bt mini' + (x < 0 ? ' menos' : '') + '" data-a="sh-st" data-v="' + h(s.id) + ':' + r + '" data-n="' + x + '">' + (x > 0 ? '+' : '−') + Math.abs(x) + '</button>';
        }).join('') + '</div></div>';
    }).join('');
  }
  function shInvocar(s, sc) {
    if (s.destruido) return '<p class="aviso-erro">Destruído: recarga de 6 turnos' + (n(s.recarga) ? ' (faltam ' + n(s.recarga) + ')' : '') + '. Conta sozinha na vez do dono.</p>';
    return '<div class="linha bts">' +
      '<button class="bt pri" data-a="invocar" data-v="' + h(s.id) + '">Invocar <small>' + sc.invocar.pea + ' PEA · ' + sc.invocar.pe + ' PE</small><i class="ac-t ac-c">Complementar</i></button>' +
      '<button class="bt" data-a="invocar" data-v="' + h(s.id) + '" data-n="parcial">Parcial <small>' + sc.invocar.parcialPEA + ' PEA · ' + sc.invocar.parcialPE + ' PE por rodada</small><i class="ac-t ac-c">Complementar</i></button></div>';
  }

  /* foto do shikigami (160 px, quadrada): vai pra peça dele no mapa */
  function shFoto(s) {
    var ft = APP.img(s.foto);
    return '<div class="linha sh-foto">' + (ft ? '<img class="sh-f" src="' + ft + '" alt="">' : '<span class="sh-f vazio" aria-hidden="true">式</span>') +
      '<label class="bt mini arq">' + (ft ? 'Trocar foto' : 'Pôr foto') + '<input type="file" accept="image/*" data-arquivo="sh-foto" data-sh="' + h(s.id) + '" hidden></label>' +
      (ft ? '<button class="bt mini perigo" data-a="sh-foto-x" data-v="' + h(s.id) + '">Tirar foto</button>' : '<span class="nota mini">A foto aparece na peça dele no mapa.</span>') + '</div>';
  }
  A['sh-foto'] = function (arq, x, el) {
    var id = APP.fichaDe(el), sid = el.getAttribute('data-sh'); if (!arq || !sid) return;
    APP.reduzirImg(arq, 160, true, .8).then(function (r) {
      APP.set(id, 'shikigamis.' + sid + '.foto', r.url);
      var tk = APP.shPeca && APP.shPeca(id, sid); if (tk) APP.banco.token(tk, { foto: r.url }).catch(function () { });
      APP.toast('Foto do shikigami salva. Ela aparece na peça dele no mapa.');
    }, function (e) { APP.toast(e.message || 'Não consegui usar essa foto.'); });
  };
  A['sh-foto-x'] = function (sid, x, el) {
    var id = APP.fichaDe(el); APP.set(id, 'shikigamis.' + sid + '.foto', null);
    var tk = APP.shPeca && APP.shPeca(id, sid); if (tk) APP.banco.token(tk, { foto: '' }).catch(function () { });
  };
  /* resumo de uma ação: custo, acerto, dano, alcance e o que põe no alvo */
  function preResumo(a) {
    var o = [a.custo + ' PE', a.encantada ? 'Jujutsu' : 'Físico'];
    if (a.dado) o.push(a.dado);
    o.push(a.alcance ? a.alcance + ' m' : 'corpo a corpo');
    if (a.cond) o.push(APP.nomeCond ? APP.nomeCond(a.cond) : a.cond);
    if (a.cont) o.push(a.cont.nome + ' ' + a.cont.dado);
    if (a.empurra) o.push('joga ' + a.empurra);
    if (!a.ataque) o.push('só avisa');
    return o.join(' · ');
  }
  APP.shPreResumo = preResumo;
  function preHtml(s, sc, p) {
    return sc.pre.map(function (a) {
      var q = p + 'pre.' + a.id + '.', x = (s.pre || {})[a.id] || {};
      return '<div class="item sh-pre" data-key="sp' + h(a.id) + '"><div class="grade2">' + U.campo('Ação', q + 'nome', x.nome, { ph: 'Ex.: Mordida' }) +
        U.sel('Tipo', q + 'tipo', x.tipo || 'fisica', [['fisica', 'Física (Físico)'], ['encantada', 'Encantada (Jujutsu)']]) + '</div>' +
        '<div class="grade2">' + U.campo('Dano', q + 'dado', x.dado, { ph: '2d6, ou vazio' }) + U.campo('Alcance (m)', q + 'alcance', x.alcance || '', { num: true, min: 0, max: 60, ph: 'vazio = do lado' }) + '</div>' +
        '<div class="lim"><span>Efeitos<small>custa 1 PE cada</small></span>' + U.passo(q + 'efeitos', a.custo, 1, 9, 'Efeitos') + '</div>' +
        U.area('O que faz', q + 'texto', x.texto, 'Ex.: morde e deixa Envenenado; empurra 2 quadrados') +
        '<p class="nota mini">' + h(preResumo(a)) + '</p>' +
        '<button class="bt perigo mini" data-a="item-apagar" data-v="' + h(p + 'pre.' + a.id) + '" data-n="a ação">Apagar ação</button></div>';
    }).join('');
  }

  APP.abas.extras = function (id, f, c, d) {
    var shs = R.lista(d.shikigamis).map(function (s) {
      var sc = c.shikigamis[s.id], p = 'shikigamis.' + s.id + '.', at = s.attr || {};
      var ats = ['jujutsu', 'fisico', 'agilidade'].map(function (k) {
        var nome = { jujutsu: 'Jujutsu', fisico: 'Físico', agilidade: 'Agilidade' }[k];
        return '<div class="lim"><span>' + nome + '</span>' + U.passo(p + 'attr.' + k, n(at[k], 1), 0, 5, nome) + '</div>';
      }).join('');
      return '<details class="tec" data-key="s' + h(s.id) + '"' + U.abrirNovo(s.id) + '>' +
        '<summary><b>' + h(s.nome || 'Shikigami') + (s.invocado ? ' <i class="tag on">em campo</i>' : '') + '</b>' +
        '<span class="tec-c">' + D.SHIKIGAMI.estagios[sc.estagio] + ' · PV ' + sc.atual.pv + '/' + sc.pv + ' · PE ' + sc.atual.pe + '/' + sc.pe + ' · VEL ' + sc.vel + '</span>' +
        '<span class="tec-e">' + sc.acoes + (sc.acoes > 1 ? ' ações pré-definidas' : ' ação pré-definida') + '</span></summary>' +
        '<div class="tec-corpo">' + shFoto(s) +
        '<div class="grade2">' + U.campo('Nome', p + 'nome', s.nome) + U.sel('Estágio', p + 'estagio', sc.estagio, D.SHIKIGAMI.estagios.map(function (e, i) { return [i, e]; }), true) + '</div>' +
        '<h4 class="sub">Atributos ' + U.conta('PA', sc.pa.gasto, sc.pa.total) + '</h4><div class="grade2 passos">' + ats + '</div>' +
        '<div class="sts">' + shBarras(s, sc) + '</div>' +
        shInvocar(s, sc) +
        '<h4 class="sub">Ações pré-definidas <small>' + sc.pre.length + '/' + sc.acoes + '</small></h4>' + preHtml(s, sc, p) +
        '<button class="bt fan mini" data-a="sh-pre-novo" data-v="' + h(s.id) + '">+ Ação pré-definida</button>' +
        '<div class="linha">' + U.chk('Em campo', p + 'invocado', s.invocado) + U.chk('Destruído', p + 'destruido', s.destruido) + '</div>' +
        U.area('Habilidades e ações', p + 'texto', s.texto, 'cada ação custa em PE o número de efeitos') +
        U.avisos(sc.avisos) +
        '<button class="bt perigo mini" data-a="item-apagar" data-v="shikigamis.' + h(s.id) + '" data-n="' + h(s.nome) + '">Apagar shikigami</button></div></details>';
    }).join('');
    var html = U.cartao('式', 'Shikigamis', '<p class="nota">3 PA (complexo +1), limite 3, dá pra zerar um atributo por +1 PA. Pede maestria de Shikigamis.</p>' +
      '<div class="tecs">' + shs + '</div><button class="bt pri" data-a="item-novo" data-v="shikigamis">+ Shikigami</button>' +
      '<p class="nota mini">Invocado, ele aparece no mapa do lado de quem invocou. Toque nele lá pra agir: golpe (Físico, dano Físico d4) ou uma ação pré-definida. Divide a vez com quem invocou: um movimento e uma ação principal.</p>');

    var mcs = R.lista(d.mechas).map(function (m) {
      var mc = R.mecha(m), p = 'mechas.' + m.id + '.';
      var mods = R.lista(m.modulos).map(function (md) {
        return '<div class="linha item curto" data-key="md' + h(md.id) + '">' + U.campo('Módulo', p + 'modulos.' + md.id + '.nome', md.nome) +
          '<button class="bt" data-a="modulo" data-v="' + h(m.id) + '">Ativar <small>15 PEA</small></button>' +
          '<button class="bt perigo mini" data-a="item-apagar" data-v="' + p + 'modulos.' + h(md.id) + '" data-n="o módulo">×</button></div>';
      }).join('');
      var armas = R.lista(m.armas).map(function (a) {
        var ac = mc.armas.filter(function (x) { return x.id === a.id; })[0];
        return '<div class="item" data-key="ma' + h(a.id) + '"><div class="grade2">' + U.campo('Arma', p + 'armas.' + a.id + '.nome', a.nome) +
          U.sel('Tipo', p + 'armas.' + a.id + '.tipo', a.tipo || 'repulsora', D.MECHA.armas.map(function (t) { return [t.id, t.nome]; })) + '</div>' +
          '<div class="linha"><span class="nota">Potência dela</span>' + U.passo(p + 'armas.' + a.id + '.pot', n(a.pot, 1), 0, 10) +
          '<button class="bt" data-a="mecha-arma" data-v="' + h(m.id) + ':' + h(a.id) + '">Rolar ' + h(ac.dado) + '</button>' +
          '<button class="bt perigo mini" data-a="item-apagar" data-v="' + p + 'armas.' + h(a.id) + '" data-n="a arma">×</button></div></div>';
      }).join('');
      return '<details class="tec" data-key="m' + h(m.id) + '"' + U.abrirNovo(m.id) + '>' +
        '<summary><b>' + h(m.nome || 'Mecha') + '</b><span class="tec-c">Nível ' + mc.nivel + ' · Potência ' + mc.pot + ' · Mobilidade ' + mc.mob + '</span>' +
        '<span class="tec-e">' + mc.altura + ' m · resistência ' + mc.resistencia + ' · ' + mc.pm + ' PM</span></summary>' +
        '<div class="tec-corpo">' + U.campo('Nome', p + 'nome', m.nome) +
        '<div class="grade2 passos">' +
        '<div class="lim"><span>Nível<small>limite ' + mc.limite + '</small></span>' + U.passo(p + 'nivel', mc.nivel, 1, 3) + '</div>' +
        '<div class="lim"><span>Potência</span>' + U.passo(p + 'pot', mc.pot, 1, mc.limite) + '</div>' +
        '<div class="lim"><span>Mobilidade</span>' + U.passo(p + 'mob', mc.mob, 1, mc.limite) + '</div>' +
        '<div class="lim"><span>Membros<small>+1 arma cada</small></span>' + U.passo(p + 'membros', n(m.membros), 0, 8) + '</div>' +
        '<div class="lim"><span>Torso<small>muda os módulos</small></span>' + U.passo(p + 'torso', n(m.torso), -2, 6) + '</div></div>' +
        '<p class="nota">' + U.conta('Pontos', mc.gasto, mc.pontos) + ' Só toma dano com crítico ou ataque acima de ' + mc.resistencia + ', tirado do PEA do piloto.</p>' +
        '<h4 class="sub">Módulos <small>' + R.lista(m.modulos).length + '/' + mc.modulos + '</small></h4>' + mods +
        '<button class="bt fan mini" data-a="mecha-novo" data-v="' + p + 'modulos">+ Módulo</button>' +
        '<h4 class="sub">Armas <small>' + mc.armas.length + '/' + mc.maxArmas + '</small></h4>' + armas +
        '<button class="bt fan mini" data-a="mecha-novo" data-v="' + p + 'armas">+ Arma</button>' +
        U.area('Detalhes', p + 'texto', m.texto) + U.avisos(mc.avisos) +
        '<button class="bt perigo mini" data-a="item-apagar" data-v="mechas.' + h(m.id) + '" data-n="' + h(m.nome) + '">Apagar mecha</button></div></details>';
    }).join('');
    html += U.cartao('機', 'Mechas', '<p class="nota">Custa 3 PM, +1 por nível. Potência e Mobilidade começam em 1, +4 pontos por nível.</p>' +
      '<div class="tecs">' + mcs + '</div><button class="bt pri" data-a="item-novo" data-v="mechas">+ Mecha</button>');
    var av = c.avisos.filter(function (a) { return /Shikigami|shikigami/.test(a); });
    if (av.length) html += U.cartao('注', 'Conferir', U.avisos(av), 'aviso');
    return html;
  };

  /* na aba Combate: shikigamis em campo e armas de mecha, pra usar a um toque */
  APP.abas.combateExtras = function (id, f, c, d) {
    var shs = R.lista(d.shikigamis), mcs = R.lista(d.mechas);
    if (!shs.length && !mcs.length) return '';
    var corpo = shs.map(function (s) {
      var sc = c.shikigamis[s.id];
      if (!s.invocado) return '<div class="item" data-key="cs' + h(s.id) + '"><b>' + h(s.nome || 'Shikigami') + '</b> <small class="nota">' + D.SHIKIGAMI.estagios[sc.estagio] + '</small>' + shInvocar(s, sc) + '</div>';
      var noMapa = APP.shPeca && APP.shPeca(id, s.id), bt = function (v, cls, corpo) { return '<button class="bt ' + cls + '" data-a="sh-agir" data-v="' + h(s.id) + ':' + h(v) + '">' + corpo + '</button>'; };
      return '<div class="item sh-campo" data-key="cs' + h(s.id) + '">' + (APP.img(s.foto) ? '<img class="sh-f mini" src="' + APP.img(s.foto) + '" alt="">' : '') + '<b>' + h(s.nome || 'Shikigami') + '</b> <small class="nota">' + D.SHIKIGAMI.estagios[sc.estagio] + ' · em campo' + (s.parcial ? ' (parcial: qualquer golpe destrói)' : '') + '</small>' +
        '<div class="sts">' + shBarras(s, sc) + '</div>' +
        '<div class="linha bts">' + bt('golpe', 'fan', 'Golpe <small>' + sc.golpe + '</small>') +
        sc.pre.map(function (a) { return bt(a.id, '', h(a.nome) + ' <small>' + h(preResumo(a)) + '</small>'); }).join('') + '</div>' +
        '<p class="nota mini">' + (noMapa ? 'No mapa: toque nele lá pra agir num alvo. Aqui rola sem alvo.' : 'Fora do mapa. ' + (APP.pecaDe && APP.pecaDe(id) ? '' : 'Ponha ' + h(APP.nome(f, id)) + ' no mapa antes, ou ') + 'toque em Pôr no mapa.') + '</p>' +
        '<div class="linha bts">' + (noMapa ? '' : '<button class="bt mini" data-a="sh-mapa" data-v="' + h(s.id) + '">Pôr no mapa</button>') +
        '<button class="bt fan mini" data-a="sh-recolher" data-v="' + h(s.id) + '">Recolher</button></div></div>';
    }).join('');
    corpo += mcs.map(function (m) {
      var mc = R.mecha(m);
      return '<div class="item" data-key="cm' + h(m.id) + '"><b>' + h(m.nome || 'Mecha') + '</b> <small class="nota">resistência ' + mc.resistencia + '</small><div class="linha bts">' +
        mc.armas.map(function (a) { return '<button class="bt" data-a="mecha-arma" data-v="' + h(m.id) + ':' + h(a.id) + '">' + h(a.nome || 'Arma') + ' <small>' + h(a.dado) + '</small></button>'; }).join('') +
        (R.lista(m.modulos).length ? '<button class="bt fan" data-a="modulo" data-v="' + h(m.id) + '">Ativar módulo <small>15 PEA</small></button>' : '') + '</div></div>';
    }).join('');
    return U.cartao('式', 'Invocações', corpo);
  };

  A['sh-st'] = function (v, delta, el) {
    var p = v.split(':'), id = APP.fichaDe(el), f = APP.ficha(id), s = f.d.shikigamis[p[0]]; if (!s) return;
    var sc = R.shikigami(s), rec = p[1], total = sc[rec];
    var atual = R.clamp(sc.atual[rec] + Number(delta), 0, total);
    var o = {}; o['d.shikigamis.' + p[0] + '.dano.' + rec] = total - atual;
    if (rec === 'pv' && atual === 0 && sc.atual.pv > 0) {
      APP.shDestruido(id, p[0], o);
      APP.toast((s.nome || 'Shikigami') + ' destruído: recarga de 6 turnos.');
    }
    APP.mexer(id, o);
  };
  /* destruído: sai do mapa e conta 6 turnos de recarga (na vez do dono) */
  APP.shDestruido = function (id, sid, o) {
    var b = 'd.shikigamis.' + sid + '.';
    o[b + 'destruido'] = true; o[b + 'invocado'] = false; o[b + 'parcial'] = null; o[b + 'recarga'] = 6;
    if (APP.shTirar) APP.shTirar(id, sid);
  };
  A.invocar = function (sid, parcial, el) {
    var id = APP.fichaDe(el), f = APP.ficha(id), c = APP.c(id), s = f.d.shikigamis[sid]; if (!s) return;
    var sc = R.shikigami(s);
    var pea = parcial ? sc.invocar.parcialPEA : sc.invocar.pea, pe = parcial ? sc.invocar.parcialPE : sc.invocar.pe;
    if (c.atual.pea - pea < (c.livreDoMinimo ? 0 : 1)) { APP.toast('PEA insuficiente pra invocar (' + pea + ').'); return; }
    if (c.atual.pe - pe < 0) { APP.toast('PE insuficiente pra invocar (' + pe + ').'); return; }
    var o = {};
    o['d.dano.pea'] = c.pea - (c.atual.pea - pea);
    o['d.dano.pe'] = c.pe - (c.atual.pe - pe);
    o['d.shikigamis.' + sid + '.invocado'] = true;
    o['d.shikigamis.' + sid + '.parcial'] = parcial ? true : null;
    /* invocado de novo, volta inteiro */
    o['d.shikigamis.' + sid + '.dano'] = { pv: 0, pe: 0 };
    APP.mexer(id, o); APP.enviar(id);
    APP.efeito('gasto');
    /* aparece no mapa do lado de quem invocou (se quem invocou está no mapa) */
    var vai = APP.shNoMapa && APP.pecaDe && APP.pecaDe(id);
    if (vai) APP.shNoMapa(id, sid, true);
    APP.toast((s.nome || 'Shikigami') + (parcial ? ' (parcial)' : '') + ': -' + pea + ' PEA, -' + pe + ' PE.' + (vai ? ' Já está no mapa.' : ''));
  };
  A['sh-recolher'] = function (sid, x, el) {
    var id = APP.fichaDe(el), o = {};
    o['d.shikigamis.' + sid + '.invocado'] = false; o['d.shikigamis.' + sid + '.parcial'] = null;
    APP.mexer(id, o); APP.enviar(id);
    if (APP.shTirar) APP.shTirar(id, sid);
  };
  A['sh-mapa'] = function (sid, x, el) { if (APP.shNoMapa) APP.shNoMapa(APP.fichaDe(el), sid); };
  A['sh-pre-novo'] = function (sid, x, el) {
    var id = APP.fichaDe(el), novo = R.novoId();
    APP.set(id, 'shikigamis.' + sid + '.pre.' + novo, { nome: '', tipo: 'fisica', efeitos: 1, dado: '', alcance: 0, texto: '', o: Date.now() });
  };
  /* da ficha: rola sem alvo (com alvo, pelo mapa) */
  A['sh-agir'] = function (v, x, el) {
    var p = v.split(':'), id = APP.fichaDe(el), tk = APP.shPeca && APP.shPeca(id, p[0]);
    APP.atacar(tk ? 'tk:' + tk : id, null, { tipo: 'sh', fid: id, sid: p[0], acao: p[1] });
  };
  A['mecha-novo'] = function (caminho, x, el) {
    var id = APP.fichaDe(el), novo = R.novoId();
    APP.set(id, caminho + '.' + novo, /armas$/.test(caminho) ? { nome: '', tipo: 'repulsora', pot: 1, o: Date.now() } : { nome: '', o: Date.now() });
  };
  A['mecha-arma'] = function (v, x, el) {
    var p = v.split(':'), id = APP.fichaDe(el), f = APP.ficha(id), m = f.d.mechas[p[0]]; if (!m) return;
    var a = R.mecha(m).armas.filter(function (x) { return x.id === p[1]; })[0]; if (!a) return;
    APP.rolarExpr(id, (m.nome || 'Mecha') + ': ' + (a.nome || 'arma'), a.dado);
  };
  A.modulo = function (mid, x, el) { APP.status(APP.fichaDe(el), 'pea', -15, true) && APP.toast('Módulo ativado: -15 PEA.'); };
})(window);
