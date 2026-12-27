// Testes do site construído (sem browser): node scripts/testar.mjs [_site] [/base] [--final]
// Confere em todas as páginas: um <h1>, título e descrição, noindex na pré-visualização, as ligações internas e as
// imagens a existirem, o WhatsApp de content/site.json, o Livro de Reclamações só no rodapé, as frases que a lei
// proíbe (legal-comum) e, com --final, que já não há «[por confirmar». Não depende das peças de agora: a Joana muda-as
// no painel. O QUE ELA LÁ ESCREVE não pára a publicação por uma regra dos nossos textos (a marca em maiúsculas, a grafia
// nova, como se pede a fotografia): essas só contam no que não vem do conteúdo. O que a lei não deixa dizer pára na mesma,
// e a anotação diz-lhe em que ecrã está.
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { procurarFrasesProibidas } from '../legal-comum/index.mjs';
import { conferirAssinatura } from '../src/assinatura-r-digital.mjs';
import { whatsappDe, noSite, nomeDoArtigo } from '../src/lib/regras.mjs';
import { anotar } from '../src/dados.mjs';
import { pecas } from '../src/util.mjs';
import { linhasDaLei } from '../src/conteudo.mjs';

const args = process.argv.slice(2);
const final = args.includes('--final');
const [pasta = '_site', base = ''] = args.filter((a) => !a.startsWith('--'));
const raiz = new URL('..', import.meta.url).pathname;
const site = join(raiz, pasta);
let falhas = 0;
let n = 0;
// (o que não é do conteúdo só o Renato o corrige: o painel lê as anotações)
const falha = (m, { dela = false } = {}) => { falhas += 1; if (falhas <= 60) console.log('FALHA', m); if (falhas <= 5) anotar('error', dela ? m : `Conferir o site: ${m} (Só o Renato pode corrigir.)`); };
// o WhatsApp é o de content/site.json (o painel muda-o): todas as ligações wa.me têm de ir para ele
const WA = whatsappDe(JSON.parse(readFileSync(join(raiz, 'content', 'site.json'), 'utf8')).contactos?.whatsapp);

// ——— o que a Joana escreve no painel: [ecrã, texto] ———
const lerJson = (c) => JSON.parse(readFileSync(join(raiz, 'content', c), 'utf8'));
const textosDe = (v) => (typeof v === 'string' ? [v] : v && typeof v === 'object' ? Object.values(v).flatMap(textosDe) : []);
const produtos = readdirSync(join(raiz, 'content', 'produtos')).filter((f) => f.endsWith('.json')).map((f) => [f.slice(0, -5), lerJson(`produtos/${f}`)]).filter(([, a]) => noSite(a));
const conteudo = [
  ...produtos.map(([slug, a]) => [`Peças › ${nomeDoArtigo(a, slug)}`, a]),
  ['Dados da marca', lerJson('site.json')], ['Página inicial', lerJson('inicio.json')], ['Tipos de peça', lerJson('categorias.json')], ['Fotografias', lerJson('fotos.json')],
  ['Sobre', readFileSync(join(raiz, 'content', 'paginas', 'sobre.md'), 'utf8')], ['Como encomendar', readFileSync(join(raiz, 'content', 'paginas', 'como-encomendar.md'), 'utf8')],
].flatMap(([ecra, v]) => textosDe(v).map((t) => [ecra, t]));
const escrito = conteudo.map(([, t]) => t).join('\n').toLowerCase();
/** Isto vem do que ela escreveu? */
const dela = (t) => escrito.includes(String(t).toLowerCase());
const proibidasDela = new Map(conteudo.flatMap(([ecra, t]) => procurarFrasesProibidas(t).map((p) => [`${ecra}: «${p.frase}» é uma frase que a lei não deixa usar. Tira-a.`, p.frase])));
for (const m of proibidasDela.keys()) falha(m, { dela: true });
const jaDitas = new Set(proibidasDela.values());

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
  for (const m of html.matchAll(/href="https:\/\/wa\.me\/([^"?]+)/g)) if (m[1] !== WA && !dela(`wa.me/${m[1]}`)) falha(`${rel}: WhatsApp ${m[1]}`);
  const livros = (html.match(/livroreclamacoes\.pt/g) || []).length;
  const rodape = html.slice(html.lastIndexOf('<footer'));
  const noRodape = (rodape.match(/livroreclamacoes\.pt/g) || []).length;
  if (noRodape !== 1) falha(`${rel}: o Livro de Reclamações tem de estar no rodapé (uma vez)`);
  for (const e of conferirAssinatura(html)) falha(`${rel}: ${e}`);
  if (livros - noRodape > 0 && !/\/termos\//.test(rel) && !dela('livroreclamacoes.pt')) falha(`${rel}: o Livro de Reclamações fora do rodapé`);
  const texto = html.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<[^>]+>/g, ' ');
  const proibidas = procurarFrasesProibidas(texto).filter((p) => !jaDitas.has(p.frase));
  if (proibidas.length) falha(`${rel}: frases proibidas: ${proibidas.map((p) => p.frase).join(', ')}`);
  const incentiva = texto.match(/sem (?:dar )?justifica/i);
  if (incentiva && !dela(incentiva[0])) falha(`${rel}: «sem justificação» (nunca incentivar a desistência)`);
  if (final && /\[por confirmar/.test(html)) falha(`${rel}: ainda tem «[por confirmar»`);
  if (/\bnós\b.*\btestámos\b/i.test(texto) && !dela('testámos')) falha(`${rel}: texto meu no plural`);
  // a revisão de 1 dez 2026: a marca escreve-se ÚNICA, os textos (e as descrições das fotografias) na grafia nova, e a
  // fotografia só se pede quando a peça a leva (as linhas da ficha e o passo 2 valem para todas as peças)
  const visivel = `${texto} ${[...html.matchAll(/\s(?:alt|aria-label|content)="([^"]*)"/g)].map((m) => m[1]).join(' ')} ${[...html.matchAll(/href="https:\/\/wa\.me\/[^"?]*\?text=([^"]*)"/g)].map((m) => decodeURIComponent(m[1])).join(' ')}`;
  if (/(?<![A-Za-zÀ-ÿ])Única(?![A-Za-zÀ-ÿ])/.test(visivel) && !conteudo.some(([, t]) => /(?<![A-Za-zÀ-ÿ])Única(?![A-Za-zÀ-ÿ])/.test(t))) falha(`${rel}: «Única» (a marca escreve-se ÚNICA)`);
  const antigas = (visivel.match(/(?<![A-Za-zÀ-ÿ])(?:recep[cç]|correc[cç]|excep[cç]|protec[cç]|direc[cç]|selec[cç]|colec[cç]|ac[cç]ão|actua|electr|eléctr|efectu|factur|óptim|objectiv|respectiv|adop[cç])[A-Za-zÀ-ÿ]*/gi) || []).filter((p) => !dela(p));
  if (antigas.length) falha(`${rel}: grafia antiga: ${[...new Set(antigas)].join(', ')}`);
  const pedida = texto.match(/A fotografia envias depois|envia a fotografia na mesma conversa|Com a fotografia, na mesma conversa/);
  if (pedida && !dela(pedida[0])) falha(`${rel}: a fotografia pedida como se todas as peças a levassem`);
}

// 27 dez 2026: antes do pedido, cada ficha diz quem faz a peça e se há 14 dias para desistir; a página do pedido também; as
// condições seguem na mensagem do WhatsApp; e os Termos não prometem emails que ninguém manda.
{
  const simples = (h) => h.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ');
  // o que a ficha tem de dizer sai da função que a escreve: nada do que se grave no painel pára aqui a publicação
  for (const p of pecas) {
    const f = join(site, 'pecas', p.categoria, p.id, 'index.html'), t = existsSync(f) ? simples(readFileSync(f, 'utf8')) : '';
    if (!linhasDaLei(p).every((l) => t.includes(simples(l.html)))) falha(`/pecas/${p.categoria}/${p.id}/: não diz quem faz a peça, se há 14 dias para desistir ou o aviso que ela pede (linhasDaLei)`);
  }
  const lei = (nome, id = 'peca-de-ensaio') => linhasDaLei({ id, nome }).map((l) => simples(l.html)).join(' ');
  if (!/Feito por: \S/.test(lei('Caneca')) || !/não tem os 14 dias para desistir/.test(lei('Caneca')) || !/Tens 14 dias para desistir/.test(lei('Caneca', 'canecas-tematicas'))) falha('linhasDaLei: quem faz a peça e os 14 dias');
  if (!/primeiro sinal de dano/.test(lei('Prende-chuchas')) || /Atenção/.test(lei('Caneca'))) falha('linhasDaLei: o aviso do prende-chuchas, e só nele');
  const ler2 = (c) => readFileSync(join(site, c), 'utf8');
  if (!/não têm os 14 dias para desistir/.test(simples(ler2('pedido/index.html')))) falha('/pedido/: não diz que as peças personalizadas não têm os 14 dias');
  if (/em anexo|aviso de receção por email/.test(simples(ler2('termos/index.html')))) falha('/termos/: promete um email que ninguém manda');
  if (!/Condições: \$\{new URL\(/.test(ler2('assets/js/site.js'))) falha('site.js: a mensagem do WhatsApp não leva a ligação para as condições');
  for (const n of ['CTT – Correios de Portugal, S.A.', 'R-Digital']) if (!ler2('privacidade/index.html').includes(`<strong>${n}</strong>`)) falha(`/privacidade/: falta ${n}`);
}

// o CSS do site existe e a barrinha das propostas já não
if (!existsSync(join(site, 'assets', 'css', 'b.css'))) falha('falta o CSS do site (b.css)');
for (const f of paginas) if (/class="propostas"/.test(readFileSync(f, 'utf8'))) falha(`${f.replace(site, '')}: ainda tem a barrinha das propostas`);
const pj = JSON.parse(readFileSync(join(site, 'pecas.json'), 'utf8'));
if (pj.length < 1 && produtos.length) falha('pecas.json sem peças');

// o mapa do site: só no domínio a sério. Cada endereço é uma página que existe, com o canonical igual a ele e sem
// noindex; e todas as páginas com canonical estão lá. O robots.txt aponta para ele.
const mapa = join(site, 'sitemap.xml');
const robots = existsSync(join(site, 'robots.txt')) ? readFileSync(join(site, 'robots.txt'), 'utf8') : '';
if (!final) {
  if (existsSync(mapa)) falha('a pré-visualização não pode ter sitemap.xml');
  if (!/Disallow: \/\s*$/m.test(robots)) falha('o robots.txt da pré-visualização tem de dizer Disallow: /');
} else if (!existsSync(mapa)) falha('falta o sitemap.xml');
else {
  const locs = [...readFileSync(mapa, 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  if (locs.length < 5) falha(`o sitemap.xml só tem ${locs.length} endereços`);
  const origem = locs[0] ? new URL(locs[0]).origin : '';
  if (!new RegExp(`^Sitemap: ${origem.replace(/[.]/g, '\\.')}/sitemap\\.xml$`, 'm').test(robots)) falha('o robots.txt não aponta para o sitemap.xml');
  const canonicos = new Set();
  for (const f of paginas) {
    const h = readFileSync(f, 'utf8');
    if (/http-equiv="refresh"/.test(h)) continue;   // os reencaminhamentos apontam o canonical para o destino
    const c = h.match(/<link rel="canonical" href="([^"]+)"/);
    if (c) canonicos.add(c[1]);
  }
  for (const l of locs) {
    const u = new URL(l);
    if (u.origin !== origem) falha(`sitemap: ${l} noutro domínio`);
    const f = join(site, decodeURIComponent(u.pathname), 'index.html');
    if (!existsSync(f)) { falha(`sitemap: ${l} não existe`); continue; }
    const html = readFileSync(f, 'utf8');
    if (/name="robots" content="noindex/.test(html)) falha(`sitemap: ${l} tem noindex`);
    if (!canonicos.has(l)) falha(`sitemap: ${l} não é o canonical da página`);
  }
  for (const c of canonicos) if (!locs.includes(c)) falha(`sitemap: falta ${c}`);
}

console.log(`${n} páginas · ${falhas ? falhas + ' FALHAS' : 'tudo certo'}`);
process.exit(falhas ? 1 : 0);
