// O conteúdo do site, lido de content/ e media/fotos/ e conferido pelas regras (src/lib/regras.mjs, as mesmas do
// painel). Um problema «bloqueia» pára a construção (o site publicado fica como estava); um «neutraliza» esconde só
// essa peça (ou tira-lhe a fotografia que falta). No GitHub Actions, cada problema vai também como anotação
// (::error / ::warning): é o que o painel lê para dizer à Joana porque é que a publicação parou.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import * as R from './lib/regras.mjs';

const RAIZ = new URL('..', import.meta.url).pathname;
const texto = (rel) => readFileSync(join(RAIZ, rel), 'utf8');
const lista = (rel, ext) => (existsSync(join(RAIZ, rel)) ? readdirSync(join(RAIZ, rel)).filter((f) => f.endsWith(ext)).map((f) => f.slice(0, -ext.length)).sort() : []);

const NO_CI = process.env.GITHUB_ACTIONS === 'true';
const escaparDados = (s) => String(s).replace(/%/g, '%25').replace(/\r/g, '%0D').replace(/\n/g, '%0A');
const escaparPropriedade = (s) => escaparDados(s).replace(/:/g, '%3A').replace(/,/g, '%2C');
export function anotar(nivel, t) {
  if (!NO_CI) return;
  const m = /^([^:]{3,80}?): (.+)$/s.exec(String(t));
  console.log(m ? `::${nivel} title=${escaparPropriedade(m[1])}::${escaparDados(m[2])}` : `::${nivel}::${escaparDados(t)}`);
}
export function parar(titulo, erros, { tecnico = false } = {}) {
  console.error(`\n${titulo}\n`);
  for (const e of erros) console.error(`  ✗ ${e}`);
  for (const e of [...new Set(erros)].slice(0, 10)) anotar('error', tecnico ? `${e} (Só o Renato pode corrigir.)` : e);
  process.exit(1);
}

/** Lê e confere tudo. producao: o domínio a sério (os dados que a lei pede param a publicação). */
export function lerConteudo({ producao = false } = {}) {
  const artigosTexto = Object.fromEntries(lista('content/produtos', '.json').map((n) => [n, texto(`content/produtos/${n}.json`)]));
  const paginas = Object.fromEntries(lista('content/paginas', '.md').map((n) => [n, texto(`content/paginas/${n}.md`)]));
  const dados = {
    site: texto(R.FICHEIROS.site),
    inicio: texto(R.FICHEIROS.inicio),
    categorias: texto(R.FICHEIROS.categorias),
    fotos: texto(R.FICHEIROS.fotos),
    artigos: artigosTexto,
    ficheirosFotos: lista('media/fotos', '.jpg'),
    paginas,
  };
  const problemas = R.problemas(dados, { producao });
  const erros = problemas.filter((p) => p.classe === 'bloqueia').map((p) => `${p.ecra}: ${p.mensagem}`);
  const fotosMeta = JSON.parse(dados.fotos);
  const existem = R.fotosQueExistem(dados);
  // as páginas de texto: as fotografias têm de existir e as palavras que a lei não deixa usar não podem estar lá
  for (const [n, t] of Object.entries(paginas)) {
    const m = t.match(R.RE_ALEGACOES);
    if (m) erros.push(`Páginas › ${n}: «${m[0]}» é uma palavra que a lei só deixa usar com prova (ou uma certificação que não temos). Tire-a.`);
    for (const f of R.fotosDasPaginas({ [n]: t })) if (!existem.has(f)) erros.push(`Páginas › ${n}: a fotografia «${f}» já não está na biblioteca. Escolha outra.`);
  }
  if (erros.length) parar(`A publicação parou: ${erros.length} ${erros.length === 1 ? 'problema' : 'problemas'} no conteúdo.`, erros);
  for (const p of problemas.filter((x) => x.classe !== 'bloqueia')) anotar('warning', `${p.ecra}: ${p.mensagem}`);
  const { artigos, efeitos } = R.neutralizar(dados, problemas);
  for (const e of efeitos) console.log(`  ! ${e.nome}: ${R.descreverEfeitos(e)} (${e.motivos[0]})`);
  return {
    site: JSON.parse(dados.site),
    inicio: JSON.parse(dados.inicio),
    categorias: JSON.parse(dados.categorias),
    fotos: fotosMeta,
    artigos,
    paginas,
    problemas,
  };
}

/** As versões web das fotografias (scripts/imagens.py → .cache/imagens/manifesto.json). */
export function lerManifesto() {
  const f = join(RAIZ, '.cache', 'imagens', 'manifesto.json');
  if (!existsSync(f)) parar('A publicação parou: faltam as versões web das fotografias.', ['Gerador: correr scripts/imagens.py antes do src/build.mjs'], { tecnico: true });
  return JSON.parse(readFileSync(f, 'utf8'));
}
