// As duas páginas de texto que a Joana escreve no painel: content/paginas/sobre.md e como-encomendar.md.
//
//     titulo: Como encomendar
//     subtitulo: Escolhes a peça aqui no site…
//     descricao: (a frase do Google)
//     foto: joana                (só na «Sobre»: a fotografia ao lado do texto)
//     fotos: atelie, mesa, …     (só na «Sobre»: as fotografias do fim, até três)
//     modelo: passos             (só no «Como encomendar»: os intertítulos são os passos)
//     ---
//     O texto, em Markdown: parágrafos separados por uma linha em branco, **negrito**, *itálico*,
//     [ligações](/pecas/), e «## » a começar cada intertítulo (no «Como encomendar», cada passo:
//     «## 1. Escolhes a peça»; o número escreve-o o site).
//
// A forma é a do js/pagina.js do painel (que as lê e escreve da mesma maneira). Os marcadores {{marca}} e
// {{localidade}} trocam-se pelos dados da marca.
import { esc } from './util.mjs';

export function lerPagina(texto) {
  const t = String(texto).replace(/\r\n?/g, '\n');
  const i = t.indexOf('\n---\n');
  const cabecaTexto = i < 0 ? '' : t.slice(0, i);
  const corpo = i < 0 ? t : t.slice(i + 5);
  const cabeca = {};
  for (const linha of cabecaTexto.split('\n')) {
    const j = linha.indexOf(':');
    if (j > 0) cabeca[linha.slice(0, j).trim()] = linha.slice(j + 1).trim();
  }
  const blocos = corpo.split(/\n(?=## )/);
  const intro = blocos[0].startsWith('## ') ? '' : blocos.shift().trim();
  const seccoes = blocos.map((b) => {
    const [primeira, ...resto] = b.split('\n');
    return { titulo: primeira.replace(/^##\s+/, '').trim(), texto: resto.join('\n').trim() };
  });
  return { cabeca, intro, seccoes };
}

/** Uma linha de Markdown em HTML (escapado): **negrito**, *itálico* e [ligações](…). Uma ligação para uma página que o site não tem
 *  (`existe`) fica só com o texto. */
export function emLinha(t, { url = (u) => u, marcadores = {}, existe = () => true } = {}) {
  let h = esc(String(t ?? '').replace(/\{\{(\w+)\}\}/g, (m, k) => (k in marcadores ? marcadores[k] : m)));
  h = h.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/(^|[^*])\*([^*]+)\*/g, '$1<em>$2</em>');
  h = h.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, txt, u) => {
    const externo = /^https?:/.test(u);
    const deFora = externo || /^(mailto|tel):/.test(u);
    if (!deFora && !existe(u)) return txt;
    const destino = deFora ? u : url(u);
    return `<a href="${destino}"${externo ? ' rel="noopener" target="_blank"' : ''}>${txt}</a>`;
  });
  return h;
}

/** Um texto de vários parágrafos em HTML. */
export const paragrafos = (t, opcoes) => String(t ?? '').split(/\n{2,}/).map((p) => p.trim()).filter(Boolean)
  .map((p) => `<p>${emLinha(p.replace(/\n/g, ' '), opcoes)}</p>`).join('\n');

/** O título de um passo sem o número («1. Escolhes a peça» → «Escolhes a peça»): o número escreve-o o site. */
export const semNumero = (t) => String(t ?? '').replace(/^\d+\.\s+/, '');

/** As fotografias de uma linha «fotos: a, b, c» da cabeça. */
export const listaDeFotos = (v) => String(v ?? '').split(/[\s,]+/).filter(Boolean);
