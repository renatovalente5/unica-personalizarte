// Proposta B «Ateliê»: o linho como fundo, o castanho do logótipo nas letras, o laranja só no acento. Mona Sans
// (larga nos títulos, normal no texto). Logótipo ao centro com o menu dos dois lados (o cabeçalho encolhe um pouco
// ao descer); capa com o texto e, ao lado, as fotografias das peças a passar num quadro (30 nov 2026, a pedido da
// Joana; o vídeo da máquina passou para a secção do processo); tipos de peça numa fila, com o nome e o lema; loja
// com a coluna dos tipos; ficha com as fotografias umas por baixo das outras e as escolhas em listas; botões rectos.
import { MARCA, INICIO, ANO, esc, url, asset, foto, logotipo, icone, curva, preco, comPecas, existePagina, pecasDe, destaques, urlCategoria, pecas, categoria, waUrl, WA_GERAL, WA_IDEIA, instagramUrl } from './util.mjs';
import { ENCOMENDAR, SOBRE, CONTACTOS, ERRO, canalHtml, livro, identificacao } from './conteudo.mjs';
import { formPeca, cartao, fotosTodas, migalhas, pedidoCorpo, passosHtml, entregasCurto } from './partes.mjs';
import { paragrafos } from './paginas-texto.mjs';
import { assinatura } from './assinatura-r-digital.mjs';

const ESQ = [
  { id: 'pecas', t: 'Peças', href: '/pecas/' },
  { id: 'unica', t: 'Sobre', href: '/sobre/' },
];
const DIR = [
  { id: 'encomendar', t: 'Como encomendar', href: '/como-encomendar/' },
  { id: 'contactos', t: 'Contactos', href: '/contactos/' },
];
const atual = (pg, id) => (pg.id === id || (id === 'pecas' && pg.id === 'peca') ? ' aria-current="page"' : '');
const ligacoes = (pg, l) => l.map((m) => `<li><a href="${url(m.href)}"${atual(pg, m.id)}>${m.t}</a></li>`).join('');

function cabecalho(pg) {
  return `<header class="topo">
  <div class="topo__dentro">
    <button class="topo__abrir" type="button" data-menu-abrir aria-expanded="false" aria-controls="gaveta">${icone('menu')}<span>Menu</span></button>
    <nav class="topo__menu topo__menu--esq" aria-label="Menu principal"><ul>${ligacoes(pg, ESQ)}</ul></nav>
    <a class="topo__marca" href="${url('/')}" aria-label="ÚNICA Personalizarte, início">${logotipo('nome', { classe: 'topo__logo' })}</a>
    <nav class="topo__menu topo__menu--dir" aria-label="Ajuda"><ul>${ligacoes(pg, DIR)}</ul></nav>
    <a class="topo__pedido" href="${url('/pedido/')}" data-pedido-link aria-label="O teu pedido">${icone('saco')}<span class="contador" data-pedido-n hidden>0</span></a>
  </div>
</header>
<dialog class="gaveta" id="gaveta" data-gaveta aria-label="Menu">
  <div class="gaveta__topo"><button type="button" class="gaveta__fechar" data-menu-fechar>${icone('fechar')}<span>Fechar</span></button></div>
  <nav aria-label="Menu"><ul class="gaveta__lista">${ligacoes(pg, [...ESQ, ...DIR])}</ul>
  <p class="gaveta__rotulo">Tipos de peça</p>
  <ul class="gaveta__cats">${comPecas().map((c) => `<li><a href="${urlCategoria(c)}">${esc(c.nome)}</a></li>`).join('')}</ul></nav>
  <a class="botao botao--linha gaveta__wa" href="${waUrl(WA_GERAL)}" rel="noopener" target="_blank">${icone('whatsapp')}<span>Falar no WhatsApp</span></a>
</dialog>`;
}

function rodape() {
  return `<footer class="rodape">
  <div class="rodape__dentro">
    <div class="rodape__marca">
      ${logotipo('logo', { classe: 'rodape__logo' })}
      ${MARCA.lema ? `<p>${esc(MARCA.lema)}</p>` : ''}
      <div class="rodape__redes">${MARCA.instagram ? `<a href="${instagramUrl()}" rel="noopener" target="_blank" aria-label="Instagram">${icone('instagram')}</a>` : ''}${MARCA.facebook ? `<a href="${esc(MARCA.facebook)}" rel="noopener" target="_blank" aria-label="Facebook">${icone('facebook')}</a>` : ''}</div>
    </div>
    <nav class="rodape__cols" aria-label="Rodapé">
      <div><h2>Peças</h2><ul>${comPecas().map((c) => `<li><a href="${urlCategoria(c)}">${esc(c.nome)}</a></li>`).join('')}</ul></div>
      <div><h2>Ajuda</h2><ul>
        <li><a href="${url('/como-encomendar/')}">Como encomendar</a></li>
        <li><a href="${url('/pedido/')}">O teu pedido</a></li>
        <li><a href="${url('/sobre/')}">Sobre</a></li>
        <li><a href="${url('/contactos/')}">Contactos</a></li>
      </ul></div>
      <div><h2>Encomendas</h2><ul class="rodape__enc">
        <li><a href="${waUrl(WA_GERAL)}" rel="noopener" target="_blank">${icone('whatsapp')}<span>Pedidos pelo WhatsApp</span></a></li>
        ${entregasCurto() ? `<li>${icone('carrinha')}<span>${esc(entregasCurto())}</span></li>` : ''}
        <li>${icone('local')}<span>Ateliê em ${esc(MARCA.local)}</span></li>
      </ul></div>
    </nav>
  </div>
  <div class="rodape__base">
    <span class="rodape__copy">© ${ANO} ${esc(MARCA.nomeLongo)}</span>
    <span class="rodape__legais"><a href="${url('/termos/')}">Termos</a><a href="${url('/privacidade/')}">Privacidade</a>${livro()}</span>
  </div>
  ${assinatura()}
</footer>`;
}

// ——— páginas ———
/* A página inicial, pela ordem que a Joana pediu (30 nov 2026): a capa com as fotografias das peças a passar e a
   apresentação da marca; os tipos de peça (nome e lema); o vídeo do processo; as mais pedidas; «Sobre mim e a
   ÚNICA» com a fotografia dela em destaque; a secção para quem traz uma ideia que não está no catálogo; os
   contactos. */
function inicio() {
  const d = destaques(4);
  const C = INICIO.capa;
  const P = INICIO.processo || {};
  const Q = INICIO.quem || {};
  const I = INICIO.ideia || {};
  const fotosCapa = Array.isArray(C.fotos) ? C.fotos : [];
  const tamCapa = '(min-width: 861px) 512px, 100vw';
  return `<section class="capa">
  <div class="capa__texto">
    ${C.etiqueta ? `<p class="rotulo">${esc(C.etiqueta)}</p>` : ''}
    <h1>${tituloSublinhado(C.titulo, C.sublinhado)}</h1>
    ${C.texto ? `<p class="capa__frase">${esc(C.texto)}</p>` : ''}
    <div class="capa__botoes">
      <a class="botao botao--principal" href="${url('/pecas/')}"><span>${esc(C.botao || 'Ver as peças')}</span>${icone('seta')}</a>
    </div>
  </div>
  ${fotosCapa.length ? `<div class="capa__fotos" data-capa-fotos>
    ${fotosCapa.map((f, i) => `<figure class="capa__foto${i === 0 ? ' esta' : ''}">${i === 0 ? foto(f, { sizes: tamCapa, prioridade: true }) : diferida(foto(f, { sizes: tamCapa }))}</figure>`).join('\n    ')}
  </div>` : ''}
</section>

<section class="secao tipos" aria-labelledby="t-tipos">
  <div class="secao__topo"><h2 id="t-tipos">O que fazemos</h2></div>
  <ul class="tipos__fila">${comPecas().map((c) => `<li><a class="tipo" href="${urlCategoria(c)}">
    <span class="tipo__foto">${foto(c.foto, { sizes: '(min-width: 1001px) 200px, 42vw' })}</span>
    <span class="tipo__nome">${esc(c.nome)}</span>${c.lema ? `<span class="tipo__lema">${esc(c.lema)}</span>` : ''}
  </a></li>`).join('')}</ul>
</section>

<section class="secao processo" aria-labelledby="t-processo">
  <div class="processo__video" data-video>
    <video muted loop playsinline preload="none" poster="${asset('/assets/video/maquina.webp')}" aria-label="A máquina da ÚNICA a bordar o retrato de um dálmata"><source src="${asset('/assets/video/maquina.mp4')}" type="video/mp4"></video>
  </div>
  <div class="processo__texto">
    <p class="rotulo">O processo</p>
    <h2 id="t-processo">${esc(P.titulo || 'O processo')}</h2>
    ${P.texto ? `<p class="processo__frase">${esc(P.texto)}</p>` : ''}
  </div>
</section>
${d.length ? `
<section class="secao pecas-inicio" aria-labelledby="t-pecas">
  <div class="secao__topo"><h2 id="t-pecas">As mais pedidas</h2><a class="ligacao" href="${url('/pecas/')}">Todas as peças${icone('seta')}</a></div>
  <div class="grelha grelha--4">${d.map((p) => cartao(p, { sizes: '(min-width: 1000px) 23vw, 50vw', segunda: true, categoriaVisivel: true })).join('')}</div>
</section>` : ''}

<section class="secao quem" aria-labelledby="t-quem">
  <div class="quem__texto">
    <h2 id="t-quem">${esc(SOBRE.titulo)}</h2>
    ${SOBRE.comecoHtml}
    <a class="ligacao" href="${url('/sobre/')}">Continuar a ler${icone('seta')}</a>
  </div>
  ${Q.foto ? `<div class="quem__foto">${foto(Q.foto, { sizes: '(min-width: 861px) 480px, 100vw' })}</div>` : ''}
</section>

<section class="ideia" aria-labelledby="t-ideia">
  <div class="ideia__dentro">
    <div class="ideia__cabeca">
      <h2 id="t-ideia">${esc(I.titulo || '')}</h2>
      ${I.frase ? `<p class="ideia__frase">${esc(I.frase)}</p>` : ''}
    </div>
    <div class="ideia__corpo">
      ${I.texto ? paragrafos(I.texto, { url, existe: existePagina }) : ''}
      <a class="botao botao--claro" href="${waUrl(WA_IDEIA)}" rel="noopener" target="_blank">${icone('whatsapp')}<span>${esc(I.botao || 'Falar no WhatsApp')}</span></a>
      ${I.nota ? `<p class="ideia__nota">${esc(I.nota)}</p>` : ''}
    </div>
  </div>
</section>

<section class="secao contactos-inicio" aria-labelledby="t-contactos">
  <div class="secao__topo"><h2 id="t-contactos">${esc(CONTACTOS.titulo)}</h2><p>${esc(CONTACTOS.frase)}</p></div>
  <div class="canais canais--fila">${CONTACTOS.canais.map((c) => canalHtml(c, 'canal')).join('')}</div>
</section>`;
}

/** Uma fotografia da capa que só carrega quando chega a vez dela (o site.js troca data-src por src). */
const diferida = (img) => img.replace(' src="', ' data-src="').replace(' srcset="', ' data-srcset="').replace(' loading="lazy"', '');

/** O título da capa com a palavra sublinhada pelo traço laranja do logótipo (a primeira vez que aparece). */
function tituloSublinhado(titulo, palavra) {
  const i = palavra ? titulo.indexOf(palavra.trim()) : -1;
  if (i < 0) return esc(titulo);
  const p = palavra.trim();
  const sub = `<span class="sublinhado">${esc(p)}${curva()}</span>`;
  // a pontuação colada à palavra («vida.») vai com ela: o sublinhado é um inline-block, e sem isto o ponto podia cair
  // sozinho no começo da linha de baixo (a Joana viu-o no telemóvel, 30 nov 2026)
  const depois = titulo.slice(i + p.length);
  const cola = (depois.match(/^[^\s]+/) || [''])[0];
  return `${esc(titulo.slice(0, i))}${cola ? `<span class="sem-quebra">${sub}${esc(cola)}</span>` : sub}${esc(depois.slice(cola.length))}`;
}

function pecasPagina(c) {
  const lista = c ? pecasDe(c.id) : pecas;
  return `<section class="loja">
  <header class="pagina__topo">
    <h1>${c ? esc(c.nome) : 'Todas as peças'}</h1>
    ${c && c.lema ? `<p class="pagina__lema">${esc(c.lema)}</p>` : ''}
    <p>${c ? esc(c.frase) : 'Escolhe a peça e diz-nos o que queres. O pedido segue pelo WhatsApp e recebes o desenho para aprovar.'}</p>
  </header>
  <div class="loja__corpo">
    <nav class="loja__tipos separadores" aria-label="Tipos de peça" data-separadores><div class="separadores__fila">
      <a href="${url('/pecas/')}"${!c ? ' aria-current="page"' : ''}>Todas</a>
      ${comPecas(c?.id).map((x) => `<a href="${urlCategoria(x)}"${c && c.id === x.id ? ' aria-current="page"' : ''}>${esc(x.nome)}</a>`).join('')}
    </div></nav>
    <div class="loja__painel" data-painel>
      ${lista.length ? `<div class="grelha grelha--3">${lista.map((p) => cartao(p, { sizes: '(min-width: 1000px) 25vw, 50vw', segunda: true, categoriaVisivel: !c })).join('')}</div>` : '<p>De momento não há peças aqui.</p>'}
    </div>
  </div>
</section>`;
}

function peca(p) {
  const c = categoria(p.categoria);
  const outras = pecasDe(p.categoria).filter((x) => x.id !== p.id).slice(0, 3);
  return `<article class="ficha">
  ${fotosTodas(p)}
  <div class="ficha__info">
    ${migalhas(p)}
    <h1>${esc(p.nome)}</h1>
    ${preco(p)}
    <p class="ficha__frase">${esc(p.frase)}</p>
    ${p.composicao ? `<p class="ficha__composicao">Composição: ${esc(p.composicao)}</p>` : ''}
    ${formPeca(p, { modo: 'listas' })}
  </div>
</article>
${outras.length ? `<section class="secao mais" aria-labelledby="t-mais">
  <div class="secao__topo"><h2 id="t-mais">Mais em ${esc(c.nome)}</h2><a class="ligacao" href="${urlCategoria(c)}">Ver todas${icone('seta')}</a></div>
  <div class="grelha grelha--3">${outras.map((x) => cartao(x, { sizes: '(min-width: 1000px) 31vw, 50vw' })).join('')}</div>
</section>` : ''}`;
}

function pedido() {
  return pedidoCorpo({ classe: 'pedido' });
}

function sobre() {
  const tam = ['(min-width: 900px) 50vw, 100vw', '(min-width: 900px) 25vw, 50vw', '(min-width: 900px) 25vw, 50vw'];
  return `<section class="sobre">
  <div class="sobre__corpo">
    ${SOBRE.foto ? `<figure class="sobre__foto">${foto(SOBRE.foto, { sizes: '(min-width: 761px) 460px, 100vw', prioridade: true })}</figure>` : ''}
    <div class="sobre__texto">
      <p class="rotulo">Ateliê em ${esc(MARCA.local)}</p>
      <h1>${esc(SOBRE.titulo)}</h1>
      ${SOBRE.linha ? `<p class="sobre__linha">${esc(SOBRE.linha)}</p>` : ''}
      ${SOBRE.textoHtml}
    </div>
  </div>
  ${SOBRE.fotos.length ? `<div class="sobre__fotos">
    ${SOBRE.fotos.map((f, i) => `<figure>${foto(f, { sizes: tam[i] })}</figure>`).join('\n    ')}
  </div>` : ''}
</section>`;
}

function encomendar() {
  return `<section class="pagina">
  <header class="pagina__topo"><h1>${esc(ENCOMENDAR.titulo)}</h1>${ENCOMENDAR.frase ? `<p>${esc(ENCOMENDAR.frase)}</p>` : ''}</header>
  ${ENCOMENDAR.introHtml ? `<div class="encomendar__intro">${ENCOMENDAR.introHtml}</div>` : ''}
  <div class="encomendar">
    ${ENCOMENDAR.passos.length ? passosHtml('passos') : ''}
    <aside class="encomendar__info">
      ${ENCOMENDAR.entregas.map((x) => `<div><h2>${esc(x.t)}</h2><p>${x.d}</p></div>`).join('')}
      <div><h2>Pagamento</h2><p>${ENCOMENDAR.pagamento}</p></div>
      <div><h2>Prazo</h2><p>${ENCOMENDAR.prazo}</p></div>
      <a class="botao botao--principal" href="${url('/pecas/')}"><span>Escolher uma peça</span>${icone('seta')}</a>
    </aside>
  </div>
</section>`;
}

function contactos() {
  return `<section class="pagina contactos">
  <header class="pagina__topo"><h1>${esc(CONTACTOS.titulo)}</h1><p>${esc(CONTACTOS.frase)}</p></header>
  <div class="canais">${CONTACTOS.canais.map((c) => canalHtml(c, 'canal')).join('')}</div>
  <div class="contactos__mais">
    <p><strong>Ateliê em ${esc(MARCA.local)}.</strong>${CONTACTOS.exposicao ? ` ${CONTACTOS.exposicao}` : ''}</p>
    <details class="contactos__dados"><summary>Dados de quem vende</summary>${identificacao()}</details>
  </div>
</section>`;
}

function legal(T) {
  return `<section class="pagina texto-legal">
  <header class="pagina__topo"><h1>${esc(T.titulo)}</h1><p>${esc(T.frase)}</p></header>
  <div class="texto">${T.html()}</div>
</section>`;
}

function erro() {
  return `<section class="pagina erro">
  <header class="pagina__topo"><h1>${esc(ERRO.titulo)}</h1><p>${esc(ERRO.frase)}</p></header>
  <p><a class="botao botao--principal" href="${url('/pecas/')}"><span>Ver as peças</span>${icone('seta')}</a></p>
</section>`;
}

export const variante = {
  nome: 'Ateliê',
  tema: '#F3ECE3',
  fontes: ['mona-sans-400-800-normal.woff2'],
  cabecalho, rodape, inicio, pecas: pecasPagina, peca, pedido, sobre, encomendar, contactos, legal, erro,
};
