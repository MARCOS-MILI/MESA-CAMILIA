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

/* ficha de teste sem história: mesmos números do Gal */
const FICHA = {
  camellia: 1, tipo: 'pj',
  d: {
    nome: 'Teste Mestiço', especie: 'mestico', grau: 0, ear: true, especAv: true,
    attr: { jujutsu: 4, fisico: 2, agilidade: 2, intelecto: 1, carisma: 1 },
    tecnicas: [
      { nome: 'Prisão', nEfeitos: 3, alcance: 1, duracao: 1, lim: { custo: 1, outras: 2 } },
      { nome: 'Espinhos', nEfeitos: 2, lim: { outras: 1 }, dado: '2d6' },
      { nome: 'Esmagamento', nEfeitos: 2, lim: { outras: 1 }, dado: '2d10' }
    ]
  }
};

async function rodar(largura) {
  console.log('\n--- ' + largura + ' px ---');
  const srv = await subir();
  const br = await chromium.launch();
  const ctx = await br.newContext({ viewport: { width: largura, height: 800 } });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ body: '', contentType: 'text/css' }));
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
    ok(w <= largura, nome + ': sem rolagem pro lado (' + w + ')');
  };
  const aba = async (a) => { await clicar(p, '.abas a[href$="/' + a + '"]'); await quadro(p); };
  const num = async (rec) => Number((await txt('.st-' + rec + ' .st-num b')).trim());

  ok(/Suas fichas/.test(await txt('#tela')), 'abre direto no modo local quando o Firebase não está configurado');
  await larguraOk('início');

  // importar
  await p.setInputFiles('input[data-arquivo="importar"]', { name: 'ficha.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(FICHA)) });
  await p.waitForSelector('.folha.aberta .avisos');
  const av = await txt('.folha .avisos');
  ok(/Energia Reversa desmarcada/.test(av), 'importar desmarca a Energia Reversa do Mestiço');
  ok(/3 PT de 1/.test(av), 'importar avisa as técnicas acima do PT');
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

  // aba Ficha
  await aba('ficha');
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
  await p.selectOption('select[data-k="pec"]', 'seisolhos');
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
  ok(/4 PT de 1/.test(await txt('.aba-corpo')), 'avisa o PT gasto');

  // maestria
  await aba('maestria');
  await larguraOk('aba Maestria');
  await clicar(p, '.arvore [data-v="maestria.barreiras"][data-n="1"]');
  ok(/PM 1\/1|PM\s*1\s*\/\s*1/.test((await txt('.cartao .conta')).replace(/\s+/g, ' ')) || /Barreiras/.test(await txt('.pm-l')), 'nível de maestria gasta PM');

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

  // dados livres
  await clicar(p, '#flutua');
  await preencher(p, '#expr', '3d6+2');
  await clicar(p, '.folha button[type="submit"]');
  await p.waitForSelector('.res-tot');
  ok(/3d6/.test(await txt('.res-txt')), 'rolagem livre 3d6+2');

  ok(!erros.length, 'sem erro no console' + (erros.length ? ': ' + erros.join(' | ') : ''));
  await br.close(); srv.fechar();
}

(async () => {
  for (const w of [360, 400]) await rodar(w);
  console.log('\n' + certos + ' certos, ' + errados + ' errados');
  process.exit(errados ? 1 : 0);
})().catch((e) => { console.log('EXCEÇÃO', e); process.exit(2); });
