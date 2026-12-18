'use strict';
// Cobrinha que come as contribuições do último ano. Uso: node gerador/cobrinha.js <usuario> <saida.svg>  (GITHUB_TOKEN no ambiente)
const fs = require('fs');
const [user, out] = process.argv.slice(2);
(async () => {
  const q = 'query($u:String!){user(login:$u){contributionsCollection{contributionCalendar{weeks{contributionDays{weekday contributionCount}}}}}}';
  const r = await fetch('https://api.github.com/graphql', { method: 'POST', headers: { authorization: 'bearer ' + process.env.GITHUB_TOKEN, 'content-type': 'application/json', 'user-agent': 'cobrinha' }, body: JSON.stringify({ query: q, variables: { u: user } }) });
  const j = await r.json(); if (!j.data?.user) throw new Error('GitHub: ' + JSON.stringify(j.errors || j.message));
  const semanas = j.data.user.contributionsCollection.contributionCalendar.weeks, N = semanas.length, comida = new Set();
  semanas.forEach((w, x) => w.contributionDays.forEach(d => { if (d.contributionCount) comida.add(x + ',' + d.weekday); }));
  // caminho: vai sempre ao dia mais próximo, desviando do próprio corpo
  const tam = c => Math.min(18, 4 + Math.floor(c / 5)), cam = [[-2, 3], [-1, 3]], resta = new Set(comida), comeu = new Map();
  const busca = (alvo, corpo) => { const ini = cam[cam.length - 1], ant = new Map([[ini + '', null]]), fila = [ini];
    while (fila.length) { const p = fila.shift(); if (p !== ini && alvo(p)) { const v = []; for (let a = p; a !== ini; a = ant.get(a + '')) v.unshift(a); return v; }
      for (const [dx, dy] of [[1, 0], [0, 1], [0, -1], [-1, 0]]) { const a = [p[0] + dx, p[1] + dy]; if (a[0] >= -1 && a[0] <= N && a[1] >= -1 && a[1] <= 7 && !ant.has(a + '') && !corpo.has(a + '')) { ant.set(a + '', p); fila.push(a); } } } };
  const anda = alvo => { const v = busca(alvo, new Set(cam.slice(-tam(comeu.size)).map(String))) || busca(alvo, new Set()) || []; for (const p of v) { cam.push(p); if (resta.delete(p + '')) comeu.set(p + '', cam.length - 1); } };
  while (resta.size) anda(p => resta.has(p + ''));
  anda(p => p[0] === N); const fy = cam[cam.length - 1][1]; for (let i = 1; i <= 22; i++) cam.push([N + i, fy]);
  const P = cam.length - 1, DT = .09, T = +(P * DT).toFixed(2), C = 840 / N, L = C * .8, W = 840, H = +(C * 9).toFixed(1), pc = i => +(i / P * 100).toFixed(3), px = v => +(v * C + C / 2).toFixed(2), py = v => +((v + 1) * C + C / 2).toFixed(2), l = L.toFixed(2);
  let css = '', grade = '', b = '', k = 0;
  const cel = (x, y) => `M${(x * C + (C - L) / 2).toFixed(1)} ${((y + 1) * C + (C - L) / 2).toFixed(1)}h${l}v${l}h-${l}z`;
  semanas.forEach((w, x) => w.contributionDays.forEach(d => { grade += cel(x, d.weekday); })); b += `<path d="${grade}" fill="#808080" fill-opacity=".16"/>`;
  for (const p of comida) { const t = pc(comeu.get(p)); css += `@keyframes f${k}{0%{opacity:1}${t}%,97%{opacity:0}}`; b += `<path d="${cel(...p.split(',').map(Number))}" fill="#2da44e" style="animation:f${k++} ${T}s steps(1) infinite"/>`; }
  let kf = ''; cam.forEach((p, i) => { const a = cam[i - 1], d = cam[i + 1]; if (a && d && p[0] - a[0] === d[0] - p[0] && p[1] - a[1] === d[1] - p[1]) return; kf += `${pc(i)}%{transform:translate(${px(p[0])}px,${py(p[1])}px)}`; });
  css += `.s{animation:s ${T}s linear infinite}@keyframes s{${kf}}`;
  const ordem = [...comeu.values()], G = tam(comeu.size), s = (C * .78).toFixed(2), o = (-C * .39).toFixed(2); let cobra = '';
  // três peças por casa: o corpo fica contínuo, inclusive nas curvas
  for (let g = (G - 1) * 3; g >= 0; g--) { const i = Math.ceil(g / 3), nasce = i < 4 ? 0 : ordem[(i - 3) * 5 - 1]; let e = `<rect x="${o}" y="${o}" width="${s}" height="${s}" fill="#ff5c00"/>`;
    if (!g) e += '<rect x="-4" y="-3" width="3" height="3" fill="#fff"/><rect x="1" y="-3" width="3" height="3" fill="#fff"/>';
    if (nasce) { if (g % 3 === 0) css += `.g${i}{animation:g${i} ${T}s steps(1) infinite}@keyframes g${i}{0%{opacity:0}${pc(nasce)}%,100%{opacity:1}}`; e = `<g class="g${i}">${e}</g>`; }
    cobra += `<g class="s" style="animation-delay:-${(T - g * DT / 3).toFixed(3)}s">${e}</g>`; }
  css += '@media(prefers-reduced-motion:reduce){*{animation:none!important}.s{display:none}}';
  fs.writeFileSync(out, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Snake eating a year of GitHub contributions"><style>${css}</style>${b}${cobra}</svg>\n`);
  console.log(`cobrinha: ${comida.size} dias, ${T}s, ${(fs.statSync(out).size / 1024).toFixed(0)} KB`);
})().catch(e => { console.error(e.message); process.exit(1); });
