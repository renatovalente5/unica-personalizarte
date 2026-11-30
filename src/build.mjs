// Constrói o site da ÚNICA em _site/: a proposta B «Ateliê», a que o Renato escolheu (29 nov 2026), na raiz.
//   node src/build.mjs --variante=b --base= --site=http://127.0.0.1:8998 --saida=_site
// Leva os ficheiros partilhados (assets/) e as versões web das fotografias (.cache/imagens/, do scripts/imagens.py),
// e reencaminha os endereços antigos das propostas (/propostas/b/… e /propostas/c/…) para as páginas da raiz. A A e
// a C saíram (estão no histórico do git, até ao commit 5cc1dd5). Uma peça que muda de tipo muda de endereço
// (/pecas/<tipo>/<peça>/): o endereço dela nos outros tipos reencaminha para o de agora.
import { mkdirSync, writeFileSync, cpSync, rmSync, existsSync, readdirSync, copyFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CFG } from './util.mjs';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = Object.fromEntries(process.argv.slice(2).map((a) => {
  const m = a.match(/^--([^=]+)=?(.*)$/);
  return m ? [m[1], m[2]] : [a, ''];
}));
CFG.variante = args.variante || 'b';
CFG.base = (args.base || '').replace(/\/$/, '');
CFG.baseImg = (args['base-img'] ?? CFG.base).replace(/\/$/, '');
CFG.site = (args.site || CFG.site).replace(/\/$/, '');
CFG.propostas = args.propostas ? JSON.parse(args.propostas) : null;
CFG.previa = args.final !== 'sim';
CFG.versao = args.versao || String(Date.now()).slice(-6);
const saida = join(raiz, args.saida || '_site');

const { variante } = await import(`./${CFG.variante}.mjs`);
const { documento } = await import('./layout.mjs');
const { listaDePaginas, pecasJson } = await import('./paginas.mjs');
const { pecas, categorias } = await import('./util.mjs');

if (CFG.base === CFG.baseImg) {
  if (existsSync(saida)) rmSync(saida, { recursive: true, force: true });
  mkdirSync(saida, { recursive: true });
  cpSync(join(raiz, 'assets'), join(saida, 'assets'), { recursive: true, filter: (f) => !f.endsWith('.DS_Store') });
  const cache = join(raiz, '.cache', 'imagens');
  mkdirSync(join(saida, 'assets', 'img'), { recursive: true });
  for (const f of readdirSync(cache)) if (/\.(webp|jpg)$/.test(f)) copyFileSync(join(cache, f), join(saida, 'assets', 'img', f));
  writeFileSync(join(saida, '.nojekyll'), '');
  writeFileSync(join(saida, 'robots.txt'), CFG.previa ? 'User-agent: *\nDisallow: /\n' : 'User-agent: *\nAllow: /\n');
}

let n = 0;
for (const pg of listaDePaginas(variante)) {
  const html = documento(variante, pg);
  const ficheiro = pg.caminho.endsWith('.html') ? join(saida, pg.caminho) : join(saida, pg.caminho, 'index.html');
  mkdirSync(dirname(ficheiro), { recursive: true });
  writeFileSync(ficheiro, html);
  n += 1;
}
mkdirSync(saida, { recursive: true });
writeFileSync(join(saida, 'pecas.json'), JSON.stringify(pecasJson()));
// os endereços antigos da página «Sobre» (foi «A Única» e depois «Sobre nós», a 29 nov 2026) levam à página nova
const novo = `${CFG.base}/sobre/`;
const ANTIGOS = ['a-unica', 'sobre-nos'];
for (const a of ANTIGOS) {
  mkdirSync(join(saida, a), { recursive: true });
  writeFileSync(join(saida, a, 'index.html'), reencaminhar(novo));
}
// os endereços das propostas (até 29 nov 2026 a B e a C estavam em /propostas/b/ e /propostas/c/)
for (const prefixo of ['/propostas/b', '/propostas/c']) {
  for (const pg of listaDePaginas(variante)) {
    if (pg.caminho.endsWith('.html')) continue;
    const destino = `${CFG.base}${pg.caminho}`;
    const pasta = join(saida, prefixo, pg.caminho);
    mkdirSync(pasta, { recursive: true });
    writeFileSync(join(pasta, 'index.html'), reencaminhar(destino));
  }
  for (const a of ANTIGOS) {
    mkdirSync(join(saida, prefixo, a), { recursive: true });
    writeFileSync(join(saida, prefixo, a, 'index.html'), reencaminhar(novo));
  }
}
// o endereço de cada peça nos outros tipos (se a Joana a mudar de tipo, as ligações antigas continuam a dar)
for (const p of pecas) {
  for (const c of categorias) {
    if (c.id === p.categoria) continue;
    const pasta = join(saida, 'pecas', c.id, p.id);
    mkdirSync(pasta, { recursive: true });
    writeFileSync(join(pasta, 'index.html'), reencaminhar(`${CFG.base}/pecas/${p.categoria}/${p.id}/`));
  }
}
// as peças que se juntaram noutra a 30 nov 2026 (o pedido da Joana): o endereço antigo, em qualquer tipo, leva à de
// agora (só enquanto não houver outra vez uma peça com esse nome)
const JUNTAS = {
  'hoodie-bordado': 'sweatshirt-bordada',
  'toalhas-bordadas': 'outras-pecas', 'manta-bordada': 'outras-pecas', 'clubes-emblemas': 'outras-pecas', empresas: 'outras-pecas',
  'tote-bandana': 'tote-estampada',
};
for (const [antiga, nova] of Object.entries(JUNTAS)) {
  const p = pecas.find((x) => x.id === nova);
  if (!p || pecas.some((x) => x.id === antiga)) continue;
  for (const c of categorias) {
    const pasta = join(saida, 'pecas', c.id, antiga);
    mkdirSync(pasta, { recursive: true });
    writeFileSync(join(pasta, 'index.html'), reencaminhar(`${CFG.base}/pecas/${p.categoria}/${p.id}/`));
  }
}
function reencaminhar(destino) {
  return `<!doctype html><html lang="pt-PT"><meta charset="utf-8"><title>ÚNICA Personalizarte</title><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0; url=${destino}"><link rel="canonical" href="${CFG.site}${destino}"><p><a href="${destino}">Continuar</a></p></html>\n`;
}
console.log(`proposta ${CFG.variante.toUpperCase()} «${variante.nome}»: ${n} páginas em ${saida.replace(raiz + '/', '')}`);
