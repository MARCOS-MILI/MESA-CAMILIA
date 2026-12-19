/* Celular dos personagens: grupo da mesa e conversa direta, por texto ou áudio.
   O mestre controla a linha (mesa/celular): corta o sinal de todos ou de um jogador, liga a interferência
   (o texto chega embaralhado e o áudio chiando) e decide se pode mandar áudio. O mestre fala como contatos NPC
   e ouve as conversas dos outros (grampo). A mensagem é embaralhada antes de sair: o banco só guarda o que chegou. */
(function (g) {
  'use strict';
  var APP = g.APP, A = APP.acoes, h = APP.h;
  var CEL = APP.cel = { ids: null, grav: null, tocando: null, audios: {} };
  var NIVEIS = ['Limpa', 'Fraca', 'Forte', 'Caos'];
  var LIXO = '#%*~/|░▒▓';

  function uid() { return APP.estado.user ? APP.estado.user.uid : ''; }
  function conf() {
    var c = APP.estado.cel || {};
    return { desligado: !!c.desligado, ruido: Math.max(0, Math.min(3, Math.round(Number(c.ruido) || 0))), audio: c.audio !== false, cortados: c.cortados || {} };
  }
  function linhas() { return APP.estado.linhas || {}; }
  function nomeLinha(id) {
    if (id === 'todos') return 'Grupo da mesa';
    var l = linhas()[id];
    return l && l.nome ? l.nome : 'Número desconhecido';
  }
  /* linhas que eu controlo: o jogador só a dele (id = uid); o mestre, os contatos que criou */
  function minhas() {
    var L = linhas(), u = uid();
    if (!(APP.gm || APP.visaoJog)) return [u];
    return Object.keys(L).filter(function (id) { return L[id].dono === u; }).sort(function (a, b) { return String(L[a].nome).localeCompare(String(L[b].nome)); });
  }
  function eu() {
    if (!(APP.gm || APP.visaoJog)) return uid();
    var ms = minhas(), c = localStorage.getItem('cam:cel-como') || '';
    return ms.indexOf(c) >= 0 ? c : (ms[0] || '');
  }
  function semSinal() { var c = conf(); return !(APP.gm || APP.visaoJog) && (c.desligado || !!c.cortados[uid()]); }
  function cor(id) { var s = 0; id = String(id || ''); for (var i = 0; i < id.length; i++) s = (s * 31 + id.charCodeAt(i)) % 360; return s; }
  function dois(n) { return ('0' + n).slice(-2); }
  function hora(em) { var d = new Date(em); return dois(d.getHours()) + ':' + dois(d.getMinutes()); }

  /* ---------- interferência ---------- */
  CEL.embaralhar = function (s, nv, rnd) {
    s = String(s || ''); nv = Math.max(0, Math.min(3, nv | 0)); rnd = rnd || Math.random;
    if (!nv) return s;
    var troca = [0, .1, .24, .42][nv], cai = [0, .03, .1, .2][nv];
    var out = s.split(/(\s+)/).map(function (p) {
      if (!p || /^\s+$/.test(p)) return p;
      if (rnd() < cai) return rnd() < .5 ? '...' : '[chiado]';
      return p.split('').map(function (ch) { return /[0-9A-Za-zÀ-ÿ]/.test(ch) && rnd() < troca ? LIXO.charAt(Math.floor(rnd() * LIXO.length)) : ch; }).join('');
    }).join('');
    if (nv >= 3 && out.length > 14 && rnd() < .5) out = out.slice(0, Math.ceil(out.length * (.45 + rnd() * .3))) + ' [sinal perdido]';
    return out.slice(0, 500);
  };
  function sujo(t) {
    var re = /(\[chiado\]|\[sinal perdido\]|[#%*~/|░▒▓]+)/g, out = '', i = 0, m;
    t = String(t || '');
    while ((m = re.exec(t))) { out += h(t.slice(i, m.index)) + '<i>' + h(m[0]) + '</i>'; i = m.index + m[0].length; }
    return out + h(t.slice(i));
  }

  /* ---------- conversas e lidas ---------- */
  function conversa(m, L) {
    if (m.para === 'todos') return 'todos';
    if (m.para === L) return m.de;
    if (m.de === L) return m.para;
    return 'g/' + [m.de, m.para].sort().join('~');
  }
  function chaveLido() { return 'cam:lido:' + uid(); }
  function lidos() { try { return JSON.parse(localStorage.getItem(chaveLido())) || {}; } catch (e) { return {}; } }
  function marcarLido(k, msgs) {
    if (!msgs.length) return;
    var l = lidos(), ult = msgs[msgs.length - 1].em || 0;
    if ((l[k] || 0) >= ult) return;
    l[k] = ult; try { localStorage.setItem(chaveLido(), JSON.stringify(l)); } catch (e) { /* cheio */ }
  }
  function conversas(L) {
    var o = {}, lido = lidos(), meus = minhas();
    (APP.estado.msgs || []).forEach(function (m) {
      var k = conversa(m, L), c = o[k] || (o[k] = { k: k, ult: null, nl: 0 });
      c.ult = m;
      if (k.indexOf('g/') !== 0 && meus.indexOf(m.de) < 0 && (m.em || 0) > (lido[k] || lido['*'] || 0)) c.nl++;
    });
    return o;
  }
  APP.naoLidas = function () {
    if (!APP.estado.user) return 0;
    var cs = conversas(eu()), n = 0;
    Object.keys(cs).forEach(function (k) { n += cs[k].nl; });
    return n;
  };

  /* aviso de mensagem nova quando não está olhando a conversa */
  APP.aoMsgs = function (l) {
    if (!uid()) return;
    var ids = {}, novas = [];
    l.forEach(function (m) { ids[m.id] = true; if (CEL.ids && !CEL.ids[m.id]) novas.push(m); });
    if (!CEL.ids) {
      var lido = lidos();
      if (!lido['*']) { lido['*'] = l.reduce(function (a, m) { return Math.max(a, m.em || 0); }, 0) || 1; try { localStorage.setItem(chaveLido(), JSON.stringify(lido)); } catch (e) { /* cheio */ } }
    }
    CEL.ids = ids;
    var L = eu(), meus = minhas(), r = APP.rota();
    novas = novas.filter(function (m) { var k = conversa(m, L); return meus.indexOf(m.de) < 0 && k.indexOf('g/') !== 0 && !(r.tela === 'cel' && r.c === k); });
    if (!novas.length) return;
    var m = novas[novas.length - 1];
    APP.toast((m.aud ? 'Áudio de ' : 'Mensagem de ') + (m.deNome || 'alguém') + (m.para === 'todos' ? ' no grupo' : '') + '.');
    if (navigator.vibrate) try { navigator.vibrate(60); } catch (e) { /* sem vibrar */ }
  };

  /* a linha do jogador nasce com o nome do personagem dele */
  function nomePadrao() {
    var E = APP.estado, u = uid(), minha = Object.keys(E.fichas).filter(function (id) { return E.fichas[id].dono === u && E.fichas[id].tipo === 'pj'; })[0];
    return String(minha && E.fichas[minha].d.nome || E.user && E.user.nome || 'Jogador').slice(0, 30);
  }
  function garantirLinha() {
    var u = uid();
    if ((APP.gm || APP.visaoJog) || !u || !APP.estado.linhasOk || linhas()[u] || CEL.criando) return;
    CEL.criando = true;
    setTimeout(function () {
      APP.banco.linha(u, { dono: u, nome: nomePadrao(), npc: false, em: Date.now() }).catch(function () { }).then(function () { CEL.criando = false; });
    }, 0);
  }

  /* ---------- tela ---------- */
  APP.telas.cel = function (r) {
    garantirLinha();
    var k = r.c || '', L = eu(), c = conf(), mudo = semSinal(), corpo;
    if (k.indexOf('g/') === 0) corpo = (APP.gm || APP.visaoJog) ? chat(k, L, true) : inicio(L);
    else corpo = k ? chat(k, L, false) : inicio(L);
    return '<div class="cel-tela">' + ((APP.gm || APP.visaoJog) ? controle(c) : '') +
      '<div class="cel' + (c.ruido ? ' r' + c.ruido : '') + (mudo ? ' mudo' : '') + '">' + status(c, mudo) + corpo +
      '<div class="cel-chiado" aria-hidden="true"></div></div></div>';
  };
  function status(c, mudo) {
    var barras = mudo || c.desligado ? 0 : 4 - c.ruido, d = new Date();
    return '<div class="cel-st"><span>' + dois(d.getHours()) + ':' + dois(d.getMinutes()) + '</span><b>' + (barras ? 'Linha 呪' : 'Sem serviço') + '</b>' +
      '<span class="cel-sinal" role="img" aria-label="Sinal ' + barras + ' de 4">' + [1, 2, 3, 4].map(function (i) { return '<i' + (i <= barras ? ' class="on"' : '') + '></i>'; }).join('') + '</span>' +
      '<span class="cel-bat" aria-hidden="true"><i></i></span></div>';
  }
  function avatar(k) {
    if (k === 'todos') return '<i class="cel-av grupo" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="9" cy="9" r="3.2" fill="currentColor"/><circle cx="16.5" cy="10" r="2.6" fill="currentColor" opacity=".7"/><path d="M3.5 19c.6-3.4 3-5.2 5.5-5.2s4.9 1.8 5.5 5.2Z" fill="currentColor"/><path d="M15 14.2c2.6-.3 4.8 1.2 5.4 4.3h-4.3" fill="currentColor" opacity=".7"/></svg></i>';
    var n = k.indexOf('g/') === 0 ? '?' : nomeLinha(k).trim().charAt(0).toUpperCase() || '?';
    return '<i class="cel-av" style="--h:' + cor(k) + '" aria-hidden="true">' + h(n) + '</i>';
  }
  function previa(m, k) {
    var meu = minhas().indexOf(m.de) >= 0;
    return (meu ? 'Você: ' : k === 'todos' || k.indexOf('g/') === 0 ? (m.deNome || '?') + ': ' : '') + (m.aud ? 'Áudio' : m.texto);
  }
  function item(k, c) {
    var m = c && c.ult, nome = k.indexOf('g/') === 0 ? k.slice(2).split('~').map(nomeLinha).join(' e ') : nomeLinha(k);
    return '<a class="cel-conv' + (c && c.nl ? ' nova' : '') + '" href="#/cel/' + encodeURIComponent(k) + '" data-key="cv' + h(k) + '">' + avatar(k) +
      '<span class="cel-ct"><b>' + h(nome) + '</b><small>' + h(m ? previa(m, k) : 'Ninguém falou nada ainda.') + '</small></span>' +
      (m ? '<time>' + hora(m.em) + '</time>' : '') + (c && c.nl ? '<i class="cel-n">' + c.nl + '</i>' : '') + '</a>';
  }
  function inicio(L) {
    var Ls = linhas(), cs = conversas(L), u = uid(), ms = minhas(), topo;
    if ((APP.gm || APP.visaoJog)) {
      topo = '<div class="cel-eu">' + (ms.length ? '<label class="campo"><span>Falando como</span><select class="in" data-a-mudar="cel-como">' +
        ms.map(function (id) { return '<option value="' + h(id) + '"' + (id === L ? ' selected' : '') + '>' + h(nomeLinha(id)) + '</option>'; }).join('') + '</select></label>' +
        '<label class="chk"><input type="checkbox" data-a-chk="cel-agenda"' + (Ls[L] && Ls[L].agenda ? ' checked' : '') + '><span>Aparece nos contatos dos jogadores</span></label>'
        : '<p class="nota">Crie um contato pra falar com os jogadores. Ex.: Número desconhecido, Diretor, Mãe.</p>') +
        '<form class="linha" data-a-submit="cel-npc"><input class="in" id="cel-npc" maxlength="30" placeholder="Novo contato do mestre" autocomplete="off"><button class="bt" type="submit">Criar</button></form></div>';
    } else {
      topo = '<div class="cel-eu"><label class="campo"><span>Seu nome no celular</span><input class="in" maxlength="30" autocomplete="off" value="' + h(Ls[u] ? Ls[u].nome : '') + '" data-a-mudar="cel-nome"></label></div>';
    }
    var ks = Object.keys(cs).filter(function (k) { return k.indexOf('g/') !== 0 && k !== L; });
    if (ks.indexOf('todos') < 0) ks.push('todos');
    ks.sort(function (a, b) { return ((cs[b] && cs[b].ult ? cs[b].ult.em : 0) - (cs[a] && cs[a].ult ? cs[a].ult.em : 0)) || (a === 'todos' ? -1 : 1); });
    var contatos = Object.keys(Ls).filter(function (id) {
      if (id === L || cs[id] || ms.indexOf(id) >= 0) return false;
      return (APP.gm || APP.visaoJog) || !Ls[id].npc || Ls[id].agenda;
    }).sort(function (a, b) { return nomeLinha(a).localeCompare(nomeLinha(b)); });
    var grampo = (APP.gm || APP.visaoJog) ? Object.keys(cs).filter(function (k) { return k.indexOf('g/') === 0; }) : [];
    return '<div class="cel-corpo">' + topo + '<div class="cel-lista">' +
      ks.map(function (k) { return item(k, cs[k]); }).join('') +
      (contatos.length ? '<p class="cel-sec">Contatos</p>' + contatos.map(function (id) {
        return '<a class="cel-conv" href="#/cel/' + encodeURIComponent(id) + '" data-key="ct' + h(id) + '">' + avatar(id) +
          '<span class="cel-ct"><b>' + h(nomeLinha(id)) + '</b><small>Toque pra mandar mensagem</small></span></a>';
      }).join('') : '') +
      (grampo.length ? '<p class="cel-sec">Grampo: conversas dos outros</p>' + grampo.map(function (k) { return item(k, cs[k]); }).join('') : '') +
      '</div></div>';
  }
  function chat(k, L, grampo) {
    var msgs = (APP.estado.msgs || []).filter(function (m) { return conversa(m, L) === k; });
    if (!grampo) marcarLido(k, msgs);
    var Ls = linhas(), meus = minhas(), grupo = k === 'todos' || grampo;
    var titulo = grampo ? k.slice(2).split('~').map(nomeLinha).join(' e ') : nomeLinha(k);
    var nj = Object.keys(Ls).filter(function (id) { return !Ls[id].npc; }).length;
    var sub = grampo ? 'Grampo: só você está ouvindo' : k === 'todos' && nj ? nj + (nj === 1 ? ' jogador' : ' jogadores') + ' na linha' : '';
    var li = msgs.length ? msgs.map(function (m) { return bolha(m, !grampo && meus.indexOf(m.de) >= 0, grupo); }).join('') : '<li class="cel-vazio">Nenhuma mensagem ainda.</li>';
    return '<div class="cel-chat">' +
      '<header class="cel-cab"><a class="cel-volta" href="#/cel" aria-label="Voltar">‹</a>' + avatar(k) +
      '<div class="cel-ct"><b>' + h(titulo) + '</b>' + (sub ? '<small>' + h(sub) + '</small>' : '') + '</div></header>' +
      '<ol class="cel-msgs" aria-live="polite">' + li + '</ol>' + compor(k, grampo) + '</div>';
  }
  function bolha(m, meu, grupo) {
    var corpo = m.aud ? audioBt(m) : '<p>' + sujo(m.texto) + '</p>';
    return '<li class="msg' + (meu ? ' eu' : '') + (m.ruido ? ' r' + m.ruido : '') + '" data-key="m' + h(m.id) + '">' +
      (grupo && !meu ? '<b class="msg-de" style="--h:' + cor(m.de) + '">' + h(m.deNome || '?') + '</b>' : '') + corpo + '<time>' + hora(m.em) + '</time></li>';
  }
  function audioBt(m) {
    var on = CEL.tocando && CEL.tocando.id === m.aud, s = cor(m.aud) + 7, ondas = '';
    for (var i = 0; i < 16; i++) { s = (s * 9301 + 49297) % 233280; ondas += '<i style="transform:scaleY(' + (.25 + (s / 233280) * .75).toFixed(2) + ')"></i>'; }
    var d = Math.max(1, Math.round(m.dur || 1));
    return '<button class="msg-aud' + (on ? ' on' : '') + '" data-a="cel-ouvir" data-v="' + h(m.aud) + '" aria-label="' + (on ? 'Parar o áudio' : 'Ouvir o áudio') + '">' +
      '<span class="msg-play" aria-hidden="true"></span><span class="msg-onda" aria-hidden="true">' + ondas + '</span><small>0:' + dois(d) + '</small></button>';
  }
  function podeGravar() {
    return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && g.MediaRecorder && (g.AudioContext || g.webkitAudioContext));
  }
  function compor(k, grampo) {
    if (grampo) return '<p class="cel-aviso">Você está só ouvindo esta conversa.</p>';
    if (semSinal()) return '<p class="cel-aviso mudo">Sem serviço. Nada sai deste celular agora.</p>';
    if ((APP.gm || APP.visaoJog) && !eu()) return '<p class="cel-aviso">Crie um contato na tela anterior pra falar.</p>';
    var c = conf();
    if (CEL.grav) {
      var s = Math.floor((Date.now() - CEL.grav.inicio) / 1000);
      return '<div class="cel-grav"><i class="cel-rec" aria-hidden="true"></i><b>Gravando 0:' + dois(s) + '</b>' +
        '<button class="bt mini fan" data-a="cel-cancelar">Cancelar</button><button class="bt mini pri" data-a="cel-gravar">Enviar</button></div>';
    }
    return '<form class="cel-comp" data-a-submit="cel-enviar"><input class="in" id="cel-txt" maxlength="500" autocomplete="off" enterkeyhint="send" placeholder="' +
      (c.ruido ? 'Mensagem (a linha está com chiado)' : 'Mensagem') + '" aria-label="Mensagem">' +
      (c.audio && podeGravar() ? '<button class="cel-b" type="button" data-a="cel-gravar" aria-label="Gravar áudio"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></button>' : '') +
      '<button class="cel-b env" type="submit" aria-label="Enviar"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11.5 20.5 4l-6.8 17-2.6-7.2Z" fill="currentColor"/></svg></button></form>';
  }
  function controle(c) {
    var Ls = linhas(), jog = Object.keys(Ls).filter(function (id) { return !Ls[id].npc; });
    return '<details class="cel-ctrl"><summary><span class="selo" aria-hidden="true">話</span><b>Controle da linha</b><small>' +
      (c.desligado ? 'Cortada' : 'Ligada') + ' · ' + NIVEIS[c.ruido] + '</small></summary><div class="cel-ctrl-c">' +
      '<button class="bt ' + (c.desligado ? 'pri' : 'perigo') + ' grande" data-a="cel-sinal">' + (c.desligado ? 'Religar a linha' : 'Cortar a linha de todo mundo') + '</button>' +
      '<p class="cel-rot">Interferência</p><div class="seg" role="group" aria-label="Interferência">' + NIVEIS.map(function (t, i) {
        return '<button class="seg-b' + (c.ruido === i ? ' on' : '') + '" data-a="cel-ruido" data-v="' + i + '" aria-pressed="' + (c.ruido === i) + '">' + t + '</button>';
      }).join('') + '</div>' +
      '<label class="chk"><input type="checkbox" data-a-chk="cel-audio"' + (c.audio ? ' checked' : '') + '><span>Deixar mandar áudio</span></label>' +
      (jog.length ? '<p class="cel-rot">Cortar o sinal de um jogador</p><div class="chips">' + jog.map(function (id) {
        return '<button class="chip' + (c.cortados[id] ? ' on' : '') + '" data-a="cel-cortar" data-v="' + h(id) + '">' + h(nomeLinha(id)) + (c.cortados[id] ? ': sem sinal' : '') + '</button>';
      }).join('') + '</div>' : '<p class="nota mini">Os jogadores aparecem aqui depois que abrirem o celular.</p>') +
      '<button class="bt fan mini" data-a="cel-limpar">Apagar todas as mensagens</button></div></details>';
  }

  /* rola a conversa pro fim quando chega mensagem nova */
  APP.aposDesenhar.push(function (r) {
    if (r.tela !== 'cel' || !r.c) { CEL.rolado = ''; return; }
    var ol = document.querySelector('.cel-msgs'); if (!ol) return;
    var marca = r.c + ':' + ol.children.length;
    if (CEL.rolado !== marca) { CEL.rolado = marca; ol.scrollTop = ol.scrollHeight; }
  });

  /* ---------- ações do mestre ---------- */
  function mexer(c) {
    if (!(APP.gm || APP.visaoJog)) return;
    var novo = JSON.parse(JSON.stringify(APP.estado.cel || {}));
    Object.keys(c).forEach(function (k) { g.BANCO.por(novo, k, c[k]); });
    APP.estado.cel = novo; APP.render();
    APP.banco.cel(c).catch(function (e) { APP.toast('Não salvou: ' + (e.code || e.message)); });
  }
  A['cel-sinal'] = function () { var d = !conf().desligado; mexer({ desligado: d }); APP.toast(d ? 'Linha cortada. Ninguém manda nada.' : 'Linha de volta.'); };
  A['cel-ruido'] = function (v) { mexer({ ruido: Math.max(0, Math.min(3, Number(v) || 0)) }); };
  A['cel-audio'] = function (v) { mexer({ audio: !!v }); };
  A['cel-cortar'] = function (id) { var o = {}; o['cortados.' + id] = conf().cortados[id] ? null : true; mexer(o); };
  A['cel-limpar'] = function () { APP.abrir({ tipo: 'confirmar', titulo: 'Apagar todas as mensagens?', texto: 'Some o histórico do celular de todo mundo, áudios também.', acao: 'cel-limpar-ok', v: '', botao: 'Apagar' }); };
  A['cel-limpar-ok'] = function () {
    APP.estado.folha = null; APP.render();
    APP.banco.limparMsgs().then(function () { APP.toast('Mensagens apagadas.'); }, function (e) { APP.toast('Não apagou: ' + (e.code || e.message)); });
  };
  A['cel-como'] = function (v) { localStorage.setItem('cam:cel-como', v); APP.render(); };
  A['cel-npc'] = function () {
    var el = APP.$('#cel-npc'), nome = (el && el.value || '').trim().slice(0, 30);
    if (!nome) { el && el.focus(); return; }
    var id = 'npc-' + APP.R.novoId();
    el.value = '';
    APP.banco.linha(id, { dono: uid(), nome: nome, npc: true, agenda: false, em: Date.now() }).then(function () {
      localStorage.setItem('cam:cel-como', id); APP.toast('Contato criado. Agora você fala como ' + nome + '.'); APP.render();
    }, function (e) { APP.toast('Não criou: ' + (e.code || e.message)); });
  };
  A['cel-agenda'] = function (v) { var L = eu(); if (L) APP.banco.linha(L, { agenda: !!v }).catch(function () { }); };
  A['cel-nome'] = function (v) {
    var u = uid(), nome = String(v || '').trim().slice(0, 30); if (!nome) { APP.render(); return; }
    APP.banco.linha(u, { dono: u, nome: nome, npc: false, em: Date.now() }).then(function () { APP.toast('Nome do celular trocado.'); }, function (e) { APP.toast('Não salvou: ' + (e.code || e.message)); });
  };

  /* ---------- mandar ---------- */
  function base(k) {
    var L = eu(), c = conf();
    var nome = linhas()[L] ? nomeLinha(L) : nomePadrao();
    return { de: L, deUid: uid(), deNome: String(nome).slice(0, 30), para: k === 'todos' ? 'todos' : k, em: Date.now(), ruido: c.ruido };
  }
  function pronto(k) {
    if (semSinal()) { APP.toast('Sem serviço.'); return false; }
    if (!k || k.indexOf('g/') === 0 || !eu()) return false;
    if (!(APP.gm || APP.visaoJog) && !linhas()[uid()]) garantirLinha();
    return true;
  }
  A['cel-enviar'] = function () {
    var k = APP.rota().c, el = APP.$('#cel-txt'), t = (el && el.value || '').trim();
    if (!t || !pronto(k)) return;
    var doc = base(k);
    doc.texto = CEL.embaralhar(t.slice(0, 500), doc.ruido);
    el.value = '';
    APP.banco.msg(doc).catch(function (e) { el.value = t; APP.toast(e && e.code === 'permission-denied' ? 'Sem serviço.' : 'Não foi: ' + (e.code || e.message)); });
  };

  /* ---------- áudio: gravado já com o filtro de telefone, chiado e falhas ---------- */
  function curva(k) {
    var n = 1024, c = new Float32Array(n);
    for (var i = 0; i < n; i++) { var x = i * 2 / n - 1; c[i] = (1 + k) * x / (1 + k * Math.abs(x)); }
    return c;
  }
  function pararTudo(gv) {
    clearInterval(gv.falha); clearInterval(gv.tique); clearTimeout(gv.limite);
    try { gv.ruido.stop(); } catch (e) { /* já parou */ }
    gv.stream.getTracks().forEach(function (t) { t.stop(); });
    try { gv.ctx.close(); } catch (e) { /* já fechou */ }
  }
  A['cel-gravar'] = function () {
    if (CEL.grav) { var gv = CEL.grav; if (gv.rec.state !== 'inactive') gv.rec.stop(); return; }
    var k = APP.rota().c;
    if (!pronto(k) || !conf().audio || !podeGravar()) return;
    navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }).then(function (stream) {
      var AC = g.AudioContext || g.webkitAudioContext, ctx = new AC(), nv = conf().ruido;
      var src = ctx.createMediaStreamSource(stream), dest = ctx.createMediaStreamDestination();
      var hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 380 + nv * 140;
      var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3300 - nv * 550;
      var ws = ctx.createWaveShaper(); ws.curve = curva(6 + nv * 40);
      var corte = ctx.createGain(), vol = ctx.createGain(); vol.gain.value = .8;
      src.connect(hp); hp.connect(lp); lp.connect(ws); ws.connect(corte); corte.connect(vol); vol.connect(dest);
      var buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = buf.getChannelData(0);
      for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      var ruido = ctx.createBufferSource(); ruido.buffer = buf; ruido.loop = true;
      var nf = ctx.createBiquadFilter(); nf.type = 'bandpass'; nf.frequency.value = 1700; nf.Q.value = .6;
      var ng = ctx.createGain(); ng.gain.value = [.01, .03, .06, .1][nv];
      ruido.connect(nf); nf.connect(ng); ng.connect(dest); ruido.start();
      var falha = setInterval(function () {
        var t = ctx.currentTime;
        if (Math.random() < [.02, .08, .18, .32][nv]) { corte.gain.setValueAtTime(.03, t); corte.gain.setValueAtTime(1, t + .06 + Math.random() * .22 * (nv + 1)); }
        if (nv && Math.random() < .15 * nv) { ng.gain.setValueAtTime(.35, t); ng.gain.setValueAtTime([.01, .03, .06, .1][nv], t + .04); }
      }, 220);
      var tipos = ['audio/webm;codecs=opus', 'audio/ogg;codecs=opus', 'audio/mp4', 'audio/webm'];
      var tipo = tipos.filter(function (t) { return g.MediaRecorder.isTypeSupported && g.MediaRecorder.isTypeSupported(t); })[0] || '';
      var op = { audioBitsPerSecond: 24000 }; if (tipo) op.mimeType = tipo;
      var rec = new g.MediaRecorder(dest.stream, op), partes = [];
      var gv = CEL.grav = { rec: rec, stream: stream, ctx: ctx, ruido: ruido, falha: falha, inicio: Date.now(), k: k, cancelou: false };
      rec.ondataavailable = function (e) { if (e.data && e.data.size) partes.push(e.data); };
      rec.onstop = function () {
        pararTudo(gv); CEL.grav = null; APP.render();
        if (gv.cancelou || !partes.length) return;
        var dur = Math.min(20, Math.max(1, Math.round((Date.now() - gv.inicio) / 1000)));
        enviarAudio(new Blob(partes, { type: (rec.mimeType || tipo || 'audio/webm').split(';')[0] }), dur, gv.k);
      };
      rec.start(250);
      gv.limite = setTimeout(function () { if (rec.state !== 'inactive') rec.stop(); }, 20000);
      gv.tique = setInterval(APP.render, 500);
      APP.render();
    }, function () { APP.toast('Sem acesso ao microfone. Libere nas permissões do navegador.'); });
  };
  A['cel-cancelar'] = function () { var gv = CEL.grav; if (!gv) return; gv.cancelou = true; if (gv.rec.state !== 'inactive') gv.rec.stop(); };
  function enviarAudio(blob, dur, k) {
    var fr = new FileReader();
    fr.onload = function () {
      var dado = String(fr.result || '');
      if (dado.length > 600000) { APP.toast('Áudio grande demais. Tente um mais curto.'); return; }
      var doc = base(k);
      APP.banco.audio({ de: doc.de, deUid: doc.deUid, para: doc.para, dado: dado, em: doc.em }).then(function (id) {
        doc.texto = ''; doc.aud = id; doc.dur = dur;
        return APP.banco.msg(doc);
      }).catch(function (e) { APP.toast(e && e.code === 'permission-denied' ? 'Sem serviço.' : 'O áudio não foi: ' + (e.code || e.message)); });
    };
    fr.readAsDataURL(blob);
  }
  function blobDe(dado) {
    if (!/^data:audio\/[a-z0-9.+-]+(;[a-z0-9=.+-]+)*;base64,[a-z0-9+/=]+$/i.test(dado || '')) return null;
    var p = dado.split(','), b = atob(p[1]), u = new Uint8Array(b.length);
    for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
    return URL.createObjectURL(new Blob([u], { type: p[0].slice(5).split(';')[0] }));
  }
  A['cel-ouvir'] = function (id) {
    var T = CEL.tocando;
    if (T) { T.a.pause(); CEL.tocando = null; APP.render(); if (T.id === id) return; }
    var p = CEL.audios[id] ? Promise.resolve(CEL.audios[id]) : APP.banco.lerAudio(id).then(function (d) {
      var u = d && blobDe(d.dado); if (u) CEL.audios[id] = u; return u;
    });
    p.then(function (url) {
      if (!url) { APP.toast('Esse áudio sumiu.'); return; }
      var a = new Audio(url), t = { id: id, a: a };
      a.onended = function () { if (CEL.tocando === t) { CEL.tocando = null; APP.render(); } };
      CEL.tocando = t; APP.render();
      var pr = a.play();
      if (pr && pr.catch) pr.catch(function () { if (CEL.tocando === t) { CEL.tocando = null; APP.render(); APP.toast('Este aparelho não tocou o áudio.'); } });
    }, function (e) { APP.toast('Não consegui baixar o áudio: ' + (e.code || e.message)); });
  };
})(window);
