/* node ferramentas/versao.js
   Carimba uma versão nova (data e hora) no index.html (?v= em cada script e no CSS, e na meta "versao")
   e no versao.json. Rode antes de cada commit que muda o site: é assim que o celular de quem está
   com o site aberto percebe que saiu atualização e não fica preso na cópia velha. */
'use strict';
const fs = require('fs');
const path = require('path');
const raiz = path.join(__dirname, '..');
const d = new Date();
const p = (x) => String(x).padStart(2, '0');
const v = d.getUTCFullYear() + p(d.getUTCMonth() + 1) + p(d.getUTCDate()) + '-' + p(d.getUTCHours()) + p(d.getUTCMinutes()) + p(d.getUTCSeconds());
const arq = path.join(raiz, 'index.html');
let html = fs.readFileSync(arq, 'utf8');
html = html.replace(/((?:src|href)="(?:js\/[^"?]+\.js|css\/[^"?]+\.css|firebase-config\.js))(\?v=[^"]*)?"/g, '$1?v=' + v + '"');
html = html.replace(/<meta name="versao" content="[^"]*">/, '<meta name="versao" content="' + v + '">');
fs.writeFileSync(arq, html);
fs.writeFileSync(path.join(raiz, 'versao.json'), JSON.stringify({ v }) + '\n');
console.log('versão ' + v);
