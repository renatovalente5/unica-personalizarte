// O esqueleto de todas as páginas: <head>, cabeçalho e rodapé da proposta, e a barrinha para trocar de proposta.
import { CFG, MARCA, esc, asset, absoluto, absolutoAsset, instagramUrl } from './util.mjs';

export const PROPOSTAS = { a: 'Ponto', b: 'Ateliê', c: 'Retalho' };

function propostas(caminho) {
  // com uma só proposta à vista não há nada para trocar: sem barrinha
  if (!CFG.previa || !CFG.propostas || Object.keys(CFG.propostas).length < 2 || !(CFG.variante in CFG.propostas)) return '';
  const links = Object.entries(CFG.propostas).map(([v, base]) => {
    const atual = v === CFG.variante;
    return `<a href="${base}${caminho}"${atual ? ' aria-current="true"' : ''}><strong>${v.toUpperCase()}</strong> ${esc(PROPOSTAS[v])}</a>`;
  }).join('');
  return `<aside class="propostas" aria-label="As propostas do site"><span>Site</span>${links}</aside>`;
}

export function documento(v, pg) {
  const nome = MARCA.nomeLongo;
  // a página inicial diz o que é e onde (quem procura «bordados em Vila do Conde» no Google); o conceito vai na descrição
  const titulo = pg.inicio ? `${nome} — bordados e estampados em ${MARCA.local}` : `${pg.titulo} · ${MARCA.nome}`;
  // Curta de mais, a descrição não diz nada no Google: a frase de uma peça («Com o teu nome.») leva o nome dela à frente, e uma vazia (ou que
  // nem assim chega) dá lugar à da marca.
  const NOSSA = `Bordados e estampados personalizados, feitos em ${MARCA.local}.`;
  const descricao = [pg.descricao, pg.descricao && `${pg.titulo}: ${pg.descricao}`, MARCA.descricao, NOSSA].find((t) => typeof t === 'string' && t.trim().length >= 20);
  const imagem = pg.imagem || absolutoAsset(`/assets/marca/partilha-${CFG.variante}.jpg`);
  const indexar = !CFG.previa && pg.indexar !== false;
  const ld = (pg.ld || []).map((j) => `<script type="application/ld+json">${JSON.stringify(j).replace(/</g, '\\u003c')}</script>`).join('\n');
  const q = `?v=${CFG.versao}`;
  return `<!doctype html>
<html lang="pt-PT" class="v-${CFG.variante}" data-base="${esc(CFG.base)}" data-wa="${esc(MARCA.whatsapp)}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="color-scheme" content="light dark">
<title>${esc(titulo)}</title>
<meta name="description" content="${esc(descricao)}">
${indexar ? `<link rel="canonical" href="${absoluto(pg.caminho)}">` : '<meta name="robots" content="noindex, nofollow">'}
<meta property="og:type" content="${pg.peca ? 'product' : 'website'}">
<meta property="og:locale" content="pt_PT">
<meta property="og:site_name" content="${esc(nome)}">
<meta property="og:title" content="${esc(pg.inicio ? nome : pg.titulo)}">
<meta property="og:description" content="${esc(descricao)}">
<meta property="og:url" content="${absoluto(pg.caminho)}">
<meta property="og:image" content="${imagem}">
<meta property="og:image:width" content="${pg.imagemW || 1200}">
<meta property="og:image:height" content="${pg.imagemH || 630}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="${v.tema}">
<link rel="icon" href="${asset('/assets/marca/favicon.ico')}" sizes="48x48">
<link rel="icon" href="${asset('/assets/marca/icone-192.png')}" type="image/png" sizes="192x192">
<link rel="apple-touch-icon" href="${asset('/assets/marca/icone-180.png')}">
${v.fontes.map((f) => `<link rel="preload" href="${asset('/assets/fontes/' + f)}" as="font" type="font/woff2" crossorigin>`).join('\n')}
<link rel="stylesheet" href="${asset('/assets/fontes/fontes.css')}${q}">
<link rel="stylesheet" href="${asset('/assets/css/comum.css')}${q}">
<link rel="stylesheet" href="${asset(`/assets/css/${CFG.variante}.css`)}${q}">
<script src="${asset('/assets/js/site.js')}${q}" defer></script>
${ld}
</head>
<body class="pg-${esc(pg.id)}${pg.classe ? ' ' + pg.classe : ''}" data-pagina="${esc(pg.id)}">
<a class="saltar" href="#conteudo">Saltar para o conteúdo</a>
${v.cabecalho(pg)}
<main id="conteudo">
${pg.corpo}
</main>
${v.rodape(pg)}
${propostas(pg.caminho)}
</body>
</html>
`;
}

/** Os dados estruturados da página inicial (o negócio e o site). */
// O nome antigo da marca: muitos clientes ainda a procuram por ele (a Joana, 30 nov 2026). Vai nos dados para o Google
// (alternateName), para a pesquisa por «Única Bordados» dar com o site.
const NOMES_ANTIGOS = ['Única Bordados'];

export function ldInicio() {
  return [
    { '@context': 'https://schema.org', '@type': 'WebSite', name: MARCA.nomeLongo, alternateName: NOMES_ANTIGOS, url: absoluto('/') },
    {
      '@context': 'https://schema.org', '@type': 'Organization', name: MARCA.nomeLongo, alternateName: NOMES_ANTIGOS, url: absoluto('/'),
      logo: absolutoAsset('/assets/marca/icone-512.png'), slogan: MARCA.lema || undefined,
      sameAs: [MARCA.instagram && instagramUrl(), MARCA.facebook].filter(Boolean),
      address: { '@type': 'PostalAddress', addressLocality: MARCA.local, addressCountry: 'PT' },
    },
  ];
}
