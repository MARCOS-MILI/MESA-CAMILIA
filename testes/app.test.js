/* node testes/app.test.js  (modo local, Chrome sem interface em 360 e 400 px) */
'use strict';
const { chromium } = require('playwright');
const subir = require('./servidor');

let certos = 0, errados = 0;
/* espera o próximo desenho da tela (o app desenha no requestAnimationFrame) */
const quadro = (pg) => pg.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 0)))));
const clicar = async (pg, s, o) => { await pg.click(s, o); await quadro(pg); };
const preencher = async (pg, s, v) => { await pg.fill(s, v); await quadro(pg); };
const ok = (c, m) => { if (c) { certos++; console.log('ok   ' + m); } else { errados++; console.log('ERRO ' + m); } };

const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');

/* ficha de teste sem história: mesmos números do Gal */
const FICHA = {
  camellia: 1, tipo: 'pj',
  d: {
    nome: 'Teste Mestiço', especie: 'mestico', grau: 0, ear: true, especAv: true,
    inata: { nome: 'Correntes', texto: 'Correntes de sangue.\nSangue Predador: quem encosta leva 2d10 de veneno por turno, por 4 turnos, começando 1 rodada depois.' },
    attr: { jujutsu: 4, fisico: 2, agilidade: 2, intelecto: 1, carisma: 1 },
    tecnicas: [
      { nome: 'Prisão', nEfeitos: 3, alcance: 1, duracao: 1, lim: { custo: 1, outras: 2 }, pvCusto: '1d6', texto: 'Aplica Imobilizado. Correntes prendem o alvo e o Sangue Predador entra em ação.' },
      { nome: 'Espinhos', nEfeitos: 2, lim: { outras: 1 }, dado: '2d6', texto: 'Limitação: Dependência (alvo Imobilizado pela Prisão).' },
      { nome: 'Esmagamento', nEfeitos: 2, lim: { outras: 1 }, dado: '2d10' },
      { nome: 'Sangria', nEfeitos: 1, lim: { outras: 1 }, peaFixo: 0, trocaPV: 3, trocaMax: 20 }
    ]
  }
};

async function rodar(largura) {
  console.log('\n--- ' + largura + ' px ---');
  const srv = await subir();
  const br = await chromium.launch();
  const ctx = await br.newContext({ viewport: { width: largura, height: 800 } });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ body: '', contentType: 'text/css' }));
  await ctx.route(/www\.gstatic\.com\/firebasejs\//, (r) => r.fulfill({ body: '', contentType: 'application/javascript' }));
  // este teste é do modo local: troca a config de verdade por uma vazia
  await ctx.route(/firebase-config\.js/, (r) => r.fulfill({ body: 'window.CAM_FIREBASE = null;', contentType: 'application/javascript' }));
  const erros = [];
  const abrir = async (h) => {
    const p = await ctx.newPage();
    p.on('pageerror', (e) => erros.push(e.message));
    p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) erros.push(m.text()); });
    await p.goto(srv.url + (h || ''));
    await p.waitForSelector('.inicio, .ficha, .mesa');
    return p;
  };
  const p = await abrir();
  const txt = (s) => p.textContent(s);
  const larguraOk = async (nome) => {
    const w = await p.evaluate(() => document.documentElement.scrollWidth);
    const fora = w <= largura ? '' : await p.evaluate(() => { const r = []; document.querySelectorAll('body *').forEach((e) => { const b = e.getBoundingClientRect(); if (b.right > innerWidth + 0.5 && b.width) r.push(e.tagName + '.' + e.className + ' ' + Math.round(b.right) + ' ' + (e.textContent || '').slice(0, 30)); }); return ' ' + r.slice(0, 5).join(' | '); });
    ok(w <= largura, nome + ': sem rolagem pro lado (' + w + fora + ')');
  };
  const aba = async (a) => { await clicar(p, '.abas a[href$="/' + a + '"]'); await quadro(p); };
  const num = async (rec) => Number((await txt('.st-' + rec + ' .st-num b')).trim());

  ok(/Suas fichas/.test(await txt('#tela')), 'abre direto no modo local quando o Firebase não está configurado');
  await larguraOk('início');

  // como usar
  await clicar(p, '.inicio .guia-l'); await p.waitForSelector('.guia');
  ok(/Como usar o site/.test(await txt('.guia-t')) && await p.locator('.guia-s').count() === 12, 'como usar abre na parte do jogador');
  ok(/Fazer a ficha do zero/.test(await txt('.guia')) && /Já tenho ficha/.test(await txt('.guia')) && /Atualizar ficha/.test(await txt('.guia')), 'guia explica fazer a ficha e atualizar a antiga');
  await larguraOk('como usar (jogador)');
  // regras do livro em tabelas: abre antes de entrar, cada parte com tabela e sem passar da tela
  await clicar(p, '.guia a[href="#/livro"]');
  ok(/Regras do livro/.test(await txt('.guia-t')) && await p.locator('.lv-nav .chip').count() === 10 && await p.locator('.lv-t').count() >= 3, 'regras do livro abrem com as partes e as tabelas de DT');
  for (const sec of ['cond', 'marcial', 'dominio']) {
    await p.goto(srv.url + '#/livro/' + sec); await quadro(p);
    await larguraOk('regras do livro: ' + sec);
  }
  ok(/Imobilizado/.test(await p.evaluate(() => { location.hash = '#/livro/cond'; return new Promise((r) => setTimeout(() => r(document.querySelector('.lv-c').textContent), 120)); })) && /Jab Duplo/.test(await p.evaluate(() => { location.hash = '#/livro/marcial'; return new Promise((r) => setTimeout(() => r(document.querySelector('.lv-c').textContent), 120)); })),
    'condições por nível e golpes marciais com exemplos');
  await p.goto(srv.url + '#/guia'); await quadro(p);
  await clicar(p, '.guia-seg a[href$="/mestre"]');
  ok(/Quem é mestre/.test(await txt('#tela')) && (await p.inputValue('#convite')).includes(srv.url), 'parte do mestre tem o convite com o endereço do site');
  await clicar(p, '[data-a="convite-copiar"]');
  ok(/copiado|Copiar/.test(await txt('#toast')), 'botão copia o convite');
  await larguraOk('como usar (mestre)');
  await clicar(p, '.guia a[href="#/"]'); await p.waitForSelector('.inicio');

  // importar
  await p.setInputFiles('input[data-arquivo="importar"]', { name: 'ficha.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(FICHA)) });
  await p.waitForSelector('.folha.aberta .avisos');
  const av = await txt('.folha .avisos');
  ok(/Energia Reversa desmarcada/.test(av), 'importar desmarca a Energia Reversa do Mestiço');
  ok(/4 PT de 1/.test(av), 'importar avisa as técnicas acima do PT');
  ok(/Semi-Grau 1/.test(av), 'importar avisa a especialização antes do Semi-Grau 1');
  await clicar(p, '.folha .bt.pri');
  await p.waitForSelector('.ficha');
  ok([await num('pv'), await num('pea'), await num('pe')].join() === '28,44,11', 'PV 28, PEA 44, PE 11');
  ok(/VEL 12/.test(await txt('.ficha-num')), 'velocidade 12');
  await larguraOk('aba Combate');

  // status
  await clicar(p, '.st-pv [data-n="-5"]');
  ok(await num('pv') === 23, '-5 PV');
  await clicar(p, '.st-pea [data-n="1"]');
  ok(await num('pea') === 44, 'PEA não passa do total');

  // teste de atributo
  await clicar(p, '.at-bt[data-v="jujutsu"]');
  await p.waitForSelector('.folha.aberta .res-tot');
  ok(/Teste de Jujutsu/.test(await txt('.res-tit')), 'rolagem de teste abre o resultado');
  const tot = Number(await txt('.res-tot'));
  ok(tot >= 6 && tot <= 24, 'total do teste entre 2+4 e 20+4');
  await clicar(p, '.folha-x');

  // técnica
  await clicar(p, '.usar li:nth-child(1) [data-a="usar"]');
  ok(await num('pea') === 30 && await num('pe') === 10, 'usar Prisão gasta 14 PEA e 1 PE');
  const pvP = await num('pv');
  const usoP = await p.evaluate(() => Object.values(JSON.parse(localStorage.getItem('cam:db')).rolagens).find((r) => r.titulo === 'Prisão'));
  ok(pvP >= 17 && pvP <= 22 && usoP && usoP.acao === 'uso' && /Perdeu \d PV/.test(usoP.texto) && /-14 PEA/.test(await txt('#toast')), 'Prisão tira 1d6 PV sozinha e vai pra mesa (' + pvP + ')');
  ok(usoP && /^Aplica Imobilizado\. Correntes prendem/.test(usoP.efeito), 'o uso da técnica leva o efeito pra mesa ver');
  ok(/perde 1d6 PV/.test(await txt('.usar')) && /3 PV = 1 PEA/.test(await txt('.usar')), 'lista de técnicas mostra o custo em PV e a troca');
  await clicar(p, '.usar li:nth-child(3) [data-a="usar"]');
  await p.waitForSelector('.folha.aberta .res-tot');
  ok(/Esmagamento/.test(await txt('.res-tit')), 'técnica com dado rola o dano');
  await clicar(p, '.folha-fundo', { position: { x: 10, y: 10 } });

  // valor e pré-morte
  await clicar(p, '.st-pv .st-num');
  await preencher(p, '#valor', '40');
  await clicar(p, '[data-a="valor-aplicar"][data-v="-1"]');
  ok(await num('pv') === 0, 'dano de 40 zera o PV');
  ok(await p.isVisible('.chip.on[data-v="premorte"]'), 'PV zerado marca Pré-Morte');
  await clicar(p, '.st-pv .st-num');
  await clicar(p, '[data-a="valor-cheio"]');
  ok(await num('pv') === 28 && !(await p.isVisible('.chip.on[data-v="premorte"]')), 'encher volta o PV e tira a Pré-Morte');

  // PEA mínimo 1
  await clicar(p, '.st-pea .st-num');
  await preencher(p, '#valor', '20');
  await clicar(p, '[data-a="valor-aplicar"][data-v="-1"]');
  ok(await num('pea') === 20 && /abaixo de 1/.test(await txt('#toast')), 'gastar todo o PEA é bloqueado (sobra 1)');
  await preencher(p, '#valor', '19');
  await clicar(p, '[data-a="valor-aplicar"][data-v="-1"]');
  ok(await num('pea') === 1, 'gastar até sobrar 1 pode');
  await clicar(p, '.st-pea .st-num');
  await clicar(p, '[data-a="valor-cheio"]');

  // Sangria: troca PV por PEA
  await clicar(p, '.usar li:nth-child(4) [data-a="usar"]');
  ok(/cheio/.test(await txt('#toast')) && !(await p.isVisible('.folha.aberta .sangra')), 'Sangria com PEA cheio avisa e não abre');
  await clicar(p, '.st-pea [data-n="-5"]'); await clicar(p, '.st-pea [data-n="-5"]');
  await clicar(p, '.usar li:nth-child(4) [data-a="usar"]');
  ok(await p.isVisible('.folha.aberta .sangra') && (await txt('.sangra-n b')).trim() === '9', 'Sangria abre já no máximo (9 PEA: 27 PV de folga)');
  await larguraOk('folha da troca');
  await clicar(p, '[data-a="troca-q"][data-v="-5"]');
  ok((await txt('.sangra-n b')).trim() === '4' && /Perde 12 PV/.test(await txt('.sangra .nota')), 'menos 5 mostra 4 PEA por 12 PV');
  await clicar(p, '[data-a="troca-q"][data-v="999"]'); await clicar(p, '[data-a="troca-q"][data-v="-1"]');
  await clicar(p, '[data-a="troca-ok"]');
  ok([await num('pv'), await num('pea'), await num('pe')].join() === '4,42,8', 'trocar 8 PEA: PV 28 vira 4, PEA 34 vira 42, gasta 1 PE');
  await clicar(p, '.usar li:nth-child(4) [data-a="usar"]');
  ok((await txt('.sangra-n b')).trim() === '1', 'com 4 PV só dá 1 PEA (sobra 1 PV)');
  await clicar(p, '[data-a="troca-q"][data-v="5"]');
  ok((await txt('.sangra-n b')).trim() === '1', 'não passa do máximo');
  await clicar(p, '[data-a="troca-ok"]');
  ok(await num('pv') === 1 && await num('pea') === 43, 'PV fica em 1');
  await clicar(p, '.usar li:nth-child(4) [data-a="usar"]');
  ok(/1 PV/.test(await txt('#toast')) && !(await p.isVisible('.folha.aberta .sangra')), 'com 1 PV a Sangria não troca');
  await clicar(p, '.st-pv .st-num'); await clicar(p, '[data-a="valor-cheio"]');
  await clicar(p, '.st-pea .st-num'); await clicar(p, '[data-a="valor-cheio"]');

  // explicações (toque no ?)
  await clicar(p, '[data-a="ajuda"][data-v="g:cond"]');
  ok(await p.isVisible('.folha.aberta .ajs') && /Atordoado/.test(await txt('.ajs')) && /Reflexão Pré-Morte/.test(await txt('.ajs')), 'o ? das condições explica todas');
  await larguraOk('folha de explicação');
  await clicar(p, '.folha-x');
  await clicar(p, '[data-a="ajuda"][data-v="g:golpe"]');
  ok(/Flash Negro/.test(await txt('.ajs')), 'o ? do golpe explica o Flash Negro');
  await clicar(p, '.folha-x');
  // Flash Negro não é botão: o golpe sem alvo rola acerto e dano, e o 20 natural fortificado vira Flash Negro
  ok(await p.locator('[data-a="flash"]').count() === 0 && /sai sozinho/.test(await txt('.golpe .flash-n')), 'Flash Negro não é botão: o golpe explica quando ele sai');
  const idG = await p.evaluate(() => APP.rota().id);
  const danoG = await p.evaluate((i) => { window.__rg = Math.random; Math.random = () => 0.99; const d0 = JSON.parse(JSON.stringify(APP.ficha(i).d.dano)); APP.mexer(i, { 'd.combate.fort': 6 }); return d0; }, idG); await quadro(p);
  await clicar(p, '.golpe [data-a="golpe"][data-v="punho"]'); await quadro(p);
  const rG = await p.evaluate((i) => ({ r: APP.estado.ultima, flash: APP.c(i).flash }), idG);
  ok(/^Flash Negro/.test(rG.r.titulo) && /Acerto \(FÍS\)/.test(rG.r.texto) && rG.r.dano === rG.flash && rG.r.critico, 'soco fortificado sem alvo: o 20 natural vira Flash Negro (' + rG.r.dano + ')');
  ok(await p.evaluate((i) => APP.c(i).potencial && APP.ficha(i).d.almaVis.reforcar === true, idG) && /\+1 em todos/.test(await txt('.chip.pot')), 'primeiro Flash Negro: 120% de potencial e Visualização da alma');
  await clicar(p, '.folha-x');
  await p.evaluate((a) => { Math.random = window.__rg; APP.mexer(a.i, { 'd.combate.fort': 0, 'd.combate.potencial': null, 'd.almaVis.reforcar': false, 'd.almaVis.flash': null, 'd.dano': a.d }); }, { i: idG, d: danoG }); await quadro(p);
  await clicar(p, '.golpe [data-a="golpe"][data-v="punho"]'); await quadro(p);
  ok(await p.evaluate(() => /^Soco/.test(APP.estado.ultima.titulo) && /Acerto/.test(APP.estado.ultima.texto) && APP.estado.ultima.danoTxt.length > 0), 'soco sem alvo rola o acerto e o dano juntos');
  await clicar(p, '.folha-x');

  // aba Ficha (aberta pelo botão Editar ficha do topo)
  ok(/Editar ficha/.test(await txt('.ficha-topo .editar')), 'ficha já criada tem o botão Editar ficha');
  await clicar(p, '.ficha-topo .editar'); await quadro(p);
  ok(/\/ficha$/.test(p.url()) && await p.isVisible('.aba-corpo input[data-k="nome"]'), 'Editar ficha abre os campos pra mudar');
  ok(/Pronto/.test(await txt('.ficha-topo .editar')), 'editando, o botão vira Pronto');
  await larguraOk('aba Ficha');
  await clicar(p, '.at[data-key="at-fisico"] [data-n="1"]');
  ok(/36/.test(await txt('.tot.pv b')), 'Físico 3 dá PV 36');
  const nome = p.locator('input[data-k="nome"]');
  await nome.fill('');
  await nome.pressSequentially('Gal Teste', { delay: 15 });
  ok(await nome.inputValue() === 'Gal Teste' && await p.evaluate(() => document.activeElement.getAttribute('data-k')) === 'nome', 'digitar não perde texto nem foco');
  await p.waitForTimeout(600);
  const salvo = await p.evaluate(() => JSON.stringify(JSON.parse(localStorage.getItem('cam:db')).fichas));
  ok(/Gal Teste/.test(salvo), 'grava sozinho no aparelho');
  await p.selectOption('select[data-k="pec"]', 'seisolhos'); await quadro(p);
  ok(/\+40 PEA/.test(await txt('.resumos')), 'peculiaridade mostra o resumo');
  await p.selectOption('select[data-k="pec"]', 'nenhuma');

  // técnicas
  await aba('tecnicas');
  await larguraOk('aba Técnicas');
  await clicar(p, '[data-a="item-novo"][data-v="tecnicas"]');
  const nova = p.locator('details.tec[open]');
  ok(await nova.count() === 1, 'técnica nova já abre aberta');
  await nova.locator('[data-v$="lim.custo"][data-n="1"]').click(); await quadro(p);
  ok(/14 PEA/.test(await nova.locator('.tec-c').textContent()), 'limitação de custo sobe pra 14 PEA');
  ok(/5 PT de 1/.test(await txt('.aba-corpo')), 'avisa o PT gasto');
  ok(await nova.locator('input[data-k$=".pvCusto"]').isVisible() && await nova.locator('input[data-k$=".trocaPV"]').isVisible(), 'técnica tem os campos de PV perdido e troca');
  await clicar(p, 'details.tec[open] [data-a="ajuda"][data-v="g:lim"]');
  ok(/Exaustão/.test(await txt('.ajs')), 'o ? das limitações explica cada uma');
  await clicar(p, '.folha-x');

  // maestria
  await aba('maestria');
  await larguraOk('aba Maestria');
  await clicar(p, '.arvore [data-v="maestria.barreiras"][data-n="1"]');
  ok(/PM 1\/1|PM\s*1\s*\/\s*1/.test((await txt('.cartao .conta')).replace(/\s+/g, ' ')) || /Barreiras/.test(await txt('.pm-l')), 'nível de maestria gasta PM');
  await clicar(p, '.niveis li[data-v="m-barreiras-1"]');
  ok(await p.isVisible('.folha.aberta .ajs') && /Barreira Simples/.test(await txt('.folha .folha-t')), 'tocar no nível da maestria explica o nível');
  await clicar(p, '[data-a="ajuda-editar"]');
  await preencher(p, '#aj-txt', 'Regra da mesa de teste.');
  await clicar(p, '[data-a="ajuda-salvar"]');
  await p.waitForTimeout(100);
  ok(/Regra da mesa de teste/.test(await txt('.ajs')) && /do mestre/.test(await txt('.ajs')), 'o mestre completa a explicação');
  ok(/Regra da mesa de teste/.test(await p.evaluate(() => localStorage.getItem('cam:db'))), 'a explicação do mestre fica salva');
  await clicar(p, '[data-a="ajuda-editar"]');
  await clicar(p, '[data-a="ajuda-padrao"]');
  ok(!/Regra da mesa de teste/.test(await txt('.ajs')), 'voltar ao resumo padrão');
  await clicar(p, '.folha-x');

  // extras
  await aba('extras');
  await clicar(p, '[data-a="item-novo"][data-v="shikigamis"]');
  ok(/PV 12\/12/.test(await txt('.tec .tec-c')), 'shikigami simples começa com PV 12');
  await clicar(p, '[data-a="item-novo"][data-v="mechas"]');
  await larguraOk('aba Extras');

  // bolsa
  await aba('bolsa');
  await clicar(p, '[data-a="item-novo"][data-v="equip"]');
  await preencher(p, 'input[data-k$=".nome"]', 'Katana');
  await preencher(p, 'input[data-k$=".dado"]', '1d8');
  await p.waitForTimeout(100);
  await larguraOk('aba Bolsa');
  await aba('combate');
  ok(/Katana/.test(await txt('.golpe-bts')), 'arma da bolsa aparece no golpe');
  ok(await p.isVisible('.cartao :text("Invocações")'), 'shikigami aparece no combate');

  // tempo real entre abas do navegador
  const p2 = await abrir(await p.evaluate(() => location.hash));
  await clicar(p, '.st-pv [data-n="-1"]');
  await p2.waitForFunction(() => document.querySelector('.st-pv .st-num b').textContent.trim() === '35', null, { timeout: 3000 }).catch(() => { });
  ok((await p2.textContent('.st-pv .st-num b')).trim() === '35', 'outra aba vê o PV mudar');
  await p2.close();

  // mesa
  await p.goto(srv.url + '#/mesa');
  await p.waitForSelector('.mesa');
  await larguraOk('Mesa');
  await clicar(p, '[data-a="ini-todos"]');
  ok(await p.locator('.ini-i').count() === 1, 'jogador entra na iniciativa');
  await clicar(p, '[data-a="nova"][data-v="npc-maldicao"]');
  await p.waitForSelector('.ficha');
  await p.goto(srv.url + '#/mesa');
  await p.waitForSelector('.mc.npc');
  await clicar(p, '.mc.npc [data-a="ini-um"]');
  ok(await p.locator('.ini-i').count() === 2, 'maldição entra na iniciativa');
  await clicar(p, '[data-a="ini-prox"]');
  await clicar(p, '[data-a="ini-prox"]');
  ok(/rodada 2/.test(await txt('.ini-c .tit')), 'passa pra rodada 2');
  await clicar(p, '.mc:not(.npc) [data-a="st"][data-v="pv"][data-n="-5"]');
  ok(/30/.test(await txt('.mc:not(.npc) .mc-st b')), 'mestre tira PV pelo cartão');
  ok(await p.locator('.feed .rol').count() >= 2, 'rolagens aparecem na mesa');
  await preencher(p, 'textarea[data-mestre="texto"]', 'nota do mestre');
  await p.waitForTimeout(800);
  ok(/nota do mestre/.test(await p.evaluate(() => localStorage.getItem('cam:db'))), 'anotação do mestre salva');

  // vez de quem, alvo, DT e reação
  ok(await p.isVisible('.vez-b') && /Rodada 2/.test(await txt('.vez-b')), 'botão da vez aparece com a rodada');
  await clicar(p, '.vez-b');
  ok(await p.locator('.folha .ini-i').count() === 2 && await p.isVisible('.folha .ini-i.vez'), 'tocar na vez mostra a ordem e de quem é a vez');
  await larguraOk('folha da vez');
  await clicar(p, '.folha-x');
  const ids = await p.evaluate(() => { const f = APP.estado.fichas, k = Object.keys(f); return { pj: k.find((i) => f[i].tipo === 'pj'), npc: k.find((i) => f[i].tipo === 'npc') }; });
  await p.goto(srv.url + '#/f/' + ids.pj + '/combate');
  await p.waitForSelector('.alvo-cartao');
  ok(!(await p.locator('.alvo-c').count()) && /no mapa/.test(await txt('.alvo-cartao')), 'sem peça no mapa não tem alvo');
  const tksAlvo = await p.evaluate((i) => Promise.all([APP.banco.criarToken({ dono: 'local', ficha: i.pj, nome: 'PJ', foto: '', tipo: 'pj', x: 1, y: 1, tam: 1, oculto: false, em: 1 }),
    APP.banco.criarToken({ dono: 'local', ficha: i.npc, nome: 'NPC', foto: '', tipo: 'npc', x: 5, y: 1, tam: 1, oculto: false, em: 2 })]), ids);
  await p.waitForSelector('.alvo-c[data-v="' + ids.npc + '"]');
  ok(await p.locator('.alvo-c').count() === 1, 'alvo só de quem está no mapa, sem a própria ficha');
  await larguraOk('cartão do alvo');
  await clicar(p, '.alvo-c[data-v="' + ids.npc + '"]');
  const velNpc = await p.evaluate((i) => APP.c(i).vel, ids.npc);
  ok(Number((await txt('.dt-l b')).trim()) === velNpc && /velocidade/.test(await txt('.dt-l small')), 'alvo mostra a DT = velocidade dele (' + velNpc + ')');
  ok(/Testes contra/.test(await txt('.cartao:has(.at-bts) .tit')), 'com alvo, os testes viram ataque');
  await p.evaluate(() => { window.__r = Math.random; Math.random = () => 0.5; });
  await clicar(p, '.at-bt[data-v="fisico"]');
  const fis = await p.evaluate((i) => APP.c(i).attr.fisico, ids.pj);
  ok(/Ataque com Físico/.test(await txt('.res-tit')) && /contra .* DT \d+ · acertou/.test(await txt('.res-alvo')) === (12 + fis >= velNpc), 'ataque compara com a DT (' + (12 + fis) + ' contra ' + velNpc + ')');
  const at = await p.evaluate(() => Object.values(JSON.parse(localStorage.getItem('cam:db')).rolagens).sort((a, b) => b.em - a.em)[0]);
  ok(at.acao === 'ataque' && at.alvoId === ids.npc && at.dt === velNpc && at.ok === (at.total >= velNpc), 'ataque vai pra mesa com alvo e DT');
  await clicar(p, '.folha-x');
  await preencher(p, 'input[data-a-mudar="dt-outra"]', '3'); await p.dispatchEvent('input[data-a-mudar="dt-outra"]', 'change'); await quadro(p);
  ok((await txt('.dt-l b')).trim() === '3' && /mestre/.test(await txt('.dt-l small')), 'dá pra pôr outra DT');
  await clicar(p, '.at-bt[data-v="fisico"]');
  ok(/acertou/.test(await txt('.res-alvo')) && await p.isVisible('.folha .reage'), 'acertou: o alvo pode desviar ou bloquear');
  await clicar(p, '.folha [data-a="reagir"][data-v="desviar"]');
  const agiN = await p.evaluate((i) => APP.c(i).attr.agilidade, ids.npc);
  ok(/Desviar/.test(await txt('.res-tit')) && /contra o ataque de/.test(await txt('.res-alvo')), 'reação de desviar rola contra o ataque');
  const re = await p.evaluate(() => Object.values(JSON.parse(localStorage.getItem('cam:db')).rolagens).sort((a, b) => b.em - a.em)[0]);
  ok(re.acao === 'reacao' && re.ficha === ids.npc && re.ok === (12 + agiN >= 12 + fis), 'no empate a reação ganha (' + (12 + agiN) + ' contra ' + (12 + fis) + ')');
  await p.evaluate(() => { Math.random = window.__r; });
  await clicar(p, '.folha-x');
  await p.evaluate((i) => APP.set(i, 'cond.imobilizado', true), ids.npc); await quadro(p);
  await clicar(p, '.alvo-c[data-v="' + ids.npc + '"]');
  ok((await txt('.dt-l b')).trim() === '0' && /Imobilizado/.test(await txt('.alvo-cartao')), 'alvo Imobilizado: DT 0 e sem reação');
  await clicar(p, '.alvo-cartao [data-a="alvo"][data-v=""]');
  ok(!(await p.isVisible('.dt-l')) && /Testes/.test(await txt('.cartao:has(.at-bts) .tit')), 'Ninguém tira o alvo');
  await p.evaluate((i) => APP.set(i, 'cond.imobilizado', null), ids.npc);
  await p.evaluate((l) => Promise.all(l.map((t) => APP.banco.apagarToken(t))), tksAlvo);
  await p.goto(srv.url + '#/mesa');
  await p.waitForSelector('.mesa');

  // dados livres
  await clicar(p, '#flutua');
  await preencher(p, '#expr', '3d6+2');
  await clicar(p, '.folha button[type="submit"]');
  await p.waitForSelector('.res-tot');
  ok(/3d6/.test(await txt('.res-txt')), 'rolagem livre 3d6+2');

  await clicar(p, '.folha-x');

  // mapa
  await p.goto(srv.url + '#/mapa');
  await p.waitForSelector('.tab');
  await quadro(p);
  ok(await p.evaluate(() => { const i = document.querySelector('.tab-fundo'); return i.decode().then(() => APP.mapaAtual().molde === 'shibuya' && i.naturalWidth >= 1920, () => false); }), 'mapa abre no molde de Shibuya');
  await p.waitForFunction(() => document.querySelector('.tab-fundo').src !== MOLDES.url('shibuya'), null, { timeout: 4000 }).catch(() => { });
  ok(await p.evaluate(() => { const i = document.querySelector('.tab-fundo'); return i.src !== MOLDES.url('shibuya') && i.decode().then(() => i.naturalWidth >= 1920, () => false); }), 'fundo do molde vira imagem comum (mais leve)');
  await larguraOk('Mapa');
  ok(await p.evaluate(() => document.querySelector('.nav').getBoundingClientRect().left >= document.querySelector('.marca').getBoundingClientRect().right - 1), 'topo não encavala com o celular na barra');
  await clicar(p, '[data-a="tab-pecas"]');
  ok(await p.locator('.pc').count() === 2, 'folha mostra as fichas pra pôr no mapa');
  await clicar(p, '.pc >> nth=0');
  await p.waitForSelector('.tk');
  const tk = await p.evaluate(() => Object.keys(APP.estado.tokens)[0]);
  const t0 = await p.evaluate((id) => Object.assign({}, APP.estado.tokens[id]), tk);
  const zm = await p.evaluate(() => APP.vista.z);
  const bt = await p.locator('.tk').first().boundingBox();
  await p.mouse.move(bt.x + bt.width / 2, bt.y + bt.height / 2); await p.mouse.down();
  await p.mouse.move(bt.x + bt.width / 2, bt.y + bt.height / 2 + 3 * 64 * zm, { steps: 6 });
  const metros = await txt('.tab-m');
  ok(/^6 (de \d+(,5)? )?m$/.test(metros.trim()), 'régua mostra 6 m em 3 quadrados (' + metros.trim() + ')');
  await p.mouse.up(); await quadro(p); await p.waitForTimeout(100);
  const t1 = await p.evaluate((id) => JSON.parse(localStorage.getItem('cam:db')).tokens[id], tk);
  ok(t1.y === t0.y + 3 && t1.x === t0.x, 'peça encaixa 3 quadrados abaixo e salva');
  const v0 = await p.evaluate(() => Object.assign({}, APP.vista));
  await p.mouse.move(60, 400); await p.mouse.down(); await p.mouse.move(160, 460, { steps: 5 }); await p.mouse.up();
  const v1 = await p.evaluate(() => APP.vista);
  ok(Math.round(v1.x - v0.x) === 100 && Math.round(v1.y - v0.y) === 60, 'arrastar fora da peça move o mapa');
  await clicar(p, '.tk >> nth=0');
  ok(await p.isVisible('.tab-sel'), 'tocar na peça abre o painel');
  await larguraOk('Mapa com painel');
  await clicar(p, '[data-a="tk-tam"]');
  ok(await p.evaluate((id) => APP.estado.tokens[id].tam === 2, tk), 'peça muda de tamanho');
  await p.setInputFiles('input[data-arquivo="tk-foto"]', { name: 'f.png', mimeType: 'image/png', buffer: PNG });
  await p.waitForFunction((id) => (APP.estado.tokens[id].foto || '').indexOf('data:image/jpeg') === 0, tk, { timeout: 3000 }).catch(() => { });
  ok(await p.evaluate((id) => (APP.estado.tokens[id].foto || '').indexOf('data:image/jpeg') === 0, tk), 'foto da peça troca');
  ok(await p.evaluate((id) => (APP.ficha(APP.estado.tokens[id].ficha).d.foto || '').indexOf('data:image/jpeg') === 0, tk), 'foto vai pra ficha também');
  await clicar(p, '[data-a="tab-sel-x"]');
  await clicar(p, '[data-a="tab-pecas"]');
  await preencher(p, '#pc-nome', 'Carro');
  await clicar(p, '.pc-av button[type="submit"]');
  await p.waitForTimeout(150); await quadro(p);
  ok(await p.evaluate(() => Object.values(APP.estado.tokens).some((t) => t.tipo === 'peca' && t.nome === 'Carro')) && await p.locator('.tk').count() === 2, 'peça avulsa entra no mapa');

  // agir pelo mapa: tocar no NPC e atacar; acertou, o dano, a condição e o veneno entram sozinhos na ficha dele
  await clicar(p, '[data-a="tab-pecas"]');
  await clicar(p, '.pc >> nth=0');
  await p.waitForSelector('.tk-npc');
  ok(await p.evaluate(() => { const t = Object.values(APP.estado.tokens).find((x) => x.tipo === 'npc'); return t && t.dt === APP.c(t.ficha).vel && t.preso === false; }), 'peça do NPC leva a DT pra acertar');
  const tkNpc = await p.evaluate(() => Object.keys(APP.estado.tokens).find((k) => APP.estado.tokens[k].tipo === 'npc'));
  await p.evaluate(([a, b, pj]) => Promise.all([APP.banco.token(a, { x: 4, y: 4 }), APP.banco.token(b, { x: 6, y: 4 }), APP.set(pj, 'dano', { pv: 0, pea: 0, pe: 0 })]), [tk, tkNpc, ids.pj]);
  await p.evaluate((b) => { const s = document.querySelector('.tab').getBoundingClientRect(); APP.vista = { x: s.width / 2 - 6 * 64, y: 160 - 4 * 64, z: 1 }; APP.render(); }, tkNpc);
  await quadro(p); await p.waitForTimeout(300);
  const npcDb = async () => (await p.evaluate(() => JSON.parse(localStorage.getItem('cam:db')))).fichas[ids.npc];
  const pvNpc = () => p.evaluate((i) => APP.c(i).atual.pv, ids.npc);
  const pv0 = await pvNpc();
  await clicar(p, '.tk-npc');
  ok(await p.isVisible('.tab-sel .tp-agir') && /DT pra acertar/.test(await txt('.tp-dt')), 'tocar no NPC mostra o que dá pra fazer nele');
  ok(await p.locator('.tp-abas .seg-b').count() === 3 && /Atacar/.test(await txt('.tp-abas')) && /Físico/.test(await txt('.tp-abas')), 'abas Atacar, Técnica e Físico');
  await larguraOk('Mapa com agir');
  await p.evaluate(() => { window.__r = Math.random; Math.random = () => 0.99; });
  await clicar(p, '.tp-teste summary');
  await clicar(p, '.tp-agir .at-bt[data-v="teste:fisico"]');
  await p.waitForSelector('.palco-c');
  ok(/Ataque com Físico/.test(await txt('.palco-c')) && /Acertou/.test(await txt('.pl-res')) && !(await p.isVisible('.folha-corpo')), 'ataque pelo mapa aparece grande no meio, sem abrir a folha');
  ok(await p.locator('.tab-fx .fxm .fxm-rastro').count() === 1, 'rastro de quem atacou até o alvo no mapa');
  await larguraOk('Palco no mapa');
  const atM = await p.evaluate(() => Object.values(JSON.parse(localStorage.getItem('cam:db')).rolagens).sort((a, b) => b.em - a.em)[0]);
  ok(atM.acao === 'ataque' && atM.alvoId === ids.npc && atM.ok === true, 'ataque pelo mapa vai pra mesa com o alvo');
  ok(await p.isVisible('.palco-c .reage [data-a="reagir"]'), 'o NPC (do mestre) pode reagir no meio da tela');
  await clicar(p, '.palco-c [data-a="nao-reagir"]');
  await clicar(p, '.tp-agir [data-v="golpe:punho"]');
  await p.waitForFunction(() => /Soco/.test((document.querySelector('.palco-c:not(.sai)') || {}).textContent || ''));
  const soco = await p.evaluate(() => Object.values(JSON.parse(localStorage.getItem('cam:db')).rolagens).sort((a, b) => b.em - a.em)[0]);
  // 20 natural (dados no máximo): o soco sem fortificar dobra (crítico); a Liberação Máxima já dobra e não soma
  const socoMax = await p.evaluate((i) => { const c = APP.c(i), q = Number(c.desarmado.split('d')[0]); return q * 4 * 2; }, ids.pj);
  ok(await p.isVisible('.palco-c.t-impacto') && new RegExp(socoMax + ' de dano').test(await txt('.pl-dano')), 'soco rola acerto e dano juntos, com efeito de impacto (' + await txt('.pl-dano') + ')');
  ok(soco.acao === 'ataque' && soco.ok && soco.dano === socoMax && /d4/.test(soco.danoTxt), 'o golpe vai pra mesa com o dano (' + soco.dano + ', ' + soco.danoTxt + ')');
  ok(await pvNpc() === Math.max(0, pv0 - socoMax) && /levou o golpe/.test(await txt('.palco-c .reage')) && /Se der, desfaz/.test(await txt('.palco-c .reage')), 'o dano sai na hora do PV do NPC, e ele ainda pode reagir pra desfazer (' + pv0 + ' para ' + (await pvNpc()) + ')');
  await clicar(p, '.palco-c [data-a="nao-reagir"]'); await p.waitForTimeout(300);
  ok(await pvNpc() === Math.max(0, pv0 - socoMax) && Object.keys((await npcDb()).levou || {}).length === 1, 'deixar assim: fica o dano, uma vez só');
  const pvDepois1 = await pvNpc();
  await p.evaluate((i) => APP.mexer(i, { 'd.dano.pv': 0, 'd.cond.premorte': null }), ids.npc);
  const pvCheio = await pvNpc();
  await clicar(p, '.tp-agir [data-v="golpe:punho"]');
  await p.waitForFunction(() => !!document.querySelector('.palco-c:not(.sai) [data-a="reagir"][data-v="desviar"]'));
  const pvSoco2 = await pvNpc();
  await clicar(p, '.palco-c [data-a="reagir"][data-v="desviar"]'); await p.waitForTimeout(500);
  ok(pvSoco2 === Math.max(0, pvCheio - socoMax) && await pvNpc() === pvCheio && Object.values((await npcDb()).levou || {}).some((l) => l.v === -1) && !((await npcDb()).d.cond || {}).premorte, 'desviou: o golpe que já tinha entrado é desfeito (' + pvSoco2 + ' volta pra ' + (await pvNpc()) + ')');
  // Flash Negro pelo mapa: o NPC perde 5 PE, quem acertou recupera 5 e ganha o 120%; se o NPC desviar, os 5 PE voltam
  ok(!(await p.isVisible('.tp-agir [data-v="flash:"]')) && /sai sozinho/.test(await txt('.tp-agir .flash-n')), 'no mapa também não tem botão de Flash Negro');
  const fl0 = await p.evaluate((i) => { const f0 = APP.ficha(i.pj).d.combate.fort || 0, pe0 = (APP.ficha(i.pj).d.dano || {}).pe || 0, npe0 = (APP.ficha(i.npc).d.dano || {}).pe || 0; APP.mexer(i.pj, { 'd.combate.fort': 6, 'd.dano.pe': 6, 'd.combate.potencial': null, 'd.almaVis.flash': null }); APP.mexer(i.npc, { 'd.dano.pe': 0, 'd.dano.pv': 0 }); return { f0: f0, pe0: pe0, npe0: npe0, pe: APP.c(i.pj).atual.pe, flash: APP.c(i.pj).flash, npcPe: APP.c(i.npc).atual.pe }; }, ids);
  await quadro(p);
  await clicar(p, '.tp-agir [data-v="golpe:punho"]');
  await p.waitForFunction(() => /Flash Negro/.test((document.querySelector('.palco-c:not(.sai)') || {}).textContent || ''));
  const fl = await p.evaluate((i) => ({ r: Object.values(JSON.parse(localStorage.getItem('cam:db')).rolagens).sort((a, b) => b.em - a.em)[0], pe: APP.c(i.pj).atual.pe, pot: APP.c(i.pj).potencial, npcPe: APP.c(i.npc).atual.pe }), ids);
  ok(/^Flash Negro/.test(fl.r.titulo) && fl.r.ok && fl.r.dano === fl0.flash, 'soco fortificado com 20 natural vira Flash Negro com o dano do livro (' + fl.r.dano + ' = ' + fl0.flash + ')');
  ok(fl.pe === fl0.pe + 5 && fl.pot && fl.npcPe === fl0.npcPe - 5, 'Flash Negro: +5 PE em quem acertou, 120% de potencial e -5 PE no alvo (' + fl0.npcPe + ' para ' + fl.npcPe + ')');
  await clicar(p, '.palco-c [data-a="reagir"][data-v="desviar"]'); await p.waitForTimeout(500);
  ok(await p.evaluate((i) => APP.c(i.npc).atual.pe, ids) === fl0.npcPe, 'desviou do Flash Negro: os 5 PE do alvo voltam');
  await p.evaluate((i) => { APP.mexer(i.pj, { 'd.combate.fort': i.f0, 'd.combate.potencial': null, 'd.dano.pe': i.pe0 }); APP.mexer(i.npc, { 'd.dano.pe': i.npe0 }); }, Object.assign({ f0: fl0.f0, pe0: fl0.pe0, npe0: fl0.npe0 }, ids)); await quadro(p);
  await p.evaluate((a) => APP.mexer(a.i, { 'd.dano.pv': a.d }), { i: ids.npc, d: pvCheio - pvDepois1 }); await p.waitForTimeout(200);
  await clicar(p, '.tp-abas [data-v="tec"]');
  ok(await p.isVisible('.tp-agir .bt[disabled]:has-text("Espinhos")') && /só em alvo Imobilizado/.test(await txt('.tp-agir')), 'técnica que depende do alvo preso fica travada');
  // Vampirismo: a Prisão deste teste ganha 50% (quem prendeu recupera metade do PV que o preso perder)
  const idPrisao = await p.evaluate((i) => Object.keys(APP.ficha(i).d.tecnicas).find((k) => APP.ficha(i).d.tecnicas[k].nome === 'Prisão'), ids.pj);
  await p.evaluate((a) => APP.set(a.i, 'tecnicas.' + a.t + '.vamp', 50), { i: ids.pj, t: idPrisao });
  await clicar(p, '.tp-agir .bt:has-text("Prisão")');
  await p.waitForFunction(() => /Prisão/.test((document.querySelector('.palco-c:not(.sai)') || {}).textContent || ''));
  ok(await p.isVisible('.palco-c.t-corrente') && /Correntes prendem/.test(await txt('.pl-ef')), 'Prisão aparece com efeito de correntes e o texto dela');
  ok(/Imobilizado 4 turnos/.test(await txt('.pl-dano')) && /Veneno 2d10 por 4 turnos/.test(await txt('.pl-dano')), 'Prisão mostra Imobilizado e o veneno do Sangue Predador');
  await clicar(p, '.palco-c [data-a="nao-reagir"]'); await p.waitForTimeout(500);
  let nd = await npcDb();
  ok(nd.d.cond.imobilizado === true && nd.d.condT.imobilizado.t === 4 && /Prisão/.test(nd.d.condT.imobilizado.por), 'o NPC fica Imobilizado por 4 turnos, marcado de onde veio');
  ok(nd.d.condT.imobilizado.vamp === 50 && nd.d.condT.imobilizado.fid === ids.pj, 'Prisão com Vampirismo marca quem prendeu');
  ok(Object.values(nd.d.efeitos || {}).some((e) => e.nome === 'Veneno' && e.dado === '2d10' && e.t === 4), 'o veneno entra na ficha dele');
  await p.waitForFunction(() => Object.values(APP.estado.tokens).find((x) => x.tipo === 'npc').preso === true, null, { timeout: 3000 }).catch(() => { });
  ok(await p.evaluate(() => Object.values(APP.estado.tokens).find((x) => x.tipo === 'npc').preso === true) && await p.locator('.tk-npc.presa .tk-preso').count() === 1, 'a peça mostra que está presa');
  const pjDano = () => p.evaluate((i) => APP.ficha(i).d.dano.pv || 0, ids.pj);
  const vampDb = () => p.evaluate(() => Object.values(JSON.parse(localStorage.getItem('cam:db')).rolagens).filter((r) => r.acao === 'vamp').sort((a, b) => b.em - a.em));
  await p.evaluate((a) => { APP.mexer(a.npc, { 'd.dano.pv': 0 }); APP.mexer(a.pj, { 'd.dano.pv': Math.min(30, APP.c(a.pj).pv - 1) }); }, ids);
  const pvP0 = await pvNpc(), pj0 = await pjDano();
  await clicar(p, '.tp-agir .bt:has-text("Espinhos")'); await p.waitForTimeout(500);
  ok(!(await p.isVisible('.palco-c .reage [data-a="reagir"]')) && await pvNpc() === Math.max(0, pvP0 - 12), 'preso: não reage e o dano entra na hora (' + pvP0 + ' para ' + Math.max(0, pvP0 - 12) + ')');
  const dp1 = pvP0 - await pvNpc(), vp1 = (await vampDb())[0];
  ok(vp1 && vp1.dano === Math.floor(dp1 / 2) && vp1.ap === true && await pjDano() === pj0 - Math.floor(dp1 / 2) && /recupera \d+ PV/.test(await txt('#toast')), 'Vampirismo: o preso perdeu ' + dp1 + ' PV e quem prendeu recupera metade (' + (vp1 && vp1.dano) + ')');
  ok(/Espinhos/.test(await txt('.palco-c .pl-tit')), 'o Vampirismo não cobre o golpe no meio da tela');
  ok(/Imobilizado: não se move/.test(await p.evaluate((i) => { const f = APP.ficha(i); return 'Imobilizado: ' + (REGRAS.travas(f.d).mover ? 'não se move' : ''); }, ids.npc)), 'Imobilizado trava o movimento');
  ok(await p.evaluate((i) => APP.atacar(i.npc, i.pj, { tipo: 'golpe', qual: 'punho' }) === null, ids) && /não pode agir/.test(await txt('#toast')), 'Imobilizado não ataca');
  await clicar(p, '.tp-abas [data-v="fisico"]');
  ok(await p.locator('.tp-agir [data-v^="fisica:"]').count() === 3, 'ações físicas: empurrar, agarrar e derrubar');
  await clicar(p, '.tp-agir [data-v="fisica:empurrar"]'); await p.waitForTimeout(500);
  ok(await p.evaluate((b) => APP.estado.tokens[b].x > 6 && APP.estado.tokens[b].y === 4, tkNpc), 'empurrar joga a peça pra longe de quem empurrou');
  // turnos: no Próximo turno o veneno rola e a condição perde um turno
  await p.evaluate((i) => APP.mexer(i, { 'd.dano.pv': 0 }), ids.npc);
  const pvV = await pvNpc();
  await p.evaluate((npc) => { for (let i = 0; i < 6; i++) { const c = APP.estado.combate; if (c.rodada >= 3 && c.ordem[c.turno].id === npc) break; APP.acoes['ini-prox'](); } }, ids.npc);
  await p.waitForTimeout(600);
  nd = await npcDb();
  const ven = Object.values(nd.d.efeitos || {})[0];
  ok(ven && ven.t === 3 && await pvNpc() === Math.max(0, pvV - 20), 'Próximo turno: o veneno rola sozinho (2d10) e conta um turno');
  ok(nd.d.condT.imobilizado.t < 4, 'Próximo turno: o Imobilizado perde turno');
  const dp2 = pvV - await pvNpc(), v2 = (await vampDb())[0];
  ok(dp2 > 1 && v2 && v2.em !== vp1.em && v2.dano === Math.floor(dp2 / 2) && await p.evaluate(() => Object.values(JSON.parse(localStorage.getItem('cam:db')).rolagens).some((r) => /Sofreu Veneno/.test(r.titulo) && /recupera \d+ PV \(Vampirismo\)/.test(r.texto))), 'o veneno no preso também cura quem prendeu (' + dp2 + ' de veneno)');
  await p.evaluate((a) => { APP.mexer(a.npc, { 'd.dano.pv': 0 }); APP.mexer(a.pj, { 'd.dano.pv': 5 }); APP.status(a.npc, 'pv', -1); APP.status(a.npc, 'pv', -1); }, ids);
  ok(await pjDano() === 4, 'PV tirado na mão do preso também conta, e o meio PV fica guardado pro próximo');
  ok(await p.evaluate(() => Object.values(JSON.parse(localStorage.getItem('cam:db')).rolagens).some((r) => /Sofreu Veneno/.test(r.titulo))), 'o veneno aparece nas rolagens');
  ok(await p.evaluate(() => APP.fxDe({ titulo: 'Espinhos' }) === 'espinho' && APP.fxDe({ titulo: 'Sangria' }) === 'sangue' && APP.fxDe({ titulo: 'Esmagamento', acao: 'dano' }) === 'impacto' && APP.fxDe({ titulo: 'X', fx: 'gelo' }) === 'gelo'), 'tema do efeito sai do nome da habilidade');
  await p.evaluate(() => { Math.random = window.__r; });
  await clicar(p, '.palco-c');
  await p.waitForFunction(() => !document.querySelector('.palco-c'), null, { timeout: 2000 }).catch(() => { });
  ok(!(await p.isVisible('.palco-c')), 'tocar no aviso grande fecha');
  // a ficha do NPC mostra o que está travado e por quê
  await p.goto(srv.url + '#/f/' + ids.npc + '/combate'); await p.waitForSelector('.cds');
  ok(/Imobilizado/.test(await txt('.ficha .trava')) && /não ataca nem usa técnica/.test(await txt('.ficha .trava')) && /por Prisão/.test(await txt('.ficha .cds')) && /Veneno/.test(await txt('.ficha .cds')), 'a ficha dele mostra a condição, de onde veio e o veneno');
  await larguraOk('Condições com turnos');
  // Se soltar: não deu, continua preso; deu, sai na hora e a rolagem diz "se soltou" pra todos
  const dtSol = (await npcDb()).d.condT.imobilizado.dt;
  ok(/Se soltar\s*Físico contra \d+/.test(await txt('.ficha .trava')), 'Se soltar aparece junto do que está travado');
  await p.evaluate(() => { Math.random = () => 0; });
  await clicar(p, '.ficha .trava [data-a="soltar"]'); await p.waitForTimeout(300);
  ok((await npcDb()).d.cond.imobilizado === true && /continua Imobilizado/.test(await txt('#toast')) && /continua preso/.test(await txt('.folha-corpo .res-alvo')), 'Se soltar que não deu: continua preso e avisa');
  await clicar(p, '.folha-x');
  await p.evaluate(() => { Math.random = () => 0.999; });
  await clicar(p, '.ficha .trava [data-a="soltar"]'); await p.waitForTimeout(300);
  await p.evaluate(() => { Math.random = window.__r; });
  nd = await npcDb();
  const rSol = await p.evaluate(() => Object.values(JSON.parse(localStorage.getItem('cam:db')).rolagens).filter((r) => r.acao === 'soltar').sort((a, b) => b.em - a.em)[0]);
  ok(!nd.d.cond.imobilizado && !(nd.d.condT || {}).imobilizado && /conseguiu se soltar/.test(await txt('#toast')) && /se soltou/.test(await txt('.folha-corpo .res-alvo')), 'Se soltar que deu: sai do Imobilizado na hora (' + await txt('#toast') + ')');
  ok(rSol && rSol.ok === true && rSol.dt === dtSol && !(await p.isVisible('.ficha .trava')), 'a rolagem vai pra mesa com DT e "se soltou", e a trava some');
  await clicar(p, '.folha-x');
  // duas correntes: prender de novo quem já está preso soma uma, e precisa se soltar duas vezes.
  // Espinhos que giram nas correntes: dano todo turno, sem fim, enquanto estiver preso (e cura quem prendeu)
  await p.evaluate((a) => {
    const t = APP.estado.tokens[a.tk], o = { x: Math.round(t.x) + 1, y: Math.round(t.y) }; Object.assign(APP.estado.tokens[a.tkNpc], o); APP.banco.token(a.tkNpc, o);
    APP.mexer(a.npc, { 'd.efeitos': null, 'd.dano.pv': 0 }); APP.mexer(a.pj, { 'd.dano.pea': 0, 'd.dano.pv': 16, 'd.cond.premorte': null });
    const e = Object.keys(APP.ficha(a.pj).d.tecnicas).find((k) => APP.ficha(a.pj).d.tecnicas[k].nome === 'Espinhos');
    APP.mexer(a.pj, { ['d.tecnicas.' + e + '.contDado']: '2d6', ['d.tecnicas.' + e + '.contNome']: 'Espinhos', ['d.tecnicas.' + e + '.contAte']: 'imobilizado' });
    window.__esp = e; Math.random = () => 0.99;
  }, { tk, tkNpc, npc: ids.npc, pj: ids.pj });
  await p.evaluate((a) => APP.atacar(a.pj, a.npc, { tipo: 'tec', id: a.t }), { pj: ids.pj, npc: ids.npc, t: idPrisao }); await p.waitForTimeout(200);
  await p.evaluate((a) => APP.atacar(a.pj, a.npc, { tipo: 'tec', id: a.t }), { pj: ids.pj, npc: ids.npc, t: idPrisao }); await p.waitForTimeout(200);
  nd = await npcDb();
  ok(nd.d.cond.imobilizado === true && nd.d.condT.imobilizado.n === 2 && /Imobilizado 2 vezes/.test(await txt('#toast')), 'Prisão duas vezes: o alvo fica preso 2 vezes (' + await txt('#toast') + ')');
  ok(Object.values(nd.d.efeitos || {}).filter((e) => e.nome === 'Veneno').length === 2 && nd.d.condT.imobilizado.vamp === 50, 'cada corrente põe o seu veneno, e o Vampirismo continua');
  await p.evaluate((a) => APP.atacar(a.pj, a.npc, { tipo: 'tec', id: window.__esp }), { pj: ids.pj, npc: ids.npc }); await p.waitForTimeout(200);
  nd = await npcDb();
  const esp = Object.values(nd.d.efeitos || {}).find((e) => e.nome === 'Espinhos');
  ok(esp && esp.ate === 'imobilizado' && !esp.t && /Espinhos 2d6 por turno enquanto Imobilizado/.test(await txt('#toast')), 'Espinhos ficam nas correntes: dano por turno enquanto estiver preso');
  if (await p.isVisible('.palco-c')) await clicar(p, '.palco-c');
  await p.goto(srv.url + '#/f/' + ids.npc + '/combate'); await p.waitForSelector('.ficha .trava');
  if (await p.isVisible('.folha-x')) await clicar(p, '.folha-x');
  ok(/2 vezes/.test(await txt('.ficha .cds .tag.cam')) && /Se soltar \(falta 2\)/.test(await txt('.ficha .trava')) && /Enquanto estiver Imobilizado/.test(await txt('.ficha .cds')), 'a ficha mostra preso 2 vezes, o Se soltar com quantas faltam e os Espinhos');
  await larguraOk('Duas correntes');
  // Próximo turno: os espinhos rolam e não acabam
  await p.evaluate((i) => APP.mexer(i, { 'd.dano.pv': 0, 'd.cond.premorte': null }), ids.npc);
  const pvE0 = await pvNpc(), pjE0 = await pjDano();
  await p.evaluate((npc) => APP.tique({ rodada: 99, turno: 0, ordem: [{ id: npc }] }, { rodada: 98 }), ids.npc); await p.waitForTimeout(300);
  nd = await npcDb();
  const rEsp = await p.evaluate(() => Object.values(JSON.parse(localStorage.getItem('cam:db')).rolagens).filter((r) => /Sofreu/.test(r.titulo)).sort((a, b) => b.em - a.em)[0]);
  ok(Object.values(nd.d.efeitos || {}).some((e) => e.nome === 'Espinhos' && e.ate === 'imobilizado') && /Espinhos: 2d6/.test(rEsp.texto) && await pvNpc() < pvE0 && await pjDano() < pjE0, 'turno novo: os espinhos rolam, continuam e curam quem prendeu (' + rEsp.texto.slice(0, 120) + ')');
  // Se soltar: a primeira tira uma corrente, a segunda solta de vez e os espinhos caem junto
  if (await p.isVisible('.palco-c')) await clicar(p, '.palco-c');
  await p.waitForFunction(() => !document.querySelector('.palco-c'), null, { timeout: 2000 }).catch(() => { });
  await p.evaluate(() => { Math.random = () => 0.999; });
  await clicar(p, '.ficha .trava [data-a="soltar"]'); await p.waitForTimeout(300);
  nd = await npcDb();
  const rSol2 = await p.evaluate(() => Object.values(JSON.parse(localStorage.getItem('cam:db')).rolagens).filter((r) => r.acao === 'soltar').sort((a, b) => b.em - a.em)[0]);
  ok(nd.d.cond.imobilizado === true && nd.d.condT.imobilizado.n === 1 && /se soltou de uma/.test(await txt('#toast')) && rSol2.ok && rSol2.condT === 1 && /soltou uma, falta 1/.test(await txt('.folha-corpo .res-alvo')), 'Se soltar com 2 correntes: sai de uma e continua preso (' + await txt('#toast') + ')');
  await clicar(p, '.folha-x');
  ok(!(await p.isVisible('.ficha .cds .tag.cam')) && /Se soltar\s*Físico/.test(await txt('.ficha .trava')), 'falta uma: some o "2 vezes"');
  await clicar(p, '.ficha .trava [data-a="soltar"]'); await p.waitForTimeout(300);
  await p.evaluate(() => { Math.random = window.__r; });
  nd = await npcDb();
  ok(!nd.d.cond.imobilizado && !Object.values(nd.d.efeitos || {}).some((e) => e.nome === 'Espinhos') && Object.values(nd.d.efeitos || {}).some((e) => e.nome === 'Veneno'), 'solto de vez: os espinhos caem junto, o veneno continua até acabar');
  await clicar(p, '.folha-x');
  await p.evaluate((i) => APP.mexer(i, { 'd.cond.imobilizado': null, 'd.condT': null, 'd.efeitos': null, 'd.dano.pv': 0 }), ids.npc);
  // ficha pronta em arquivo: carregar numa ficha que já existe troca os dados, mas fica o dono e o combate de agora
  const idTmp = await p.evaluate(() => APP.novaFicha('pj', Object.assign(REGRAS.nova('pj'), { nome: 'Velha Teste' })));
  await p.evaluate((i) => APP.mexer(i, { 'd.dano.pv': 3, 'd.cond.caido': true }), idTmp);
  const donoTmp = await p.evaluate((i) => APP.ficha(i).dono, idTmp);
  await p.goto(srv.url + '#/f/' + idTmp + '/ficha'); await p.waitForSelector('input[data-arquivo="carregar"]', { state: 'attached' });
  await p.setInputFiles('input[data-arquivo="carregar"]', { name: 'pronta.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ camellia: 1, tipo: 'pj', d: { nome: 'Pronta Teste', attr: { jujutsu: 3, fisico: 1 }, tecnicas: { x: { nome: 'Golpe Teste', dado: '1d6', o: 0 } }, dano: { pv: 0 } } })) });
  await p.waitForSelector('.folha [data-a="carregar-ok"]');
  ok(/Pronta Teste/.test(await txt('.folha-corpo')), 'carregar arquivo pede confirmação com o nome da ficha pronta');
  await clicar(p, '.folha [data-a="carregar-ok"]'); await p.waitForTimeout(300);
  const tmp = await p.evaluate((i) => { const f = JSON.parse(localStorage.getItem('cam:db')).fichas[i]; return { nome: f.d.nome, dono: f.dono, pv: f.d.dano.pv, caido: f.d.cond && f.d.cond.caido, tec: Object.values(f.d.tecnicas || {}).map((t) => t.nome).join() }; }, idTmp);
  ok(tmp.nome === 'Pronta Teste' && tmp.tec === 'Golpe Teste' && tmp.dono === donoTmp && tmp.pv === 3 && tmp.caido === true, 'a ficha vira a do arquivo, com o mesmo dono e o PV e as condições de agora');
  if (await p.isVisible('.folha-x')) await clicar(p, '.folha-x');
  await p.evaluate((i) => APP.banco.apagar(i), idTmp);
  // fichas antigas: o site lê a descrição das técnicas e atualiza com um toque
  await p.goto(srv.url + '#/f/' + ids.pj + '/combate'); await p.waitForSelector('.ficha[data-f="' + ids.pj + '"] .cartao.atualizar', { timeout: 3000 }).catch(() => { });
  ok(await p.isVisible('.cartao.atualizar') && /Prisão: aplica Imobilizado/.test(await txt('.cartao.atualizar')), 'ficha antiga mostra o que dá pra atualizar (' + (await p.isVisible('.cartao.atualizar') ? await txt('.cartao.atualizar') : 'sem cartão') + ')');
  await p.goto(srv.url + '#/f/' + ids.pj + '/tecnicas'); await p.waitForSelector('.tec');
  ok(await p.locator('.no-alvo').count() >= 4 && /Lido da descrição/.test(await txt('.tec:has-text("Prisão") .no-alvo')), 'cada técnica tem o bloco No alvo, com o que foi lido da descrição (' + await p.locator('.no-alvo').count() + ': ' + await txt('.tec:has-text("Prisão") .no-alvo') + ')');
  await p.goto(srv.url + '#/mesa'); await p.waitForSelector('.cartao.conferir');
  ok(/Prisão: aplica Imobilizado/.test(await txt('.cartao.conferir')) && /Veneno 2d10 por turno, 4 turnos/.test(await txt('.cartao.conferir')) && /Espinhos: só funciona em alvo Imobilizado/.test(await txt('.cartao.conferir')), 'Mesa: conferir fichas mostra o que atualizar em cada uma');
  await larguraOk('Conferir fichas');
  await clicar(p, '[data-a="fichas-atualizar"]'); await p.waitForTimeout(700);
  const tecs = Object.values((await p.evaluate(() => JSON.parse(localStorage.getItem('cam:db')))).fichas[ids.pj].d.tecnicas);
  const tP = tecs.find((t) => t.nome === 'Prisão'), tE = tecs.find((t) => t.nome === 'Espinhos');
  ok(tP.cond === 'imobilizado' && tP.contDado === '2d10' && tP.contT === 4 && tP.contNome === 'Veneno' && tE.precisa === 'imobilizado', 'Atualizar grava nas técnicas o que foi lido');
  ok(/em dia/.test(await txt('.cartao.conferir')), 'depois de atualizar, tudo em dia');
  // daqui pra frente o NPC fica do lado do personagem (o ataque agora confere o alcance)
  const pertoDoPj = () => p.evaluate((a) => { const t = APP.estado.tokens[a.pj], o = { x: Math.round(t.x) + 1, y: Math.round(t.y) }; Object.assign(APP.estado.tokens[a.npc], o); return APP.banco.token(a.npc, o); }, { pj: tk, npc: tkNpc });
  await pertoDoPj();
  // técnica que protege (anula técnica de Jujutsu) e técnica que deixa Anulado (não usa técnica)
  await p.evaluate((i) => {
    APP.set(i.pj, 'dano', { pv: 0, pea: 0, pe: 0 });
    APP.mexer(i.npc, { 'd.ajuste.pea': 60, 'd.ajuste.pv': 60, 'd.dano.pea': 0, 'd.dano.pv': 0, 'd.cond.premorte': null, 'd.tecnicas.arm': { nome: 'Armadura Teste', efeitos: 'Protege quem usa.', texto: 'Uma armadura que anula ataques de Jujutsu. Dura até ele desligar.', duracao: 0, nEfeitos: 1, lim: { drenagem: 1 }, o: 1 },
      'd.tecnicas.orb': { nome: 'Orbe Teste', efeitos: 'Anula quaisquer ataques quando entra em contato.', texto: 'Ao tocar o ataque, é desfeita.', duracao: 2, nEfeitos: 1, o: 2 } });
    APP.mexer(i.pj, { 'd.tecnicas.cmp': { nome: 'Campo Teste', efeitos: 'Incapacitação de utilizar Técnica Inata e outras habilidades de Jujutsu', dado: '1d6', nEfeitos: 1, o: 9 } });
  }, ids);
  await p.waitForTimeout(500);
  ok(await p.evaluate((i) => { const d = APP.ficha(i.npc).d, e = APP.ficha(i.pj).d; const a = REGRAS.tecAlvo(d.tecnicas.arm, d), o = REGRAS.tecAlvo(d.tecnicas.orb, d), c = REGRAS.tecAlvo(e.tecnicas.cmp, e);
    return a.uso === 'protege' && !a.ataque && o.uso === 'protege' && o.protUsos === 1 && c.ataque && c.cond === 'anulado'; }, ids), 'lê da descrição: armadura e orbe protegem, campo deixa Anulado');
  await p.goto(srv.url + '#/f/' + ids.npc + '/combate'); await p.waitForSelector('.ficha [data-a="usar"][data-v="arm"]');
  await clicar(p, '.ficha [data-a="usar"][data-v="arm"]'); await p.waitForTimeout(500);
  ok(await p.isVisible('.ficha .cd-i.pr') && /Armadura Teste/.test(await txt('.ficha .cd-i.pr')) && /até desligar/.test(await txt('.ficha .cd-i.pr')), 'Usar a armadura deixa ela ligada na ficha');
  const prisao = await p.evaluate((i) => { const m = APP.ficha(i).d.tecnicas; return Object.keys(m).find((k) => m[k].nome === 'Prisão'); }, ids.pj);
  await p.evaluate(() => { window.__r = Math.random; Math.random = () => 0.99; });
  await p.evaluate((a) => APP.atacar(a.pj, a.npc, { tipo: 'tec', id: a.t }), { pj: ids.pj, npc: ids.npc, t: prisao }); await p.waitForTimeout(500);
  nd = await npcDb();
  ok(!(nd.d.cond || {}).imobilizado && Object.values(nd.levou || {}).some((l) => l.v === -2 && l.p === 'Armadura Teste') && nd.d.protecao && nd.d.protecao.arm, 'a armadura anula a Prisão sozinha e continua ligada');
  ok(/anulou/.test(await txt('#toast')), 'avisa que anulou');
  const socoA = await p.evaluate((a) => { const r = APP.atacar(a.pj, a.npc, { tipo: 'golpe', qual: 'punho' }); const pend = APP.pendente(r); APP.acoes['nao-reagir'](null, APP.marca(r)); return { tec: !!r.tec, pend: pend }; }, { pj: ids.pj, npc: ids.npc });
  await p.waitForTimeout(400);
  ok(socoA.pend && !socoA.tec && Object.values((await npcDb()).levou || {}).some((l) => l.v > 0), 'soco não é técnica: passa pela armadura');
  // Drenagem: ligada, gasta PEA no turno de quem usa; sem PEA, desliga
  const peaA = await p.evaluate((i) => APP.c(i).atual.pea, ids.npc);
  await p.evaluate((npc) => APP.tique({ rodada: 50, turno: 0, ordem: [{ id: npc }] }, { rodada: 50, turno: 1 }), ids.npc); await p.waitForTimeout(200);
  ok(await p.evaluate((i) => APP.c(i).atual.pea, ids.npc) === peaA - 2 && /drenagem/.test(await txt('#toast')) && /Gasta 2 PEA por turno/.test(await txt('.ficha .cd-i.pr')), 'armadura com Drenagem gasta 2 PEA no turno de quem usa (' + await txt('#toast') + ')');
  await p.evaluate((i) => APP.mexer(i, { 'd.dano.pea': APP.c(i).pea - 1 }), ids.npc);
  await p.evaluate((npc) => APP.tique({ rodada: 51, turno: 0, ordem: [{ id: npc }] }, { rodada: 51, turno: 1 }), ids.npc); await p.waitForTimeout(200);
  ok(!((await npcDb()).d.protecao || {}).arm && /acabou a energia/.test(await txt('#toast')), 'sem PEA pra drenagem, a armadura desliga sozinha');
  await p.evaluate((i) => APP.mexer(i, { 'd.dano.pea': 0 }), ids.npc);
  await clicar(p, '.ficha [data-a="usar"][data-v="orb"]'); await p.waitForTimeout(500);
  ok(/uma vez/.test(await txt('.ficha .cd-i.pr')) && /6 turnos/.test(await txt('.ficha .cd-i.pr')), 'a orbe anula uma vez, pela duração da técnica');
  await p.evaluate((a) => APP.atacar(a.pj, a.npc, { tipo: 'tec', id: a.t }), { pj: ids.pj, npc: ids.npc, t: prisao }); await p.waitForTimeout(500);
  nd = await npcDb();
  ok(!(nd.d.cond || {}).imobilizado && !(nd.d.protecao || {}).orb, 'a orbe anula a Prisão e se desfaz');
  await p.evaluate((a) => { const r = APP.atacar(a.pj, a.npc, { tipo: 'tec', id: 'cmp' }); APP.acoes['nao-reagir'](null, APP.marca(r)); }, { pj: ids.pj, npc: ids.npc }); await p.waitForTimeout(500);
  await p.evaluate(() => { Math.random = window.__r; });
  nd = await npcDb();
  ok(nd.d.cond.anulado === true && await p.evaluate((i) => { const t = REGRAS.travas(APP.ficha(i).d); return t.tec && !t.agir && !t.mover; }, ids.npc), 'o campo deixa o NPC Anulado: sem técnica, mas anda e soca');
  ok(/não usa técnica/.test(await txt('.ficha .trava')), 'a ficha mostra que ele não usa técnica');
  await clicar(p, '.ficha [data-a="usar"][data-v="arm"]');
  ok(/não pode usar técnica/.test(await txt('#toast')) && !((await npcDb()).d.protecao || {}).arm, 'Anulado não liga a armadura');
  await p.evaluate((i) => { APP.mexer(i.npc, { 'd.ajuste.pea': 0, 'd.ajuste.pv': 0, 'd.dano.pea': 0, 'd.tecnicas.arm': null, 'd.tecnicas.orb': null, 'd.cond.anulado': null, 'd.condT': null, 'd.protecao': null, 'd.dano.pv': 0 }); APP.mexer(i.pj, { 'd.tecnicas.cmp': null }); APP.set(i.pj, 'dano', { pv: 0, pea: 0, pe: 0 }); }, ids);
  await p.waitForTimeout(500);
  // peça sem ficha (peça avulsa com foto): a condição fica na peça e avisa que não tem PV
  const tkAv = await p.evaluate((k) => { const t = APP.estado.tokens[k]; return APP.banco.criarToken({ dono: APP.estado.user.uid, ficha: '', nome: 'Guerreiro', foto: '', tipo: 'peca', x: Math.round(t.x), y: Math.round(t.y) + 1, tam: 1, oculto: false, em: Date.now() }); }, tk);
  await p.waitForFunction((k) => !!APP.estado.tokens[k], tkAv);
  await p.evaluate(() => { window.__r = Math.random; Math.random = () => 0.99; });
  await p.evaluate((a) => APP.atacar(a.pj, 'tk:' + a.tk, { tipo: 'tec', id: a.t }), { pj: ids.pj, tk: tkAv, t: prisao }); await p.waitForTimeout(400);
  await p.evaluate(() => { Math.random = window.__r; });
  const tAv = await p.evaluate((k) => JSON.parse(localStorage.getItem('cam:db')).tokens[k], tkAv);
  ok(tAv.cond && tAv.cond.imobilizado && tAv.cond.imobilizado.t === 4 && tAv.preso === true && tAv.dt === 0 && /sem ficha/.test(await txt('#toast')), 'peça sem ficha fica Imobilizada na hora e avisa que não tem PV');
  await p.evaluate((k) => APP.acoes['tk-cond-tirar']('imobilizado', k), tkAv); await p.waitForTimeout(300);
  ok(await p.evaluate((k) => { const t = JSON.parse(localStorage.getItem('cam:db')).tokens[k]; return !t.cond.imobilizado && t.preso === false; }, tkAv), 'o mestre tira a condição da peça');
  await p.evaluate((k) => APP.banco.apagarToken(k), tkAv);
  await p.goto(srv.url + '#/mapa'); await p.waitForSelector('.tab'); await quadro(p);
  await clicar(p, '[data-a="tab-sel-x"]');
  // alcance, mira pelo próprio personagem, área que joga pra borda e defesa que devolve o golpe
  const dbM = () => p.evaluate(() => JSON.parse(localStorage.getItem('cam:db')));
  const pos = (k, x, y) => p.evaluate((a) => { Object.assign(APP.estado.tokens[a.k], { x: a.x, y: a.y, tam: 1 }); return APP.banco.token(a.k, { x: a.x, y: a.y, tam: 1 }); }, { k, x, y });
  const semFolha = async () => { if (await p.isVisible('.folha-x')) await clicar(p, '.folha-x'); };
  const ultRol = async (re) => Object.values((await dbM()).rolagens).filter((r) => re.test(r.titulo)).sort((a, b) => b.em - a.em);
  await p.evaluate((i) => { APP.set(i.pj, 'dano', { pv: 0, pea: 0, pe: 0 }); APP.mexer(i.npc, { 'd.cond.imobilizado': null, 'd.condT': null, 'd.efeitos': null, 'd.dano.pv': 0 }); }, ids);
  await pos(tk, 5, 5); await pos(tkNpc, 12, 5); await quadro(p);
  ok(await p.evaluate((a) => APP.atacar(a.pj, a.npc, { tipo: 'tec', id: a.t }) === null, { pj: ids.pj, npc: ids.npc, t: prisao }) && /está a 14 m, alcance 4 m/.test(await txt('#toast')), 'longe do alcance: não ataca e diz a distância (' + await txt('#toast') + ')');
  await clicar(p, '.tk[data-tk="' + tkNpc + '"]');
  await clicar(p, '.tp-abas [data-v="tec"]');
  ok(await p.isVisible('.tp-agir .bt[disabled]:has-text("Prisão")') && /longe: 14 m/.test(await txt('.tp-agir')), 'tocando no alvo longe, a técnica fica apagada com a distância');
  await clicar(p, '[data-a="tab-sel-x"]');
  await clicar(p, '.tk[data-tk="' + tk + '"]');
  if (await p.isVisible('[data-a="agir-modo"][data-v="com"]')) await clicar(p, '[data-a="agir-modo"][data-v="com"]');
  ok(await p.isVisible('.tp-meu') && /Escolha o que/.test(await txt('.tp-meu')), 'tocar no próprio personagem mostra o que ele pode fazer');
  await clicar(p, '.tp-meu .tp-abas [data-v="tec"]');
  ok(/Prisão[^]*4 m/.test(await txt('.tp-meu')), 'cada técnica mostra o alcance');
  await larguraOk('Agir com o personagem');
  await clicar(p, '.tp-meu [data-a="mira"][data-v="usar:' + prisao + '"]');
  ok(await p.isVisible('.mira-bar') && await p.locator('.tk.mira-nao[data-tk="' + tkNpc + '"]').count() === 1 && /Ninguém no alcance/.test(await txt('.mira-bar')), 'escolhida a Prisão, o mapa apaga quem está longe');
  await clicar(p, '.tk[data-tk="' + tkNpc + '"]');
  ok(/longe/.test(await txt('#toast')) && await p.isVisible('.mira-bar'), 'tocar em quem está longe diz por quê');
  await pos(tkNpc, 6, 5); await quadro(p);
  ok(await p.locator('.tk.mira-ok[data-tk="' + tkNpc + '"]').count() === 1 && await p.isVisible('.mira-anel'), 'chegou perto: o alvo acende e o alcance aparece em volta');
  await larguraOk('Mira no mapa');
  await p.evaluate(() => { window.__r = Math.random; Math.random = () => 0.99; });
  await clicar(p, '.tk[data-tk="' + tkNpc + '"]'); await p.waitForTimeout(400);
  const rMira = (await ultRol(/^Prisão$/))[0];
  ok(rMira && rMira.alvoId === ids.npc && rMira.ok && !(await p.isVisible('.mira-bar')) && (await npcDb()).d.cond.imobilizado === true, 'tocar no alvo aceso usa a Prisão nele');
  if (await p.isVisible('.palco-c')) { await clicar(p, '.palco-c'); await p.waitForFunction(() => !document.querySelector('.palco-c'), null, { timeout: 2000 }).catch(() => { }); }
  // área em volta de quem usa: pega quem está dentro e joga até a borda
  const tkG = await p.evaluate(() => APP.banco.criarToken({ dono: APP.estado.user.uid, ficha: '', nome: 'Guerreiro', foto: '', tipo: 'peca', x: 5, y: 7, tam: 1, oculto: false, em: Date.now() }));
  const tkL = await p.evaluate(() => APP.banco.criarToken({ dono: APP.estado.user.uid, ficha: '', nome: 'Longe', foto: '', tipo: 'peca', x: 15, y: 5, tam: 1, oculto: false, em: Date.now() }));
  await p.evaluate((i) => { APP.set(i, 'dano', { pv: 0, pea: 0, pe: 0 }); APP.mexer(i, { 'd.tecnicas.are': { nome: 'Onda Teste', efeitos: 'Dano em área', texto: 'Ele fica no centro de um campo de 6 metros e todos são arremessados para as bordas do campo.', dado: '1d6', nEfeitos: 1, o: 10 } }); }, ids.pj);
  await p.waitForFunction((k) => !!APP.estado.tokens[k], tkL);
  await clicar(p, '.tk[data-tk="' + tk + '"]');
  if (await p.isVisible('[data-a="agir-modo"][data-v="com"]')) await clicar(p, '[data-a="agir-modo"][data-v="com"]');
  await clicar(p, '.tp-meu .tp-abas [data-v="tec"]');
  ok(/Onda Teste[^]*área 6 m em volta/.test(await txt('.tp-meu')), 'técnica em área mostra o tamanho da área');
  await clicar(p, '.tp-meu [data-a="mira"][data-v="usar:are"]'); await p.waitForTimeout(500);
  const rA = await ultRol(/^Onda Teste$/), alvosA = rA.map((r) => r.alvoId).sort();
  ok(rA.length === 2 && alvosA.indexOf(ids.npc) >= 0 && alvosA.indexOf('tk:' + tkG) >= 0 && /Área: /.test(await txt('.palco-c')), 'área pega quem está dentro e não quem está longe (' + alvosA.join(', ') + ')');
  ok(await p.evaluate((a) => APP.estado.tokens[a.n].x === 8 && APP.estado.tokens[a.g].y === 8, { n: tkNpc, g: tkG }), 'cada um vai parar na borda da área');
  await p.evaluate(() => { Math.random = window.__r; });
  if (await p.isVisible('.palco-c [data-a="nao-reagir"]')) await clicar(p, '.palco-c [data-a="nao-reagir"]');
  if (await p.isVisible('.palco-c')) { await clicar(p, '.palco-c'); await p.waitForFunction(() => !document.querySelector('.palco-c'), null, { timeout: 2000 }).catch(() => { }); }
  await p.evaluate((a) => { APP.banco.apagarToken(a.g); APP.banco.apagarToken(a.l); }, { g: tkG, l: tkL });
  // defesa que anula qualquer golpe e devolve em quem atacou; e a que deixa quem usa Sangrando
  await pos(tkNpc, 6, 5);
  await p.evaluate((i) => { APP.mexer(i.npc, { 'd.cond.imobilizado': null, 'd.condT': null, 'd.efeitos': null, 'd.dano.pv': 0, 'd.ajuste.pea': 60, 'd.dano.pea': 0,
    'd.tecnicas.cru': { nome: 'Cruz Teste', efeitos: 'Anulação do Golpe.', texto: 'Ao levar um golpe, o causador do dano será prensado no chão, além do dano ser anulado.', dado: '2d6', nEfeitos: 1, o: 3 },
    'd.tecnicas.dsv': { nome: 'Desvio Teste', efeitos: 'Sangramento (no usuário por 1 turno).', texto: 'Desvia de golpes e projéteis por 3 segundos.', nEfeitos: 1, o: 4 } }); APP.mexer(i.pj, { 'd.tecnicas.are': null }); }, ids);
  await p.goto(srv.url + '#/f/' + ids.npc + '/combate'); await p.waitForSelector('.ficha [data-a="usar"][data-v="cru"]');
  await clicar(p, '.ficha [data-a="usar"][data-v="cru"]'); await p.waitForTimeout(300); await semFolha();
  ok(/Anula qualquer golpe[^]*devolta|Anula qualquer golpe[^]*de volta/.test(await txt('.ficha .cd-i.pr')), 'a defesa ligada diz que anula qualquer golpe e devolve');
  await p.evaluate(() => { window.__r = Math.random; Math.random = () => 0.99; });
  await p.evaluate((a) => APP.atacar(a.pj, a.npc, { tipo: 'golpe', qual: 'punho' }), { pj: ids.pj, npc: ids.npc }); await p.waitForTimeout(500);
  await p.evaluate(() => { Math.random = window.__r; });
  await semFolha();
  const pjD = (await dbM()).fichas[ids.pj], ndC = await npcDb();
  ok(Object.values(ndC.levou || {}).some((l) => l.v === -2 && l.p === 'Cruz Teste') && !(ndC.d.protecao || {}).cru, 'soco também é anulado pela defesa de qualquer golpe (uma vez)');
  ok(pjD.d.cond && pjD.d.cond.imobilizado && pjD.d.dano.pv === 12 && (await ultRol(/Cruz Teste: contra-ataque/)).length === 1, 'quem atacou leva o dano de volta e fica Imobilizado');
  await clicar(p, '.ficha [data-a="usar"][data-v="dsv"]'); await p.waitForTimeout(300);
  ok(await p.evaluate((i) => { const d = APP.ficha(i).d; return d.cond.sangrando === true && d.condT.sangrando.t === 1 && !!d.protecao.dsv.tudo; }, ids.npc), 'usar a defesa que custa sangue deixa quem usa Sangrando por 1 turno');
  await p.evaluate((i) => { APP.mexer(i.npc, { 'd.tecnicas.cru': null, 'd.tecnicas.dsv': null, 'd.protecao': null, 'd.cond.sangrando': null, 'd.condT': null, 'd.ajuste.pea': 0, 'd.dano.pea': 0 }); APP.mexer(i.pj, { 'd.cond.imobilizado': null, 'd.condT': null }); APP.set(i.pj, 'dano', { pv: 0, pea: 0, pe: 0 }); }, ids);
  // livro: Derrubado baixa 3 da Velocidade (a DT) e sai com Levantar; Sangrando sai com Estabilizar (Intelecto 16); Queimando e Sangrando tiram 2d6 no começo da vez
  await semFolha();
  const velN = await p.evaluate((i) => APP.c(i).vel, ids.npc);
  await p.evaluate((i) => APP.mexer(i, { 'd.dano.pv': 0, 'd.cond.caido': true, 'd.cond.sangrando': true, 'd.condT.sangrando': { t: 0, de: 'Teste', por: 'Corte', dt: 0, desde: 1 },
    'd.cond.queimando': true, 'd.condT.queimando': { t: 2, de: 'Teste', por: 'Brasa', dt: 0, desde: 1 } }), ids.npc);
  await p.waitForTimeout(200);
  ok(await p.evaluate((i) => APP.dtDe(i), ids.npc) === Math.max(0, velN - 3) && /Velocidade agora: \d+/.test(await txt('.ficha .cds')), 'Derrubado: a DT pra acertar cai 3 (Velocidade ' + velN + ')');
  ok(/Estabilizar\s*Intelecto contra 16/.test(await txt('.ficha .cds')) && await p.isVisible('.ficha [data-a="levantar"][data-v="caido"]') && await p.isVisible('.ficha [data-a="cond-rolar"][data-v="queimando"]'), 'a ficha mostra Estabilizar, Levantar e Rolar o dano da condição');
  await larguraOk('Condições do livro');
  const pvQ = await pvNpc();
  await p.evaluate((npc) => APP.tique({ rodada: 60, turno: 0, ordem: [{ id: npc }] }, { rodada: 59 }), ids.npc); await p.waitForTimeout(300);
  const rQ = (await ultRol(/^Sofreu/))[0];
  ok(rQ && /Queimando: /.test(rQ.texto) && /Sangrando: /.test(rQ.texto) && await pvNpc() === Math.max(0, pvQ - rQ.total) && (await npcDb()).d.condT.queimando.t === 1, 'no começo da vez, Queimando e Sangrando tiram 2d6 cada (' + (rQ && rQ.texto) + ')');
  await semFolha();
  await p.evaluate((i) => APP.mexer(i, { 'd.dano.pv': 0, 'd.cond.premorte': null }), ids.npc); await p.waitForTimeout(100);
  await clicar(p, '.ficha [data-a="levantar"][data-v="caido"]'); await p.waitForTimeout(200);
  ok(!((await npcDb()).d.cond || {}).caido && await p.evaluate((i) => APP.dtDe(i), ids.npc) === velN, 'Levantar tira o Derrubado e a DT volta');
  await p.evaluate(() => { window.__r = Math.random; Math.random = () => 0.999; });
  await clicar(p, '.ficha [data-a="soltar"][data-v="sangrando"]'); await p.waitForTimeout(200);
  await p.evaluate(() => { Math.random = window.__r; });
  const rEst = (await ultRol(/^Estabilizar/))[0];
  ok(!((await npcDb()).d.cond || {}).sangrando && rEst && rEst.ok && rEst.dt === 16, 'Estabilizar (Intelecto contra 16) tira o Sangrando');
  await semFolha();
  await p.evaluate((i) => APP.mexer(i, { 'd.cond.queimando': null, 'd.condT': null, 'd.dano.pv': 0, 'd.cond.premorte': null }), ids.npc);
  // uma ordem e todas as correntes apertam: pega todos que ele prendeu (ficha e peça sem ficha), onde estiverem; quem foi preso por outro fica de fora
  const tkPz = await p.evaluate(() => APP.banco.criarToken({ dono: APP.estado.user.uid, ficha: '', nome: 'Preso Teste', foto: '', tipo: 'peca', x: 5, y: 6, tam: 1, oculto: false, em: Date.now() }));
  const tkSz = await p.evaluate(() => APP.banco.criarToken({ dono: APP.estado.user.uid, ficha: '', nome: 'Solto Teste', foto: '', tipo: 'peca', x: 4, y: 5, tam: 1, oculto: false, em: Date.now() }));
  await p.waitForFunction((k) => !!APP.estado.tokens[k], tkSz);
  await p.evaluate((k) => { const o = { cond: { imobilizado: { t: 3, de: 'Outro', por: 'Laço', dt: 12 } }, preso: true, dt: 0 }; Object.assign(APP.estado.tokens[k], o); return APP.banco.token(k, o); }, tkSz);
  await p.evaluate(() => { window.__r = Math.random; Math.random = () => 0.99; });
  for (const alvo of [ids.npc, 'tk:' + tkPz]) {
    await p.evaluate((a) => { APP.set(a.pj, 'dano', { pv: 0, pea: 0, pe: 0 }); const r = APP.atacar(a.pj, a.alvo, { tipo: 'tec', id: a.t }); if (r && APP.pendente(r)) APP.acoes['nao-reagir'](null, APP.marca(r)); }, { pj: ids.pj, alvo, t: prisao });
    await p.waitForTimeout(300);
  }
  const presosG = await p.evaluate((pj) => APP.presosDe(pj, 'imobilizado').map((x) => x.id).sort().join(), ids.pj);
  ok(presosG === [ids.npc, 'tk:' + tkPz].sort().join(), 'quem ele prendeu: o NPC e a peça, não a que outro prendeu (' + presosG + ')');
  await p.evaluate((i) => { APP.set(i.pj, 'dano', { pv: 0, pea: 0, pe: 0 }); APP.mexer(i.pj, { 'd.tecnicas.esm': { nome: 'Aperto Teste', efeitos: 'Esmagamento', texto: 'Uma ordem só: todas as correntes apertam.', dado: '2d6', nEfeitos: 1, o: 11 } }); }, ids);
  await pos(tkNpc, 16, 9); await semFolha();
  const pvE = await pvNpc();
  const telaRol = async () => (await p.isVisible('.palco-c')) ? txt('.palco-c') : (await p.isVisible('.folha.aberta')) ? txt('.folha.aberta') : '';
  ok(await p.evaluate((pj) => !!APP.atacar(pj, null, { tipo: 'tec', id: 'esm' }), ids.pj), 'a ordem sai sem escolher alvo');
  await p.waitForTimeout(400);
  const rEsm = await ultRol(/^Aperto Teste$/);
  ok(rEsm.length === 2 && rEsm.map((r) => r.alvoId).sort().join() === presosG && rEsm.every((r) => r.ok && r.dano > 0) && await pvNpc() < pvE && /Em todos os presos/.test(await telaRol()), 'todas as correntes apertam juntas, até o preso que está longe (' + rEsm.map((r) => r.alvo + ' ' + r.dano).join(', ') + ')');
  if (await p.isVisible('.palco-c [data-a="nao-reagir"]')) await clicar(p, '.palco-c [data-a="nao-reagir"]');
  if (await p.isVisible('.palco-c')) { await clicar(p, '.palco-c'); await p.waitForFunction(() => !document.querySelector('.palco-c'), null, { timeout: 2000 }).catch(() => { }); }
  await p.evaluate((a) => { APP.banco.apagarToken(a.p); APP.banco.apagarToken(a.s); APP.mexer(a.npc, { 'd.cond.imobilizado': null, 'd.condT': null, 'd.efeitos': null, 'd.dano.pv': 0, 'd.cond.premorte': null }); }, { p: tkPz, s: tkSz, npc: ids.npc });
  await pos(tkNpc, 6, 5); await semFolha();
  ok(await p.evaluate((pj) => APP.atacar(pj, null, { tipo: 'tec', id: 'esm' }) === null, ids.pj) && /Ninguém preso/.test(await txt('#toast')), 'sem ninguém preso, avisa');
  // técnica feita na arma (inversão na marreta): dado da técnica + dano da arma + Físico
  await p.evaluate((i) => { APP.set(i.pj, 'dano', { pv: 0, pea: 0, pe: 0 }); APP.mexer(i.pj, { 'd.tecnicas.esm': null, 'd.marcial.gt': { nome: 'Golpe Teste', dado: '1d8', melhorias: 1, texto: 'Deixa o alvo Derrubado.', o: 3 }, 'd.equip.mar': { nome: 'Marreta Teste', dado: '1d10', o: 5 }, 'd.tecnicas.inv': { nome: 'Inversão Teste', texto: 'Inverte a energia dentro da arma.', dado: '1d6', nEfeitos: 1, comGolpe: 'arma', o: 12 } }); }, ids);
  await p.waitForTimeout(200);
  const espInv = await p.evaluate((pj) => { Math.random = () => 0.99; const gp = APP.golpePrep(pj, 'mar'); return 6 + REGRAS.rolar(gp.expr).total + gp.bonus; }, ids.pj);
  await p.evaluate((a) => { window.__inv = APP.atacar(a.pj, a.npc, { tipo: 'tec', id: 'inv' }); }, { pj: ids.pj, npc: ids.npc }); await quadro(p);
  const telaInv = await telaRol();
  await p.evaluate(() => { const r = window.__inv; if (r && APP.pendente(r)) APP.acoes['nao-reagir'](null, APP.marca(r)); Math.random = window.__r; }); await p.waitForTimeout(300);
  const rInv = (await ultRol(/^Inversão Teste$/))[0];
  ok(rInv && rInv.ok && rInv.dano === espInv && /Junto com Marreta Teste/.test(telaInv), 'técnica na arma: soma o dado da técnica, o da marreta e o Físico (' + (rInv && rInv.dano) + ' de ' + espInv + ')');
  if (await p.isVisible('.palco-c')) { await clicar(p, '.palco-c'); await p.waitForFunction(() => !document.querySelector('.palco-c'), null, { timeout: 2000 }).catch(() => { }); }
  await semFolha();
  // golpe de Arte Marcial (Técnica de Combate): Físico contra a DT, sem PEA; 20 natural dobra; o efeito do texto dura 1 turno
  const peaM = await p.evaluate((pj) => APP.c(pj).atual.pea, ids.pj);
  await p.evaluate((a) => { Math.random = () => 0.99; window.__gt = APP.atacar(a.pj, a.npc, { tipo: 'marcial', id: 'gt' }); const r = window.__gt; if (r && APP.pendente(r)) APP.acoes['nao-reagir'](null, APP.marca(r)); Math.random = window.__r; }, { pj: ids.pj, npc: ids.npc }); await p.waitForTimeout(300);
  const rGt = (await ultRol(/^Golpe Teste$/))[0], ndGt = await npcDb();
  ok(rGt && rGt.ok && rGt.dano === 16 && /Acerto \(FÍS\)/.test(rGt.texto) && ndGt.d.cond.caido === true && ndGt.d.condT.caido.t === 1 && await p.evaluate((pj) => APP.c(pj).atual.pea, ids.pj) === peaM, 'golpe marcial: acerto de Físico, dano dobrado no 20, Derrubado por 1 turno e sem gastar PEA (' + (rGt && rGt.dano) + ')');
  await semFolha();
  await p.evaluate((i) => APP.mexer(i, { 'd.cond.caido': null, 'd.condT': null, 'd.dano.pv': 0, 'd.cond.premorte': null }), ids.npc);
  // golpe marcial pelo livro: efeitos marcados (Dano Direto x2 = +2, Múltiplos Golpes, Quebra de Guarda, Derrubar) e limitações (Exaustão 2 PE, Recarga)
  await p.evaluate((i) => { APP.set(i.pj, 'dano', { pv: 0, pea: 0, pe: 0 }); APP.mexer(i.pj, { 'd.marcial.jb': { nome: 'Jab Teste', melhorias: 1, o: 4, ef: { dano: 2, multi: 1, quebra: 1, derrubar: 1 }, lim: { exaustao: 1, recarga: 1 } } }); }, ids);
  await p.waitForTimeout(200);
  const miJb = await p.evaluate((pj) => { const f = APP.ficha(pj); const m = REGRAS.marcial(f.d.marcial.jb, f.d, APP.c(pj).desarmado); return { falta: m.falta, txt: REGRAS.marcialTxt(m).join(' · '), dz: APP.c(pj).desarmado, pe: APP.c(pj).atual.pe }; }, ids.pj);
  ok(miJb.falta === 0 && /\+2 de dano · 2 golpes[^]*Derrubado 1 turno[^]*-2 no acerto, sem reação · gasta 2 PE · recarga 2 turnos/.test(miJb.txt), 'golpe marcial pelo livro: o site diz o que ele faz (' + miJb.txt + ')');
  const espJb = (() => { const m = miJb.dz.match(/(\d+)d(\d+)/); return 2 * (Number(m[1]) * Number(m[2]) + 2) * 2; })();
  await p.evaluate((a) => { Math.random = () => 0.99; window.__jb = APP.atacar(a.pj, a.npc, { tipo: 'marcial', id: 'jb' }); Math.random = window.__r; }, { pj: ids.pj, npc: ids.npc }); await p.waitForTimeout(300);
  const rJb = (await ultRol(/^Jab Teste$/))[0], ndJb = await npcDb();
  ok(rJb && rJb.ok && rJb.sr === true && rJb.dano === espJb && ndJb.d.cond.caido === true && !(await p.evaluate(() => APP.pendente(window.__jb))) && await p.evaluate((pj) => APP.c(pj).atual.pe, ids.pj) === miJb.pe - 2,
    'golpe marcial: dois golpes somam o dano (' + (rJb && rJb.danoTxt) + '), Derrubado, sem reação e gasta 2 PE da Exaustão');
  if (await p.isVisible('.palco-c')) { await clicar(p, '.palco-c'); await p.waitForFunction(() => !document.querySelector('.palco-c'), null, { timeout: 2000 }).catch(() => { }); }
  await semFolha();
  await p.evaluate((i) => { APP.mexer(i.npc, { 'd.cond.caido': null, 'd.condT': null, 'd.dano.pv': 0, 'd.cond.premorte': null }); APP.mexer(i.pj, { 'd.marcial.jb': null }); APP.set(i.pj, 'dano', { pv: 0, pea: 0, pe: 0 }); }, ids);
  // Área de Efeito do livro: um toque põe a área igual ao alcance, em volta de quem usa
  await p.goto(srv.url + '#/f/' + ids.pj + '/tecnicas'); await p.waitForSelector('[data-a="tec-area"][data-v="inv"]', { state: 'attached' });
  await p.evaluate(() => document.querySelector('[data-a="tec-area"][data-v="inv"]').click()); await p.waitForTimeout(500);
  const tInv = (await dbM()).fichas[ids.pj].d.tecnicas.inv;
  ok(tInv.area === await p.evaluate((pj) => REGRAS.tecnica(APP.ficha(pj).d.tecnicas.inv).alcance, ids.pj) && tInv.centro === 'eu', 'botão Área de Efeito: área igual ao alcance, em volta de quem usa (' + tInv.area + ' m)');
  await p.evaluate((i) => { APP.mexer(i.pj, { 'd.tecnicas.inv': null, 'd.equip.mar': null }); APP.mexer(i.npc, { 'd.dano.pv': 0, 'd.cond.premorte': null }); APP.set(i.pj, 'dano', { pv: 0, pea: 0, pe: 0 }); }, ids);
  // formas de usar a mesma técnica: só empurrar (sem dano) ou carregar uma rodada e soltar (Imobilizado 2 turnos e Sangramento 2 turnos)
  await p.evaluate((i) => APP.mexer(i.pj, { 'd.tecnicas.frm': { nome: 'Inversão Formas.', texto: 'Inverte a superfície.', dado: '1d6', nEfeitos: 1, o: 13,
    formas: { emp: { nome: 'Empurrar', semDano: true, empurra: 2, o: 1 }, car: { nome: 'Carregada', carrega: true, cond: 'imobilizado', condT: 2, contDado: '2d6', contT: 2, contNome: 'Sangramento', o: 2 } } } }), ids);
  await p.waitForTimeout(250);
  ok(await p.locator('[data-a="item-novo"][data-v="tecnicas.frm.formas"]').count() === 1 && await p.locator('.item.forma').count() === 2, 'a técnica mostra as formas de usar e o botão de criar outra');
  const fInfo = await p.evaluate((pj) => APP.tecFormas(pj, APP.ficha(pj).d.tecnicas.frm, 'frm').map((x) => [x.v, x.nome, x.info.dado, x.info.cond, x.info.condT, x.info.empurra, x.info.cont ? x.info.cont.nome + ' ' + x.info.cont.dado + ' ' + x.info.cont.t : '', x.carga].join('|')), ids.pj);
  ok(fInfo.join(' / ') === 'frm:emp|Inversão Formas: Empurrar|||0|2||' + ' / ' + 'frm:car|Inversão Formas: Carregada|1d6|imobilizado|2|0|Sangramento 2d6 2|carregar', 'cada forma troca o que faz no alvo (' + fInfo.join(' / ') + ')');
  await p.goto(srv.url + '#/mapa'); await p.waitForSelector('.tab'); await quadro(p);
  await pos(tkNpc, 6, 5); await semFolha();
  const npcXY = async () => p.evaluate((k) => [APP.estado.tokens[k].x, APP.estado.tokens[k].y].join(','), tkNpc);
  const xy0 = await npcXY(), pvF0 = await pvNpc();
  await p.evaluate((a) => { Math.random = () => 0.99; window.__fe = APP.atacar(a.pj, a.npc, { tipo: 'tec', id: 'frm', forma: 'emp' }); const r = window.__fe; if (r && APP.pendente(r)) APP.acoes['nao-reagir'](null, APP.marca(r)); Math.random = window.__r; }, { pj: ids.pj, npc: ids.npc }); await p.waitForTimeout(400);
  const rFe = (await ultRol(/^Inversão Formas: Empurrar$/))[0], ndFe = await npcDb();
  ok(rFe && rFe.ok && rFe.emp === 2 && !rFe.danoTxt && !rFe.cond && await npcXY() !== xy0 && await pvNpc() === pvF0 && !(ndFe.d.cond || {}).imobilizado, 'forma Empurrar: só joga o alvo, sem dano e sem prender (' + xy0 + ' -> ' + await npcXY() + ')');
  if (await p.isVisible('.palco-c')) { await clicar(p, '.palco-c'); await p.waitForFunction(() => !document.querySelector('.palco-c'), null, { timeout: 2000 }).catch(() => { }); }
  await pos(tkNpc, 6, 5); await semFolha();
  const peaF = await p.evaluate((pj) => APP.c(pj).atual.pea, ids.pj);
  ok(await p.evaluate((pj) => { APP.estado.agirAba = 'ataque'; const h = APP.meuAgirHtml(pj); APP.estado.agirAba = null; return /data-k="combate\.fort"/.test(h) && /Fortificar/.test(h); }, ids.pj), 'no Agir com, a aba Atacar tem o Fortificar (PEA no soco e na arma)');
  ok(/Carregar Inversão Formas: Carregada/.test(await p.evaluate((pj) => { APP.estado.agirAba = 'tec'; const h = APP.meuAgirHtml(pj).replace(/<[^>]+>/g, ''); APP.estado.agirAba = null; return h; }, ids.pj)), 'no Agir com, a forma que carrega aparece como Carregar');
  const rCar = await p.evaluate((a) => { Math.random = () => 0.99; const r = APP.atacar(a.pj, a.npc, { tipo: 'tec', id: 'frm', forma: 'car' }); Math.random = window.__r; return r && { acao: r.acao, texto: r.texto, total: r.total }; }, { pj: ids.pj, npc: ids.npc });
  await p.waitForTimeout(500);
  const cg = (await dbM()).fichas[ids.pj].d.carga, rod = await p.evaluate(() => APP.estado.combate && APP.estado.combate.rodada);
  ok(rCar && rCar.acao === 'uso' && /Execução \(JUJ\)/i.test(rCar.texto) && cg && cg.frm && cg.frm.f === 'car' && cg.frm.tot === rCar.total && await p.evaluate((pj) => APP.c(pj).atual.pea, ids.pj) < peaF && !(((await npcDb()).d.cond) || {}).imobilizado,
    'forma Carregada: o primeiro toque rola a execução, guarda e paga (' + (rCar && rCar.texto) + ', rodada ' + rod + ')');
  const agirCar = await p.evaluate((pj) => { APP.estado.agirAba = 'tec'; const h = APP.meuAgirHtml(pj).replace(/<[^>]+>/g, ' '); APP.estado.agirAba = null; return h; }, ids.pj);
  ok(/carregando, solta quando passar a vez/.test(agirCar) && await p.evaluate((a) => APP.atacar(a.pj, a.npc, { tipo: 'tec', id: 'frm', forma: 'car' }) === null, { pj: ids.pj, npc: ids.npc }) && /ainda está carregando/.test(await txt('#toast')), 'na mesma rodada não solta (' + (agirCar.match(/carregando[^·]*/) || [''])[0].trim() + ')');
  // uma rodada depois: solta sem pagar de novo
  await p.evaluate((pj) => { const cgx = APP.ficha(pj).d.carga.frm; APP.mexer(pj, { 'd.carga.frm.r': (cgx.r || 1) - 1 }); }, ids.pj); await p.waitForTimeout(200);
  const agirPr = await p.evaluate((pj) => { APP.estado.agirAba = 'tec'; const h = APP.meuAgirHtml(pj).replace(/<[^>]+>/g, ' '); APP.estado.agirAba = null; return h; }, ids.pj);
  const peaF2 = await p.evaluate((pj) => APP.c(pj).atual.pea, ids.pj);
  await p.evaluate((a) => { Math.random = () => 0.01; window.__fc = APP.atacar(a.pj, a.npc, { tipo: 'tec', id: 'frm', forma: 'car' }); const r = window.__fc; if (r && APP.pendente(r)) APP.acoes['nao-reagir'](null, APP.marca(r)); Math.random = window.__r; }, { pj: ids.pj, npc: ids.npc }); await p.waitForTimeout(400);
  const rFc = (await ultRol(/^Inversão Formas: Carregada$/)).filter((r) => r.acao === 'ataque')[0], ndFc = await npcDb();
  ok(/Soltar Inversão Formas: Carregada/.test(agirPr) && rFc && rFc.ok && rFc.total === rCar.total && /carregado/.test(rFc.texto) && rFc.dano > 0 && rFc.cond === 'imobilizado' && rFc.condT === 2 && rFc.cont === 'Sangramento|2d6|2' && ndFc.d.cond.imobilizado && ndFc.d.condT.imobilizado.t === 2 &&
    Object.values(ndFc.d.efeitos || {}).some((e) => e.nome === 'Sangramento' && e.t === 2) && await p.evaluate((pj) => APP.c(pj).atual.pea, ids.pj) === peaF2 && !((await dbM()).fichas[ids.pj].d.carga || {}).frm,
    'uma rodada depois, Soltar: dano, Imobilizado 2 turnos e Sangramento 2 turnos, sem pagar de novo (' + (rFc && [rFc.dano, rFc.cond, rFc.condT, rFc.cont].join(' ')) + ')');
  if (await p.isVisible('.palco-c')) { await clicar(p, '.palco-c'); await p.waitForFunction(() => !document.querySelector('.palco-c'), null, { timeout: 2000 }).catch(() => { }); }
  await semFolha();
  await p.evaluate((i) => { APP.mexer(i.pj, { 'd.tecnicas.frm': null, 'd.carga': null }); APP.mexer(i.npc, { 'd.cond.imobilizado': null, 'd.condT': null, 'd.efeitos': null, 'd.dano.pv': 0, 'd.cond.premorte': null }); APP.set(i.pj, 'dano', { pv: 0, pea: 0, pe: 0 }); }, ids);
  await p.waitForTimeout(200);
  // técnica carregada no soco (Morgan): paga a técnica e o Fortificar só ao carregar; crítico a partir de 18 vira Flash Negro no Soltar
  const fg0 = await p.evaluate((i) => { APP.mexer(i.pj, { 'd.combate.fort': 6, 'd.dano.pe': 6, 'd.combate.potencial': null, 'd.tecnicas.fg': { nome: 'Inversão Golpe.', texto: 'Soco carregado.', dado: '1d6', nEfeitos: 1, o: 14, comGolpe: 'punho',
    formas: { car: { nome: 'Carregada', carrega: true, critMin: 18, flash: true, o: 1 } } } }); APP.mexer(i.npc, { 'd.dano.pe': 0 });
    const c = APP.c(i.pj); return { pea: c.atual.pea, tpea: c.tecnicas.fg.pea, fort: c.fort, lib: c.lib, npe: APP.c(i.npc).atual.pe }; }, ids);
  await pos(tk, 5, 5); await pos(tkNpc, 6, 5); await semFolha();
  const rFg = await p.evaluate((a) => { let k = 0; Math.random = () => [0.95, 0.75][k++ % 2]; const r = APP.atacar(a.pj, a.npc, { tipo: 'tec', id: 'fg', forma: 'car' }); Math.random = window.__r; return r && { texto: r.texto, critico: r.critico }; }, { pj: ids.pj, npc: ids.npc });
  await p.waitForTimeout(300);
  const cgG = await p.evaluate((pj) => (APP.ficha(pj).d.carga || {}).fg, ids.pj), peaG1 = await p.evaluate((pj) => APP.c(pj).atual.pea, ids.pj);
  ok(rFg && rFg.critico && cgG && cgG.crit && cgG.fo === fg0.fort && peaG1 === fg0.pea - fg0.tpea - fg0.fort, 'carregar paga a técnica e o Fortificar juntos, e 18 natural já é crítico com "Crítico a partir de 18" (' + fg0.pea + ' -> ' + peaG1 + ', ' + (rFg && rFg.texto) + ')');
  await p.evaluate((pj) => { const cgx = APP.ficha(pj).d.carga.fg; APP.mexer(pj, { 'd.carga.fg.r': (cgx.r || 1) - 1 }); }, ids.pj); await p.waitForTimeout(200);
  await p.evaluate((a) => { Math.random = () => 0.01; const r = APP.atacar(a.pj, a.npc, { tipo: 'tec', id: 'fg', forma: 'car' }); if (r && APP.pendente(r)) APP.acoes['nao-reagir'](null, APP.marca(r)); Math.random = window.__r; }, { pj: ids.pj, npc: ids.npc }); await p.waitForTimeout(400);
  const rFn = (await ultRol(/^Flash Negro: Inversão Golpe: Carregada$/))[0], fvG = (3 * fg0.lib + fg0.tpea + fg0.fort) * 2;
  const fgFim = await p.evaluate((i) => ({ pea: APP.c(i.pj).atual.pea, pot: !!APP.ficha(i.pj).d.combate.potencial, npe: APP.c(i.npc).atual.pe }), ids);
  ok(rFn && rFn.ok && rFn.dano === fvG && fgFim.pea === peaG1 && fgFim.pot && fgFim.npe === fg0.npe - 5, 'Soltar não paga de novo e o crítico guardado vira Flash Negro: (3 × ' + fg0.lib + ' + ' + fg0.tpea + ' + ' + fg0.fort + ') × 2 = ' + (rFn && rFn.dano) + ', alvo -5 PE, 120% ligado');
  if (await p.isVisible('.palco-c')) { await clicar(p, '.palco-c'); await p.waitForFunction(() => !document.querySelector('.palco-c'), null, { timeout: 2000 }).catch(() => { }); }
  await semFolha();
  await p.evaluate((i) => { APP.mexer(i.pj, { 'd.tecnicas.fg': null, 'd.carga': null, 'd.combate.fort': 0, 'd.combate.potencial': null, 'd.almaVis.flash': null }); APP.mexer(i.npc, { 'd.dano.pv': 0, 'd.dano.pe': 0, 'd.cond.premorte': null }); APP.set(i.pj, 'dano', { pv: 0, pea: 0, pe: 0 }); }, ids);
  await p.waitForTimeout(200);
  // Liberação Máxima: o botão rola o teste (2d10 + Jujutsu contra DT 15); não passou, não liga
  const lmx = await p.evaluate((pj) => {
    const el = document.createElement('div'); el.setAttribute('data-f', pj); document.body.appendChild(el);
    APP.mexer(pj, { 'd.combate.limax': null, 'd.combate.limaxUsou': null });
    Math.random = () => 0.01; APP.acoes.limax(null, null, el); const falhou = !(APP.ficha(pj).d.combate || {}).limax;
    Math.random = () => 0.99; APP.acoes.limax(null, null, el); const ligou = !!APP.ficha(pj).d.combate.limax;
    APP.acoes.limax(null, null, el); const desligou = !APP.ficha(pj).d.combate.limax;
    Math.random = window.__r; el.remove(); APP.estado.folha = null; APP.estado.palco = null; APP.render();
    return falhou && ligou && desligou;
  }, ids.pj);
  await p.waitForTimeout(300);
  ok(lmx && /contra DT 15/.test(((await ultRol(/^Liberação Máxima$/))[0] || {}).texto || ''),
    'Liberação Máxima rola o teste DT 15 sozinha: 2 natural não liga, 20 natural liga, tocar de novo desliga');
  if (await p.isVisible('.palco-c')) { await clicar(p, '.palco-c'); await p.waitForFunction(() => !document.querySelector('.palco-c'), null, { timeout: 2000 }).catch(() => { }); }
  await semFolha();
  // Propriedade de Aura (Liberação 3, 1 PM): aparece no golpe e muda o efeito no mapa
  const au0 = await p.evaluate((pj) => { const lib0 = (APP.ficha(pj).d.maestria || {}).liberacao, pm0 = APP.c(pj).pm.gasto;
    APP.mexer(pj, { 'd.maestria.liberacao': 3, 'd.aura': { tipo: 'eletrica', nome: 'Aura de teste', efeito: 'choque leve' } });
    const c = APP.c(pj), gp = APP.golpePrep(pj, 'punho', false); return { lib0: lib0, pmA: pm0, pmB: c.pm.gasto, extra: gp.extra, fx: gp.fx, item: c.pm.itens.some((i) => i.nome === 'Propriedade de Aura') }; }, ids.pj);
  await p.evaluate((a) => { Math.random = () => 0.5; const r = APP.atacar(a.pj, a.npc, { tipo: 'golpe', qual: 'punho' }); if (r && APP.pendente(r)) APP.acoes['nao-reagir'](null, APP.marca(r)); Math.random = window.__r; }, { pj: ids.pj, npc: ids.npc }); await p.waitForTimeout(400);
  const rAu = (await ultRol(/^Soco$/))[0];
  await p.goto(srv.url + '#/f/' + ids.pj + '/maestria'); await p.waitForSelector('[data-k="aura.tipo"]', { state: 'attached' });
  ok(au0.item && au0.pmB >= au0.pmA + 1 && /Aura de teste: choque leve/.test(au0.extra) && au0.fx === 'raio' && rAu && rAu.fx === 'raio' && await p.locator('[data-k="aura.efeito"]').count() === 1,
    'Propriedade de Aura: 1 PM, aparece no golpe e o soco sai com o efeito elétrico (' + (rAu && rAu.fx) + ')');
  if (await p.isVisible('.palco-c')) { await clicar(p, '.palco-c'); await p.waitForFunction(() => !document.querySelector('.palco-c'), null, { timeout: 2000 }).catch(() => { }); }
  // aura que rouba vida: o soco fortificado devolve a % do dano em PV; no preso que já rouba vida vale o maior (sem somar); maldição não drena
  const esp0 = await p.evaluate((n) => APP.ficha(n).d.especie, ids.npc);
  const golpeV = async (prep, qual) => {
    await p.evaluate((a) => { const c = APP.c(a.pj); APP.mexer(a.pj, Object.assign({ 'd.combate.fort': 6, 'd.dano.pea': 0, 'd.dano.pv': Math.min(20, c.pv - 1) }, a.pjx)); APP.mexer(a.npc, Object.assign({ 'd.dano.pv': 0, 'd.cond': {}, 'd.condT': {} }, a.npx)); }, Object.assign({ pj: ids.pj, npc: ids.npc }, prep));
    await p.waitForTimeout(450);
    const a0 = await p.evaluate((a) => ({ pj: APP.c(a.pj).atual.pv, npc: APP.c(a.npc).atual.pv }), { pj: ids.pj, npc: ids.npc });
    await p.evaluate((a) => { Math.random = () => 0.5; const r = APP.atacar(a.pj, a.npc, { tipo: 'golpe', qual: a.q }); if (r && APP.pendente(r)) APP.acoes['nao-reagir'](null, APP.marca(r)); Math.random = window.__r; }, { pj: ids.pj, npc: ids.npc, q: qual || 'punho' });
    await p.waitForTimeout(500);
    const a1 = await p.evaluate((a) => ({ pj: APP.c(a.pj).atual.pv, npc: APP.c(a.npc).atual.pv }), { pj: ids.pj, npc: ids.npc });
    return { perdeu: a0.npc - a1.npc, cura: a1.pj - a0.pj };
  };
  const vAu1 = await golpeV({ pjx: { 'd.aura': { tipo: 'outra', nome: 'Aura que drena', vamp: 50 } }, npx: { 'd.especie': 'humano', 'd.cond': { imobilizado: true }, 'd.condT': { imobilizado: { t: 3, de: 'teste' } } } });
  ok(vAu1.perdeu >= 4 && vAu1.cura === Math.floor(vAu1.perdeu / 2), 'aura que rouba vida: soco fortificado devolve metade do dano (' + vAu1.perdeu + ' / ' + vAu1.cura + ')');
  const vAu2 = await golpeV({ pjx: { 'd.aura.vamp': 30 }, npx: { 'd.cond': { imobilizado: true }, 'd.condT': { imobilizado: { t: 3, de: 'teste', fid: ids.pj, vamp: 50 } } } });
  ok(vAu2.perdeu >= 4 && vAu2.cura === Math.floor(vAu2.perdeu / 2), 'no preso que já rouba vida vale o maior dos dois, sem somar (' + vAu2.perdeu + ' / ' + vAu2.cura + ')');
  const vAu3 = await golpeV({ pjx: { 'd.aura.vamp': 50 }, npx: { 'd.especie': 'maldicao', 'd.cond': { imobilizado: true }, 'd.condT': { imobilizado: { t: 3, de: 'teste' } } } });
  ok(vAu3.perdeu > 0 && vAu3.cura === 0, 'maldição não tem vida pra drenar: o mestre decide');
  const armasV = { 'd.equip.tcor': { nome: 'Corrente com peso', dado: '2d10', alcance: 4, branca: true, loja: 'corrente-com-peso' }, 'd.equip.tarc': { nome: 'Arco longo', dado: '1d6+3', alcance: 8, branca: false, loja: 'arco-longo' } };
  const vAu4 = await golpeV({ pjx: armasV, npx: { 'd.especie': 'humano', 'd.cond': { imobilizado: true }, 'd.condT': { imobilizado: { t: 3, de: 'teste' } } } }, 'tcor');
  ok(vAu4.perdeu >= 4 && vAu4.cura === Math.floor(vAu4.perdeu / 2), 'corrente comprada na loja (4 m, arma branca) também rouba vida (' + vAu4.perdeu + ' / ' + vAu4.cura + ')');
  const vAu5 = await golpeV({ npx: { 'd.cond': { imobilizado: true }, 'd.condT': { imobilizado: { t: 3, de: 'teste' } } } }, 'tarc');
  ok(vAu5.perdeu > 0 && vAu5.cura === 0, 'arco (tiro) não rouba vida');
  await p.evaluate((a) => { APP.mexer(a.pj, { 'd.aura': null, 'd.equip.tcor': null, 'd.equip.tarc': null, 'd.maestria.liberacao': a.lib, 'd.combate.fort': 0, 'd.dano.pv': 0 }); APP.mexer(a.npc, { 'd.dano.pv': 0, 'd.cond': {}, 'd.condT': {}, 'd.especie': a.esp || 'humano' }); }, { pj: ids.pj, npc: ids.npc, lib: au0.lib0 === undefined ? 1 : au0.lib0, esp: esp0 }); await semFolha();
  // Punho Divergente (Liberação 2): o soco fica no Físico d4 e o PEA vira impacto no começo da próxima vez do alvo; Bloquear não tira o impacto, Desviar tira
  const lib0d = await p.evaluate((pj) => (APP.ficha(pj).d.maestria || {}).liberacao, ids.pj);
  const dv = async (re) => {
    await p.evaluate((a) => { APP.mexer(a.pj, { 'd.maestria.liberacao': 2, 'd.combate.fort': 6, 'd.combate.div': true, 'd.dano.pea': 0 }); APP.mexer(a.npc, { 'd.dano.pv': 0, 'd.cond': {}, 'd.condT': {}, 'd.efeitos': {}, 'd.ajuste.vel': -10 }); }, ids);
    await p.waitForTimeout(450);
    const x = await p.evaluate((a) => { Math.random = () => 0.5; const r = APP.atacar(a.pj, a.npc, { tipo: 'golpe', qual: 'punho' }); const k = APP.marca(r);
      if (a.re) { Math.random = () => 0.99; APP.acoes.reagir(a.re, k); } else APP.acoes['nao-reagir'](null, k);
      Math.random = window.__r; return { titulo: r.titulo, ok: r.ok }; }, Object.assign({ re: re }, ids));
    await p.waitForTimeout(450);
    return Object.assign(x, await p.evaluate((a) => ({ ef: Object.values(APP.ficha(a.npc).d.efeitos || {}), pv: APP.c(a.npc).atual.pv, pvT: APP.c(a.npc).pv }), ids));
  };
  const dv1 = await dv('');
  await p.evaluate((npc) => APP.tique({ rodada: 99, turno: 0, ordem: [{ id: npc }] }, { rodada: 98 }), ids.npc); await p.waitForTimeout(300);
  const dv1b = await p.evaluate((a) => ({ ef: Object.keys(APP.ficha(a.npc).d.efeitos || {}).length, pv: APP.c(a.npc).atual.pv }), ids);
  ok(dv1.titulo === 'Punho Divergente' && dv1.ok && dv1.ef.length === 1 && dv1.ef[0].dado === '6' && dv1.ef[0].inev && dv1b.ef === 0 && dv1b.pv === dv1.pv - 6,
    'Punho Divergente: soco no Físico d4 e 6 de impacto no começo da vez seguinte do alvo (' + dv1.pv + ' para ' + dv1b.pv + ')');
  const dv2 = await dv('bloquear');
  ok(dv2.pv === dv2.pvT && dv2.ef.length === 1 && dv2.ef[0].nome === 'Punho Divergente', 'bloqueou o Punho Divergente: o soco sai, mas o impacto ainda vem');
  const dv3 = await dv('desviar');
  ok(dv3.pv === dv3.pvT && dv3.ef.length === 0, 'desviou do Punho Divergente: nada entra');
  await p.evaluate((a) => { APP.mexer(a.pj, { 'd.maestria.liberacao': a.lib, 'd.combate.fort': 0, 'd.combate.div': null, 'd.dano.pea': 0 }); APP.mexer(a.npc, { 'd.dano.pv': 0, 'd.efeitos': {}, 'd.ajuste.vel': 0 }); }, Object.assign({ lib: lib0d === undefined ? 1 : lib0d }, ids)); await semFolha();
  // Energia Reversa: PE no 1d6 (custa o dobro), Liberação 5 fere Maldição e Mestiço e não fere quem é vivo, cura o alvo pelo toque,
  // regeneração do Mestiço (PEA vira PV), Restrição regenera no começo da vez, e tirar a recarga com Jujutsu DT 18
  const er0 = await p.evaluate((a) => { const f = APP.ficha(a.pj).d, g = APP.ficha(a.npc).d; return { lib: (f.maestria || {}).liberacao || 0, ear: !!f.ear, espP: f.especie, esp: g.especie, pec: g.pec, libN: (g.maestria || {}).liberacao || 0 }; }, ids);
  await p.evaluate((a) => { APP.mexer(a.pj, { 'd.especie': 'humano', 'd.ear': true, 'd.maestria.liberacao': 5, 'd.dano.pea': 0, 'd.dano.pe': 5 }); APP.mexer(a.npc, { 'd.dano.pv': 0, 'd.cond': {}, 'd.condT': {}, 'd.efeitos': {}, 'd.ajuste.vel': -10 }); }, ids);
  await p.goto(srv.url + '#/f/' + ids.pj + '/combate'); await p.waitForSelector('button[data-a="cura"][data-v="6"]'); await quadro(p);
  const erJ = await p.evaluate((pj) => APP.c(pj).attr.jujutsu, ids.pj);
  await p.evaluate(() => { Math.random = () => 0.5; }); await clicar(p, 'button[data-a="cura"][data-v="6"]'); await p.evaluate(() => { Math.random = window.__r; });
  await p.waitForTimeout(450);
  const er1 = await p.evaluate((pj) => { const c = APP.c(pj); return { pe: c.atual.pe, peT: c.pe, gasto: c.pea - c.atual.pea, ear: c.ear }; }, ids.pj);
  ok(er1.ear && er1.pe === er1.peT && er1.gasto === 2 * (4 + erJ), 'Energia Reversa 1d6 + Jujutsu volta PE e custa o dobro em PEA (' + er1.gasto + ')');
  ok(await p.isVisible('button[data-a="rev"][data-v="atk"]') && await p.isVisible('button[data-a="rev"][data-v="outro"]'), 'Liberação 5 com Energia Reversa: botões de curar o alvo e de energia positiva');
  const erAt = async (esp) => {
    await p.evaluate((a) => { APP.mexer(a.pj, { 'd.dano.pea': 0 }); APP.mexer(a.npc, { 'd.especie': a.esp, 'd.dano.pv': 0 }); }, Object.assign({ esp: esp }, ids));
    await p.waitForTimeout(450);
    return p.evaluate((a) => { Math.random = () => 0.5; const r = APP.atacar(a.pj, a.npc, { tipo: 'rev' }); if (r && APP.pendente(r)) APP.acoes['nao-reagir'](null, APP.marca(r)); Math.random = window.__r;
      const lv = Object.values(APP.ficha(a.npc).levou || {}).sort((x, y) => y.em - x.em)[0] || {}, c = APP.c(a.pj);
      return { ok: !!(r && r.ok), titulo: r && r.titulo, v: lv.v, gasto: c.pea - c.atual.pea }; }, ids);
  };
  const erM = await erAt('maldicao'), erH = await erAt('humano'), erX = await erAt('mestico');
  ok(erM.ok && erM.titulo === 'Energia Reversa' && erM.gasto === 12 + erJ && erM.v === 2 * (12 + erJ), 'energia positiva em Maldição: o dobro (' + erM.v + '), custa o dano em PEA (' + erM.gasto + ')');
  ok(erH.ok && erH.v === 0 && erX.v === Math.floor(1.5 * (12 + erJ)), 'humano não sente, Mestiço leva 1,5x (' + erX.v + ')');
  await p.evaluate((a) => { APP.mexer(a.pj, { 'd.dano.pea': 0 }); APP.mexer(a.npc, { 'd.especie': 'humano', 'd.dano.pv': Math.max(0, APP.c(a.npc).pv - 2) }); }, ids);
  await p.waitForTimeout(450);
  const erC = await p.evaluate((a) => { const v0 = APP.c(a.npc).atual.pv; Math.random = () => 0.5; const r = APP.atacar(a.pj, a.npc, { tipo: 'cura' }); Math.random = window.__r;
    return { r: !!r, v0: v0, pvT: APP.c(a.npc).pv }; }, ids);
  await p.waitForTimeout(450);
  const erC1 = await p.evaluate((a) => ({ pv: APP.c(a.npc).atual.pv, gasto: APP.c(a.pj).pea - APP.c(a.pj).atual.pea }), ids);
  ok(erC.r && erC1.pv === Math.min(erC.pvT, erC.v0 + 11 + erJ) && erC1.gasto === 11 + erJ, 'cura reversa no alvo pelo toque: 1d20 + Jujutsu, o PEA sai de quem cura (' + erC.v0 + ' para ' + erC1.pv + ')');
  // Mestiço com Liberação 5: PEA vira PV sem teste, até 20
  await p.evaluate((a) => { APP.mexer(a.npc, { 'd.especie': 'mestico', 'd.maestria.liberacao': 5, 'd.dano.pea': 0, 'd.dano.pv': Math.max(0, APP.c(a.npc).pv - 1) }); }, ids);
  await p.goto(srv.url + '#/f/' + ids.npc + '/combate'); await p.waitForSelector('button[data-a="cura"][data-v="pea"]'); await quadro(p);
  const erR0 = await p.evaluate((npc) => { const c = APP.c(npc); return { pv: c.atual.pv, pea: c.atual.pea, falta: c.pv - c.atual.pv }; }, ids.npc);
  await clicar(p, 'button[data-a="cura"][data-v="pea"]'); await p.waitForTimeout(450);
  const erR1 = await p.evaluate((npc) => { const c = APP.c(npc); return { pv: c.atual.pv, pea: c.atual.pea }; }, ids.npc);
  const erRq = Math.min(20, erR0.falta, erR0.pea - 1);
  ok(erRq > 0 && erR1.pv - erR0.pv === erRq && erR0.pea - erR1.pea === erRq, 'Mestiço com Liberação 5 regenera: ' + erRq + ' PEA viram ' + erRq + ' PV');
  // Restrição Amaldiçoada: 4 PV no começo da vez abaixo da metade
  await p.evaluate((a) => { APP.mexer(a.npc, { 'd.especie': 'humano', 'd.pec': 'rac', 'd.dano.pv': Math.max(0, APP.c(a.npc).pv - 1), 'd.efeitos': {} }); }, ids);
  await p.waitForTimeout(450);
  const erS0 = await p.evaluate((npc) => APP.c(npc).atual.pv, ids.npc);
  await p.evaluate((npc) => APP.tique({ rodada: 99, turno: 0, ordem: [{ id: npc }] }, { rodada: 98 }), ids.npc); await p.waitForTimeout(450);
  const erS1 = await p.evaluate((npc) => APP.c(npc).atual.pv, ids.npc);
  ok(erS0 === 1 && erS1 === 5, 'Restrição Amaldiçoada regenera 4 PV no começo da vez abaixo da metade (' + erS0 + ' para ' + erS1 + ')');
  // tirar a recarga com a Energia Reversa: passou no Jujutsu DT 18, a recarga sai; falhou duas vezes, cérebro danificado
  await p.goto(srv.url + '#/f/' + ids.pj + '/combate'); await quadro(p);
  const erK = await p.evaluate((pj) => {
    const tira = (rnd) => { APP.mexer(pj, { 'd.recarga.tzz': { r: 1, ate: 50, c: 'x' }, 'd.combate.revQueima': null }); Math.random = rnd; APP.acoes.cura('rec:tzz', null, document.body); Math.random = window.__r;
      const d = APP.ficha(pj).d; return { rec: !!(d.recarga || {}).tzz, q: (d.combate || {}).revQueima || 0 }; };
    return { passa: tira(() => 0.99), falha: tira(() => 0.05) };
  }, ids.pj);
  ok(!erK.passa.rec && !erK.passa.q && erK.falha.rec && erK.falha.q === 18, 'Energia Reversa tira a recarga no Jujutsu DT 18; falhando no Intelecto também, 12 turnos sem técnica e 18 sem domínio');
  await p.evaluate((a) => { APP.mexer(a.pj, { 'd.especie': a.espP, 'd.ear': a.ear, 'd.maestria.liberacao': a.lib, 'd.dano.pea': 0, 'd.dano.pe': 0, 'd.recarga.tzz': null, 'd.combate.revQueima': null });
    APP.mexer(a.npc, { 'd.especie': a.esp, 'd.pec': a.pec, 'd.maestria.liberacao': a.libN, 'd.dano.pv': 0, 'd.dano.pea': 0, 'd.efeitos': {}, 'd.ajuste.vel': 0 }); }, Object.assign({}, er0, ids));
  // deslocamento do livro: no combate a peça anda até metade da Velocidade por rodada; quem não é mestre para no limite, o mestre só é avisado
  await p.goto(srv.url + '#/mapa'); await p.waitForSelector('.tab'); await quadro(p);
  await pos(tk, 26, 2); await quadro(p);
  await p.evaluate(() => { APP.movIni = {}; });
  const mv0 = await p.evaluate((k) => APP.movDe(k, APP.estado.tokens[k]), tk);
  ok(mv0 && mv0.lim === Math.ceil(mv0.vel / 2) && mv0.lim < 12, 'no combate, a peça anda até metade da Velocidade (' + (mv0 && mv0.lim) + ' m, Velocidade ' + (mv0 && mv0.vel) + ')');
  await p.evaluate(() => { const s = document.querySelector('.tab').getBoundingClientRect(); APP.vista = { x: s.width / 2 - 26 * 64 - 32, y: 160 - 2 * 64 - 32, z: 1 }; APP.render(); });
  await quadro(p); await p.waitForTimeout(300);
  await clicar(p, '.tk[data-tk="' + tk + '"]');
  if (await p.isVisible('[data-a="agir-modo"][data-v="mover"]')) await clicar(p, '[data-a="agir-modo"][data-v="mover"]');
  ok(/Anda até \d+ m nesta rodada/.test(await txt('.tp-mov')), 'o painel da peça mostra quanto ela anda (' + await txt('.tp-mov') + ')');
  ok(/Golpe Teste[^]*Arte Marcial/.test(await txt('.tp-meu')), 'o golpe marcial aparece no Atacar da própria peça');
  await clicar(p, '.tp-mov [data-a="mov-modo"][data-v="correr"]');
  ok(await p.evaluate((k) => APP.movDe(k, APP.estado.tokens[k]).lim, tk) === mv0.lim * 2 && /ação completa/.test(await txt('#toast')), 'Correr dobra (gasta a ação completa)');
  await clicar(p, '.tp-mov [data-a="mov-modo"][data-v="comp"]');
  ok(await p.evaluate((k) => APP.movDe(k, APP.estado.tokens[k]).lim, tk) === mv0.lim + 2 * mv0.agi, 'Andar mais soma 2 m por Agilidade');
  await larguraOk('Painel com o deslocamento');
  await clicar(p, '.tp-mov [data-a="mov-modo"][data-v=""]');
  await clicar(p, '[data-a="tab-sel-x"]');
  await p.evaluate(() => { window.__gm = APP.gm; APP.gm = false; });
  const bm = await p.locator('.tk[data-tk="' + tk + '"]').boundingBox();
  await p.mouse.move(bm.x + bm.width / 2, bm.y + bm.height / 2); await p.mouse.down();
  await p.mouse.move(bm.x + bm.width / 2, bm.y + bm.height / 2 + 6 * 64, { steps: 8 });
  const regL = (await txt('.tab-m')).trim();
  ok(regL === '12 de ' + mv0.lim + ' m' && await p.locator('.tab-m.longe').count() === 1 && await p.locator('.tab-linha.longe').count() === 1, 'arrastando além do limite, a régua avisa (' + regL + ')');
  await p.mouse.up(); await quadro(p); await p.waitForTimeout(150);
  const tL = await p.evaluate((k) => JSON.parse(localStorage.getItem('cam:db')).tokens[k], tk);
  ok(tL.x === 26 && tL.y === 2 + Math.trunc(mv0.lim / 2) && /parou no limite/.test(await txt('#toast')), 'jogador: a peça para no limite da rodada (y ' + tL.y + ': ' + await txt('#toast') + ')');
  await p.evaluate(() => { APP.gm = window.__gm; });
  const bm2 = await p.locator('.tk[data-tk="' + tk + '"]').boundingBox();
  await p.mouse.move(bm2.x + bm2.width / 2, bm2.y + bm2.height / 2); await p.mouse.down();
  await p.mouse.move(bm2.x + bm2.width / 2, bm2.y + bm2.height / 2 + 2 * 64, { steps: 6 });
  await p.mouse.up(); await quadro(p); await p.waitForTimeout(150);
  const tM = await p.evaluate((k) => JSON.parse(localStorage.getItem('cam:db')).tokens[k], tk);
  ok(tM.y === tL.y + 2 && /o mestre pode/.test(await txt('#toast')), 'mestre: passa do limite e só é avisado (' + await txt('#toast') + ')');
  await p.evaluate(() => { APP.movIni = {}; });
  await pos(tk, 5, 5); await pos(tkNpc, 6, 5);
  await p.evaluate((pj) => APP.mexer(pj, { 'd.marcial.gt': null }), ids.pj);
  await p.goto(srv.url + '#/mapa'); await p.waitForSelector('.tab'); await quadro(p);
  await clicar(p, '[data-a="tab-moldes"]');
  ok(await p.locator('.molde').count() === 9, 'nove moldes de mapa');
  await larguraOk('Folha de mapas');
  await clicar(p, '.trocar-fundo summary');
  ok((await p.evaluate(() => Promise.all([...document.querySelectorAll('.molde img')].map((i) => i.decode().then(() => i.naturalWidth > 0, () => false))))).every(Boolean), 'todos os moldes desenham');
  await clicar(p, '.molde[data-v="kyoto"]');
  ok(await p.evaluate(() => JSON.parse(localStorage.getItem('cam:db')).mesa.mapa.molde === 'kyoto'), 'troca de molde salva');
  await clicar(p, '.folha-x');
  const z1 = await p.evaluate(() => APP.vista.z);
  await clicar(p, '[data-a="tab-zoom"][data-v="1"]');
  ok(await p.evaluate(() => APP.vista.z) > z1, 'botão + aproxima');

  // peças não ficam uma em cima da outra; se ficarem, aparecem lado a lado
  const db0 = () => p.evaluate(() => JSON.parse(localStorage.getItem('cam:db')));
  const tkN = await p.evaluate(() => Object.keys(APP.estado.tokens).find((k) => APP.estado.tokens[k].tipo === 'npc'));
  await p.evaluate(([a, b]) => { const t = APP.estado.tokens[b]; return APP.banco.token(a, { x: t.x + 3, y: t.y, tam: 1 }); }, [tk, tkN]);
  await p.evaluate((b) => { const t = APP.estado.tokens[b], s = document.querySelector('.tab').getBoundingClientRect(); APP.vista = { x: s.width / 2 - (t.x * 64 + 128), y: s.height / 2 - t.y * 64, z: 1 }; APP.render(); }, tkN);
  await quadro(p); await p.waitForTimeout(350);
  const bA = await p.locator('.tk[data-tk="' + tk + '"]').boundingBox(), bN = await p.locator('.tk[data-tk="' + tkN + '"]').boundingBox();
  await p.mouse.move(bA.x + bA.width / 2, bA.y + bA.height / 2); await p.mouse.down();
  await p.mouse.move(bN.x + bN.width / 2 + 8, bN.y + bN.height / 2, { steps: 8 }); await p.mouse.up(); await quadro(p); await p.waitForTimeout(100);
  const sob = (await db0()).tokens;
  ok(Math.max(Math.abs(sob[tk].x - sob[tkN].x), Math.abs(sob[tk].y - sob[tkN].y)) === 1 && !Object.keys(sob).some((k) => k !== tk && sob[k].x === sob[tk].x && sob[k].y === sob[tk].y), 'soltar em cima de outra peça cai no quadrado livre do lado');
  await p.evaluate(([a, b]) => { const t = APP.estado.tokens[b]; return APP.banco.token(a, { x: t.x, y: t.y }); }, [tk, tkN]);
  await quadro(p); await p.waitForTimeout(350);
  ok(await p.locator('.tk.junto').count() === 2, 'duas peças no mesmo quadrado aparecem lado a lado');
  const jA = await p.locator('.tk[data-tk="' + tk + '"]').boundingBox(), jN = await p.locator('.tk[data-tk="' + tkN + '"]').boundingBox();
  ok(jA.x + jA.width <= jN.x + 12 || jN.x + jN.width <= jA.x + 12, 'as duas dá pra ver e tocar');
  await p.evaluate(([a, b]) => { const t = APP.estado.tokens[b]; return APP.banco.token(a, { x: t.x + 2, y: t.y }); }, [tk, tkN]);

  // iniciativa no canto do mapa
  await p.evaluate((i) => APP.banco.combate({ rodada: 2, turno: 0, ordem: [{ id: i.npc, nome: 'Maldição', vel: 13 }, { id: i.pj, nome: 'Eu', vel: 9 }] }), ids);
  await p.waitForFunction(() => /Rodada 2/i.test((document.querySelector('.tab-ini') || {}).textContent || ''), null, { timeout: 3000 }).catch(() => { });
  ok(/Rodada 2/i.test(await txt('.tab-ini')), 'iniciativa aparece no canto do mapa');
  await clicar(p, '[data-a="ini-mapa"]');
  ok(await p.locator('.tab-ini-l [data-a="ini-ir"]').count() === 2, 'tocar abre a ordem no próprio mapa');
  await larguraOk('Iniciativa no mapa');
  await clicar(p, '.tab-ini-l [data-a="ini-ir"][data-v="' + ids.npc + '"]');
  ok(await p.evaluate((b) => APP.sel === b, tkN) && await p.isVisible('.tab-sel') && !(await p.isVisible('.tab-ini-l')), 'tocar na ordem leva até a peça (e fecha a lista)');
  await clicar(p, '[data-a="tab-sel-x"]');
  await p.evaluate(() => APP.banco.combate(null));

  // mapas salvos: o mestre prepara outro mapa sem os jogadores verem e põe na mesa
  await clicar(p, '[data-a="tab-moldes"]');
  ok(await p.locator('.cena').count() === 1 && /na mesa/i.test(await txt('.cena')), 'lista de mapas começa com o da mesa');
  await clicar(p, '[data-a="cena-novo"]');
  await preencher(p, '#cena-nome', 'Escola à noite');
  await clicar(p, '.molde[data-v="jujutsu"]');
  await p.waitForTimeout(150); await quadro(p);
  const prepId = await p.evaluate(() => APP.preparando());
  const velho = await p.evaluate(() => APP.estado.mapa.cena);
  ok(!!prepId && !!velho && await p.isVisible('.tab-prep') && await p.evaluate(() => APP.mapaAtual().molde === 'jujutsu'), 'mapa novo da Escola Jujutsu abre pra preparar');
  ok(await p.locator('.tk').count() === 0 && (await db0()).mesa.mapa.molde === 'kyoto', 'preparar não mexe no mapa da mesa');
  await larguraOk('Preparando mapa');
  await clicar(p, '[data-a="tab-pecas"]');
  ok(await p.locator('.obj-b').count() >= 20, 'objetos do mestre na folha de peças');
  await clicar(p, '.obj-b[data-v="corpo"]');
  await p.waitForSelector('.tk-obj'); await p.waitForTimeout(100);
  ok((await db0()).guardadas && Object.values((await db0()).guardadas).some((g) => g.cena === prepId && g.obj === 'corpo') && !Object.values((await db0()).tokens).some((t) => t.tipo === 'obj'), 'corpo fica guardado no mapa preparado');
  await clicar(p, '.tk-obj');
  await clicar(p, '[data-a="tk-girar"]');
  ok(await p.evaluate(() => Object.values(APP.estado.guardadas).some((g) => g.rot === 90)), 'objeto gira');
  await clicar(p, '[data-a="tab-sel-x"]');
  await clicar(p, '[data-a="nevoa-modo"]');
  ok(await p.isVisible('.tab-nv'), 'modo névoa abre');
  const bxN = await p.locator('.tab').boundingBox();
  await p.mouse.move(bxN.x + 40, bxN.y + 330); await p.mouse.down(); await p.mouse.move(bxN.x + bxN.width - 40, bxN.y + 345, { steps: 10 }); await p.mouse.up();
  await clicar(p, '.tab-nv [data-a="nevoa-modo"]'); await p.waitForTimeout(100);
  ok(((await db0()).cenas[prepId].nevoa || '').indexOf('1') >= 0 && !(await db0()).mesa.mapa.nevoa && await p.locator('.tab-nevoa').count() === 1, 'névoa pintada fica no mapa preparado');
  await clicar(p, '.tab-prep [data-a="cena-mesa"]');
  await clicar(p, '.folha [data-a="cena-mesa-ok"]');
  await p.waitForFunction((id) => APP.estado.mapa && APP.estado.mapa.cena === id, prepId, { timeout: 3000 }).catch(() => { });
  let db1 = await db0();
  ok(db1.mesa.mapa.molde === 'jujutsu' && (db1.mesa.mapa.nevoa || '').indexOf('1') >= 0 && !(await p.evaluate(() => APP.preparando())), 'pôr na mesa troca o mapa de todo mundo, com a névoa');
  ok(Object.values(db1.tokens).some((t) => t.obj === 'corpo') && Object.values(db1.tokens).some((t) => t.tipo === 'pj') && !Object.values(db1.tokens).some((t) => t.tipo === 'npc'), 'vão junto as peças dos jogadores; o NPC fica no mapa velho');
  ok(Object.values(db1.guardadas).filter((g) => g.cena === velho).length === 2, 'o mapa velho fica guardado com as peças dele');
  await clicar(p, '[data-a="tab-moldes"]');
  ok(await p.locator('.cena').count() === 2, 'os dois mapas na lista');
  await clicar(p, '.cena [data-a="cena-mesa"][data-v="' + velho + '"]');
  await clicar(p, '.folha [data-a="cena-mesa-ok"]');
  await p.waitForFunction((id) => APP.estado.mapa && APP.estado.mapa.cena === id, velho, { timeout: 3000 }).catch(() => { });
  db1 = await db0();
  ok(db1.mesa.mapa.molde === 'kyoto' && !db1.mesa.mapa.nevoa && Object.values(db1.tokens).some((t) => t.tipo === 'npc') && Object.values(db1.guardadas).some((g) => g.obj === 'corpo' && g.cena === prepId), 'voltar o mapa velho traz tudo como estava');
  ok((db1.cenas[prepId].nevoa || '').indexOf('1') >= 0, 'a escola guarda a névoa dela');

  // celular (no modo local a pessoa é o mestre)
  await p.goto(srv.url + '#/cel');
  await p.waitForSelector('.cel');
  await larguraOk('Celular');
  await preencher(p, '#cel-npc', 'Diretor');
  await clicar(p, 'form[data-a-submit="cel-npc"] button');
  await p.waitForTimeout(100);
  await clicar(p, '.cel-conv[href="#/cel/todos"]');
  await p.waitForSelector('#cel-txt');
  await preencher(p, '#cel-txt', 'Reunião às oito.');
  await p.press('#cel-txt', 'Enter');
  await p.waitForSelector('.msg.eu');
  ok(/Reunião às oito/.test(await txt('.cel-msgs')), 'mensagem aparece no grupo');
  await larguraOk('Conversa');
  ok(await p.evaluate(() => document.querySelector('.cel-comp').getBoundingClientRect().bottom <= innerHeight + 1), 'campo de mensagem cabe na tela');
  await clicar(p, '.cel-ctrl summary');
  await clicar(p, '[data-a="cel-ruido"][data-v="3"]');
  ok(await p.isVisible('.cel.r3'), 'interferência forte aparece no celular');
  const frase = 'Ninguém sai da sala antes de eu chegar, entendido? Repito, ninguém sai.';
  await preencher(p, '#cel-txt', frase);
  await p.press('#cel-txt', 'Enter'); await p.waitForTimeout(100); await quadro(p);
  ok(await p.evaluate((f) => APP.estado.msgs[APP.estado.msgs.length - 1].texto !== f, frase), 'mensagem com chiado chega embaralhada');
  await clicar(p, '[data-a="cel-sinal"]');
  ok(/Sem serviço/.test(await txt('.cel-st')), 'linha cortada mostra sem serviço');
  ok(await p.isVisible('#cel-txt'), 'o mestre continua mandando com a linha cortada');
  await clicar(p, '[data-a="cel-sinal"]');
  await clicar(p, '[data-a="cel-ruido"][data-v="0"]');
  ok(await p.evaluate(() => APP.cel.embaralhar('abc', 0) === 'abc' && APP.cel.embaralhar('', 3) === ''), 'sem interferência o texto não muda');

  // loja: dinheiro na Bolsa, aberta e fechada, comprar, versão amaldiçoada, bloqueio pelo grau, melhoria, estoque, salário, criar, Forjador, catálogo do mestre
  const db = () => p.evaluate(() => JSON.parse(localStorage.getItem('cam:db')));
  const lojaId = await p.evaluate(() => { const d = REGRAS.nova('pj'); d.nome = 'Comprador Teste'; d.grau = 1; d.attr.fisico = 2; d.attr.jujutsu = 3; return APP.novaFicha('pj', d); });
  const eqDe = async (loja) => Object.values((await db()).fichas[lojaId].d.equip || {}).filter((e) => e.loja === loja);
  await p.goto(srv.url + '#/f/' + lojaId + '/bolsa'); await p.waitForSelector('.din-c');
  await preencher(p, 'input[data-k="dinheiro"]', '60000'); await p.waitForTimeout(500); await quadro(p);
  ok(/60\.000¥/.test(await txt('.din-v')) && (await db()).fichas[lojaId].d.dinheiro === 60000, 'Bolsa: dinheiro da ficha em ienes, salvo');
  await larguraOk('Bolsa com dinheiro');
  await clicar(p, '.din-c a[data-a="loja-com"]'); await p.waitForSelector('.loja'); await quadro(p);
  ok(await p.inputValue('.lj-quem select') === lojaId && /60\.000¥/.test(await txt('.lj-din')), 'a loja abre com o personagem da Bolsa e o dinheiro dele');
  ok(/fechada/i.test(await txt('.lj-topo .tag')), 'a loja começa fechada');
  await larguraOk('Loja');
  await p.evaluate(() => { APP.gm = false; APP.render(); }); await quadro(p);
  ok(/fechada/.test(await txt('.lj-fechada')) && await p.locator('[data-a="loja-comprar"]').count() === 0 && await p.locator('.nav [href="#/mesa"]').count() === 0, 'loja fechada: o jogador só olha');
  await p.evaluate(() => { APP.gm = true; });
  await p.goto(srv.url + '#/loja/mestre'); await p.waitForSelector('.lj-ab'); await quadro(p);
  await larguraOk('Loja do mestre');
  await clicar(p, '.lj-ab [data-a="loja-abrir"][data-v="1"]'); await p.waitForTimeout(100);
  ok((await db()).mesa.loja.aberta === true && /aberta/.test(await txt('.lj-topo .tag')), 'o mestre abre a loja');
  await clicar(p, '[data-a="loja-cat"][data-v="media"]');
  await clicar(p, '[data-a="loja-ed"][data-v="katana"]');
  await preencher(p, 'input[data-lk="itens.katana.estoque"]', '1');
  await preencher(p, 'input[data-lk="itens.katana.preco"]', '12000');
  await p.waitForTimeout(600);
  ok((await db()).mesa.loja.itens.katana.estoque === 1 && (await db()).mesa.loja.itens.katana.preco === 12000, 'catálogo: o mestre muda preço e estoque');
  await larguraOk('Catálogo aberto');
  await p.goto(srv.url + '#/loja'); await p.waitForSelector('.lj-l'); await quadro(p);
  await clicar(p, '[data-a="loja-cat"][data-v="media"]');
  ok(/12\.000¥/.test(await txt('[data-key="itkatana"] .lj-p')) && /restam 1/.test(await txt('[data-key="itkatana"]')), 'vitrine mostra o preço e o estoque novos');
  await clicar(p, '[data-key="itkatana"] [data-a="loja-comprar"]');
  ok(/Comprar Katana/.test(await txt('#folha')) && /48\.000¥/.test(await txt('#folha')), 'confirmação mostra quanto sobra');
  await clicar(p, '[data-a="loja-ok"]'); await p.waitForTimeout(300); await quadro(p);
  let d1 = await db();
  ok(d1.fichas[lojaId].d.dinheiro === 48000 && (await eqDe('katana')).length === 1 && d1.mesa.loja.itens.katana.estoque === 0, 'comprar: tira o dinheiro, põe na Bolsa e baixa o estoque');
  ok(Object.values(d1.rolagens).some((r) => r.acao === 'compra' && r.alvoId === 'katana' && /Comprou Katana/.test(r.titulo)), 'a compra vai pro histórico');
  ok(/esgotado/i.test(await txt('[data-key="itkatana"]')) && await p.isDisabled('[data-key="itkatana"] [data-a="loja-comprar"]'), 'esgotado não compra');
  // jogador: grau 3 compra arma até Semi-Grau 2; Grau 2 bloqueado
  await p.evaluate(() => { APP.gm = false; APP.render(); }); await quadro(p);
  const opDis = (v) => p.$eval('[data-key="itespada-longa"] option[value="espada-longa|' + v + '"]', (o) => o.disabled);
  ok(await opDis('g2') && !(await opDis('s2')) && /acima do seu grau/.test(await txt('[data-key="itespada-longa"] option[value="espada-longa|g1"]')), 'versão amaldiçoada acima de 1 grau do personagem fica bloqueada');
  await p.selectOption('[data-key="itespada-longa"] select', 'espada-longa|g3'); await quadro(p);
  ok(/Falta 6\.000¥/.test(await txt('[data-key="itespada-longa"]')) && await p.isDisabled('[data-key="itespada-longa"] [data-a="loja-comprar"]'), 'sem dinheiro, diz quanto falta');
  await p.selectOption('[data-key="itespada-longa"] select', 'espada-longa|g4'); await quadro(p);
  ok(/29\.000¥/.test(await txt('[data-key="itespada-longa"] .lj-p')) && /2d8\+4\+1d2/.test(await txt('[data-key="itespada-longa"] .lj-st')), 'Grau 4 soma 20.000¥ e +1d2 de dano');
  await clicar(p, '[data-key="itespada-longa"] [data-a="loja-comprar"]');
  await clicar(p, '[data-a="loja-ok"]'); await p.waitForTimeout(300); await quadro(p);
  const el = (await eqDe('espada-longa'))[0];
  ok(el && el.grau === 'g4' && /amaldiçoada \(Grau 4\)/.test(el.nome) && (await db()).fichas[lojaId].d.dinheiro === 19000, 'jogador compra com a loja aberta: arma amaldiçoada Grau 4');
  await clicar(p, '[data-key="itespada-longa"] .lj-mel summary');
  await clicar(p, '[data-key="itespada-longa"] [data-a="loja-mel"][data-v="espada-longa|afiar"]');
  await clicar(p, '[data-a="loja-ok"]'); await p.waitForTimeout(300); await quadro(p);
  const el2 = (await eqDe('espada-longa'))[0];
  ok(el2.melh && el2.melh.afiar && el2.melh.afiar.dano === '+2' && (await db()).fichas[lojaId].d.dinheiro === 15500, 'melhoria comprada vai pro item (3.500¥)');
  const eqEl = (await db()).fichas[lojaId].d.equip, elId = Object.keys(eqEl).find((k) => eqEl[k].loja === 'espada-longa');
  ok(await p.evaluate(([id, e]) => /2d8\+4\+2\+1d2/.test(APP.golpePrep(id, e, false).expr) && APP.golpePrep(id, e, false).bonus === 2, [lojaId, elId]), 'no golpe: dano com melhoria e grau, mais o Físico');
  // estoque baixa pelo aparelho do mestre quando o jogador compra
  await p.evaluate(() => { APP.gm = true; }); await p.goto(srv.url + '#/loja/mestre'); await p.waitForSelector('.lj-ab');
  await clicar(p, '[data-a="loja-cat"][data-v="municao"]');
  await clicar(p, '[data-a="loja-ed"][data-v="bala-curta"]');
  await preencher(p, 'input[data-lk="itens.bala-curta.estoque"]', '5'); await p.waitForTimeout(600);
  await p.goto(srv.url + '#/loja'); await p.waitForSelector('.lj-l');
  await p.evaluate(() => { APP.gm = false; APP.render(); }); await quadro(p);
  await clicar(p, '[data-a="loja-cat"][data-v="municao"]');
  for (let i = 0; i < 2; i++) { await clicar(p, '[data-key="itbala-curta"] [data-a="loja-comprar"]'); await clicar(p, '[data-a="loja-ok"]'); await p.waitForTimeout(250); }
  ok((await eqDe('bala-curta')).length === 1 && (await eqDe('bala-curta'))[0].q === 2 && (await db()).mesa.loja.itens['bala-curta'].estoque === 5, 'munição junta na mesma linha; sem o mestre, o estoque fica');
  await p.evaluate(() => { APP.gm = true; APP.aoCompras(APP.estado.rolagens); }); await p.waitForTimeout(300);
  await p.evaluate(() => APP.aoCompras(APP.estado.rolagens)); await p.waitForTimeout(300);
  ok((await db()).mesa.loja.itens['bala-curta'].estoque === 3, 'o aparelho do mestre conta as compras do jogador uma vez só');
  // salário e dinheiro na aba do mestre
  await p.goto(srv.url + '#/loja/mestre'); await p.waitForSelector('.lj-dins');
  const din0 = (await db()).fichas[lojaId].d.dinheiro;
  await clicar(p, '[data-a="loja-salario"]');
  ok(/Comprador Teste: \+17\.000¥/.test(await txt('#folha')), 'salário do Grau 3: 17.000¥');
  await clicar(p, '[data-a="loja-salario-ok"]'); await p.waitForTimeout(300);
  ok((await db()).fichas[lojaId].d.dinheiro === din0 + 17000, 'pagar o salário soma no dinheiro');
  await preencher(p, '[data-key="d' + lojaId + '"] .lj-q', '500');
  await clicar(p, '[data-key="d' + lojaId + '"] [data-a="loja-din"][data-n="-1"]'); await p.waitForTimeout(300);
  ok((await db()).fichas[lojaId].d.dinheiro === din0 + 16500, 'o mestre tira dinheiro de um jogador');
  // item novo do mestre: começa fora da loja, depois vai pra venda; dar de graça
  await clicar(p, '[data-a="loja-cat"][data-v="outro"]');
  await clicar(p, '[data-a="loja-novo"]'); await p.waitForTimeout(100);
  const novoId = await p.evaluate(() => APP.estado.lojaEd);
  await preencher(p, 'input[data-lk="itens.' + novoId + '.nome"]', 'Amuleto Teste');
  await preencher(p, 'input[data-lk="itens.' + novoId + '.preco"]', '700'); await p.waitForTimeout(600);
  ok((await db()).mesa.loja.itens[novoId].on === false, 'item novo do mestre começa fora da loja');
  await p.goto(srv.url + '#/loja'); await p.waitForSelector('.lj-l'); await clicar(p, '[data-a="loja-cat"][data-v="outro"]');
  ok(!/Amuleto Teste/.test(await txt('.lj-l')), 'fora da loja não aparece na vitrine');
  await p.goto(srv.url + '#/loja/mestre'); await p.waitForSelector('.lj-cat'); await clicar(p, '[data-a="loja-cat"][data-v="outro"]');
  if (!(await p.isVisible('input[data-lk="itens.' + novoId + '.on"]'))) await clicar(p, '[data-a="loja-ed"][data-v="' + novoId + '"]');
  await clicar(p, 'input[data-lk="itens.' + novoId + '.on"]'); await p.waitForTimeout(500);
  await p.selectOption('#lj-dar', lojaId); await clicar(p, '[data-a="loja-dar"][data-v="' + novoId + '"]'); await p.waitForTimeout(300);
  ok((await eqDe(novoId)).length === 1 && (await db()).mesa.loja.itens[novoId].on === true, 'mestre põe à venda e dá de graça pra uma ficha');
  await p.goto(srv.url + '#/loja'); await p.waitForSelector('.lj-l'); await clicar(p, '[data-a="loja-cat"][data-v="outro"]');
  ok(/Amuleto Teste/.test(await txt('.lj-l')) && /700¥/.test(await txt('[data-key="it' + novoId + '"]')), 'à venda aparece na vitrine');
  // criar item e Forjador de Armas
  await p.goto(srv.url + '#/loja/criar'); await p.waitForSelector('[data-a="loja-criar"]');
  await preencher(p, 'input[data-lr="nome"]', 'Cutelo Teste');
  await preencher(p, 'input[data-lr="dado"]', '2d6+1');
  await clicar(p, '[data-a="loja-criar"]'); await p.waitForTimeout(300);
  const cut = Object.values((await db()).fichas[lojaId].d.equip).find((e) => e.nome === 'Cutelo Teste');
  ok(cut && cut.feito === true && cut.branca === true && cut.dado === '2d6+1', 'criar item: vai pra Bolsa marcado como feito por quem joga');
  ok(/Forjador de Armas/.test(await txt('#tela')) && await p.locator('[data-a="loja-forjar"]').count() === 0, 'sem a especialização, amaldiçoar explica quem faz');
  await larguraOk('Criar item');
  await p.evaluate((id) => APP.mexer(id, { 'd.espec': 'Forjador de Armas', 'd.grau': 4 }), lojaId); await quadro(p);
  ok(/Semi-Grau 2/.test(await txt('#tela')), 'Forjador básico no Semi-Grau 1: a arma vira Semi-Grau 2');
  const eqTudo = (await db()).fichas[lojaId].d.equip, cutId = Object.keys(eqTudo).find((k) => eqTudo[k].nome === 'Cutelo Teste');
  await p.evaluate(() => { window.__rnd = Math.random; Math.random = () => 0.99; });
  await clicar(p, '[data-a="loja-forjar"][data-v="' + cutId + '|s2"]'); await p.waitForTimeout(400);
  await p.evaluate(() => { Math.random = window.__rnd; });
  ok((await db()).fichas[lojaId].d.equip[cutId].grau === 's2', 'Forjador amaldiçoa a arma com o teste de Jujutsu');
  await p.evaluate(() => APP.acoes.fechar());
  await p.goto(srv.url + '#/f/' + lojaId + '/bolsa'); await p.waitForSelector('.din-c');
  ok(/Feita por quem joga/.test(await txt('.aba-corpo')) && /Amaldiçoada Semi-Grau 2/.test(await txt('.aba-corpo')) && /2d6\+1\+1d6/.test(await txt('.aba-corpo')), 'Bolsa mostra quem fez, o grau e o dano com tudo');
  await larguraOk('Bolsa com itens da loja');
  await p.goto(srv.url + '#/mesa'); await p.waitForSelector('.mesa');
  ok(await p.isVisible('.mesa [data-a="loja-abrir"]'), 'cartão Loja na tela Mesa');

  // subir de grau pelo mestre: PV, PEA, PE, PA e PM sobem sozinhos; a ficha avisa o que ganhou e o que falta distribuir
  await p.waitForSelector('.subir-c');
  const sg = await p.evaluate(() => { const id = Object.keys(APP.estado.fichas).find((i) => APP.estado.fichas[i].tipo === 'pj' && APP.c(i).gi < 3); const c = APP.c(id); return { id, gi: c.gi, pv: c.pv, pm: c.pm.total, grau: APP.estado.fichas[id].d.grau }; });
  await clicar(p, '.subir-c [data-a="subir"][data-v="' + sg.id + '"]');
  const sg2 = await p.evaluate((id) => { const c = APP.c(id); return { gi: c.gi, pv: c.pv, pm: c.pm.total, subiu: APP.ficha(id).d.subiu }; }, sg.id);
  ok(sg2.gi === sg.gi + 1 && sg2.pv > sg.pv && sg2.pm > sg.pm && sg2.subiu && sg2.subiu.de === sg.gi, 'mestre sobe o grau na Mesa e PV e PM sobem sozinhos (' + sg.pv + ' para ' + sg2.pv + ' PV)');
  await p.goto(srv.url + '#/f/' + sg.id + '/combate'); await p.waitForSelector('.cartao.subiu');
  ok(/Subiu pra/.test(await txt('.cartao.subiu')) && /Ganhou[^]*PV[^]*PM/.test(await txt('.cartao.subiu')) && /Distribuir \d+ P[AM]|Tudo distribuído/.test(await txt('.cartao.subiu')), 'a ficha avisa o que ganhou e o que falta distribuir');
  await larguraOk('aviso de subir de grau');
  await clicar(p, '.cartao.subiu [data-a="subiu-ok"]');
  ok(await p.locator('.cartao.subiu').count() === 0, 'Entendi tira o aviso');
  await p.goto(srv.url + '#/mesa'); await p.waitForSelector('.subir-c');
  const antesTodos = await p.evaluate(() => Object.keys(APP.estado.fichas).filter((i) => APP.estado.fichas[i].tipo === 'pj').map((i) => [i, APP.c(i).gi]));
  await clicar(p, '[data-a="subir-todos"]'); await clicar(p, '.folha [data-a="subir-todos-ok"]');
  ok(await p.evaluate((l) => l.every(([i, gi]) => APP.c(i).gi === Math.min(gi + 1, APP.c(i).graus.length - 1)), antesTodos), 'Todos os jogadores sobem 1 grau');
  await p.evaluate((l) => l.forEach(([i, gi]) => APP.mexer(i, { 'd.grau': gi, 'd.subiu': null })), antesTodos);
  await p.evaluate((a) => APP.mexer(a.id, { 'd.grau': a.grau }), sg); await quadro(p);

  // shikigami no mapa: invocar põe a peça do lado de quem invocou, ele age pela mira, leva golpe no PV dele, reage, é destruído e conta a recarga
  await p.evaluate((i) => { APP.set(i.pj, 'dano', { pv: 0, pea: 0, pe: 0 }); APP.mexer(i.npc, { 'd.dano.pv': 0, 'd.cond': null, 'd.condT': null, 'd.efeitos': null, 'd.protecao': null });
    APP.mexer(i.pj, { 'd.cond': null, 'd.condT': null, 'd.shikigamis.sht': { nome: 'Cão Teste', estagio: 0, attr: { jujutsu: 1, fisico: 3, agilidade: 1 }, dano: { pv: 0, pe: 0 }, invocado: false, destruido: false, o: 1,
      pre: { mor: { nome: 'Mordida Teste', tipo: 'fisica', efeitos: 2, dado: '2d6', alcance: 0, texto: 'Morde e deixa Envenenado', o: 1 } } } }); }, ids);
  await pos(tk, 4, 4); await pos(tkNpc, 9, 4);
  await p.goto(srv.url + '#/f/' + ids.pj + '/combate'); await p.waitForSelector('.ficha [data-a="invocar"][data-v="sht"]');
  await clicar(p, '.ficha [data-a="invocar"][data-v="sht"]:not([data-n])'); await p.waitForTimeout(400);
  const tkS = await p.evaluate((i) => APP.shPeca(i, 'sht'), ids.pj), tS = await p.evaluate((k) => k && APP.estado.tokens[k], tkS);
  ok(tS && tS.tipo === 'sh' && tS.x === 5 && tS.y === 4 && tS.dt === 11 && tS.nome === 'Cão Teste' && !tS.ficha, 'invocar põe o shikigami no mapa do lado de quem invocou, com a Velocidade dele');
  ok(/Golpe[^]*3d4[^]*Mordida Teste[^]*2 PE[^]*Envenenado/.test(await txt('.ficha .sh-campo')), 'cartão Invocações mostra o golpe e as ações pré-definidas com o custo');
  await larguraOk('Invocações com o shikigami em campo');
  await p.goto(srv.url + '#/mapa'); await p.waitForSelector('.tab'); await quadro(p);
  ok(await p.isVisible('.tk.tk-sh[data-tk="' + tkS + '"] .tk-shk'), 'a peça do shikigami aparece no mapa com o selo');
  await clicar(p, '.tk[data-tk="' + tkS + '"]');
  if (await p.isVisible('[data-a="agir-modo"][data-v="com"]')) await clicar(p, '[data-a="agir-modo"][data-v="com"]');
  ok(/PV\s*20\/20/.test(await txt('.tab-sel')) && /Escolha o que Cão Teste faz/.test(await txt('.tp-meu')) && /Mordida Teste/.test(await txt('.tp-meu')), 'tocar no shikigami mostra PV, PE e o que ele faz');
  await larguraOk('Agir com o shikigami');
  await clicar(p, '.tp-meu [data-a="sh-mira"][data-v="' + tkS + '|mor"]');
  ok(await p.locator('.tk.mira-nao[data-tk="' + tkNpc + '"]').count() === 1, 'a mira sai da peça do shikigami: longe fica apagado');
  await pos(tkNpc, 6, 4); await quadro(p);
  await p.evaluate(() => { window.__r = Math.random; Math.random = () => 0.99; });
  await clicar(p, '.tk[data-tk="' + tkNpc + '"]'); await p.waitForTimeout(400);
  const rSh = await p.evaluate(() => APP.estado.ultima), nSh = await npcDb();
  ok(rSh && rSh.quem === 'Cão Teste' && rSh.titulo === 'Mordida Teste' && rSh.alvoId === ids.npc && rSh.ok && rSh.ficha === 'tk:' + tkS && nSh.d.cond.envenenado && nSh.d.dano.pv > 0, 'a ação pré-definida sai em nome do shikigami e põe dano e condição no alvo');
  ok(await p.evaluate((i) => APP.ficha(i).d.shikigamis.sht.dano.pe, ids.pj) === 2, 'a ação gasta 1 PE do shikigami por efeito');
  if (await p.isVisible('.palco-c [data-a="nao-reagir"]')) await clicar(p, '.palco-c [data-a="nao-reagir"]');
  await p.evaluate((i) => { APP.estado.palco = null; APP.mexer(i, { 'd.dano.pv': 0, 'd.cond': null, 'd.condT': null, 'd.efeitos': null }); APP.render(); }, ids.npc);
  await p.evaluate((a) => APP.atacar(a.npc, 'tk:' + a.s, { tipo: 'golpe', qual: 'punho' }), { npc: ids.npc, s: tkS }); await p.waitForTimeout(400);
  ok(await p.evaluate((i) => APP.ficha(i).d.shikigamis.sht.dano.pv, ids.pj) > 0 && await p.isVisible('.palco-c [data-a="reagir"][data-v="desviar"]'), 'golpe no shikigami tira o PV dele na ficha de quem invocou, e ele pode reagir');
  await clicar(p, '.palco-c [data-a="reagir"][data-v="desviar"]'); await p.waitForTimeout(300);
  ok(await p.evaluate((i) => APP.ficha(i).d.shikigamis.sht.dano.pv, ids.pj) === 0, 'o shikigami desviou: o PV volta');
  await p.evaluate((i) => { APP.estado.palco = null; APP.mexer(i, { 'd.shikigamis.sht.dano.pv': 19 }); }, ids.pj);
  await p.evaluate((a) => APP.atacar(a.npc, 'tk:' + a.s, { tipo: 'golpe', qual: 'punho' }), { npc: ids.npc, s: tkS }); await p.waitForTimeout(500);
  await p.evaluate(() => { Math.random = window.__r; });
  const sh2 = await p.evaluate((i) => APP.ficha(i).d.shikigamis.sht, ids.pj);
  ok(sh2.destruido && !sh2.invocado && sh2.recarga === 6 && !(await p.evaluate((k) => !!APP.estado.tokens[k], tkS)), 'PV 0: o shikigami é destruído, sai do mapa e entra a recarga de 6 turnos');
  await p.evaluate((pj) => APP.tique({ rodada: 70, turno: 0, ordem: [{ id: pj }] }, { rodada: 69 }), ids.pj); await p.waitForTimeout(200);
  ok(await p.evaluate((i) => APP.ficha(i).d.shikigamis.sht.recarga, ids.pj) === 5, 'a recarga conta na vez de quem invocou');
  await p.evaluate(() => { APP.estado.palco = null; APP.estado.folha = null; APP.render(); });
  await p.goto(srv.url + '#/f/' + ids.pj + '/extras'); await p.waitForSelector('.ficha');
  await p.evaluate(() => document.querySelectorAll('.ficha details').forEach((d) => { d.open = true; })); await quadro(p);
  ok(/Ações pré-definidas\s*1\/1/.test(await txt('.ficha')) && await p.isVisible('.ficha .sh-pre') && /recarga de 6 turnos \(faltam 5\)/.test(await txt('.ficha')), 'aba Extras: ações pré-definidas e a recarga que falta');
  await larguraOk('Extras com ação pré-definida');
  // foto do shikigami: vai pra ficha e pra peça dele
  const pngSh = await p.evaluate(() => { const c = document.createElement('canvas'); c.width = c.height = 300; const x = c.getContext('2d'); x.fillStyle = '#3c9'; x.fillRect(0, 0, 300, 300); return c.toDataURL('image/png'); });
  await p.setInputFiles('.ficha input[data-arquivo="sh-foto"]', { name: 's.png', mimeType: 'image/png', buffer: Buffer.from(pngSh.split(',')[1], 'base64') }); await p.waitForTimeout(500);
  ok(/^data:image\/jpeg/.test(await p.evaluate((i) => APP.ficha(i).d.shikigamis.sht.foto || '', ids.pj)) && await p.isVisible('.ficha img.sh-f'), 'foto do shikigami entra na ficha (e vai pra peça dele no mapa)');
  await p.evaluate((i) => APP.mexer(i.pj, { 'd.shikigamis.sht': null }), ids); await p.waitForTimeout(450);

  // Domínio Simples (Anti-Domínio 1): 8 PEA e 2 PE por rodada, trava técnica, 2 turnos de recarga ao desligar
  await p.evaluate((i) => { APP.set(i, 'dano', { pv: 0, pea: 0, pe: 0 }); APP.mexer(i, { 'd.maestria.antidominio': 1, 'd.combate.domSimples': null, 'd.combate.domSimplesRec': null }); }, ids.pj);
  await p.goto(srv.url + '#/f/' + ids.pj + '/combate'); await p.waitForSelector('.ficha .chip.dom');
  const ds0 = await p.evaluate((i) => APP.c(i).atual, ids.pj);
  await clicar(p, '.ficha .chip.dom');
  const ds1 = await p.evaluate((i) => ({ a: APP.c(i).atual, tv: REGRAS.travas(APP.ficha(i).d) }), ids.pj);
  ok(ds1.a.pea === ds0.pea - 8 && ds1.a.pe === ds0.pe - 2 && ds1.tv.tec && await p.isVisible('.ficha .chip.dom.on') && /Domínio Simples/.test(await txt('.ficha .trava')), 'Domínio Simples liga: −8 PEA, −2 PE e técnica travada');
  await larguraOk('Domínio Simples ligado');
  await p.evaluate((pj) => APP.tique({ rodada: 80, turno: 0, ordem: [{ id: pj }] }, { rodada: 79 }), ids.pj); await p.waitForTimeout(200);
  ok(await p.evaluate((i) => APP.c(i).atual.pea, ids.pj) === ds0.pea - 16, 'Domínio Simples paga de novo na vez de quem usa');
  await clicar(p, '.ficha .chip.dom.on');
  ok(await p.isVisible('.ficha .chip.dom[disabled]') && /recarga de 2 turnos/.test(await txt('.ficha .chip.dom')) && !(await p.evaluate((i) => REGRAS.travas(APP.ficha(i).d).tec, ids.pj)), 'desligar solta as técnicas e põe 2 turnos de recarga');
  await p.evaluate((pj) => APP.tique({ rodada: 81, turno: 0, ordem: [{ id: pj }] }, { rodada: 80 }), ids.pj); await p.waitForTimeout(200);
  ok(/recarga de 1 turno/.test(await txt('.ficha .chip.dom')), 'a recarga do Domínio Simples conta na vez');
  await p.evaluate((i) => { APP.set(i, 'dano', { pv: 0, pea: 0, pe: 0 }); APP.mexer(i, { 'd.maestria.antidominio': 0, 'd.combate.domSimplesRec': null }); }, ids.pj); await p.waitForTimeout(450);

  // Anti-Domínio: Saque Rápido (reflexo 18, cortes pelo grau, o Domínio Simples cai com 4 de recarga), Lua Nebulosa (+10 PEA, arma +10),
  // Luar da Noite (técnica de perto desviada), Amplificação (anula técnica e trava a própria), manutenção somada na vez
  await pertoDoPj();
  const ad0 = await p.evaluate((a) => ({ lib: (APP.ficha(a.npc).d.maestria || {}).liberacao }), ids);
  const adPrep = (pjx) => p.evaluate((a) => { APP.set(a.pj, 'dano', { pv: 0, pea: 0, pe: 0 }); APP.mexer(a.pj, Object.assign({ 'd.maestria.antidominio': 5, 'd.antidom': { a3: 'amplif' }, 'd.equip.tka': { nome: 'Katana de teste', dado: '1d8', branca: true }, 'd.combate.domSimples': true, 'd.combate.domSimplesRec': null, 'd.combate.luar': null, 'd.combate.amplif': null }, a.x));
    APP.mexer(a.npc, { 'd.dano.pv': 0, 'd.dano.pea': 0, 'd.cond': {}, 'd.condT': {}, 'd.efeitos': {}, 'd.ajuste.vel': -10, 'd.tecnicas.tz': { id: 'tz', nome: 'Raio de teste', dado: '2d6', nEfeitos: 1, uso: 'ataque', o: 99 } }); }, Object.assign({ x: pjx || {} }, ids));
  const ultimoLv = (fid) => p.evaluate((i) => (Object.values(APP.ficha(i).levou || {}).sort((x, y) => y.em - x.em)[0] || {}).v, fid);
  await adPrep(); await p.waitForTimeout(450);
  const aq1 = await p.evaluate((a) => { Math.random = () => 0.5; const pe0 = APP.c(a.pj).atual.pe; const r = APP.atacar(a.pj, null, { tipo: 'saque' }); if (r && APP.pendente(r)) APP.acoes['nao-reagir'](null, APP.marca(r)); Math.random = window.__r;
    const cb = APP.ficha(a.pj).d.combate || {}; return { r: r && r.titulo, total: r && r.total, pe: pe0 - APP.c(a.pj).atual.pe, ds: !!cb.domSimples, rec: cb.domSimplesRec, fis: APP.c(a.pj).attr.fisico }; }, ids);
  await p.waitForTimeout(300);
  ok(aq1.r === 'Saque Rápido' && aq1.total === 18 && aq1.pe === 3 && !aq1.ds && aq1.rec === 4 && await ultimoLv(ids.npc) === 5 + aq1.fis, 'Saque Rápido: reflexo 18, 1 corte da arma (Grau 4), +3 PE, e o Domínio Simples cai com 4 turnos de recarga');
  await adPrep(); await p.waitForTimeout(450);
  const aq2 = await p.evaluate((a) => { Math.random = () => 0.5; const pea0 = APP.c(a.pj).atual.pea; const r = APP.atacar(a.pj, a.npc, { tipo: 'lua' }); if (r && APP.pendente(r)) APP.acoes['nao-reagir'](null, APP.marca(r)); Math.random = window.__r;
    return { r: r && r.titulo, ok: r && r.ok, pea: pea0 - APP.c(a.pj).atual.pea, ds: !!(APP.ficha(a.pj).d.combate || {}).domSimples }; }, ids);
  await p.waitForTimeout(300);
  ok(aq2.r === 'Lua Nebulosa' && aq2.ok && aq2.pea === 10 && !aq2.ds && await ultimoLv(ids.npc) === 5 + aq1.fis + 10, 'Lua Nebulosa: +10 PEA, arma +10 no alvo, e o Domínio Simples cai');
  const tecNoPj = () => p.evaluate((a) => { Math.random = () => 0.99; const r = APP.atacar(a.npc, a.pj, { tipo: 'tec', id: 'tz' }); if (r && APP.pendente(r)) APP.acoes['nao-reagir'](null, APP.marca(r)); Math.random = window.__r; return !!r; }, ids);
  await adPrep({ 'd.combate.luar': true }); await p.waitForTimeout(450);
  const lu = await tecNoPj(); await p.waitForTimeout(300);
  ok(lu && await ultimoLv(ids.pj) === -2 && await p.evaluate((i) => APP.c(i).atual.pv === APP.c(i).pv, ids.pj), 'Luar da Noite: técnica de perto é desviada');
  await adPrep({ 'd.combate.domSimples': null }); await p.goto(srv.url + '#/f/' + ids.pj + '/combate'); await p.waitForSelector('.ficha .chip.dom[data-v="amplif"]');
  await p.evaluate(() => { APP.estado.palco = null; APP.estado.folha = null; APP.render(); }); await quadro(p);
  const am0 = await p.evaluate((i) => APP.c(i).atual, ids.pj);
  await clicar(p, '.ficha .chip.dom[data-v="amplif"]');
  const am1 = await p.evaluate((i) => ({ a: APP.c(i).atual, tec: REGRAS.travas(APP.ficha(i).d).tec }), ids.pj);
  const amT = await tecNoPj(); await p.waitForTimeout(300);
  ok(am1.a.pea === am0.pea - 10 && am1.a.pe === am0.pe - 2 && am1.tec && amT && await ultimoLv(ids.pj) === -2, 'Amplificação de Domínio: −10 PEA, −2 PE, anula a técnica que encosta e trava a própria');
  await p.evaluate((a) => { APP.mexer(a.pj, { 'd.combate.domSimples': true }); }, ids); await p.waitForTimeout(450);
  const mt0 = await p.evaluate((i) => APP.c(i).atual, ids.pj);
  await p.evaluate((pj) => APP.tique({ rodada: 85, turno: 0, ordem: [{ id: pj }] }, { rodada: 84 }), ids.pj); await p.waitForTimeout(300);
  const mt1 = await p.evaluate((i) => APP.c(i).atual, ids.pj);
  ok(mt0.pea - mt1.pea === 18 && mt0.pe - mt1.pe === 4, 'na vez: Domínio Simples e Amplificação pagam juntos (18 PEA, 4 PE)');
  await p.evaluate((a) => { APP.set(a.pj, 'dano', { pv: 0, pea: 0, pe: 0 }); APP.mexer(a.pj, { 'd.maestria.antidominio': 0, 'd.antidom': null, 'd.equip.tka': null, 'd.combate.domSimples': null, 'd.combate.domSimplesRec': null, 'd.combate.luar': null, 'd.combate.amplif': null });
    APP.mexer(a.npc, { 'd.dano.pv': 0, 'd.dano.pea': 0, 'd.ajuste.vel': 0, 'd.tecnicas.tz': null }); }, ids); await p.waitForTimeout(450);

  // Barreiras: a Simples liga (−4 PEA), a peça leva o anel e a DT, paga na vez; romper desfaz; a Pura corta pela metade o dano de maldição dentro dela
  await pertoDoPj();
  const brEsp = await p.evaluate((n) => APP.ficha(n).d.especie, ids.npc);
  await p.evaluate((a) => { APP.set(a.pj, 'dano', { pv: 0, pea: 0, pe: 0 }); APP.mexer(a.pj, { 'd.maestria.barreiras': 6, 'd.combate.barreira': null, 'd.combate.barM': null }); }, ids);
  await p.goto(srv.url + '#/f/' + ids.pj + '/combate'); await p.waitForSelector('.ficha .chip.bar[data-v="simples"]');
  await p.evaluate(() => { APP.estado.palco = null; APP.estado.folha = null; APP.render(); }); await quadro(p);
  const br0 = await p.evaluate((i) => APP.c(i).atual.pea, ids.pj);
  await clicar(p, '.ficha .chip.bar[data-v="simples"]'); await p.waitForTimeout(900);
  const br1 = await p.evaluate((a) => ({ pea: APP.c(a.pj).atual.pea, bar: APP.estado.tokens[a.tk].bar, on: (APP.ficha(a.pj).d.combate || {}).barreira }), { pj: ids.pj, tk });
  ok(br1.on === 'simples' && br0 - br1.pea === 4 && /^simples\|\d+\|15$/.test(br1.bar || '') && await p.isVisible('.ficha .chip.bar.on'), 'Barreira Simples: −4 PEA, ligada, e a peça leva o raio e a DT 15 (' + br1.bar + ')');
  await p.evaluate((pj) => APP.tique({ rodada: 86, turno: 0, ordem: [{ id: pj }] }, { rodada: 85 }), ids.pj); await p.waitForTimeout(300);
  ok(await p.evaluate((i) => APP.c(i).atual.pea, ids.pj) === br1.pea - 4, 'a Barreira Simples paga 4 PEA de novo na vez');
  await p.goto(srv.url + '#/mapa'); await p.waitForSelector('.tab'); await quadro(p);
  ok(await p.$('.tk .tk-bar.bar-simples') !== null, 'o anel da barreira aparece em volta da peça no mapa');
  const brR = await p.evaluate((a) => { Math.random = () => 0.99; const r = APP.atacar(a.npc, a.pj, { tipo: 'romper' }); Math.random = window.__r; return { ok: r && r.ok, on: (APP.ficha(a.pj).d.combate || {}).barreira }; }, ids);
  ok(brR.ok && !brR.on, 'romper a barreira (Físico ou Jujutsu contra a DT) desfaz ela');
  await p.evaluate((a) => { APP.mexer(a.pj, { 'd.combate.barreira': 'pura' }); APP.mexer(a.npc, { 'd.especie': 'maldicao', 'd.combate.fort': 0 }); }, ids); await p.waitForTimeout(900);
  const brP = await p.evaluate((a) => { Math.random = () => 0.5; const r = APP.atacar(a.npc, a.pj, { tipo: 'golpe', qual: 'punho' }); if (r && APP.pendente(r)) APP.acoes['nao-reagir'](null, APP.marca(r)); Math.random = window.__r;
    const lv = Object.values(APP.ficha(a.pj).levou || {}).sort((x, y) => y.em - x.em)[0] || {}; return { dano: r && r.dano, v: lv.v, bar: APP.estado.tokens[a.tk].bar }; }, Object.assign({ tk }, ids));
  ok(/^pura\|/.test(brP.bar || '') && brP.dano > 1 && brP.v === Math.floor(brP.dano / 2), 'Barreira Pura: o golpe da maldição dentro dela sai pela metade (' + brP.dano + ' vira ' + brP.v + ')');
  await p.evaluate((a) => { APP.set(a.pj, 'dano', { pv: 0, pea: 0, pe: 0 }); APP.mexer(a.pj, { 'd.maestria.barreiras': 0, 'd.combate.barreira': null }); APP.mexer(a.npc, { 'd.especie': a.esp, 'd.dano.pv': 0 }); }, Object.assign({ esp: brEsp }, ids)); await p.waitForTimeout(900);

  // Manobras e reações do livro: Reforçar, Super Salto, Reforço Automático, Instinto Automático, Passos Fantasma, golpe com manobra, Hipervelocidade, Dash, Imbuir, Reflexão Pré-Morte
  await pertoDoPj();
  const mbAnt = await p.evaluate((i) => ({ attr: Object.assign({}, APP.ficha(i).d.attr), esp: APP.ficha(i).d.especie }), ids.pj);
  const mbCheio = () => p.evaluate((i) => APP.set(i, 'dano', { pv: 0, pea: 0, pe: 0 }), ids.pj);
  await mbCheio();
  await p.evaluate((a) => { APP.mexer(a.pj, { 'd.attr': { jujutsu: 3, fisico: 5, agilidade: 5, intelecto: 4, carisma: 1 }, 'd.combate.instinto': null, 'd.combate.hiper': null, 'd.combate.manobra': null, 'd.combate.fort': 0, 'd.recarga': null }); APP.mexer(a.npc, { 'd.combate.fort': 0, 'd.dano.pv': 0 }); }, ids); await p.waitForTimeout(450);
  const socoNoPj = (rnd) => p.evaluate((a) => { Math.random = () => a.rnd; const r = APP.atacar(a.npc, a.pj, { tipo: 'golpe', qual: 'punho' }); Math.random = window.__r; return r ? { k: APP.marca(r), html: APP.reacaoHtml(r), dano: r.dano, pend: APP.pendente(r) } : null; }, Object.assign({ rnd: rnd }, ids));
  const rf1 = await socoNoPj(0.99);
  ok(rf1 && rf1.pend && /data-v="reforcar"/.test(rf1.html) && /data-v="salto"/.test(rf1.html) && /data-v="saltos"/.test(rf1.html) && /data-v="reforco"/.test(rf1.html), 'reação: aparecem Reforçar, Super Salto, Saltos no Ar e Reforço Automático pra quem cumpre');
  const rf2 = await p.evaluate((a) => { const c0 = APP.c(a.pj); Math.random = () => 0.99; APP.acoes.reagir('reforcar', a.k); Math.random = window.__r; const c1 = APP.c(a.pj); return { pv: [c0.atual.pv, c1.atual.pv, c1.pv], pea: c0.atual.pea - c1.atual.pea }; }, Object.assign({ k: rf1.k }, ids));
  ok(rf1.dano > 0 && rf2.pv[0] < rf2.pv[2] && rf2.pv[1] === rf2.pv[2] && rf2.pea === Math.ceil(rf1.dano / 2) && await ultimoLv(ids.pj) === 0, 'Reforçar no crítico: cada PEA tira 2 e o PV volta (' + rf1.dano + ' de dano, ' + rf2.pea + ' PEA)');
  const ss = await socoNoPj(0.99);
  const ss2 = await p.evaluate((a) => { const pe0 = APP.c(a.pj).atual.pe; Math.random = () => 0.99; APP.acoes.reagir('salto', a.k); Math.random = window.__r; const c = APP.c(a.pj); return { pe: pe0 - c.atual.pe, pv: c.atual.pv === c.pv }; }, Object.assign({ k: ss.k }, ids)); await p.waitForTimeout(300);
  ok(ss2.pe === 2 && ss2.pv && (await ultRol(/^Super Salto: Desviar/)).length > 0, 'Super Salto: −2 PE, desvia com +2 e o golpe é desfeito');
  const ra = await socoNoPj(0.99);
  const ra2 = await p.evaluate((a) => { const c0 = APP.c(a.pj); APP.acoes.reagir('reforco', a.k); const c1 = APP.c(a.pj), f = APP.ficha(a.pj); return { pe: c0.atual.pe - c1.atual.pe, pea: c0.atual.pea - c1.atual.pea, volta: c1.atual.pv - c0.atual.pv, rec: !!(f.d.recarga && f.d.recarga.xreforco) }; }, Object.assign({ k: ra.k }, ids));
  ok(ra2.pe === 4 && ra2.volta === Math.floor(ra.dano / 2) && ra2.pea === ra2.volta && ra2.rec, 'Reforço Automático: 4 PE, metade do dano volta, paga essa metade em PEA e entra na recarga (' + JSON.stringify(ra2) + ')');
  await mbCheio();
  await p.goto(srv.url + '#/f/' + ids.pj + '/combate'); await p.waitForSelector('.ficha .chip.mb[data-v="instinto"]');
  await p.evaluate(() => { APP.estado.palco = null; APP.estado.folha = null; APP.render(); }); await quadro(p);
  ok(await p.$('.ficha select[data-k="combate.manobra"]') !== null, 'o cartão Golpe tem a manobra do próximo golpe');
  await clicar(p, '.ficha .chip.mb[data-v="instinto"]'); await p.waitForTimeout(500);
  const in1 = await p.evaluate((i) => ({ pe: APP.c(i).pe - APP.c(i).atual.pe, on: (APP.ficha(i).d.combate || {}).instinto }), ids.pj);
  await socoNoPj(0.99);
  ok(in1.pe === 2 && in1.on && await ultimoLv(ids.pj) === -2, 'Instinto Automático: −2 PE e o golpe não acerta');
  await p.evaluate((a) => APP.tique({ rodada: 990, turno: 0, ordem: [{ id: a.pj }] }, { rodada: 989 }), ids); await p.waitForTimeout(300);
  ok(!(await p.evaluate((i) => (APP.ficha(i).d.combate || {}).instinto, ids.pj)), 'Instinto Automático acaba na vez seguinte');
  await p.evaluate(() => { APP.estado.palco = null; APP.estado.folha = null; APP.render(); }); await quadro(p);
  await clicar(p, '.ficha .chip.mb[data-v="fantasma"]'); await p.waitForTimeout(500);
  await socoNoPj(0.99);
  const pf = await p.evaluate((a) => ({ conf: !!(APP.ficha(a.npc).d.cond || {}).confuso, fa: (APP.ficha(a.pj).d.combate || {}).fantasma }), ids);
  ok(pf.conf && !pf.fa, 'Passos Fantasma: quem ataca primeiro fica Confuso e a manobra acaba');
  await mbCheio();
  const golpeMb = (mb, rnd, qual) => p.evaluate((a) => { APP.mexer(a.pj, { 'd.combate.manobra': a.mb }); APP.mexer(a.npc, { 'd.cond.lento': null, 'd.condT.lento': null, 'd.cond.sangrando': null, 'd.condT.sangrando': null, 'd.cond.confuso': null, 'd.condT.confuso': null, 'd.dano.pv': 0 });
    const pe0 = APP.c(a.pj).atual.pe; Math.random = () => a.rnd; const r = APP.atacar(a.pj, a.npc, { tipo: 'golpe', qual: a.qual || 'punho' }); if (r && APP.pendente(r)) APP.acoes['nao-reagir'](null, APP.marca(r)); Math.random = window.__r;
    const fn = APP.ficha(a.npc); return { pe: pe0 - APP.c(a.pj).atual.pe, t: r && r.titulo, dano: r && r.dano, emp: r && r.emp, dt: r && r.dt, cond: Object.keys(fn.d.cond || {}).filter((k) => fn.d.cond[k]), ct: fn.d.condT || {}, sai: (APP.ficha(a.pj).d.combate || {}).manobra, F: APP.c(a.pj).attr.fisico }; }, Object.assign({ mb: mb, rnd: rnd, qual: qual }, ids));
  const mg = await golpeMb('incapacitador', 0.99);
  ok(mg.pe === 3 && /^Golpe Incapacitador: /.test(mg.t || '') && mg.cond.indexOf('lento') >= 0 && (mg.ct.lento || {}).t === 4 && !mg.sai, 'Golpe Incapacitador: −3 PE, o alvo fica Lento 4 turnos e a manobra sai');
  const mA = await golpeMb('arremesso', 0.5);
  ok(mA.pe === 4 && mA.dano === 3 * mA.F && mA.emp >= 1, 'Arremesso Brutal: dano igual aos metros (Físico × 3) e lança o alvo (' + mA.dano + ')');
  await mbCheio(); await pertoDoPj();
  const mD = await golpeMb('decepar', 0.99);
  ok(mD.pe === 5 && mD.dt === 18 && mD.cond.indexOf('sangrando') >= 0, 'Decepar: DT 18 pra acertar e o alvo fica Sangrando');
  await mbCheio();
  const hv0 = await p.evaluate((i) => APP.c(i).vel, ids.pj);
  await p.evaluate(() => { APP.estado.palco = null; APP.estado.folha = null; APP.render(); }); await quadro(p);
  await clicar(p, '.ficha .chip.mb[data-v="hiper"]'); await p.waitForTimeout(500);
  const hv1 = await p.evaluate((i) => ({ vel: APP.c(i).vel, pe: APP.c(i).pe - APP.c(i).atual.pe }), ids.pj);
  await p.evaluate((a) => APP.tique({ rodada: 992, turno: 0, ordem: [{ id: a.pj }] }, { rodada: 991 }), ids); await p.waitForTimeout(300);
  ok(hv1.vel === hv0 + 6 && hv1.pe === 2 && await p.evaluate((i) => APP.c(i).pe - APP.c(i).atual.pe, ids.pj) === 4, 'Hipervelocidade: +1 Agilidade e Velocidade +5, 2 PE ao ligar e 2 por turno');
  await clicar(p, '.ficha .chip.mb.on[data-v="hiper"]'); await p.waitForTimeout(500);
  ok(await p.evaluate((i) => { const f = APP.ficha(i); return !(f.d.combate || {}).hiper && !!(f.d.recarga || {}).xhiper; }, ids.pj), 'desligar a Hipervelocidade põe a recarga');
  await mbCheio();
  await p.evaluate(() => { Math.random = () => 0.99; }); await clicar(p, '.ficha .chip.mb[data-v="dash"]'); await p.waitForTimeout(400); await p.evaluate(() => { Math.random = window.__r; });
  const ds = await p.evaluate((i) => ({ d: (APP.ficha(i).d.combate || {}).dash, agi: APP.c(i).attr.agilidade }), ids.pj);
  ok(ds.d && ds.d.m === 20 + ds.agi, 'Dash: Agilidade DT 15 e anda mais 2d10 + Agilidade metros (' + (ds.d && ds.d.m) + ')');
  await p.evaluate((i) => APP.mexer(i, { 'd.equip.tim': { nome: 'Lâmina de teste', dado: '1d8', branca: true, grau: 'g4' }, 'd.combate.imbuir': 18, 'd.combate.fort': 0 }), ids.pj); await quadro(p);
  const im = await p.evaluate((a) => { const g = APP.golpePrep(a.pj, 'tim', false), pea0 = APP.c(a.pj).atual.pea; Math.random = () => 0.5; const r = APP.atacar(a.pj, a.npc, { tipo: 'golpe', qual: 'tim' }); if (r && APP.pendente(r)) APP.acoes['nao-reagir'](null, APP.marca(r)); Math.random = window.__r;
    APP.mexer(a.pj, { 'd.combate.imbuir': 0 }); const g0 = APP.golpePrep(a.pj, 'tim', false); return { imb: g.imb, mais: g.atk - g0.atk, pea: pea0 - APP.c(a.pj).atual.pea }; }, ids);
  ok(im.imb === 18 && im.mais === 2 && im.pea === 18 && await p.$('.ficha input[data-k="combate.imbuir"]') !== null, 'Imbuir na arma amaldiçoada: 18 PEA dão +2 no acerto e pagam no golpe');
  const pm = await p.evaluate((a) => { APP.mexer(a.pj, { 'd.especie': 'humano', 'd.reflexao': null, 'd.combate.pmT': null, 'd.cond.premorte': true }); APP.set(a.pj, 'dano.pv', APP.c(a.pj).pv);
    Math.random = () => 0.99; APP.tique({ rodada: 994, turno: 0, ordem: [{ id: a.pj }] }, { rodada: 993 }); Math.random = window.__r; const f = APP.ficha(a.pj), c = APP.c(a.pj); return { pv: c.atual.pv === c.pv, pm: !!(f.d.cond || {}).premorte, ref: !!f.d.reflexao }; }, ids); await p.waitForTimeout(300);
  ok(pm.pv && !pm.pm && pm.ref && (await ultRol(/^Reflexão Pré-Morte$/)).length > 0, 'Reflexão Pré-Morte: Intelecto DT 18 no começo da vez, volta com o PV cheio, uma vez só');
  await p.evaluate((a) => { APP.set(a.pj, 'dano', { pv: 0, pea: 0, pe: 0 }); APP.mexer(a.pj, { 'd.attr': a.ant.attr, 'd.especie': a.ant.esp, 'd.equip.tim': null, 'd.combate.imbuir': null, 'd.combate.manobra': null, 'd.combate.hiper': null, 'd.combate.instinto': null, 'd.combate.fantasma': null, 'd.combate.dash': null, 'd.recarga': null, 'd.reflexao': null, 'd.cond.premorte': null });
    APP.mexer(a.npc, { 'd.dano.pv': 0, 'd.cond': {}, 'd.condT': {}, 'd.efeitos': {} }); }, Object.assign({ ant: mbAnt }, ids)); await p.waitForTimeout(900);
  await pertoDoPj();

  // Condições do começo da vez (Confuso com o 1d6, Sufocando que desmaia na 3ª falha) e Molhado (fogo pela metade)
  await p.evaluate((a) => { APP.set(a.pj, 'dano', { pv: 0, pea: 0, pe: 0 }); APP.mexer(a.pj, { 'd.cond.confuso': true, 'd.cond.sufocando': true, 'd.condT.sufocando': { t: 0, f: 2, k: 2, desde: 0 } }); }, ids); await p.waitForTimeout(450);
  await p.evaluate((a) => { Math.random = () => 0; APP.tique({ rodada: 996, turno: 0, ordem: [{ id: a.pj }] }, { rodada: 995 }); Math.random = window.__r; }, ids); await p.waitForTimeout(300);
  const cfR = (await ultRol(/^Confuso: começo da vez$/))[0], sfR = (await ultRol(/^Sufocando: começo da vez$/))[0];
  ok(cfR && /1d6 = 1: ataca um aliado/.test(cfR.texto || ''), 'Confuso: Intelecto DT 14 no começo da vez e, falhando, o 1d6 diz o que faz (' + (cfR && cfR.texto) + ')');
  ok(sfR && /DT 16/.test(sfR.texto || '') && await p.evaluate((i) => !!(APP.ficha(i).d.cond || {}).inconsciente, ids.pj), 'Sufocando: a DT sobe 2 por teste e a 3ª falha desmaia');
  await p.evaluate((a) => { APP.mexer(a.pj, { 'd.cond.confuso': null, 'd.cond.sufocando': null, 'd.condT.sufocando': null, 'd.cond.inconsciente': null, 'd.cond.molhado': true });
    APP.mexer(a.npc, { 'd.dano.pea': 0, 'd.tecnicas.tf': { id: 'tf', nome: 'Chama de teste', dado: '2d6', nEfeitos: 1, uso: 'ataque', fx: 'fogo', o: 98 } }); }, ids); await p.waitForTimeout(450);
  const mo = await p.evaluate((a) => { Math.random = () => 0.99; const r = APP.atacar(a.npc, a.pj, { tipo: 'tec', id: 'tf' }); if (r && APP.pendente(r)) APP.acoes['nao-reagir'](null, APP.marca(r)); Math.random = window.__r; return r ? r.dano : document.querySelector('#toast').textContent; }, ids);
  ok(mo > 1 && await ultimoLv(ids.pj) === Math.floor(mo / 2), 'Molhado: técnica de fogo tira metade (' + mo + ')');
  await p.evaluate((a) => { APP.set(a.pj, 'dano', { pv: 0, pea: 0, pe: 0 }); APP.mexer(a.pj, { 'd.cond.molhado': null }); APP.mexer(a.npc, { 'd.dano.pea': 0, 'd.tecnicas.tf': null }); }, ids); await p.waitForTimeout(450);

  // Expansão de Domínio: cartão na aba Técnicas, textura própria, Expandir (Jujutsu DT 18), mapa de todo mundo no tema, efeito pra todos, acerto garantido, fecha e recarga
  // travado pela Maestria: sem Barreiras 3 nada (nem o mestre expande); com 3 só a incompleta; modelos do livro preenchem o cartão
  await p.evaluate((i) => APP.mexer(i, { 'd.maestria.barreiras': 0, 'd.dominio': { nome: 'Jardim de Teste', tipo: 'imediato' } }), ids.pj); await p.waitForTimeout(450);
  await p.goto(srv.url + '#/f/' + ids.pj + '/tecnicas'); await p.waitForSelector('.ficha .dom-card');
  ok(await p.locator('.dom-card.travado').count() === 1 && !(await p.locator('.dom-card [data-k="dominio.nome"]').count()) && /Barreiras 3/.test(await txt('.dom-card')) && /Jardim de Teste fica guardado/.test(await txt('.dom-card')), 'sem Barreiras 3 o cartão do domínio fica travado (o que já tinha fica guardado)');
  const trv = await p.evaluate((i) => { const r = APP.expandir(i); return { r, ab: !!(APP.ficha(i).d.combate || {}).dominio }; }, ids.pj);
  ok(!trv.r && !trv.ab, 'sem Barreiras nem o mestre expande');
  await p.evaluate((i) => { APP.mexer(i, { 'd.maestria.barreiras': 3 }); APP.render(); }, ids.pj); await p.waitForTimeout(450); await quadro(p);
  ok(/só a incompleta/.test(await txt('.dom-card')) && /Letal de Efeito Imediato incompleta · 20 PEA e 10 PE por turno/.test(await txt('.dom-card')) && !(await p.locator('.dom-card [data-k="dominio.incompleto"]').count()), 'com Barreiras 3 o domínio vira incompleto sozinho');
  await clicar(p, '.dom-mod summary'); await clicar(p, '.dom-card [data-a="dom-modelo"][data-v="paralisa"]');
  const mdl = await p.evaluate((i) => APP.ficha(i).d.dominio, ids.pj);
  ok(mdl.cond === 'paralisado' && mdl.condT === 4 && mdl.tipo === 'imediato' && mdl.nome === 'Jardim de Teste' && /Paralisado/.test(mdl.efeito), 'modelo do livro preenche o domínio sem trocar o nome');
  await p.evaluate((i) => {
    APP.set(i.pj, 'dano', { pv: 0, pea: 0, pe: 0 }); APP.set(i.npc, 'dano', { pv: 0, pea: 0, pe: 0 });
    APP.mexer(i.npc, { 'd.cond': {}, 'd.condT': {} });
    APP.mexer(i.pj, { 'd.maestria.barreiras': 4, 'd.dominio': { nome: 'Jardim de Teste', tipo: 'imediato', dado: '2d6', cond: 'imobilizado', condT: 1, efeito: 'Flores de vidro brotam do chão', cor: '#2266ff', padrao: 'gelo' } });
  }, ids); await p.waitForTimeout(450);
  await p.goto(srv.url + '#/f/' + ids.pj + '/tecnicas'); await p.waitForSelector('.ficha .dom-card');
  ok(await p.isVisible('.dom-card .dom-amostra') && /Letal de Efeito Imediato · 16 PEA e 4 PE por turno/.test(await txt('.dom-card')) && /acerto garantido/.test(await txt('.dom-card')), 'cartão Expansão de Domínio na aba Técnicas com custo e acerto garantido');
  await p.setInputFiles('.dom-card input[data-arquivo="dom-textura"]', { name: 'd.png', mimeType: 'image/png', buffer: Buffer.from(pngSh.split(',')[1], 'base64') }); await p.waitForTimeout(500);
  ok(/^data:image\/jpeg/.test(await p.evaluate((i) => APP.ficha(i).d.dominio.img || '', ids.pj)) && await p.isVisible('.dom-card select[data-k="dominio.ajuste"]'), 'textura própria do domínio entra na ficha');
  const espDom = await p.evaluate(async (i) => { const u = APP.ficha(i).d.dominio.img, a = APP.domFundo({ foto: u, ajuste: 'repetir' }); await new Promise((r) => setTimeout(r, 500)); const b = APP.domFundo({ foto: u, ajuste: 'repetir' }); return /320px/.test(a) && /640px/.test(b) && b.indexOf(u) < 0; }, ids.pj);
  ok(espDom, 'textura repetida vira azulejo espelhado (sem emenda)');
  await larguraOk('cartão Expansão de Domínio');
  await p.goto(srv.url + '#/f/' + ids.pj + '/combate'); await p.waitForSelector('.ficha .dom-bt');
  ok(/Expandir: Jardim de Teste/.test(await txt('.ficha .dom-bt')), 'botão Expandir na aba Combate');
  const dx0 = await p.evaluate((i) => APP.c(i).atual, ids.pj);
  await p.evaluate(() => { REGRAS._teste = REGRAS.teste; REGRAS.teste = function (a, b) { const r = REGRAS._teste(a, b); r.total = Math.max(r.total, 18); r.falha = false; return r; }; });
  await clicar(p, '.ficha .dom-bt'); await p.waitForTimeout(1300);
  await p.evaluate(() => { REGRAS.teste = REGRAS._teste; delete REGRAS._teste; APP.estado.palco = null; APP.render(); });
  const dx1 = await p.evaluate((i) => { const f = APP.ficha(i.pj), rs = APP.estado.rolagens;
    return { a: APP.c(i.pj).atual, cb: f.d.combate, doms: APP.dominiosAtivos().length, tkDom: Object.values(APP.estado.tokens).some((t) => t.tipo === 'dom'),
      uso: rs.find((r) => /^Expansão de Domínio/.test(r.titulo)), at: rs.find((r) => r.titulo === 'Jardim de Teste' && r.alvoId === i.npc), npc: APP.ficha(i.npc).d.cond || {}, bq: APP.domBloqueia(i.npc), nome: APP.nome(f, i.pj) }; }, ids);
  ok(dx1.cb.dominio && dx1.cb.potencial && dx1.a.pea === dx0.pea - 16 && dx1.a.pe === dx0.pe - 4, 'expandir paga 16 PEA e 4 PE e liga o 120%');
  ok(dx1.doms === 1 && !dx1.tkDom && dx1.uso && dx1.uso.acao === 'uso' && /Flores de vidro/.test(dx1.uso.efeito || ''), 'o domínio vai pra mesa com o que ele faz (e não vira peça)');
  ok(dx1.at && dx1.at.ok && dx1.at.sr && dx1.at.dt === 0 && dx1.at.cond === 'imobilizado' && dx1.npc.imobilizado, 'efeito imediato: acerto garantido em quem está dentro, sem reação');
  ok(dx1.bq === dx1.nome, 'dentro do domínio dos outros, só o dono usa técnica inata');
  ok(await p.isVisible('.ficha .dom-c') && /Flores de vidro/.test(await txt('.ficha .dom-c')) && /Desfazer/.test(await txt('.ficha .dom-bt')), 'aba Combate mostra o domínio aberto e o Desfazer');
  await p.goto(srv.url + '#/mapa'); await p.waitForSelector('.tab-dom');
  ok(await p.locator('.tab-dom').count() === 1 && !(await p.locator('.tab-mundo .tab-dom').count()) && await p.locator('.tab.dominio').count() === 1 && /url\("data:image\/jpeg/.test(await p.getAttribute('.tab-dom', 'style')) && /Jardim de Teste/.test(await txt('.tab-dom-b')), 'o mapa troca pro tema do domínio (uma camada só, com a textura) e o aviso aparece');
  await p.waitForTimeout(1000);
  ok(await p.evaluate(() => getComputedStyle(document.querySelector('.tab-fundo')).opacity) < 0.5, 'o mapa fica apagado por baixo do domínio');
  await clicar(p, '.tab-dom-t');
  ok(/Flores de vidro/.test(await txt('.tab-dom-b')) && /acerta sem rolar/.test(await txt('.tab-dom-b')), 'tocar no aviso mostra o que o domínio faz');
  await larguraOk('mapa com domínio');
  await p.evaluate((pj) => APP.tique({ rodada: 90, turno: 0, ordem: [{ id: pj }] }, { rodada: 89 }), ids.pj); await p.waitForTimeout(500);
  const dx2 = await p.evaluate((i) => ({ cb: APP.ficha(i).d.combate, doms: APP.dominiosAtivos().length, tv: REGRAS.travas(APP.ficha(i).d) }), ids.pj);
  ok(!dx2.cb.dominio && dx2.cb.domRec === 8 && !dx2.cb.potencial && !dx2.doms && dx2.tv.tec && dx2.tv.por.includes('domrec') && !(await p.locator('.tab-dom').count()) && !(await p.locator('.tab.dominio').count()), 'efeito imediato fecha na vez seguinte: mapa volta e a inata fica 8 turnos em recarga');
  await p.evaluate((i) => {
    APP.set(i.pj, 'dano', { pv: 0, pea: 0, pe: 0 }); APP.set(i.npc, 'dano', { pv: 0, pea: 0, pe: 0 });
    APP.mexer(i.npc, { 'd.cond': {}, 'd.condT': {} }); APP.mexer(i.pj, { 'd.maestria.barreiras': 0, 'd.dominio': null, 'd.combate.domRec': null });
  }, ids); await p.waitForTimeout(450);

  // ações da vez (livro: Principal + Complementar, ou 2 Complementares, ou 1 Completa): cada botão diz quanto gasta, a barra conta,
  // o jogador é barrado (segunda Principal, fora da vez), o mestre só é avisado; recarga, Concentração (solta livre na vez seguinte),
  // Carregamento (sobe o dano), Imprecisão, contra-ataque (perde a próxima vez), a explicação animada do combate e o Encerrar que limpa tudo
  await p.goto(srv.url + '#/mesa'); await p.waitForSelector('.mesa');
  await p.evaluate(() => APP.acoes['ini-fim-ok']()); await p.waitForTimeout(450);
  ok(await p.evaluate((pj) => { const cb = APP.ficha(pj).d.combate || {}; return !cb.ac && !APP.ficha(pj).d.recarga && !APP.estado.combate; }, ids.pj), 'Encerrar o combate limpa as ações da vez e as recargas');
  await p.evaluate((i) => {
    APP.set(i.pj, 'dano', { pv: 0, pea: 0, pe: 0 }); APP.set(i.npc, 'dano', { pv: 0, pea: 0, pe: 0 });
    APP.mexer(i.npc, { 'd.cond': {}, 'd.condT': {}, 'd.efeitos': null });
    APP.mexer(i.pj, { 'd.carga': null, 'd.combate.bonus': 0, 'd.combate.fort': 0,
      'd.tecnicas.tr': { nome: 'Raio Teste', texto: 'Raio.', dado: '2d6', uso: 'ataque', lim: { recarga: 1 }, o: 30 },
      'd.tecnicas.tc': { nome: 'Lança Teste', texto: 'Lança.', dado: '2d6', uso: 'ataque', lim: { concentracao: 1 }, o: 31 },
      'd.tecnicas.tg': { nome: 'Canhão Teste', texto: 'Canhão.', dado: '2d6', uso: 'ataque', carga: 2, o: 32 },
      'd.tecnicas.ti': { nome: 'Sopro Teste', texto: 'Sopro.', dado: '2d6', uso: 'ataque', lim: { imprecisao: 1 }, o: 33 },
      'd.tecnicas.tp': { nome: 'Escudo Teste', texto: 'Escudo.', uso: 'nada', o: 34 } });
  }, ids); await p.waitForTimeout(450);
  await clicar(p, '[data-a="ini-todos"]');
  await clicar(p, '.mc.npc[data-f="' + ids.npc + '"] [data-a="ini-um"]'); await p.waitForTimeout(200);
  const cbIni = await p.evaluate(() => APP.estado.combate);
  ok(cbIni && cbIni.rodada === 1 && cbIni.turno === 0 && cbIni.ini && !(await p.isVisible('#aula.on')), 'combate novo ganha a marca dele; no mestre a explicação não abre sozinha');
  await clicar(p, '[data-a="aula-todos"]'); await p.waitForTimeout(100);
  ok(await p.isVisible('#aula.on .aula-c') && /Começou o combate/.test(await txt('#aula h2')) && await p.evaluate(() => !!APP.estado.combate.aula), 'Mostrar a explicação pra todos abre a explicação animada');
  await clicar(p, '[data-a="aula-x"]');
  // jogador no começo da rodada 1: abre sozinha, uma vez só
  await p.evaluate(() => { localStorage.removeItem('cam:aulaAuto'); APP.gm = false; APP.render(); }); await quadro(p); await p.waitForTimeout(100);
  ok(await p.isVisible('#aula.on .aula-c') && await p.isVisible('#aula .aula-bar'), 'jogador: a explicação abre sozinha na rodada 1 e anda sozinha');
  for (let i = 0; i < 6; i++) await clicar(p, '#aula [data-a="aula-prox"]');
  ok(/No site/.test(await txt('#aula h2')) && /Entendi/.test(await txt('#aula .aula-bts')) && await p.isVisible('.aula-auto-i'), 'sete telas, a última com Entendi e o "mostrar todo combate"');
  await larguraOk('explicação do combate');
  await p.uncheck('.aula-auto-i'); await clicar(p, '[data-a="aula-x"]');
  ok(await p.evaluate(() => localStorage.getItem('cam:aulaAuto')) === '0' && !(await p.isVisible('#aula.on')), 'desmarcar guarda a escolha e Entendi fecha');
  await p.evaluate(() => { APP.gm = true; APP.render(); }); await quadro(p);
  const vezPj = (prox) => p.evaluate((a) => {
    const r0 = APP.estado.combate.rodada, g0 = APP.gm; APP.gm = true;
    for (let i = 0; i < 40; i++) { const c = APP.estado.combate; if (c.ordem[c.turno].id === a.pj && (!a.prox || c.rodada > r0)) break; APP.acoes['ini-prox'](); }
    APP.gm = g0; APP.render(); return APP.estado.combate.rodada;
  }, { pj: ids.pj, prox: prox });
  const comoJog = async (v) => { await p.evaluate((x) => { APP.gm = !x; APP.render(); }, v); await quadro(p); };
  const acPj = () => p.evaluate((pj) => (APP.ficha(pj).d.combate || {}).ac || {}, ids.pj);
  const tkPjT = await p.evaluate((pj) => Object.keys(APP.estado.tokens).find((k) => APP.estado.tokens[k].ficha === pj), ids.pj);
  await pos(tkPjT, 3, 5); await pos(tkNpc, 4, 5);
  await vezPj(false); await comoJog(true);
  await p.goto(srv.url + '#/f/' + ids.pj + '/combate'); await p.waitForSelector('.ficha .acs-c'); await quadro(p);
  const tags = await p.evaluate(() => ['[data-a="golpe"][data-v="punho"]', '[data-a="usar"][data-v="tr"]', '[data-a="usar"][data-v="tp"]'].map((q) => (document.querySelector('.ficha ' + q + ' .ac-t') || {}).textContent || ''));
  ok(tags.join('|') === 'Principal|Principal|Complementar', 'cada botão diz quanto gasta (' + tags.join(', ') + ')');
  ok(/Sobrou: 1 Principal \+ 1 Complementar/.test(await txt('.ficha .acs-c')) && await p.isVisible('.ficha [data-a="ac-fim"]'), 'barra Ações da vez mostra o que sobrou e o Terminei a vez');
  await clicar(p, '.ficha [data-a="golpe"][data-v="punho"]'); await p.waitForTimeout(150);
  await p.evaluate(() => { const r = APP.estado.rolagens[0]; if (r && APP.pendente(r)) APP.acoes['nao-reagir'](null, APP.marca(r)); });
  const ac1 = await acPj(), nRol = await p.evaluate(() => APP.estado.rolagens.length);
  ok(ac1.p === 1 && /Soco \(principal\)/.test(ac1.txt) && /Sobrou: 1 Complementar/.test(await txt('.ficha .acs-c')), 'o soco gasta a Principal (' + ac1.txt + ')');
  await p.evaluate(() => { APP.estado.palco = null; APP.estado.folha = null; APP.render(); });
  await clicar(p, '.ficha [data-a="usar"][data-v="tr"]');
  ok(/Raio Teste gasta a Principal\. .* só tem 1 Complementar/.test(await txt('#toast')) && await p.evaluate(() => APP.estado.rolagens.length) === nRol && !(await p.evaluate((pj) => APP.ficha(pj).d.recarga, ids.pj)), 'jogador: a segunda Principal não sai e avisa por quê');
  await clicar(p, '.ficha [data-a="usar"][data-v="tp"]'); await p.waitForTimeout(150);
  const ac2 = await acPj();
  ok(ac2.p === 1 && ac2.c === 1 && /Usou tudo/.test(await txt('.ficha .acs-c')), 'técnica que não ataca gasta a Complementar (' + ac2.txt + ')');
  await clicar(p, '.ficha [data-a="ac-fim"]'); await p.waitForTimeout(150);
  ok((await acPj()).fim && /terminou/.test(await txt('.ficha .acs-c')), 'Terminei a vez avisa o mestre');
  await larguraOk('barra Ações da vez');
  await p.evaluate(() => { APP.gm = true; APP.acoes['ini-prox'](); APP.gm = false; APP.render(); }); await quadro(p);
  await clicar(p, '.ficha [data-a="golpe"][data-v="punho"]');
  ok(/Não é a vez de .*Fora da vez, só reagir/.test(await txt('#toast')) && /Fora da vez/.test(await txt('.ficha .acs-c')), 'fora da vez o jogador não age');
  // mestre: faz e só avisa; Liberar ações zera
  await vezPj(true); await comoJog(false);
  await p.evaluate((pj) => { APP.acoes.golpe('punho', null, document.querySelector('.ficha [data-a="golpe"][data-v="punho"]')); APP.acoes.golpe('punho', null, document.querySelector('.ficha [data-a="golpe"][data-v="punho"]')); APP.estado.palco = null; APP.estado.folha = null; APP.render(); }, ids.pj); await quadro(p);
  ok((await acPj()).p === 2 && /no mestre só avisa/.test(await txt('.ficha .acs-c')), 'mestre passa do limite e a barra só avisa');
  await clicar(p, '.ficha [data-a="ac-liberar"]'); await p.waitForTimeout(150);
  ok(!(await acPj()).p && /Sobrou: 1 Principal \+ 1 Complementar/.test(await txt('.ficha .acs-c')), 'Liberar ações devolve as ações da vez');
  // recarga: usou, conta na rodada e trava até voltar
  await comoJog(true);
  const rRec = await p.evaluate(() => APP.estado.combate.rodada);
  await clicar(p, '.ficha [data-a="usar"][data-v="tr"]'); await p.waitForTimeout(150);
  const rec1 = await p.evaluate((pj) => APP.ficha(pj).d.recarga, ids.pj);
  ok(rec1 && rec1.ttr && rec1.ttr.ate === rRec + 3 && /recarga: faltam 2 turnos/.test(await txt('.ficha .usar')) && await p.isDisabled('.ficha [data-a="usar"][data-v="tr"]'), 'Tempo de Recarga: usou e o botão trava com os turnos que faltam');
  await p.evaluate(() => { APP.estado.palco = null; APP.estado.folha = null; APP.render(); });
  // Concentração: rola e paga agora (Principal), solta na vez seguinte como ação livre, sem rolar de novo
  await vezPj(true); await comoJog(true);
  ok(/recarga: falta(m 2 turnos| 1 turno)/.test(await txt('.ficha .usar')), 'a recarga conta sozinha na rodada seguinte');
  const peaC0 = await p.evaluate((pj) => APP.c(pj).atual.pea, ids.pj);
  ok(/Concentrar/.test(await txt('.ficha [data-a="usar"][data-v="tc"]')), 'técnica com Concentração mostra Concentrar');
  await clicar(p, '.ficha [data-a="usar"][data-v="tc"]'); await p.waitForTimeout(150);
  const cgC = await p.evaluate((pj) => APP.ficha(pj).d.carga, ids.pj);
  ok(cgC && cgC.tc && cgC.tc.n === 1 && (await acPj()).p === 1 && await p.evaluate((pj) => APP.c(pj).atual.pea, ids.pj) < peaC0 && /Concentrando/.test(await txt('.ficha [data-a="usar"][data-v="tc"]')),
    'Concentrar rola a execução, paga e gasta a Principal');
  await p.evaluate(() => { APP.estado.palco = null; APP.estado.folha = null; APP.render(); });
  await vezPj(true); await comoJog(true);
  const peaC1 = await p.evaluate((pj) => APP.c(pj).atual.pea, ids.pj);
  ok(/Soltar/.test(await txt('.ficha [data-a="usar"][data-v="tc"]')) && /Livre/.test(await txt('.ficha [data-a="usar"][data-v="tc"] .ac-t')), 'na vez seguinte vira Soltar (Livre) (' + (await txt('.ficha [data-a="usar"][data-v="tc"]')).replace(/\s+/g, ' ') + ')');
  await clicar(p, '.ficha [data-a="usar"][data-v="tc"]'); await p.waitForTimeout(150);
  const acS = await acPj();
  ok(!acS.p && /Soltar Lança Teste/.test(acS.txt) && !((await p.evaluate((pj) => APP.ficha(pj).d.carga, ids.pj)) || {}).tc && await p.evaluate((pj) => APP.c(pj).atual.pea, ids.pj) === peaC1, 'Soltar é livre: não gasta ação nem PEA');
  await p.evaluate(() => { APP.estado.palco = null; APP.estado.folha = null; APP.render(); });
  // Carregamento: carrega (Principal) e, esperando, o dano sobe uma categoria por rodada (até o limite)
  await p.evaluate(() => { Math.random = () => 0.99; });
  await clicar(p, '.ficha [data-a="usar"][data-v="tg"]'); await p.waitForTimeout(150);
  await p.evaluate(() => { Math.random = window.__r; });
  ok(((await p.evaluate((pj) => APP.ficha(pj).d.carga, ids.pj)) || {}).tg && (await acPj()).p === 1, 'Carregar paga agora e gasta a Principal');
  await p.evaluate(() => { APP.estado.palco = null; APP.estado.folha = null; APP.render(); });
  await vezPj(true); await vezPj(true); await comoJog(false);
  await pos(tkPjT, 3, 5); await pos(tkNpc, 4, 5);
  await p.evaluate((a) => { Math.random = () => 0.99; window.__tg = APP.atacar(a.pj, a.npc, { tipo: 'tec', id: 'tg' }); const r = window.__tg; if (r && APP.pendente(r)) APP.acoes['nao-reagir'](null, APP.marca(r)); Math.random = window.__r; }, { pj: ids.pj, npc: ids.npc }); await p.waitForTimeout(300);
  const rTg = (await ultRol(/^Canhão Teste$/)).filter((r) => r.acao === 'ataque')[0];
  ok(rTg && /^3d8/.test(rTg.danoTxt || ''), 'Carregamento: duas rodadas carregando, 2d6 vira 3d8 (' + (rTg ? rTg.danoTxt : await p.evaluate(() => JSON.stringify(window.__tg && [window.__tg.titulo, window.__tg.acao]) + ' ' + document.querySelector('#toast').textContent)) + ')');
  if (await p.isVisible('.palco-c')) { await clicar(p, '.palco-c'); await p.waitForFunction(() => !document.querySelector('.palco-c'), null, { timeout: 2000 }).catch(() => { }); }
  // Imprecisão: 1 no 1d6 falha, mas já gastou
  await p.evaluate((pj) => { APP.acoes['ac-liberar'](pj); APP.set(pj, 'dano', { pv: 0, pea: 0, pe: 0 }); }, ids.pj);
  await p.evaluate((a) => { Math.random = () => 0.01; window.__ti = APP.atacar(a.pj, a.npc, { tipo: 'tec', id: 'ti' }); Math.random = window.__r; APP.estado.palco = null; }, { pj: ids.pj, npc: ids.npc }); await p.waitForTimeout(200);
  const rTi = (await ultRol(/^Sopro Teste$/))[0];
  ok(rTi && rTi.acao === 'uso' && /Imprecisão: saiu 1/.test(rTi.texto) && (await acPj()).p === 1, 'Imprecisão: saiu 1 no 1d6, não sai e gasta a ação (' + (rTi && rTi.texto) + ' | ' + await txt('#toast') + ')');
  // contra-ataque: depois de Desviar que deu; o outro não reage e quem contra-ataca perde a próxima vez
  await p.evaluate((pj) => { APP.acoes['ac-liberar'](pj); APP.gm = true; APP.acoes['ini-prox'](); }, ids.pj); await quadro(p);
  await p.evaluate((a) => APP.contraOferecer(a.pj, { ficha: a.npc, quem: 'Maldição' }), { pj: ids.pj, npc: ids.npc }); await quadro(p);
  ok(await p.isVisible('#contra.on .contra-c') && /Contra-atacar/.test(await txt('#contra')), 'Desviou: aparece a oferta de contra-atacar');
  await larguraOk('oferta de contra-ataque');
  await p.evaluate(() => { Math.random = () => 0.99; }); await clicar(p, '#contra [data-a="contra"][data-v="golpe:punho"]'); await p.evaluate(() => { Math.random = window.__r; }); await p.waitForTimeout(200);
  const rCt = (await ultRol(/^Soco$/))[0], cbCt = await p.evaluate((pj) => APP.ficha(pj).d.combate, ids.pj);
  ok(rCt && rCt.sr && rCt.alvoId === ids.npc && cbCt.cta && cbCt.perde && !(await p.isVisible('#contra.on')), 'contra-ataque sai sem reação e marca que perde a próxima vez');
  await p.evaluate((pj) => { APP.contraOferecer(pj, { ficha: 'x', quem: 'x' }); }, ids.pj); await quadro(p);
  ok(!(await p.isVisible('#contra.on')), 'dois contra-ataques seguidos não dá');
  if (await p.isVisible('.palco-c')) { await clicar(p, '.palco-c'); await p.waitForFunction(() => !document.querySelector('.palco-c'), null, { timeout: 2000 }).catch(() => { }); }
  await vezPj(false); await comoJog(true);
  await p.goto(srv.url + '#/f/' + ids.pj + '/combate'); await p.waitForSelector('.ficha .acs-c');
  await p.evaluate(() => { APP.estado.palco = null; APP.estado.folha = null; APP.render(); }); await quadro(p);
  await clicar(p, '.ficha [data-a="golpe"][data-v="punho"]');
  ok(/Perdeu esta vez/.test(await txt('.ficha .acs-c')) && /perdeu esta vez/.test(await txt('#toast')), 'na vez seguinte, quem contra-atacou não age');
  await comoJog(false);
  // PE zerado: Desmaiado por 2 rodadas e acorda com metade do PE; Desmaiado marcado na mão, com PE, não entra nessa conta
  const tq = async (r) => { await p.evaluate((a) => APP.tique({ rodada: a.r, turno: 0, ordem: [{ id: a.pj }] }, { rodada: a.r - 1 }), { pj: ids.pj, r }); await p.waitForTimeout(450); };
  await p.evaluate((pj) => APP.mexer(pj, { 'd.dano.pe': APP.c(pj).pe, 'd.cond.desmaiado': true, 'd.condT.desmaiado': null }), ids.pj); await p.waitForTimeout(450);
  await tq(300); const dm1 = await p.evaluate((pj) => (APP.ficha(pj).d.condT || {}).desmaiado, ids.pj);
  await tq(301); await tq(302);
  const dm2 = await p.evaluate((pj) => ({ cond: !!(APP.ficha(pj).d.cond || {}).desmaiado, pe: APP.c(pj).atual.pe, max: APP.c(pj).pe }), ids.pj);
  ok(dm1 && dm1.t === 2 && dm1.pe && !dm2.cond && dm2.pe === Math.ceil(dm2.max / 2), 'PE zerado: Desmaiado 2 rodadas e acorda com metade do PE (' + dm2.pe + ' de ' + dm2.max + ')');
  await p.evaluate((pj) => { APP.set(pj, 'dano', { pv: 0, pea: 0, pe: 0 }); APP.mexer(pj, { 'd.cond.desmaiado': true }); }, ids.pj); await p.waitForTimeout(450);
  await tq(303);
  ok(await p.evaluate((pj) => !(APP.ficha(pj).d.condT || {}).desmaiado && APP.c(pj).atual.pe === APP.c(pj).pe, ids.pj), 'Desmaiado marcado na mão, com PE, não vira o desmaio do PE');
  await p.evaluate((pj) => APP.mexer(pj, { 'd.cond.desmaiado': null }), ids.pj);
  await p.evaluate(() => { APP.acoes['ini-fim-ok'](); localStorage.setItem('cam:aulaAuto', '1'); APP.estado.palco = null; });
  await p.evaluate((i) => { APP.set(i.pj, 'dano', { pv: 0, pea: 0, pe: 0 }); APP.set(i.npc, 'dano', { pv: 0, pea: 0, pe: 0 }); APP.mexer(i.npc, { 'd.cond': {}, 'd.condT': {}, 'd.efeitos': null });
    APP.mexer(i.pj, { 'd.tecnicas.tr': null, 'd.tecnicas.tc': null, 'd.tecnicas.tg': null, 'd.tecnicas.ti': null, 'd.tecnicas.tp': null, 'd.carga': null }); }, ids); await p.waitForTimeout(450);

  // visão de jogador: o mestre vê o site como os jogadores (sem Mesa, névoa preta, sem peça escondida, só fichas visíveis) e volta pelo botão do topo
  const vis0 = await p.evaluate((i) => { const v = !!APP.estado.fichas[i.npc].visivel; APP.estado.tokens[i.tk].oculto = true; APP.banco.token(i.tk, { oculto: true }); APP.mexer(i.npc, { visivel: false }); return v; }, { tk: tkNpc, npc: ids.npc });
  await p.goto(srv.url + '#/mesa'); await p.waitForSelector('.mesa [data-a="visao"]'); await clicar(p, '.mesa [data-a="visao"]'); await quadro(p); await p.waitForTimeout(150);
  const vjg = await p.evaluate((tk) => ({ gm: APP.gm, vj: APP.visaoJog, hash: location.hash, mesa: !!document.querySelector('nav a[href="#/mesa"]'), bt: !!document.querySelector('nav [data-a="visao"]'), ls: localStorage.getItem('cam:visao'), tk: !!document.querySelector('[data-tk="' + tk + '"]') }), tkNpc);
  ok(!vjg.gm && vjg.vj && vjg.hash === '#/mapa' && !vjg.mesa && vjg.bt && vjg.ls === 'jogador' && !vjg.tk, 'Ver como jogador: some a Mesa, vai pro mapa e a peça escondida some (' + JSON.stringify(vjg) + ')');
  await p.goto(srv.url + '#/'); await p.waitForSelector('.inicio'); await quadro(p);
  ok(await p.locator('a[href="#/f/' + ids.npc + '"]').count() === 0, 'na visão de jogador, a ficha que não está visível não aparece');
  await clicar(p, 'nav [data-a="visao"]'); await quadro(p);
  ok(await p.evaluate(() => APP.gm && !APP.visaoJog && localStorage.getItem('cam:visao') === 'mestre' && !!document.querySelector('nav a[href="#/mesa"]')) && await p.locator('a[href="#/f/' + ids.npc + '"]').count() === 1, 'o botão Jogador, no topo, volta pra visão de mestre');
  await p.evaluate((i) => { APP.estado.tokens[i.tk].oculto = false; APP.banco.token(i.tk, { oculto: false }); APP.mexer(i.npc, { visivel: i.v }); }, { tk: tkNpc, npc: ids.npc, v: vis0 }); await quadro(p);
  // versão nova do site: quem está com a cópia velha recarrega sozinho uma vez e depois vê o aviso
  const fs = require('fs'), path = require('path'), raiz = path.join(__dirname, '..');
  const html = fs.readFileSync(path.join(raiz, 'index.html'), 'utf8'), vj = JSON.parse(fs.readFileSync(path.join(raiz, 'versao.json'), 'utf8')).v;
  const refs = [...html.matchAll(/(?:src|href)="((?:js\/|css\/|firebase-config)[^"]*)"/g)].map((x) => x[1]);
  ok(refs.length >= 15 && refs.every((r) => r.endsWith('?v=' + vj)) && html.includes('<meta name="versao" content="' + vj + '">'), 'index.html e versao.json com a mesma versão (rode node ferramentas/versao.js)');
  const p3 = await ctx.newPage();
  await p3.route(/versao\.json/, (r) => r.fulfill({ body: '{"v":"nova-teste"}', contentType: 'application/json' }));
  await p3.goto(srv.url + '#/');
  ok(await p3.waitForSelector('#nova:not([hidden])', { timeout: 6000 }).then(() => true, () => false) && /\?v=nova-teste/.test(p3.url()), 'versão nova: recarrega uma vez e mostra o aviso de atualização');
  await p3.close();

  ok(!erros.length, 'sem erro no console' + (erros.length ? ': ' + erros.join(' | ') : ''));
  await br.close(); srv.fechar();
}

/* computador: duas colunas, rolagens paradas do lado, painel do mapa à direita, teclado e folha flutuante */
async function computador() {
  console.log('\n--- computador 1366 px ---');
  const srv = await subir();
  const br = await chromium.launch();
  const ctx = await br.newContext({ viewport: { width: 1366, height: 768 } });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ body: '', contentType: 'text/css' }));
  await ctx.route(/www\.gstatic\.com\/firebasejs\//, (r) => r.fulfill({ body: '', contentType: 'application/javascript' }));
  await ctx.route(/firebase-config\.js/, (r) => r.fulfill({ body: 'window.CAM_FIREBASE = null;', contentType: 'application/javascript' }));
  const erros = [];
  const p = await ctx.newPage();
  p.on('pageerror', (e) => erros.push(e.message));
  await p.goto(srv.url); await p.waitForSelector('.inicio');
  const semLado = async (nome) => ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), nome + ': sem rolagem pro lado');
  ok(await p.evaluate(() => { const r = document.querySelector('.rol-c'), b = r.getBoundingClientRect(); return getComputedStyle(r).position === 'fixed' && b.left > innerWidth / 2 && b.left > document.querySelector('.inicio > .cartao').getBoundingClientRect().right; }), 'rolagens ficam paradas do lado direito');
  await semLado('Fichas');
  await p.setInputFiles('input[data-arquivo="importar"]', { name: 'f.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(FICHA)) });
  await p.waitForSelector('.folha.aberta .bt.pri'); await clicar(p, '.folha .bt.pri');
  await p.waitForSelector('.ficha');
  const fid = await p.evaluate(() => Object.keys(APP.estado.fichas)[0]);
  await p.goto(srv.url + '#/f/' + fid + '/combate'); await p.waitForSelector('.aba-corpo .status'); await quadro(p);
  ok(await p.evaluate(() => { const c = [...document.querySelectorAll('.aba-corpo > .cartao')].map((e) => e.getBoundingClientRect()); return getComputedStyle(document.querySelector('.aba-corpo')).columnCount === '2' && c.some((r) => r.left > c[0].right); }), 'ficha em duas colunas');
  await semLado('Ficha');
  await p.goto(srv.url + '#/mesa'); await p.waitForSelector('.mesa'); await quadro(p);
  await semLado('Mesa');
  await p.evaluate((f) => APP.banco.criarToken({ dono: APP.estado.user.uid, ficha: f, nome: 'X', foto: '', tipo: 'pj', x: 10, y: 8, tam: 1, oculto: false, em: 1 }), fid);
  await p.goto(srv.url + '#/mapa'); await p.waitForSelector('.tk'); await quadro(p);
  await clicar(p, '.tk');
  ok(await p.evaluate(() => document.querySelector('.tab-sel').getBoundingClientRect().left > innerWidth / 2), 'painel da peça fica do lado direito');
  const z0 = await p.evaluate(() => APP.vista.z);
  await p.keyboard.press('+'); await quadro(p);
  ok(await p.evaluate(() => APP.vista.z) > z0, 'tecla + aproxima o mapa');
  const x0 = await p.evaluate(() => APP.vista.x);
  await p.keyboard.press('ArrowLeft'); await quadro(p);
  ok(await p.evaluate(() => APP.vista.x) > x0, 'setas andam pelo mapa');
  await p.keyboard.press('Escape'); await quadro(p);
  ok(!(await p.isVisible('.tab-sel')), 'Esc fecha o painel da peça');
  await clicar(p, '#flutua'); await p.waitForTimeout(300);
  ok(await p.evaluate(() => { const b = document.querySelector('.folha-corpo').getBoundingClientRect(); return b.bottom < innerHeight - 10 && b.width <= 560; }), 'folha vira janela flutuante');
  await p.keyboard.press('Escape'); await quadro(p);
  ok(!(await p.isVisible('.folha-corpo')), 'Esc fecha a folha');
  ok(!erros.length, 'computador sem erro no console' + (erros.length ? ': ' + erros.join(' | ') : ''));
  await br.close(); srv.fechar();
}

(async () => {
  for (const w of [360, 400]) await rodar(w);
  await computador();
  console.log('\n' + certos + ' certos, ' + errados + ' errados');
  process.exit(errados ? 1 : 0);
})().catch((e) => { console.log('EXCEÇÃO', e); process.exit(2); });
