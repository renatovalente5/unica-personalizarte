// Peças pequenas que todas as páginas usam: o conteúdo (já conferido pelas regras, src/dados.mjs), caminhos, escapar
// texto, imagens, logótipo, ícones, preços e o WhatsApp.
import * as R from './lib/regras.mjs';
import { lerConteudo, lerManifesto } from './dados.mjs';

// A configuração da construção (src/build.mjs preenche-a a partir da linha de comandos).
export const CFG = { variante: 'b', base: '', baseImg: '', site: 'http://127.0.0.1:8998', propostas: null, previa: true, versao: '1' };
/** O domínio a sério (--final=sim): o que a lei pede passa a parar a publicação. */
export const PRODUCAO = process.argv.includes('--final=sim');

const C = lerConteudo({ producao: PRODUCAO });
export const SITE = C.site;
export const INICIO = C.inicio;
export const PAGINAS = C.paginas;
export const FOTOS = C.fotos;
export const MANIFESTO = process.argv.includes('--sem-manifesto') ? { fotos: {} } : lerManifesto();
export const ANO = 2026;

const ct = SITE.contactos;
/** Os dados da marca, como as páginas os usam. */
export const MARCA = {
  nome: SITE.marca,
  nomeLongo: SITE.nomeLongo,
  lema: SITE.assinatura,
  descricao: SITE.descricao,
  whatsapp: R.whatsappDe(ct.whatsapp),
  instagram: ct.instagram,
  facebook: ct.facebook ? `https://www.facebook.com/${ct.facebook}/` : '',
  facebookNome: ct.facebookNome || 'Facebook',
  email: ct.email || null,
  exposicao: ct.exposicao || '',
  local: SITE.local.localidade,
  empresa: SITE.empresa,
  pedido: SITE.pedido,
};

export const esc = (v) => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Ligação dentro do site: url('/pecas/') → '/unica-personalizarte/pecas/'. */
export const url = (caminho = '/') => `${CFG.base}${caminho}`;
export const asset = (caminho) => `${CFG.baseImg}${caminho}`;
export const absoluto = (caminho) => `${CFG.site}${CFG.base}${caminho}`;
export const absolutoAsset = (caminho) => `${CFG.site}${CFG.baseImg}${caminho}`;

/** O que a marca ainda não disse: aparece assim na pré-visualização (e um teste impede que vá para o ar). */
export const porConfirmar = (o) => `<span class="por-confirmar">[por confirmar: ${esc(o)}]</span>`;

// ——— catálogo ———
/** Os tipos de peça, pela ordem de content/categorias.json. */
export const categorias = C.categorias.map((c) => ({ id: c.slug, nome: c.nome, lema: typeof c.lema === 'string' ? c.lema.trim() : '', frase: c.resumo, foto: c.foto }));
const ordemDoTipo = Object.fromEntries(categorias.map((c, i) => [c.id, i]));
/** As peças publicadas (as que as regras esconderam já vêm com publicado: false), por tipo e pela posição. */
export const pecas = Object.entries(C.artigos)
  .filter(([, a]) => R.noSite(a) && a.categoria in ordemDoTipo)
  .map(([id, a]) => ({
    id,
    nome: a.nome.trim(),
    categoria: a.categoria,
    frase: a.resumo.trim(),
    preco: R.precoDe(a).valor,
    desde: R.precoDe(a).desde,
    orcamento: R.precoDe(a).orcamento,
    fotos: a.fotos,
    opcoes: a.opcoes,
    composicao: typeof a.composicao === 'string' ? a.composicao.trim() : '',
    ordem: Number.isInteger(a.ordem) ? a.ordem : R.POR_OMISSAO.ordem,
  }))
  .sort((a, b) => ordemDoTipo[a.categoria] - ordemDoTipo[b.categoria] || a.ordem - b.ordem || a.id.localeCompare(b.id));
export const peca = (id) => pecas.find((p) => p.id === id);
export const categoria = (id) => categorias.find((c) => c.id === id);
export const pecasDe = (cat) => pecas.filter((p) => p.categoria === cat);
/** As mais pedidas: as que a Joana escolheu na página inicial (as escondidas não aparecem). */
export const destaques = (n = 4) => (INICIO.destaques.pecas || []).map(peca).filter(Boolean).slice(0, n);
/** Os tipos que se mostram nos menus e na página inicial: os que têm alguma peça no site (a Joana pode tirar todas as de um) e o da página
 *  aberta («aqui»). A página de cada um continua no endereço dela. */
export const comPecas = (aqui = null) => (pecas.length ? categorias.filter((c) => c.id === aqui || pecasDe(c.id).length) : categorias);
export const urlPeca = (p) => url(`/pecas/${p.categoria}/${p.id}/`);
export const urlCategoria = (c) => url(`/pecas/${c.id}/`);

/** As escolhas de uma peça (listas e campos para escrever), já limpas pelas regras. */
export const opcoesDe = (p) => R.opcoesDe(p).map((o, i) => ({ id: String(i + 1), rotulo: o.nome, tipo: o.tipo, valores: o.valores || [], exemplo: o.exemplo || '', ajuda: o.ajuda || '' }));

/** O preço: «25 €» / «desde 18 €» / «Sob orçamento», ou o aviso enquanto a marca não o disser. */
export function preco(p, { curto = false } = {}) {
  if (typeof p.preco === 'number') {
    const v = Number.isInteger(p.preco) ? `${p.preco} €` : `${p.preco.toFixed(2).replace('.', ',')} €`;
    return `<span class="preco">${p.desde ? '<span class="preco__desde">desde</span> ' : ''}${v}</span>`;
  }
  if (p.orcamento || PRODUCAO) return '<span class="preco preco--orcamento">Sob orçamento</span>';
  return `<span class="preco preco--falta">${curto ? '<span class="por-confirmar">[preço por confirmar]</span>' : porConfirmar('preço')}</span>`;
}

/** Um endereço de dentro do site é de uma página que existe? O que a Joana escreve numa ligação («[a sweatshirt](/pecas/bordados/…/)») pode ser de
 *  uma peça que ela entretanto tirou do site: fica só o texto (paginas-texto.mjs), e a publicação não pára por isso. */
const FIXAS = ['/', '/pecas/', '/pedido/', '/sobre/', '/como-encomendar/', '/contactos/', '/termos/', '/privacidade/'];
export function existePagina(u) {
  const c = `${String(u).split(/[?#]/)[0].replace(/\/$/, '')}/`;
  const [, tipo, id] = /^\/pecas\/([^/]+)\/(?:([^/]+)\/)?$/.exec(c) || [];
  // uma peça que mudou de tipo: o endereço dela nos outros tipos reencaminha (build.mjs)
  return FIXAS.includes(c) || (Boolean(categoria(tipo)) && (id === undefined || Boolean(peca(id))));
}

// ——— WhatsApp: só a ligação, sem mostrar o número (regra do Renato) ———
export const waUrl = (texto) => `https://wa.me/${MARCA.whatsapp}${texto ? `?text=${encodeURIComponent(texto)}` : ''}`;
export const WA_GERAL = 'Olá! Vi o site da ÚNICA e queria fazer um pedido.';
/** O botão da secção «A tua ideia pode tornar-se realidade» (página inicial). */
export const WA_IDEIA = 'Olá! Tenho uma ideia para uma peça personalizada.';
export const instagramUrl = () => `https://www.instagram.com/${MARCA.instagram}/`;

// ——— imagens (scripts/imagens.py → .cache/imagens/, copiadas para assets/img/) ———
const versao = (nome) => {
  const m = MANIFESTO.fotos[nome];
  if (!m) throw new Error(`Imagem desconhecida: ${nome} (correr scripts/imagens.py)`);
  return m;
};
const ficheiro = (nome, w, ext = 'webp') => asset(`/assets/img/${nome}-${versao(nome).resumo}-${w}.${ext}`);
export const srcsetDe = (nome) => versao(nome).larguras.map((w) => `${ficheiro(nome, w)} ${w}w`).join(', ');
export const altDe = (nome) => FOTOS[nome]?.alt || '';
/** <img> responsivo de uma fotografia (webp nas larguras que ela tem), com o ponto de foco de content/fotos.json. */
export function foto(nome, { alt, sizes = '100vw', classe = '', prioridade = false, atributos = '' } = {}) {
  const m = versao(nome);
  const texto = alt ?? altDe(nome);
  const media = m.larguras.find((w) => w >= 700) || m.larguras.at(-1);
  const ponto = FOTOS[nome]?.foco || '50% 50%';
  const estilo = ponto !== '50% 50%' ? ` style="object-position:${esc(ponto)}"` : '';
  return `<img${classe ? ` class="${classe}"` : ''} src="${ficheiro(nome, media)}" srcset="${srcsetDe(nome)}" sizes="${sizes}" width="${m.largura}" height="${m.altura}" alt="${esc(texto)}"${prioridade ? ' fetchpriority="high"' : ' loading="lazy"'} decoding="async"${estilo}${atributos ? ' ' + atributos : ''}>`;
}
export const fotoUrl = (nome, w) => {
  const m = versao(nome);
  return ficheiro(nome, m.larguras.find((x) => x >= w) || m.larguras.at(-1));
};
export const jpgDe = (nome) => `${CFG.site}${ficheiro(nome, versao(nome).largura, 'jpg')}`;
export const tamanhoDe = (nome) => ({ w: versao(nome).largura, h: versao(nome).altura });

/** O logótipo deles, sem redesenhar (recortado do ficheiro com o fundo transparente). */
export function logotipo(tipo = 'nome', { classe = 'logotipo', alt = MARCA.nomeLongo } = {}) {
  const T = {
    nome: { f: 'nome-48.png', f2: 'nome-96.png', f3: 'nome-144.png', w: 110, h: 48 },
    logo: { f: 'logo-120.png', f2: 'logo-240.png', f3: 'logo-360.png', w: 246, h: 120 },
    monograma: { f: 'monograma-96.png', f2: 'monograma-192.png', f3: 'monograma-192.png', w: 61, h: 96 },
  }[tipo];
  return `<img class="${classe}" src="${asset('/assets/marca/' + T.f2)}" srcset="${asset('/assets/marca/' + T.f)} 1x, ${asset('/assets/marca/' + T.f2)} 2x, ${asset('/assets/marca/' + T.f3)} 3x" width="${T.w}" height="${T.h}" alt="${esc(alt)}">`;
}

// ——— ícones (traço 1,6; caixa 24) ———
const t = 'fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"';
const ICONES = {
  saco: `<path d="M5.5 8.5h13l-1 10.6a1.5 1.5 0 0 1-1.5 1.4H8a1.5 1.5 0 0 1-1.5-1.4z" ${t}/><path d="M9 10.5V7.2a3 3 0 0 1 6 0v3.3" ${t}/>`,
  menu: `<path d="M4 8h16M4 16h16" ${t}/>`,
  fechar: `<path d="M6 6l12 12M18 6L6 18" ${t}/>`,
  seta: `<path d="M5 12h14M13 6l6 6-6 6" ${t}/>`,
  setaEsq: `<path d="M19 12H5M11 6l-6 6 6 6" ${t}/>`,
  abaixo: `<path d="M6 9l6 6 6-6" ${t}/>`,
  direita: `<path d="M9 6l6 6-6 6" ${t}/>`,
  esquerda: `<path d="M15 6l-6 6 6 6" ${t}/>`,
  mais: `<path d="M12 5v14M5 12h14" ${t}/>`,
  menos: `<path d="M5 12h14" ${t}/>`,
  certo: `<path d="M5 12.5l4.5 4.5L19 7.5" ${t}/>`,
  lixo: `<path d="M5 7h14M10 7V5h4v2M7 7l.8 12h8.4L17 7" ${t}/>`,
  whatsapp: '<path d="M3.5 20.5l1.3-4.1A8.4 8.4 0 1 1 8 19.6z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M9.2 8.3c.2-.4.4-.4.7-.4h.5c.2 0 .4.1.5.4l.7 1.6c.1.2 0 .4-.1.6l-.5.6c-.1.1-.2.3-.1.5.6 1.1 1.5 2 2.6 2.6.2.1.4.1.5-.1l.6-.7c.2-.2.4-.2.6-.1l1.6.8c.2.1.3.3.3.5v.5c0 .3-.1.6-.4.8-.6.4-1.4.6-2.2.4-2.6-.7-4.7-2.8-5.4-5.4-.2-.7 0-1.5.4-2.1z" fill="currentColor"/>',
  instagram: `<rect x="3.5" y="3.5" width="17" height="17" rx="5" ${t}/><circle cx="12" cy="12" r="4" ${t}/><circle cx="17.2" cy="6.8" r="1" fill="currentColor"/>`,
  facebook: `<path d="M14.5 8.5H16V5.6c-.3 0-1.2-.1-2.2-.1-2.2 0-3.6 1.3-3.6 3.8v2.2H7.8v3.2h2.4v6.8h3.1v-6.8h2.5l.4-3.2h-2.9V9.6c0-.9.2-1.1 1.2-1.1z" ${t}/>`,
  email: `<rect x="3.5" y="5.5" width="17" height="13" rx="2.5" ${t}/><path d="M4.5 7l7.5 6 7.5-6" ${t}/>`,
  carrinha: `<path d="M3 7.5h10.5v8.5H3zM13.5 10.5h4l3 3v2.5h-7z" ${t}/><circle cx="7" cy="17.5" r="1.7" ${t}/><circle cx="17" cy="17.5" r="1.7" ${t}/>`,
  olho: `<path d="M2.8 12S6.2 5.8 12 5.8 21.2 12 21.2 12 17.8 18.2 12 18.2 2.8 12 2.8 12z" ${t}/><circle cx="12" cy="12" r="2.7" ${t}/>`,
  maos: `<path d="M12 20.5s-7-4.3-7-9.6A4.1 4.1 0 0 1 12 8.2a4.1 4.1 0 0 1 7 2.7c0 5.3-7 9.6-7 9.6z" ${t}/>`,
  local: `<path d="M12 20.5s6-5.6 6-10.5a6 6 0 0 0-12 0c0 4.9 6 10.5 6 10.5z" ${t}/><circle cx="12" cy="10" r="2.2" ${t}/>`,
  lapis: `<path d="M4.5 19.5l1-4L15.8 5.2a2 2 0 0 1 2.9 0l.1.1a2 2 0 0 1 0 2.9L8.5 18.5z" ${t}/><path d="M14 7l3 3" ${t}/>`,
  agulha: `<path d="M19.5 4.5L6 18" ${t}/><path d="M17.2 5.6l1.2 1.2" ${t}/><path d="M6 18c-1.5 1.5-3 .5-2.2-.8.9-1.5 3.6-1 5.2-3.2 1.3-1.8.2-4.2-1.8-3.5" ${t}/>`,
  camera: `<path d="M4 8.5h3l1.5-2h7l1.5 2h3v10H4z" ${t}/><circle cx="12" cy="13.3" r="3.3" ${t}/>`,
  pata: '<g fill="currentColor"><ellipse cx="8" cy="8.2" rx="1.7" ry="2.2"/><ellipse cx="16" cy="8.2" rx="1.7" ry="2.2"/><ellipse cx="4.8" cy="12.6" rx="1.6" ry="2"/><ellipse cx="19.2" cy="12.6" rx="1.6" ry="2"/><path d="M12 11.5c2.6 0 5.2 3.4 5.2 5.6 0 1.8-1.4 2.6-2.9 2.6-1 0-1.5-.5-2.3-.5s-1.3.5-2.3.5c-1.5 0-2.9-.8-2.9-2.6 0-2.2 2.6-5.6 5.2-5.6z"/></g>',
  presente: `<rect x="4" y="9" width="16" height="11" rx="1.5" ${t}/><path d="M3.5 9h17M12 9v11M12 9c-1.2-2.8-4.6-3.6-5.4-1.8C6 8.7 8.4 9 12 9zm0 0c1.2-2.8 4.6-3.6 5.4-1.8.6 1.5-1.8 1.8-5.4 1.8z" ${t}/>`,
};
export const icone = (nome, classe = 'icone') => `<svg class="${classe}" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false">${ICONES[nome]}</svg>`;

/** A curva laranja do logótipo (o traço por baixo de «ÚNICA»), para sublinhar uma palavra. */
export const curva = (classe = 'curva') => `<svg class="${classe}" viewBox="0 0 120 12" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path d="M3 9.5C30 2 88 1.5 117 9" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/></svg>`;
