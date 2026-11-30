/* AS REGRAS DOS DADOS DA ÚNICA, NUM SÓ SÍTIO.
 *
 * Três leitores, e os três têm de ouvir o mesmo:
 *   · o gerador do site (src/build.mjs), antes de escrever as páginas;
 *   · o painel, no browser (o erro aparece por baixo do campo, antes de gravar);
 *   · o Worker do painel, ao gravar (recusa os problemas NOVOS que não sejam lembretes).
 * O painel usa uma CÓPIA BYTE A BYTE deste ficheiro (estatico/js/regras.js no repositório
 * unica-painel), com um teste de SHA-256 que falha se divergirem. Por isso é um ES module puro:
 * nenhum import, nada de node:*, fs, process ou require. Corre tal e qual no browser, num Worker e
 * no Node.
 * (A forma é a das regras dos outros sites do Renato — BE!Creative, Dream Art, Mimices —; o modelo é
 * o da ÚNICA, 29 nov 2026: peças feitas a partir das fotografias dos clientes, em seis tipos, com
 * as escolhas de cada peça (listas e campos para escrever); o pedido junta-se no site e segue pelo
 * WhatsApp, e o preço e o desenho combinam-se na conversa.)
 *
 * CADA PROBLEMA TEM UMA CLASSE:
 *   · bloqueia   — a publicação pára e o site fica como estava. Só a estrutura (um JSON que não se
 *                  lê, um ficheiro sem a forma que o gerador precisa) e o que todas as páginas usam
 *                  (o WhatsApp, a página inicial). No domínio a sério (produção), também os dados que
 *                  a lei pede (identificação, NIF, morada, email — DL 7/2004, art. 10.º; prazo e
 *                  pagamento — DL 24/2014, art. 4.º).
 *   · neutraliza — uma peça, só na cópia que o gerador lê (o ficheiro do repositório não muda — ver
 *                  neutralizar()): sem nome, sem frase, sem fotografia, num tipo que não existe —
 *                  fica escondida do site; uma fotografia que não existe não aparece. Um problema de
 *                  UMA peça nunca pára a publicação das outras.
 *   · avisa      — só aviso. No painel, os que não são lembrete são erro de campo (valor fora da
 *                  lista, número fora dos limites, texto comprido de mais): o painel não os deixa
 *                  gravar. Os LEMBRETES (lembrete: true) não são erro de ninguém: o painel grava na
 *                  mesma e mostra-os no Início.
 *
 * dados = {
 *   site:        texto | objecto | null,               content/site.json
 *   inicio:      texto | objecto | null,               content/inicio.json
 *   categorias:  texto | objecto | null,               content/categorias.json
 *   fotos:       texto | objecto | null,               content/fotos.json
 *   artigos:     { <nome>: texto | objecto | null },   content/produtos/<nome>.json   (as peças)
 *   ficheirosFotos: [nome],  os nomes (sem .jpg) dos ficheiros em media/fotos/
 *   paginas:     { <nome>: texto },                     content/paginas/<nome>.md (só para as fotografias)
 * }
 *   <nome> é o nome do ficheiro sem «.json»: o fim do endereço da página (/pecas/<tipo>/<nome>/).
 *   texto = o conteúdo do ficheiro; null = não existe. Uma chave de topo AUSENTE não se confere (o
 *   painel pode conferir só uma peça); presente e null é «falta o ficheiro».
 *
 * problema = {
 *   classe:   'bloqueia' | 'neutraliza' | 'avisa',
 *   chave:    estável ('artigo:<slug>:<regra>', 'site:<campo>[:<regra>]'…). O Worker compara as
 *             chaves do HEAD com as da gravação e recusa só as novas; por isso UMA CHAVE TEM SEMPRE A
 *             MESMA CLASSE (o que muda com a produção tem uma chave própria, com «:producao»).
 *   ficheiro: o caminho do ficheiro;
 *   ecra:     o ecrã do painel onde se corrige («Peças › Sweatshirt bordada»);
 *   mensagem: para a Joana, em português simples, sem caminhos de JSON;
 *   campo?:   o campo onde o painel mostra o erro ('resumo', 'opcoes.0.nome');
 *   efeito?:  só nos «neutraliza»: 'esconder' | 'sem_fotografia';
 *   slug?, foto?, indice?, lembrete?
 * }
 *
 * «NÃO FOI DITO» E NULL SÃO O MESMO. E o vazio testa-se ANTES de converter: Number(null) é 0, e 0
 * é uma escolha.
 */

/* ------------------------------------------------------------------ */
/* Onde estão as coisas                                                */
/* ------------------------------------------------------------------ */

export const FICHEIROS = Object.freeze({
  site: 'content/site.json',
  inicio: 'content/inicio.json',
  categorias: 'content/categorias.json',
  fotos: 'content/fotos.json',
});
export const PASTAS = Object.freeze({ artigos: 'content/produtos', fotos: 'media/fotos', paginas: 'content/paginas' });
export const ficheiroDoArtigo = (nome) => `${PASTAS.artigos}/${nome}.json`;
export const ficheiroDaFoto = (nome) => `${PASTAS.fotos}/${nome}.jpg`;
/* As duas páginas de texto que a Joana escreve (Markdown, com a cabeça «chave: valor»). */
export const CAMINHOS = Object.freeze({ sobre: `${PASTAS.paginas}/sobre.md`, como: `${PASTAS.paginas}/como-encomendar.md` });

/* Os campos de uma peça, PELA ORDEM DO FORMULÁRIO. Uma chave nova entra por esta ordem
   (ordenarComo()); as que já estão no ficheiro ficam onde estão. */
export const CAMPOS_ARTIGO = Object.freeze([
  'nome', 'fotos', 'resumo',
  'preco', 'desde', 'orcamento',
  'opcoes', 'composicao',
  'categoria', 'publicado', 'ordem',
]);
/* Sempre escritos pelo painel, com o valor explícito. Ausentes valem o valor por omissão (é o que o
   gerador faz). */
export const BOOLEANOS_ARTIGO = Object.freeze(['desde', 'orcamento', 'publicado']);
export const POR_OMISSAO = Object.freeze({ publicado: true, desde: false, orcamento: false, ordem: 500 });

export const NOMES_CAMPOS = Object.freeze({
  nome: 'Nome da peça', fotos: 'Fotografias', resumo: 'Frase da peça',
  preco: 'Preço', desde: '«Desde»', orcamento: 'Sob orçamento',
  opcoes: 'O que o cliente escolhe', composicao: 'Composição do tecido',
  categoria: 'Tipo de peça', publicado: 'Publicada no site', ordem: 'Posição na lista',
});

/* AS ESCOLHAS DE UMA PEÇA: cada uma é uma LISTA (o cliente escolhe um dos valores: { nome, valores:
   [{ nome }], ajuda? }) ou um CAMPO PARA ESCREVER (o cliente escreve: { nome, tipo: 'texto',
   exemplo? } — o exemplo sem o «ex.:», que o site junta). No pedido, tudo é opcional: o resto
   combina-se na conversa. */
export const TIPOS_OPCAO = Object.freeze({ lista: 'O cliente escolhe de uma lista', texto: 'O cliente escreve' });
/* As escolhas que se repetem de peça para peça (o «+ Juntar» do painel oferece-as já escritas). */
export const MODELOS_OPCOES = Object.freeze([
  { nome: 'O que queres', valores: ['Retrato de um animal', 'Retrato de pessoas', 'Nome ou frase', 'Um desenho ou ideia tua'].map((nome) => ({ nome })) },
  { nome: 'Bordado', valores: ['Em traço (line art)', 'Preenchido', 'Ainda não sei'].map((nome) => ({ nome })), ajuda: 'Se não souberes, mostramos-te as duas versões para escolheres.' },
  { nome: 'Tamanho', valores: ['XS', 'S', 'M', 'L', 'XL', 'XXL'].map((nome) => ({ nome })) },
  { nome: 'Cor da peça', tipo: 'texto', exemplo: 'cinzento, rosa, preto' },
  { nome: 'Nome ou frase', tipo: 'texto', exemplo: 'Luna' },
  { nome: 'A tua ideia', tipo: 'texto', exemplo: 'a minha banda preferida' },
]);

/* As peças de tecido (pelo nome): a composição das fibras tem de estar no site antes da compra
   (Regulamento (UE) 1007/2011, art. 16.º). Um LEMBRETE, nunca esconde a peça. */
const RE_TEXTIL = /\b(sweat|sweatshirts?|hoodies?|t-?shirts?|camisol\w*|toalh\w*|mantas?|babygrows?|bod(y|ies)|babetes?|bandanas?|tote|sacos?|conjuntos?|kit)\b/i;
export const eTextil = (a) => eObjecto(a) && typeof a.nome === 'string' && RE_TEXTIL.test(a.nome);

/* ------------------------------------------------------------------ */
/* Limites                                                             */
/* ------------------------------------------------------------------ */

/* Os números: [mínimo, máximo]. */
export const LIMITES = Object.freeze({ preco: [0.01, 100000], ordem: [0, 9999] });
/* Tamanhos máximos dos textos, em caracteres. */
export const TAMANHOS = Object.freeze({
  nome: 80, resumo: 300, composicao: 200,
  opcoes: 8, valores: 16, opcaoNome: 40, valorNome: 60, exemplo: 60, ajuda: 200,
  fotos: 12, nomeFoto: 120, alt: 300,
  marca: 60, descricaoSite: 300, assinatura: 100, email: 160, rede: 60, facebookNome: 60, exposicao: 300,
  empresaNome: 160, nif: 20, morada: 200,
  envio: 300, portes: 300, maos: 300, prazo: 400, pagamento: 300,
  catNome: 30, catLema: 40, catResumo: 300,
  inicioCurto: 60, inicioTitulo: 90, inicioTexto: 300, inicioBotao: 40, inicioLongo: 700,
});
/* O que o Worker do painel aceita gravar (recusa acima); aqui só se lembra, a partir de 80 %. */
export const TECTOS = Object.freeze({ artigoBytes: 64 * 1024, siteBytes: 64 * 1024, aviso: 0.8 });

/* As palavras que a lei só deixa usar com prova (Diretiva (UE) 2024/825, aplicável desde 27 set
   2026: alegações ambientais genéricas) e as certificações que a ÚNICA não nos mostrou. */
export const RE_ALEGACOES = /\b(ecol[óo]gic[oa]s?|sustent[áa]ve(l|is)|sustentabilidade|amig[oa]s? do ambiente|eco-?friendly|biodegrad[áa]ve(l|is)|neutr[oa]s? em carbono|certificad[oa]s?|org[âa]nic[oa]s?|OEKO-?TEX|GOTS|FSC|EN ?71|marca[çc][ãa]o CE)\b/i;

/* ------------------------------------------------------------------ */
/* Ajudantes que o painel e o Worker também usam                      */
/* ------------------------------------------------------------------ */

const eObjecto = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);
const ausente = (x) => x === null || x === undefined;
const vazio = (x) => ausente(x) || (typeof x === 'string' && x.trim() === '') || (Array.isArray(x) && x.length === 0);
const temTexto = (x) => typeof x === 'string' && x.trim() !== '';
const tem = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const duasCasas = (n) => Math.abs(Math.round(n * 100) - n * 100) < 1e-6;
const bytesDe = (s) => new TextEncoder().encode(s).length;

export const terminacaoDe = (texto) => (typeof texto === 'string' && texto.endsWith('\n') ? '\n' : '');
/* Como os ficheiros estão escritos: 2 espaços e a terminação de cada um (todos com \n no fim). Abrir
   e gravar sem mexer deixa o ficheiro igual, byte a byte. */
export function serializar(obj, terminacao = '\n') { return JSON.stringify(obj, null, 2) + (terminacao || ''); }

/* O fim do endereço da página, a partir do nome do ficheiro — IGUAL ao do gerador, que usa o nome tal
   e qual. */
export const slugDoFicheiro = (nome) => String(nome).replace(/\.json$/, '');
const RE_SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const slugValido = (s) => typeof s === 'string' && s.length <= 100 && RE_SLUG.test(s);

/* NIF português: 9 algarismos (com ou sem espaços), o primeiro nunca é 0, e o de controlo (módulo
   11). */
export function nifValido(nif) {
  const s = String(nif ?? '').replace(/\s/g, '');
  if (!/^[1-9][0-9]{8}$/.test(s)) return false;
  let soma = 0;
  for (let i = 0; i < 8; i++) soma += Number(s[i]) * (9 - i);
  const resto = soma % 11;
  return (resto < 2 ? 0 : 11 - resto) === Number(s[8]);
}

/* O SLUG DE UMA PEÇA NOVA: gerado UMA vez, ao criar, a partir do nome, e nunca mais muda — é o
   endereço da página que a Joana partilha no Instagram. Minúsculas, sem acentos, o resto passa a
   hífen («Caneca & colher» → caneca-colher). Repetido: -2, -3… */
export function gerarSlug(nome, existentes = []) {
  const ja = existentes instanceof Set ? existentes : new Set(existentes);
  let base = String(ausente(nome) ? '' : nome)
    .normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+/, '').slice(0, 80).replace(/-+$/, '');
  if (!base) base = 'peca';
  let slug = base;
  for (let n = 2; ja.has(slug); n++) slug = `${base}-${n}`;
  return slug;
}

/* O NOME DE UMA FOTOGRAFIA: o do ficheiro em media/fotos/, sem «.jpg». Só minúsculas, algarismos e
   hífens (um espaço num nome parte o srcset). */
export const nomeDeFotoValido = (n) => typeof n === 'string' && n.length <= TAMANHOS.nomeFoto && RE_SLUG.test(n);

/* Caracteres de controlo, por escape e nunca literais no código. */
const RE_CONTROLO_LINHA = /[\u0000-\u001F\u007F]/;
const RE_CONTROLO_TEXTO = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/;
/* «</script» e «<!--»: dentro de um <script> do JSON-LD, um fecha o elemento a meio e o outro muda a
   forma como o browser o lê. Não há texto honesto que os precise. */
const RE_PARTE_A_PAGINA = /<\/script|<!--/i;

export const RE_EMAIL = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/;
export const emailValido = (v) => typeof v === 'string' && v.length <= TAMANHOS.email && RE_EMAIL.test(v.trim());

/* Um número português de 9 algarismos, ou com o indicativo (+351, 00351, 351). → os 9 algarismos, ou
   null. */
export function numeroPortugues(v) {
  if (typeof v !== 'string' && typeof v !== 'number') return null;
  let d = String(v).replace(/[\s.-]/g, '');
  if (d.startsWith('+351')) d = d.slice(4); else if (d.startsWith('00351')) d = d.slice(5); else if (/^351\d{9}$/.test(d)) d = d.slice(3);
  return /^[29]\d{8}$/.test(d) ? d : null;
}
export const eTelemovel = (v) => /^9[1236]\d{7}$/.test(numeroPortugues(v) ?? '');
/* O número do WhatsApp como o wa.me o quer (351 + os 9 algarismos), ou null. */
export const whatsappDe = (v) => (eTelemovel(v) ? `351${numeroPortugues(v)}` : null);

/* O preço de uma peça. → { valor: número | null, desde, orcamento }
   Com preço, «desde» quando sobe com o tamanho ou o bordado. Sem preço: «Sob orçamento» quando a
   Joana o diz; senão o preço está por dizer (no site: «por confirmar» na pré-visualização). */
export function precoDe(p) {
  const valor = eObjecto(p) && typeof p.preco === 'number' && Number.isFinite(p.preco) && p.preco > 0 ? p.preco : null;
  return { valor, desde: Boolean(valor && p.desde === true), orcamento: Boolean(!valor && eObjecto(p) && p.orcamento === true) };
}

/* As escolhas de uma peça, já limpas, pela ordem da peça:
     { tipo: 'lista', nome, valores: [texto], ajuda }   só com dois valores ou mais;
     { tipo: 'texto', nome, exemplo }. */
export function opcoesDe(a) {
  if (!eObjecto(a) || !Array.isArray(a.opcoes)) return [];
  const out = [];
  for (const g of a.opcoes) {
    if (!eObjecto(g) || !temTexto(g.nome)) continue;
    if (g.tipo === 'texto') { out.push({ tipo: 'texto', nome: g.nome.trim(), exemplo: temTexto(g.exemplo) ? g.exemplo.trim() : '' }); continue; }
    if (!Array.isArray(g.valores)) continue;
    const valores = g.valores.filter((v) => eObjecto(v) && temTexto(v.nome)).map((v) => v.nome.trim());
    if (valores.length >= 2) out.push({ tipo: 'lista', nome: g.nome.trim(), valores, ajuda: temTexto(g.ajuda) ? g.ajuda.trim() : '' });
  }
  return out;
}

/* Igualdade de valores lidos de JSON, com null ≡ ausente e sem ligar à ordem das chaves. */
export function mesmoValor(a, b) {
  if (ausente(a) && ausente(b)) return true;
  if (Array.isArray(a) || Array.isArray(b)) {
    return Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((x, i) => mesmoValor(x, b[i]));
  }
  if (eObjecto(a) || eObjecto(b)) {
    if (!eObjecto(a) || !eObjecto(b)) return false;
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) if (!mesmoValor(a[k], b[k])) return false;
    return true;
  }
  return a === b;
}

/* Os textos de um valor (em profundidade), com o caminho de cada um. */
function textosDe(v, caminho = '') {
  if (typeof v === 'string') return [[caminho, v]];
  const filhos = Array.isArray(v) ? Array.from(v, (x, i) => [i, x]) : eObjecto(v) ? Object.entries(v) : [];
  return filhos.flatMap(([k, x]) => textosDe(x, caminho ? `${caminho}.${k}` : String(k)));
}

/* Lê um ficheiro: o TEXTO (string), o objecto já lido, ou null/undefined. */
function lerJson(valor) {
  if (ausente(valor)) return { ausente: true };
  if (typeof valor !== 'string') return { obj: valor, texto: null };
  try { return { obj: JSON.parse(valor), texto: valor }; } catch (e) { return { ilegivel: String((e && e.message) || e).slice(0, 120), texto: valor }; }
}

/* Os tipos de peça de content/categorias.json: [{ slug, nome }], ou null se não se lê. */
export function categoriasDe(valor) {
  const l = lerJson(valor);
  if (!Array.isArray(l.obj)) return null;
  return l.obj.filter((c) => eObjecto(c) && temTexto(c.slug)).map((c) => ({ slug: c.slug, nome: temTexto(c.nome) ? c.nome.trim() : c.slug }));
}

/* As fotografias que existem para o site: as que têm ficheiro em media/fotos/ E entrada em
   content/fotos.json (o gerador precisa das duas: o ficheiro para as versões web, a entrada para o
   texto alternativo). → Set de nomes, ou null se não se sabe (sem a lista dos ficheiros). */
export function fotosQueExistem(dados) {
  const d = eObjecto(dados) ? dados : {};
  if (!Array.isArray(d.ficheirosFotos)) return null;
  const f = lerJson(d.fotos);
  const meta = eObjecto(f.obj) ? f.obj : {};
  return new Set(d.ficheirosFotos.filter((n) => eObjecto(meta[n])));
}

/* ------------------------------------------------------------------ */
/* Uma peça                                                            */
/* ------------------------------------------------------------------ */

/* No site, como o gerador decide: tudo menos `publicado: false`. */
export const noSite = (a) => eObjecto(a) && a.publicado !== false;
/* O nome que o ecrã mostra, numa linha só, cortado a 80. */
export const nomeDoArtigo = (a, slug) => {
  const n = eObjecto(a) && temTexto(a.nome) ? a.nome.replace(/[\u0000-\u001F\u007F]+/g, ' ').replace(/\s+/g, ' ').trim() : '';
  const curto = n.length > 80 ? `${n.slice(0, 79)}…` : n;
  return curto || slug || 'peça sem nome';
};
const ecraDoArtigo = (a, slug) => `Peças › ${nomeDoArtigo(a, slug)}`;

/* As fotografias de uma peça: o nome válido, sem repetidas, e que existam. */
function conferirFotos(lista, { fotosExistem, neutraliza, avisa, max = TAMANHOS.fotos }) {
  const vistos = new Set();
  let boas = 0;
  lista.forEach((f, indice) => {
    const extra = { foto: f, indice };
    if (!nomeDeFotoValido(f)) {
      neutraliza(`foto-invalida:${String(f).slice(0, 80)}`, 'sem_fotografia', 'fotos', `«${String(f).slice(0, 60)}» não é uma fotografia da biblioteca: não aparece no site. Tire-a e escolha-a outra vez.`, extra);
      return;
    }
    if (vistos.has(f)) { avisa(`foto-repetida:${f}`, 'fotos', 'Há uma fotografia duas vezes na peça. Tire uma delas.', extra); return; }
    vistos.add(f);
    if (fotosExistem && !fotosExistem.has(f)) {
      neutraliza(`foto-em-falta:${f}`, 'sem_fotografia', 'fotos', 'Uma das fotografias já não está na biblioteca: não aparece no site. Tire-a, ou carregue-a outra vez.', extra);
      return;
    }
    boas++;
  });
  if (lista.length > max) avisa('fotos-a-mais', 'fotos', `A peça tem ${lista.length} fotografias; o máximo é ${max}. Tire as que estão a mais.`);
  return boas;
}

/* Os problemas de UMA peça. O painel usa-o campo a campo.
   ctx = { nome, categorias?: [slug] | null, fotos?: Set | null (as que existem), producao?: boolean }
   O que falta no ctx não se confere. */
export function problemasDoArtigo(a, ctx = {}) {
  const nome = typeof ctx.nome === 'string' ? ctx.nome : '';
  const slug = slugDoFicheiro(nome);
  const ficheiro = ficheiroDoArtigo(nome);
  const categorias = Array.isArray(ctx.categorias) ? ctx.categorias : null;
  const fotosExistem = ctx.fotos instanceof Set ? ctx.fotos : null;
  const out = [];
  const ecra = ecraDoArtigo(a, slug);
  const base = { ficheiro, ecra, slug };
  const chave = (regra) => `artigo:${slug}:${regra}`;
  const neutraliza = (regra, efeito, campo, mensagem, extra = {}) => out.push({ classe: 'neutraliza', chave: chave(regra), campo, efeito, mensagem, ...base, ...extra });
  const avisa = (regra, campo, mensagem, extra = {}) => out.push({ classe: 'avisa', chave: chave(regra), campo, mensagem, ...base, ...extra });
  const lembra = (regra, campo, mensagem, extra = {}) => avisa(regra, campo, mensagem, { lembrete: true, ...extra });
  if (!eObjecto(a)) return out;   // a forma do ficheiro é do problemas(): bloqueia

  // --- neutraliza: o que o site não pode mostrar --------------------------
  for (const [campo, falta, genero] of [['nome', 'o nome da peça', 'o'], ['resumo', 'a frase da peça', 'a']]) {
    const x = a[campo];
    if (vazio(x)) neutraliza(campo, 'esconder', campo, `Falta ${falta}: a peça fica escondida do site até estar preenchid${genero}.`);
    else if (typeof x !== 'string') neutraliza(campo, 'esconder', campo, `«${NOMES_CAMPOS[campo]}» tem de ser texto: a peça fica escondida do site até ser corrigida.`);
  }
  const cat = a.categoria;
  if (vazio(cat)) neutraliza('categoria', 'esconder', 'categoria', 'Falta o tipo de peça: a peça fica escondida do site até escolher um.');
  else if (typeof cat !== 'string' || (categorias && !categorias.includes(cat))) neutraliza('categoria', 'esconder', 'categoria', 'O tipo de peça não é nenhum dos do site: a peça fica escondida até escolher um da lista.');

  const partem = [];
  for (const [caminho, t] of textosDe(a)) if (RE_PARTE_A_PAGINA.test(t)) partem.push(caminho.split('.')[0]);
  if (partem.length) {
    const campos = [...new Set(partem)];
    neutraliza('partia-a-pagina', 'esconder', campos[0], `${campos.map((c) => `«${NOMES_CAMPOS[c] || c}»`).join(', ')}: tem «</script» ou «<!--», que não podem ir para o site. A peça fica escondida do site até isso ser corrigido.`, { campos });
  }
  const alegam = [];
  for (const [caminho, t] of textosDe(a)) { const m = t.match(RE_ALEGACOES); if (m) alegam.push([caminho.split('.')[0], m[0]]); }
  if (alegam.length) {
    neutraliza('alegacoes', 'esconder', alegam[0][0], `«${alegam[0][1]}» é uma palavra que a lei só deixa usar com prova (ou uma certificação que não temos): a peça fica escondida do site até a tirar.`, { campos: [...new Set(alegam.map((x) => x[0]))] });
  }

  // --- fotografias ---------------------------------------------------------
  const fotos = a.fotos;
  const lista = Array.isArray(fotos) ? fotos : [];
  if (!ausente(fotos) && !Array.isArray(fotos)) avisa('fotos', 'fotos', 'As fotografias não estão gravadas como uma lista. Escolha-as outra vez.');
  const boas = conferirFotos(lista, { fotosExistem, neutraliza, avisa });
  /* Sem nenhuma fotografia boa, o cartão da lista e o cartão de partilha não têm imagem: a peça fica
     escondida até ter uma. */
  if (!boas) neutraliza('sem-fotos', 'esconder', 'fotos', 'A peça não tem fotografias: fica escondida do site até ter pelo menos uma (a primeira é a capa).');

  // --- o preço -------------------------------------------------------------
  /* Escrito, tem de ser um número. Sem preço, «Sob orçamento» ou um lembrete: até a Joana o dizer, o
     site mostra «por confirmar» (na pré-visualização) ou «Sob orçamento» (no domínio). */
  const p = a.preco;
  if (!vazio(p) && (typeof p !== 'number' || !Number.isFinite(p) || p < LIMITES.preco[0] || p > LIMITES.preco[1] || !duasCasas(p))) {
    avisa('preco', 'preco', 'O preço é só o número, sem € (ex.: 25 ou 24,50), ou fica vazio.');
  }
  const pr = precoDe(a);
  if (pr.valor && a.orcamento === true) avisa('preco:orcamento', 'orcamento', 'Uma peça com preço não é «Sob orçamento»: tire o preço, ou desligue «Sob orçamento».');
  if (!pr.valor && a.desde === true && vazio(p)) avisa('desde:sem-preco', 'desde', '«Desde» só faz sentido com um preço: escreva o preço, ou desligue «Desde».');
  if (!pr.valor && !pr.orcamento && noSite(a)) lembra('preco:falta', 'preco', 'Falta o preço (ou ligar «Sob orçamento»): até lá, o site diz que o preço está por confirmar.');

  // --- interruptores ---------------------------------------------------------
  for (const b of BOOLEANOS_ARTIGO) {
    if (!ausente(a[b]) && typeof a[b] !== 'boolean') avisa(b, b, `«${NOMES_CAMPOS[b]}» tem de ser sim ou não.`);
  }

  // --- a posição -------------------------------------------------------------
  const o = a.ordem;
  if (!ausente(o) && o !== '' && (typeof o !== 'number' || !Number.isInteger(o) || o < LIMITES.ordem[0] || o > LIMITES.ordem[1])) {
    avisa('ordem', 'ordem', `A posição é um número inteiro de 0 a ${LIMITES.ordem[1]} (mais baixo aparece primeiro).`);
  }

  // --- a composição do tecido ---------------------------------------------------
  if (!ausente(a.composicao) && a.composicao !== '' && typeof a.composicao !== 'string') avisa('composicao:tipo', 'composicao', '«Composição do tecido» tem de ser texto.');
  if (eTextil(a) && vazio(a.composicao) && noSite(a)) lembra('composicao:falta', 'composicao', 'Falta a composição do tecido (ex.: «80 % algodão, 20 % poliéster», como diz a etiqueta): a lei pede-a no site.');

  // --- as escolhas -----------------------------------------------------------------
  const ops = a.opcoes;
  if (!ausente(ops)) {
    if (!Array.isArray(ops)) avisa('opcoes', 'opcoes', 'As escolhas não estão gravadas como uma lista. Escreva-as outra vez.');
    else {
      if (ops.length > TAMANHOS.opcoes) avisa('opcoes:quantas', 'opcoes', `A peça tem ${ops.length} escolhas; o máximo é ${TAMANHOS.opcoes}.`);
      const nomesG = new Set();
      ops.forEach((g, i) => {
        const onde = `A escolha ${i + 1}`;
        if (!eObjecto(g)) { avisa(`opcoes.${i}`, `opcoes.${i}`, `${onde} não está como deve ser: escreva-a outra vez.`); return; }
        if (!ausente(g.tipo) && g.tipo !== 'texto' && g.tipo !== 'lista') { avisa(`opcoes.${i}.tipo`, `opcoes.${i}.tipo`, `${onde} não diz se é uma lista ou um campo para escrever.`); return; }
        if (!temTexto(g.nome)) avisa(`opcoes.${i}.nome`, `opcoes.${i}.nome`, `${onde} não tem nome (ex.: Tamanho).`);
        else {
          if (g.nome.length > TAMANHOS.opcaoNome) avisa(`opcoes.${i}.nome:tamanho`, `opcoes.${i}.nome`, `O nome da escolha ${i + 1} tem mais de ${TAMANHOS.opcaoNome} caracteres.`);
          if (RE_CONTROLO_LINHA.test(g.nome)) avisa(`opcoes.${i}.nome:controlo`, `opcoes.${i}.nome`, `O nome da escolha ${i + 1} tem caracteres invisíveis. Escreva-o outra vez.`);
          const k = g.nome.trim().toLowerCase();
          if (nomesG.has(k)) avisa(`opcoes.${i}.nome:repetido`, `opcoes.${i}.nome`, `Há duas escolhas com o nome «${g.nome.trim()}».`);
          nomesG.add(k);
        }
        if (g.tipo === 'texto') {
          const e = g.exemplo;
          if (!ausente(e) && e !== '' && (typeof e !== 'string' || e.length > TAMANHOS.exemplo || RE_CONTROLO_LINHA.test(e))) avisa(`opcoes.${i}.exemplo`, `opcoes.${i}.exemplo`, `O exemplo da escolha ${i + 1} tem de ser um texto curto, numa linha (até ${TAMANHOS.exemplo} caracteres).`);
          return;
        }
        if (!Array.isArray(g.valores)) { avisa(`opcoes.${i}`, `opcoes.${i}`, `${onde} não tem a lista dos valores: escreva-a outra vez.`); return; }
        if (g.valores.length < 2) avisa(`opcoes.${i}:poucos`, `opcoes.${i}.valores`, `${onde} tem de ter pelo menos dois valores para escolher (com um só não aparece).`);
        if (g.valores.length > TAMANHOS.valores) avisa(`opcoes.${i}:muitos`, `opcoes.${i}.valores`, `${onde} tem ${g.valores.length} valores; o máximo é ${TAMANHOS.valores}.`);
        const aj = g.ajuda;
        if (!ausente(aj) && aj !== '' && (typeof aj !== 'string' || aj.length > TAMANHOS.ajuda || RE_CONTROLO_LINHA.test(aj))) avisa(`opcoes.${i}.ajuda`, `opcoes.${i}.ajuda`, `A nota da escolha ${i + 1} tem de ser uma frase, numa linha (até ${TAMANHOS.ajuda} caracteres).`);
        const nomesV = new Set();
        g.valores.forEach((v, j) => {
          const ondeV = `opcoes.${i}.valores.${j}`;
          if (!eObjecto(v) || !temTexto(v.nome)) { avisa(`${ondeV}.nome`, ondeV, `${onde}: o valor ${j + 1} não tem nome.`); return; }
          if (v.nome.length > TAMANHOS.valorNome) avisa(`${ondeV}.nome:tamanho`, ondeV, `${onde}: o valor «${v.nome.slice(0, 30)}» tem mais de ${TAMANHOS.valorNome} caracteres.`);
          if (RE_CONTROLO_LINHA.test(v.nome)) avisa(`${ondeV}.nome:controlo`, ondeV, `${onde}: o valor ${j + 1} tem caracteres invisíveis. Escreva-o outra vez.`);
          const kv = v.nome.trim().toLowerCase();
          if (nomesV.has(kv)) avisa(`${ondeV}.nome:repetido`, ondeV, `${onde}: o valor «${v.nome.trim()}» está repetido.`);
          nomesV.add(kv);
        });
      });
    }
  }

  // --- textos -------------------------------------------------------------
  const texto = (campo, max, { linha = true } = {}) => {
    const x = a[campo];
    if (ausente(x) || typeof x !== 'string') return;
    if (x.length > max) avisa(`${campo}:tamanho`, campo, `«${NOMES_CAMPOS[campo]}» tem mais de ${max} caracteres (tem ${x.length}).`);
    if ((linha ? RE_CONTROLO_LINHA : RE_CONTROLO_TEXTO).test(x)) avisa(`${campo}:controlo`, campo, `«${NOMES_CAMPOS[campo]}» tem caracteres invisíveis${linha ? ' (ex.: uma mudança de linha)' : ''}. Escreva-o outra vez.`);
  };
  texto('nome', TAMANHOS.nome);
  texto('resumo', TAMANHOS.resumo, { linha: false });
  texto('composicao', TAMANHOS.composicao);
  return out;
}

/* ------------------------------------------------------------------ */
/* content/site.json                                                   */
/* ------------------------------------------------------------------ */

export const SECCOES_SITE = Object.freeze({ contactos: 'Contactos', pedido: 'Entregas, prazo e pagamento', empresa: 'Dados legais', marca: 'A marca' });
/* O que o painel nunca muda: a marca (o nome comercial, nos textos legais e no Google) e a
   localidade. */
export const BLOQUEADOS_SITE = Object.freeze(['marca', 'nomeLongo', 'local']);

export function problemasDoSite(d, { producao = false } = {}) {
  const ficheiro = FICHEIROS.site;
  const out = [];
  const ecraDe = (s) => `Dados da marca › ${SECCOES_SITE[s] || s}`;
  const bloqueia = (chave, s, campo, mensagem) => out.push({ classe: 'bloqueia', chave: `site:${chave}`, ficheiro, ecra: ecraDe(s), campo, mensagem });
  const avisa = (chave, s, campo, mensagem, extra = {}) => out.push({ classe: 'avisa', chave: `site:${chave}`, ficheiro, ecra: ecraDe(s), campo, mensagem, ...extra });
  const legal = (chave, s, campo, mensagem) => (producao ? bloqueia(`${chave}:producao`, s, campo, mensagem) : avisa(chave, s, campo, mensagem, { lembrete: true }));
  if (!eObjecto(d)) { bloqueia('forma', 'marca', undefined, 'Os dados da marca não têm a forma certa. Só o Renato os pode corrigir.'); return out; }

  if (!temTexto(d.marca)) bloqueia('marca', 'marca', 'marca', 'Falta o nome da marca. Só o Renato o pode repor.');
  if (!temTexto(d.nomeLongo)) bloqueia('nomeLongo', 'marca', 'nomeLongo', 'Falta o nome completo da marca. Só o Renato o pode repor.');
  for (const s of ['contactos', 'empresa', 'pedido', 'local']) {
    if (!eObjecto(d[s])) bloqueia(`${s}:forma`, s, s, `A secção «${SECCOES_SITE[s] || s}» não está gravada, e sem ela o site não se consegue gerar. Só o Renato a pode repor.`);
  }
  const c = eObjecto(d.contactos) ? d.contactos : {};
  const e = eObjecto(d.empresa) ? d.empresa : {};
  const pd = eObjecto(d.pedido) ? d.pedido : {};
  if (eObjecto(d.local) && !temTexto(d.local.localidade)) bloqueia('local', 'marca', 'local', 'Falta a localidade. Só o Renato a pode repor.');

  /* Textos simples: tamanho, caracteres invisíveis, «</script», alegações. */
  const textoSimples = (v, chave, s, campo, rotulo, max, { linha = true } = {}) => {
    if (ausente(v)) return;
    if (typeof v !== 'string') { avisa(`${chave}:tipo`, s, campo, `«${rotulo}» tem de ser texto.`); return; }
    if (v.length > max) avisa(`${chave}:tamanho`, s, campo, `«${rotulo}» tem mais de ${max} caracteres (tem ${v.length}).`);
    if ((linha ? RE_CONTROLO_LINHA : RE_CONTROLO_TEXTO).test(v)) avisa(`${chave}:controlo`, s, campo, `«${rotulo}» tem caracteres invisíveis. Escreva-o outra vez.`);
    if (RE_PARTE_A_PAGINA.test(v)) bloqueia(`${chave}:parte`, s, campo, `«${rotulo}» tem «</script» ou «<!--», que não podem ir para o site.`);
    const m = v.match(RE_ALEGACOES);
    if (m) bloqueia(`${chave}:alegacao`, s, campo, `«${rotulo}»: «${m[0]}» é uma palavra que a lei só deixa usar com prova (ou uma certificação que não temos). Tire-a.`);
  };

  // --- contactos ---------------------------------------------------------------
  /* O WhatsApp é para onde vão todos os pedidos: sem ele, o site não funciona. */
  if (vazio(c.whatsapp)) bloqueia('contactos.whatsapp:vazio', 'contactos', 'contactos.whatsapp', 'Falta o WhatsApp: é para lá que vão todos os pedidos do site.');
  else if (!eTelemovel(c.whatsapp)) bloqueia('contactos.whatsapp', 'contactos', 'contactos.whatsapp', 'O WhatsApp tem de ser um telemóvel português de 9 algarismos (ex.: 912 345 678).');
  /* O email: a lei pede um contacto por escrito no site (DL 7/2004, art. 10.º). */
  if (!vazio(c.email) && !emailValido(c.email)) bloqueia('contactos.email', 'contactos', 'contactos.email', 'O email não parece estar certo (ex.: unica@gmail.com).');
  if (vazio(c.email)) legal('contactos.email:vazio', 'contactos', 'contactos.email', 'Falta o email: a lei pede um contacto por escrito no site (até lá, aparece «por confirmar»).');
  for (const [k, rotulo, exemplo] of [['instagram', 'Instagram', 'unica_personalizarte'], ['facebook', 'Facebook', 'joana.natividade.73']]) {
    const v = c[k];
    if (!vazio(v) && (typeof v !== 'string' || !/^[A-Za-z0-9._-]{1,60}$/.test(v))) avisa(`contactos.${k}`, 'contactos', `contactos.${k}`, `${rotulo}: escreva só o nome da conta, sem @ nem endereço (ex.: ${exemplo}).`);
  }
  textoSimples(c.facebookNome, 'contactos.facebookNome', 'contactos', 'contactos.facebookNome', 'Nome da página do Facebook', TAMANHOS.facebookNome);
  textoSimples(c.exposicao, 'contactos.exposicao', 'contactos', 'contactos.exposicao', 'Onde se podem ver as peças', TAMANHOS.exposicao, { linha: false });

  // --- empresa (os dados que a lei pede) ----------------------------------------
  if (vazio(e.nome)) legal('empresa.nome:vazio', 'empresa', 'empresa.nome', 'Falta o nome de quem vende (a empresa, ou o seu nome se for em nome individual): a lei pede-o no site.');
  if (!vazio(e.nif) && !nifValido(e.nif)) bloqueia('empresa.nif', 'empresa', 'empresa.nif', 'O NIF não é um NIF português válido: confira os 9 algarismos.');
  if (vazio(e.nif)) legal('empresa.nif:vazio', 'empresa', 'empresa.nif', 'Falta o NIF: a lei pede-o no site (DL 7/2004, art. 10.º).');
  if (vazio(e.morada)) legal('empresa.morada:vazio', 'empresa', 'empresa.morada', 'Falta a morada (com a rua, o número e o código postal): a lei pede-a no site.');
  textoSimples(e.nome, 'empresa.nome', 'empresa', 'empresa.nome', 'Nome', TAMANHOS.empresaNome);
  textoSimples(e.morada, 'empresa.morada', 'empresa', 'empresa.morada', 'Morada', TAMANHOS.morada);

  // --- entregas, prazo e pagamento ------------------------------------------------
  if (vazio(pd.prazo)) legal('pedido.prazo:vazio', 'pedido', 'pedido.prazo', 'Falta o prazo: a lei pede que o cliente o saiba antes de encomendar.');
  if (vazio(pd.pagamento)) legal('pedido.pagamento:vazio', 'pedido', 'pedido.pagamento', 'Faltam as formas de pagamento: a lei pede que o cliente as saiba antes de encomendar.');
  if (!vazio(pd.envio) && vazio(pd.portes)) legal('pedido.portes:vazio', 'pedido', 'pedido.portes', 'Faltam os portes dos CTT: a lei pede que o cliente os saiba antes de encomendar.');
  if (vazio(pd.envio) && vazio(pd.maos)) avisa('pedido.entrega:vazia', 'pedido', 'pedido.envio', 'Diga como se recebe uma encomenda: pelos CTT, em mãos, ou os dois.', { lembrete: true });
  textoSimples(pd.envio, 'pedido.envio', 'pedido', 'pedido.envio', 'Envio pelos CTT', TAMANHOS.envio, { linha: false });
  textoSimples(pd.portes, 'pedido.portes', 'pedido', 'pedido.portes', 'Portes', TAMANHOS.portes, { linha: false });
  textoSimples(pd.maos, 'pedido.maos', 'pedido', 'pedido.maos', 'Entrega em mãos', TAMANHOS.maos, { linha: false });
  textoSimples(pd.prazo, 'pedido.prazo', 'pedido', 'pedido.prazo', 'Prazo', TAMANHOS.prazo, { linha: false });
  textoSimples(pd.pagamento, 'pedido.pagamento', 'pedido', 'pedido.pagamento', 'Pagamento', TAMANHOS.pagamento, { linha: false });

  // --- a marca ----------------------------------------------------------------------
  textoSimples(d.descricao, 'descricao', 'marca', 'descricao', 'Descrição para o Google', TAMANHOS.descricaoSite, { linha: false });
  textoSimples(d.assinatura, 'assinatura', 'marca', 'assinatura', 'Frase do rodapé', TAMANHOS.assinatura);
  return out;
}

/* ------------------------------------------------------------------ */
/* content/categorias.json                                             */
/* ------------------------------------------------------------------ */

/* Os tipos de peça (quantos e a ordem são do Renato; o nome, o lema, a frase e a fotografia são da
   Joana). Desde 30 nov 2026 são seis — Bordados, Estampados, Tote bags, Bebé, Utilidades e Retratos
   3D —, e cada um pode ter um LEMA curto (opcional), por baixo do nome: «Bordados | Vestir memórias»,
   como a Joana os pediu (o nome identifica a peça, o lema é a parte emocional). */
export function problemasDasCategorias(valor, { fotos = null } = {}) {
  const ficheiro = FICHEIROS.categorias;
  const out = [];
  const bloqueia = (chave, campo, mensagem) => out.push({ classe: 'bloqueia', chave: `categorias:${chave}`, ficheiro, ecra: 'Tipos de peça', campo, mensagem });
  const avisa = (chave, campo, mensagem) => out.push({ classe: 'avisa', chave: `categorias:${chave}`, ficheiro, ecra: 'Tipos de peça', campo, mensagem });
  const l = lerJson(valor);
  if (!Array.isArray(l.obj) || !l.obj.length) { bloqueia('forma', undefined, 'Os tipos de peça não se conseguem ler: sem eles o site não se consegue gerar. Só o Renato os pode corrigir.'); return out; }
  const slugs = new Set();
  l.obj.forEach((c, i) => {
    if (!eObjecto(c) || !slugValido(c.slug)) { bloqueia(`${i}:forma`, `${i}`, `O tipo ${i + 1} não tem a forma certa. Só o Renato o pode corrigir.`); return; }
    if (slugs.has(c.slug)) bloqueia(`${c.slug}:repetida`, `${i}`, `O tipo «${c.slug}» está repetido. Só o Renato o pode corrigir.`);
    slugs.add(c.slug);
    for (const [k, max, rotulo] of [['nome', TAMANHOS.catNome, 'Nome'], ['resumo', TAMANHOS.catResumo, 'Frase']]) {
      const v = c[k];
      if (vazio(v)) { bloqueia(`${c.slug}.${k}:vazio`, `${i}.${k}`, `«${rotulo}» do tipo ${c.nome || c.slug} está vazio.`); continue; }
      if (typeof v !== 'string') { bloqueia(`${c.slug}.${k}:tipo`, `${i}.${k}`, `«${rotulo}» do tipo ${c.slug} tem de ser texto.`); continue; }
      if (v.length > max) avisa(`${c.slug}.${k}:tamanho`, `${i}.${k}`, `«${rotulo}» do tipo ${c.nome || c.slug} tem mais de ${max} caracteres.`);
      if ((k === 'nome' ? RE_CONTROLO_LINHA : RE_CONTROLO_TEXTO).test(v) || RE_PARTE_A_PAGINA.test(v)) bloqueia(`${c.slug}.${k}:controlo`, `${i}.${k}`, `«${rotulo}» do tipo ${c.nome || c.slug} tem caracteres que não podem ir para o site.`);
      const m = v.match(RE_ALEGACOES);
      if (m) bloqueia(`${c.slug}.${k}:alegacao`, `${i}.${k}`, `«${rotulo}» do tipo ${c.nome || c.slug}: «${m[0]}» é uma palavra que a lei só deixa usar com prova. Tire-a.`);
    }
    /* O lema: opcional; quando existe, uma linha curta. */
    const lema = c.lema;
    if (!vazio(lema)) {
      if (typeof lema !== 'string') bloqueia(`${c.slug}.lema:tipo`, `${i}.lema`, `«Lema» do tipo ${c.slug} tem de ser texto.`);
      else {
        if (lema.length > TAMANHOS.catLema) avisa(`${c.slug}.lema:tamanho`, `${i}.lema`, `«Lema» do tipo ${c.nome || c.slug} tem mais de ${TAMANHOS.catLema} caracteres.`);
        if (RE_CONTROLO_LINHA.test(lema) || RE_PARTE_A_PAGINA.test(lema)) bloqueia(`${c.slug}.lema:controlo`, `${i}.lema`, `«Lema» do tipo ${c.nome || c.slug} tem caracteres que não podem ir para o site.`);
        const m = lema.match(RE_ALEGACOES);
        if (m) bloqueia(`${c.slug}.lema:alegacao`, `${i}.lema`, `«Lema» do tipo ${c.nome || c.slug}: «${m[0]}» é uma palavra que a lei só deixa usar com prova. Tire-a.`);
      }
    }
    if (!nomeDeFotoValido(c.foto) || (fotos && !fotos.has(c.foto))) bloqueia(`${c.slug}.foto`, `${i}.foto`, `A fotografia do tipo ${c.nome || c.slug} não existe na biblioteca: escolha outra.`);
  });
  return out;
}

/* ------------------------------------------------------------------ */
/* content/inicio.json                                                 */
/* ------------------------------------------------------------------ */

/* As secções da página inicial, pela ordem da página — a que a Joana pediu a 30 nov 2026 (e o Renato:
   «faz tudo o que ela pedir»):
   · a CAPA: a etiqueta, o título — o h1 — com a palavra sublinhada pelo traço laranja do logótipo, a
     frase, o texto do botão e as FOTOGRAFIAS que passam umas a seguir às outras (até 12);
   · os tipos de peça (de content/categorias.json: o nome e o lema);
   · O PROCESSO: o título e a frase ao lado do vídeo da máquina a bordar (o vídeo é fixo);
   · AS MAIS PEDIDAS: até quatro peças, escolhidas aqui;
   · QUEM FAZ: a fotografia da Joana; o título e o texto são o começo da página «Sobre»;
   · A TUA IDEIA: o título, a frase, o texto, o botão (vai para o WhatsApp) e a nota por baixo;
   · os contactos (de content/site.json).
   Sem passos: o Renato não os quer em site nenhum. A «ideia» é a secção que a Joana pediu para quem
   traz uma ideia que não está no catálogo. */
export const SECCOES_INICIO = Object.freeze(['capa', 'processo', 'destaques', 'quem', 'ideia']);
export const LIMITES_INICIO = Object.freeze({ destaques: [1, 4], fotosCapa: [1, 12] });

/* As fotografias que a página inicial usa (para saber se uma se pode apagar). */
export function fotosDoInicio(h) {
  if (!eObjecto(h)) return [];
  const capa = eObjecto(h.capa) && Array.isArray(h.capa.fotos) ? h.capa.fotos : [];
  return [eObjecto(h.quem) ? h.quem.foto : null, ...capa].filter((x) => typeof x === 'string' && x);
}

/* ctx = { fotos?: Set | null, artigos?: [slug] | null (as peças publicadas) } */
export function problemasDoInicio(valor, { fotos = null, artigos = null } = {}) {
  const ficheiro = FICHEIROS.inicio;
  const out = [];
  const ecra = 'Página inicial';
  const bloqueia = (chave, campo, mensagem) => out.push({ classe: 'bloqueia', chave: `inicio:${chave}`, ficheiro, ecra, campo, mensagem });
  const avisa = (chave, campo, mensagem, extra = {}) => out.push({ classe: 'avisa', chave: `inicio:${chave}`, ficheiro, ecra, campo, mensagem, ...extra });
  const l = lerJson(valor);
  if (l.ilegivel || !eObjecto(l.obj)) { bloqueia('forma', undefined, 'A página inicial não se consegue ler. Só o Renato a pode corrigir.'); return out; }
  const h = l.obj;
  for (const k of SECCOES_INICIO) {
    if (!eObjecto(h[k])) bloqueia(`${k}:forma`, k, `A secção «${k}» da página inicial não está gravada. Só o Renato a pode repor.`);
  }
  if (out.length) return out;
  const valorEm = (caminho) => caminho.split('.').reduce((o, k) => (eObjecto(o) || Array.isArray(o) ? o[k] : undefined), h);
  const umTexto = (caminho, max, obrigatorio) => {
    const v = valorEm(caminho);
    if (vazio(v)) { if (obrigatorio) bloqueia(`${caminho}:vazio`, caminho, 'Este texto da página inicial está vazio: escreva-o.'); return; }
    if (typeof v !== 'string') { bloqueia(`${caminho}:tipo`, caminho, 'Este texto da página inicial não está gravado como texto.'); return; }
    if (v.length > max) avisa(`${caminho}:tamanho`, caminho, `Este texto tem mais de ${max} caracteres (tem ${v.length}).`);
    if (RE_CONTROLO_TEXTO.test(v) || RE_PARTE_A_PAGINA.test(v)) bloqueia(`${caminho}:controlo`, caminho, 'Este texto tem caracteres que não podem ir para o site. Escreva-o outra vez.');
    const m = v.match(RE_ALEGACOES);
    if (m) bloqueia(`${caminho}:alegacao`, caminho, `«${m[0]}» é uma palavra que a lei só deixa usar com prova (ou uma certificação que não temos). Tire-a.`);
  };
  const textos = [
    ['capa.etiqueta', TAMANHOS.inicioCurto, false], ['capa.titulo', TAMANHOS.inicioTitulo, true], ['capa.sublinhado', TAMANHOS.inicioCurto, false], ['capa.texto', TAMANHOS.inicioTexto, false], ['capa.botao', TAMANHOS.inicioBotao, false],
    ['processo.titulo', TAMANHOS.inicioTitulo, true], ['processo.texto', TAMANHOS.inicioTexto, false],
    ['ideia.titulo', TAMANHOS.inicioTitulo, true], ['ideia.frase', TAMANHOS.inicioTitulo, false], ['ideia.texto', TAMANHOS.inicioLongo, false], ['ideia.botao', TAMANHOS.inicioBotao, false], ['ideia.nota', TAMANHOS.inicioTexto, false],
  ];
  for (const [c, max, ob] of textos) umTexto(c, max, ob);
  /* As fotografias da capa: de uma a doze, da biblioteca, sem repetidas (sem nenhuma, a capa fica só
     com o texto). */
  const fc = h.capa.fotos;
  const [minF, maxF] = LIMITES_INICIO.fotosCapa;
  if (!Array.isArray(fc) || fc.length < minF) avisa('capa.fotos:vazia', 'capa.fotos', 'Escolha pelo menos uma fotografia para a capa: sem nenhuma, a capa fica só com o texto.', { lembrete: true });
  else {
    if (fc.length > maxF) avisa('capa.fotos:muitas', 'capa.fotos', `A capa tem ${fc.length} fotografias; o máximo é ${maxF}.`);
    const vistas = new Set();
    fc.forEach((f, i) => {
      if (vistas.has(f)) avisa(`capa.fotos.${i}:repetida`, 'capa.fotos', 'Há uma fotografia duas vezes na capa.');
      vistas.add(f);
      if (!nomeDeFotoValido(f) || (fotos && !fotos.has(f))) bloqueia(`capa.fotos.${i}`, 'capa.fotos', 'Uma das fotografias da capa já não está na biblioteca: tire-a ou escolha outra.');
    });
  }
  /* A palavra sublinhada (o traço laranja) tem de estar no título, tal e qual. */
  const tit = h.capa.titulo; const sub = h.capa.sublinhado;
  if (temTexto(sub) && temTexto(tit) && !tit.includes(sub.trim())) avisa('capa.sublinhado:fora', 'capa.sublinhado', 'A palavra sublinhada tem de estar no título, escrita da mesma maneira (ex.: única).');
  /* As mais pedidas: de uma a quatro peças publicadas. Uma escondida ou apagada não aparece. */
  const ps = h.destaques.pecas;
  const [minD, maxD] = LIMITES_INICIO.destaques;
  if (!Array.isArray(ps) || ps.length < minD) avisa('destaques.pecas:vazia', 'destaques.pecas', 'Escolha pelo menos uma peça para «As mais pedidas»: sem nenhuma, a secção sai da página inicial.', { lembrete: true });
  else {
    if (ps.length > maxD) avisa('destaques.pecas:muitas', 'destaques.pecas', `«As mais pedidas» tem ${ps.length} peças; o máximo é ${maxD}.`);
    const vistas = new Set();
    ps.forEach((s, i) => {
      if (vistas.has(s)) avisa(`destaques.pecas.${i}:repetida`, 'destaques.pecas', 'Há uma peça duas vezes em «As mais pedidas».');
      vistas.add(s);
      if (typeof s !== 'string' || (Array.isArray(artigos) && !artigos.includes(s))) avisa(`destaques.pecas.${i}`, 'destaques.pecas', 'Uma das peças de «As mais pedidas» não existe ou está escondida do site: não aparece. Escolha outra.', { lembrete: true });
    });
  }
  /* Quem faz: a fotografia da Joana (sem ela, a secção fica só com o texto). */
  const qf = h.quem.foto;
  if (!vazio(qf) && (!nomeDeFotoValido(qf) || (fotos && !fotos.has(qf)))) bloqueia('quem.foto', 'quem.foto', 'A fotografia de «Quem faz» já não está na biblioteca: escolha outra.');
  return out;
}

/* ------------------------------------------------------------------ */
/* content/fotos.json                                                  */
/* ------------------------------------------------------------------ */

/* Cada fotografia tem o texto alternativo (o que um leitor de ecrã diz, e o que o Google lê) e o ponto
   de foco (onde se corta, em «x% y%»). */
const RE_FOCO = /^(\d{1,3})% (\d{1,3})%$/;
export const focoValido = (f) => { const m = RE_FOCO.exec(String(f ?? '')); return Boolean(m) && Number(m[1]) <= 100 && Number(m[2]) <= 100; };

export function problemasDasFotos(valor, ficheirosFotos = null) {
  const ficheiro = FICHEIROS.fotos;
  const out = [];
  const bloqueia = (chave, campo, mensagem, extra = {}) => out.push({ classe: 'bloqueia', chave: `fotos:${chave}`, ficheiro, ecra: 'Fotografias', campo, mensagem, ...extra });
  const avisa = (chave, campo, mensagem, extra = {}) => out.push({ classe: 'avisa', chave: `fotos:${chave}`, ficheiro, ecra: 'Fotografias', campo, mensagem, ...extra });
  const l = lerJson(valor);
  if (l.ilegivel || !eObjecto(l.obj)) { bloqueia('forma', undefined, 'A lista das fotografias não se consegue ler. Só o Renato a pode corrigir.'); return out; }
  for (const [nome, f] of Object.entries(l.obj)) {
    if (!nomeDeFotoValido(nome)) { bloqueia(`${nome.slice(0, 60)}:nome`, nome, `«${nome.slice(0, 60)}» não é um nome de fotografia válido. Só o Renato o pode corrigir.`); continue; }
    if (!eObjecto(f)) { bloqueia(`${nome}:forma`, nome, `A fotografia «${nome}» não tem a forma certa.`); continue; }
    if (!temTexto(f.alt)) bloqueia(`${nome}:alt`, `${nome}.alt`, 'Uma fotografia não tem descrição (o que um leitor de ecrã diz): escreva-a.', { foto: nome });
    else {
      if (f.alt.length > TAMANHOS.alt) avisa(`${nome}:alt:tamanho`, `${nome}.alt`, `A descrição de uma fotografia tem mais de ${TAMANHOS.alt} caracteres.`, { foto: nome });
      if (RE_CONTROLO_LINHA.test(f.alt) || RE_PARTE_A_PAGINA.test(f.alt)) bloqueia(`${nome}:alt:controlo`, `${nome}.alt`, 'A descrição de uma fotografia tem caracteres que não podem ir para o site.', { foto: nome });
    }
    if (!ausente(f.foco) && !focoValido(f.foco)) avisa(`${nome}:foco`, `${nome}.foco`, 'O ponto de foco de uma fotografia não está como devia.', { foto: nome });
  }
  if (Array.isArray(ficheirosFotos)) {
    for (const n of ficheirosFotos) {
      if (!nomeDeFotoValido(n)) { bloqueia(`${String(n).slice(0, 60)}:nome-do-ficheiro`, undefined, `Há uma fotografia na biblioteca com um nome que o site não aceita («${String(n).slice(0, 60)}»: só minúsculas, algarismos e hífens). Só o Renato a pode corrigir.`, { foto: n }); continue; }
      if (!tem(l.obj, n)) bloqueia(`${n}:sem-entrada`, n, `A fotografia «${n}» não tem descrição: escreva-a.`, { foto: n });
    }
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* Todos                                                               */
/* ------------------------------------------------------------------ */

/* problemas(dados, opcoes) → [problema]
 *   opcoes: { producao?: boolean } */
export function problemas(dados = {}, opcoes = {}) {
  const lista = [];
  const d = eObjecto(dados) ? dados : {};
  const fotos = fotosQueExistem(d);
  let categorias = null;
  if (tem(d, 'categorias')) { const cs = categoriasDe(d.categorias); if (cs) categorias = cs.map((c) => c.slug); }

  const umFicheiro = (k, rotulo, fn) => {
    if (!tem(d, k)) return;
    const l = lerJson(d[k]);
    const ficheiro = FICHEIROS[k];
    if (l.ausente) lista.push({ classe: 'bloqueia', chave: `${k}:ausente`, ficheiro, ecra: rotulo, mensagem: `Falta o ficheiro ${ficheiro}: sem ele o site não se consegue gerar. Só o Renato o pode repor.` });
    else if (l.ilegivel) lista.push({ classe: 'bloqueia', chave: `${k}:ilegivel`, ficheiro, ecra: rotulo, mensagem: `${rotulo}: o ficheiro não se consegue ler (JSON inválido: ${l.ilegivel}). Só o Renato o pode corrigir.` });
    else lista.push(...fn(l.obj));
  };
  umFicheiro('site', 'Dados da marca', (o) => problemasDoSite(o, { producao: Boolean(opcoes.producao) }));
  umFicheiro('fotos', 'Fotografias', (o) => problemasDasFotos(o, Array.isArray(d.ficheirosFotos) ? d.ficheirosFotos : null));
  umFicheiro('categorias', 'Tipos de peça', (o) => problemasDasCategorias(o, { fotos }));
  /* As peças publicadas (para «As mais pedidas» da página inicial). */
  const publicadas = eObjecto(d.artigos) ? Object.keys(d.artigos).filter((n) => { const a = lerJson(d.artigos[n]).obj; return eObjecto(a) && a.publicado !== false; }).map(slugDoFicheiro) : null;
  umFicheiro('inicio', 'Página inicial', (o) => problemasDoInicio(o, { fotos, artigos: publicadas }));

  if (eObjecto(d.artigos)) {
    /* Um endereço de peça não pode ser o de um tipo (/pecas/<tipo>/ é a página do tipo). */
    const tipos = new Set(categorias || []);
    for (const nome of Object.keys(d.artigos).sort()) {
      const valor = d.artigos[nome];
      if (ausente(valor)) continue;
      const slug = slugDoFicheiro(nome);
      const ficheiro = ficheiroDoArtigo(nome);
      const ecra = `Peças › ${slug}`;
      const base = { ficheiro, slug };
      const l = lerJson(valor);
      if (l.ilegivel) { lista.push({ classe: 'bloqueia', chave: `artigo:${slug}:ilegivel`, ecra, ...base, mensagem: `Este ficheiro não se consegue ler (JSON inválido: ${l.ilegivel}). Só o Renato o pode corrigir.` }); continue; }
      if (!eObjecto(l.obj)) { lista.push({ classe: 'bloqueia', chave: `artigo:${slug}:forma`, ecra, ...base, mensagem: 'Este ficheiro não tem a forma certa. Só o Renato o pode corrigir.' }); continue; }
      if (!slugValido(slug) || tipos.has(slug)) { lista.push({ classe: 'bloqueia', chave: `artigo:${slug}:endereco`, ecra, ...base, mensagem: `O nome do ficheiro («${nome}») não é um endereço válido (só minúsculas, algarismos e hífenes, e diferente dos tipos de peça). Só o Renato o pode corrigir.` }); continue; }
      lista.push(...problemasDoArtigo(l.obj, { nome, categorias, fotos, producao: Boolean(opcoes.producao) }));
      const bytes = l.texto !== null ? bytesDe(l.texto) : bytesDe(serializar(l.obj));
      if (bytes > TECTOS.artigoBytes * TECTOS.aviso) lista.push({ classe: 'avisa', lembrete: true, chave: `artigo:${slug}:tecto`, ecra, ...base, mensagem: `Está a chegar ao limite do painel (${Math.round(bytes / 1024)} de ${TECTOS.artigoBytes / 1024} KB): encurte os textos.` });
    }
  }
  return lista;
}

/* ------------------------------------------------------------------ */
/* A cópia que o gerador lê                                            */
/* ------------------------------------------------------------------ */

/* neutralizar(dados, lista) → { artigos, efeitos, mudou }
 *   Os problemas «neutraliza» aplicados a uma CÓPIA das peças (o repositório não muda):
 *     · esconder       — publicado: false (sai do site, como um rascunho);
 *     · sem_fotografia — a fotografia sai da lista.
 *   efeitos: o que muda NO SITE, por ficheiro: [{ ficheiro, slug, nome, efeitos, motivos }] */
export function neutralizar(dados = {}, lista = []) {
  const d = eObjecto(dados) ? dados : {};
  const porFicheiro = new Map();
  for (const p of Array.isArray(lista) ? lista : []) {
    if (p && p.classe === 'neutraliza' && typeof p.ficheiro === 'string') porFicheiro.set(p.ficheiro, [...(porFicheiro.get(p.ficheiro) || []), p]);
  }
  const efeitos = [];
  let mudou = false;
  const artigos = {};
  const mapa = eObjecto(d.artigos) ? d.artigos : {};
  for (const nome of Object.keys(mapa).sort()) {
    const l = lerJson(mapa[nome]);
    if (!eObjecto(l.obj)) continue;
    const a = JSON.parse(JSON.stringify(l.obj));
    const prs = porFicheiro.get(ficheiroDoArtigo(nome)) || [];
    const feitos = []; const motivos = [];
    if (prs.some((p) => p.efeito === 'esconder')) {
      if (a.publicado !== false) { a.publicado = false; feitos.push('esconder'); mudou = true; }
      motivos.push(...prs.filter((p) => p.efeito === 'esconder').map((p) => p.mensagem));
    }
    const tirar = new Set(prs.filter((p) => p.efeito === 'sem_fotografia').map((p) => String(p.foto)));
    if (tirar.size && Array.isArray(a.fotos)) {
      a.fotos = a.fotos.filter((f) => !tirar.has(String(f)));
      mudou = true;
      if (!feitos.includes('esconder')) { feitos.push('sem_fotografia'); motivos.push(...prs.filter((p) => p.efeito === 'sem_fotografia').map((p) => p.mensagem)); }
    }
    artigos[nome] = a;
    if (feitos.length) efeitos.push({ ficheiro: ficheiroDoArtigo(nome), slug: slugDoFicheiro(nome), nome: nomeDoArtigo(l.obj, slugDoFicheiro(nome)), efeitos: feitos, motivos });
  }
  return { artigos, efeitos, mudou };
}

const DESCRICAO_EFEITOS = { esconder: 'escondida do site', sem_fotografia: 'com fotografias que não aparecem' };
export const descreverEfeitos = (e) => e.efeitos.map((x) => DESCRICAO_EFEITOS[x] || x).join(' e ');

/* ------------------------------------------------------------------ */
/* O que o painel não pode mudar ao gravar                             */
/* ------------------------------------------------------------------ */

const valorEmCaminho = (o, caminho) => caminho.split('.').reduce((x, k) => (eObjecto(x) ? x[k] : undefined), o);

/* mudancasBloqueadas(antes, depois, qual) → [{ caminho, motivo }] ([] = pode gravar)
 *   'artigo':     as chaves que não são CAMPOS_ARTIGO não mudam;
 *   'site':       BLOQUEADOS_SITE não mudam, e não aparecem secções novas;
 *   'categorias': os tipos são os mesmos, pela mesma ordem (o slug);
 *   'inicio':     não aparecem nem desaparecem secções. */
export function mudancasBloqueadas(antes, depois, qual = 'site') {
  const out = [];
  if (qual === 'artigo') {
    const a = eObjecto(antes) ? antes : {}; const d = eObjecto(depois) ? depois : {};
    for (const k of new Set([...Object.keys(a), ...Object.keys(d)])) {
      if (CAMPOS_ARTIGO.includes(k) || mesmoValor(a[k], d[k])) continue;
      out.push({ caminho: k, motivo: tem(a, k) ? 'mudou' : 'chave_nova' });
    }
    return out;
  }
  if (qual === 'categorias') {
    const a = Array.isArray(antes) ? antes : []; const d = Array.isArray(depois) ? depois : [];
    if (a.length !== d.length) return [{ caminho: 'categorias', motivo: 'quantas' }];
    a.forEach((c, i) => {
      if (!mesmoValor(eObjecto(c) ? c.slug : null, eObjecto(d[i]) ? d[i].slug : null)) out.push({ caminho: `${i}.slug`, motivo: 'mudou' });
    });
    return out;
  }
  const a = eObjecto(antes) ? antes : {}; const d = eObjecto(depois) ? depois : {};
  if (qual === 'inicio') {
    for (const k of new Set([...Object.keys(a), ...Object.keys(d)])) if (!tem(a, k) || !tem(d, k)) out.push({ caminho: k, motivo: tem(a, k) ? 'saiu' : 'chave_nova' });
    return out;
  }
  for (const caminho of BLOQUEADOS_SITE) if (!mesmoValor(valorEmCaminho(a, caminho), valorEmCaminho(d, caminho))) out.push({ caminho, motivo: 'mudou' });
  const conhecidas = new Set([...Object.keys(a), ...Object.keys(SECCOES_SITE), 'descricao', 'assinatura']);
  for (const k of Object.keys(d)) if (!conhecidas.has(k)) out.push({ caminho: k, motivo: 'chave_nova' });
  return out;
}

/* A ORDEM DAS CHAVES AO GRAVAR: as que já estavam no ficheiro ficam onde estavam; uma nova entra
   antes da primeira que, na ordem do formulário, vem depois dela (e no fim, se nenhuma vier); as que
   o formulário não conhece vão para o fim. As que saíram, saem. */
export function ordenarComo(antes, depois, ordem = CAMPOS_ARTIGO) {
  if (!eObjecto(depois)) return depois;
  const a = eObjecto(antes) ? antes : {};
  const chaves = Object.keys(a).filter((k) => tem(depois, k));
  const novas = Object.keys(depois).filter((k) => !chaves.includes(k));
  for (const k of novas.filter((x) => ordem.includes(x))) {
    const i = ordem.indexOf(k);
    const j = chaves.findIndex((x) => ordem.includes(x) && ordem.indexOf(x) > i);
    if (j < 0) chaves.push(k); else chaves.splice(j, 0, k);
  }
  chaves.push(...novas.filter((x) => !ordem.includes(x)));
  const out = {};
  for (const k of chaves) out[k] = depois[k];
  return out;
}

/* As fotografias de cada página de texto (content/paginas/*.md): as linhas «foto: <nome>» e «fotos:
   <nome>, <nome>…» da cabeça, antes do «---». `paginas`: { <nome>: texto }. → [nome] */
export function fotosDasPaginas(paginas = {}) {
  const out = [];
  for (const t of Object.values(eObjecto(paginas) ? paginas : {})) {
    if (typeof t !== 'string') continue;
    const cabeca = t.split(/\n---\n/)[0];
    const m = /^foto:\s*(\S+)\s*$/m.exec(cabeca);
    if (m) out.push(m[1]);
    const v = /^fotos:\s*(.+?)\s*$/m.exec(cabeca);
    if (v) out.push(...v[1].split(/[\s,]+/).filter(Boolean));
  }
  return out;
}

/* AS FOTOGRAFIAS EM USO, em todo o conteúdo: as das peças, dos tipos, da página inicial e das
   páginas de texto (dados.paginas). Uma fotografia só sai da biblioteca se não estiver aqui. → Set */
export function fotosEmUso(dados = {}, extra = []) {
  const d = eObjecto(dados) ? dados : {};
  const usadas = new Set();
  /* Um nome com espaços à volta (escrito à mão) não aparece no site, mas conta como usado: na dúvida,
     uma fotografia nunca sai da biblioteca. */
  const juntar = (f) => { if (typeof f === 'string') { usadas.add(f); usadas.add(f.trim()); } };
  [...extra, ...fotosDasPaginas(d.paginas)].forEach(juntar);
  if (eObjecto(d.artigos)) for (const v of Object.values(d.artigos)) { const a = lerJson(v).obj; if (eObjecto(a) && Array.isArray(a.fotos)) a.fotos.forEach(juntar); }
  const cs = lerJson(d.categorias).obj;
  if (Array.isArray(cs)) for (const c of cs) if (eObjecto(c)) juntar(c.foto);
  fotosDoInicio(lerJson(d.inicio).obj).forEach(juntar);
  return usadas;
}
