// Testes do site construído (sem browser): node scripts/testar.mjs [_site] [/base] [--final]
// Confere em todas as páginas: um <h1>, título e descrição, noindex na pré-visualização, as ligações internas e as
// imagens a existirem, o WhatsApp de content/site.json, o Livro de Reclamações só no rodapé, as frases que a lei
// proíbe (legal-comum) e, com --final, que já não há «[por confirmar». Não depende das peças de agora: a Joana muda-as
// no painel.
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { procurarFrasesProibidas } from '../legal-comum/index.mjs';
import { whatsappDe } from '../src/lib/regras.mjs';

const args = process.argv.slice(2);
const final = args.includes('--final');
const [pasta = '_site', base = ''] = args.filter((a) => !a.startsWith('--'));
const raiz = new URL('..', import.meta.url).pathname;
const site = join(raiz, pasta);
let falhas = 0;
let n = 0;
const falha = (m) => { falhas += 1; if (falhas <= 60) console.log('FALHA', m); };
// o WhatsApp é o de content/site.json (o painel muda-o): todas as ligações wa.me têm de ir para ele
const WA = whatsappDe(JSON.parse(readFileSync(join(raiz, 'content', 'site.json'), 'utf8')).contactos?.whatsapp);

const paginas = [];
(function andar(d) {
  for (const f of readdirSync(d)) {
    const c = join(d, f);
    if (statSync(c).isDirectory()) { if (f !== 'assets') andar(c); } else if (f.endsWith('.html')) paginas.push(c);
  }
})(site);

const resolve = (href, de) => {
  let u = href.split('#')[0].split('?')[0];
  if (!u) return true;
  if (base && u.startsWith(base)) u = u.slice(base.length) || '/';
  if (!u.startsWith('/')) u = join(dirname(de.replace(site, '')), u);
  const alvo = join(site, decodeURIComponent(u));
  return existsSync(alvo) && (statSync(alvo).isFile() || existsSync(join(alvo, 'index.html')));
};

for (const f of paginas) {
  const html = readFileSync(f, 'utf8');
  const rel = f.replace(site, '');
  if (/http-equiv="refresh"/.test(html)) continue;
  n += 1;
  const h1 = (html.match(/<h1[\s>]/g) || []).length;
  if (h1 !== 1) falha(`${rel}: ${h1} <h1>`);
  if (!/<title>[^<]{5,}<\/title>/.test(html)) falha(`${rel}: sem <title>`);
  if (!/<meta name="description" content="[^"]{20,}"/.test(html)) falha(`${rel}: sem descrição`);
  if (!/<html lang="pt-PT"/.test(html)) falha(`${rel}: sem lang pt-PT`);
  if (!final && !/name="robots" content="noindex/.test(html)) falha(`${rel}: a pré-visualização tem de ser noindex`);
  for (const m of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
    const u = m[1];
    if (/^(https?:|mailto:|tel:|#|data:)/.test(u)) continue;
    if (!resolve(u, f)) falha(`${rel}: ligação partida ${u}`);
  }
  for (const m of html.matchAll(/srcset="([^"]+)"/g)) {
    for (const parte of m[1].split(',')) {
      const u = parte.trim().split(' ')[0];
      if (u && !resolve(u, f)) falha(`${rel}: imagem que não existe ${u}`);
    }
  }
  for (const m of html.matchAll(/href="https:\/\/wa\.me\/([^"?]+)/g)) if (m[1] !== WA) falha(`${rel}: WhatsApp ${m[1]}`);
  const livros = (html.match(/livroreclamacoes\.pt/g) || []).length;
  const rodape = html.slice(html.lastIndexOf('<footer'));
  const noRodape = (rodape.match(/livroreclamacoes\.pt/g) || []).length;
  if (noRodape !== 1) falha(`${rel}: o Livro de Reclamações tem de estar no rodapé (uma vez)`);
  if (livros - noRodape > 0 && !/\/termos\//.test(rel)) falha(`${rel}: o Livro de Reclamações fora do rodapé`);
  const texto = html.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<[^>]+>/g, ' ');
  const proibidas = procurarFrasesProibidas(texto);
  if (proibidas.length) falha(`${rel}: frases proibidas: ${proibidas.map((p) => p.frase || p).join(', ')}`);
  if (/sem (dar )?justifica/i.test(texto)) falha(`${rel}: «sem justificação» (nunca incentivar a desistência)`);
  if (final && /\[por confirmar/.test(html)) falha(`${rel}: ainda tem «[por confirmar»`);
  if (/\bnós\b.*\btestámos\b/i.test(texto)) falha(`${rel}: texto meu no plural`);
}

// o CSS do site existe e a barrinha das propostas já não
if (!existsSync(join(site, 'assets', 'css', 'b.css'))) falha('falta o CSS do site (b.css)');
for (const f of paginas) if (/class="propostas"/.test(readFileSync(f, 'utf8'))) falha(`${f.replace(site, '')}: ainda tem a barrinha das propostas`);
const pj = JSON.parse(readFileSync(join(site, 'pecas.json'), 'utf8'));
if (pj.length < 1) falha('pecas.json sem peças');

console.log(`${n} páginas · ${falhas ? falhas + ' FALHAS' : 'tudo certo'}`);
process.exit(falhas ? 1 : 0);
