// Proposta B «Ateliê»: o linho como fundo, o castanho do logótipo nas letras, o laranja só no acento. Mona Sans
// (larga nos títulos, normal no texto). Logótipo ao centro com o menu dos dois lados; capa partida ao meio com o
// vídeo verdadeiro da máquina a bordar; tipos de peça em quatro quadros largos; loja com a coluna dos tipos;
// ficha com as fotografias umas por baixo das outras e as escolhas em listas; botões rectos.
import { MARCA, ANO, esc, url, asset, foto, logotipo, icone, preco, categorias, pecasDe, destaques, urlCategoria, pecas, categoria, waUrl, WA_GERAL, instagramUrl } from './util.mjs';
import { ENCOMENDAR, SOBRE, CONTACTOS, ERRO, canalHtml, livro, identificacao } from './conteudo.mjs';
import { formPeca, cartao, fotosTodas, migalhas, pedidoCorpo, passosHtml } from './partes.mjs';

const ESQ = [
  { id: 'pecas', t: 'Peças', href: '/pecas/' },
  { id: 'unica', t: 'A Única', href: '/a-unica/' },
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
  <ul class="gaveta__cats">${categorias.map((c) => `<li><a href="${urlCategoria(c)}">${esc(c.nome)}<span>${pecasDe(c.id).length}</span></a></li>`).join('')}</ul></nav>
  <a class="botao botao--linha gaveta__wa" href="${waUrl(WA_GERAL)}" rel="noopener" target="_blank">${icone('whatsapp')}<span>Falar no WhatsApp</span></a>
</dialog>`;
}

function rodape() {
  return `<footer class="rodape">
  <div class="rodape__dentro">
    <div class="rodape__marca">
      ${logotipo('logo', { classe: 'rodape__logo' })}
      <p>${esc(MARCA.lema)}</p>
    </div>
    <nav class="rodape__cols" aria-label="Rodapé">
      <div><h2>Peças</h2><ul>${categorias.map((c) => `<li><a href="${urlCategoria(c)}">${esc(c.nome)}</a></li>`).join('')}</ul></div>
      <div><h2>Ajuda</h2><ul>
        <li><a href="${url('/como-encomendar/')}">Como encomendar</a></li>
        <li><a href="${url('/pedido/')}">O teu pedido</a></li>
        <li><a href="${url('/a-unica/')}">A Única</a></li>
        <li><a href="${url('/contactos/')}">Contactos</a></li>
      </ul></div>
      <div><h2>Encomendas</h2><ul class="rodape__enc">
        <li>Pedidos pelo <a href="${waUrl(WA_GERAL)}" rel="noopener" target="_blank">WhatsApp</a> ou pelo <a href="${instagramUrl()}" rel="noopener" target="_blank">Instagram</a></li>
        <li>Desenho para aprovares antes</li>
        <li>Envio pelos CTT ou em mãos</li>
        <li>Ateliê em ${esc(MARCA.local)}</li>
      </ul></div>
    </nav>
  </div>
  <div class="rodape__base">
    <span>© ${ANO} ${esc(MARCA.nomeLongo)}</span>
    <span class="rodape__legais"><a href="${url('/termos/')}">Termos</a><a href="${url('/privacidade/')}">Privacidade</a>${livro()}</span>
    <span class="rodape__redes"><a href="${instagramUrl()}" rel="noopener" target="_blank" aria-label="Instagram">${icone('instagram')}</a><a href="${esc(MARCA.facebook)}" rel="noopener" target="_blank" aria-label="Facebook">${icone('facebook')}</a></span>
  </div>
</footer>`;
}

// ——— páginas ———
function inicio() {
  const d = destaques(4);
  return `<section class="capa">
  <div class="capa__texto">
    <p class="rotulo">Ateliê em ${esc(MARCA.local)}</p>
    <h1>Cada ponto conta uma história.</h1>
    <p class="capa__frase">Retratos dos teus patudos, da tua família e dos teus momentos, bordados, estampados ou impressos a partir de uma fotografia.</p>
    <div class="capa__botoes">
      <a class="botao botao--principal" href="${url('/pecas/')}"><span>Ver as peças</span>${icone('seta')}</a>
      <a class="botao botao--texto" href="${url('/como-encomendar/')}"><span>Como encomendar</span></a>
    </div>
    <dl class="capa__factos">
      <div><dt>Bordado</dt><dd>em traço ou preenchido</dd></div>
      <div><dt>Desenho</dt><dd>para aprovares antes</dd></div>
      <div><dt>Pedido</dt><dd>pelo WhatsApp</dd></div>
    </dl>
  </div>
  <div class="capa__video">
    <video autoplay muted loop playsinline preload="metadata" poster="${asset('/assets/video/maquina.webp')}" aria-label="A máquina da Única a bordar o retrato de um dálmata"><source src="${asset('/assets/video/maquina.mp4')}" type="video/mp4"></video>
  </div>
</section>

<section class="secao tipos" aria-labelledby="t-tipos">
  <div class="secao__topo"><h2 id="t-tipos">O que fazemos</h2><p>Quatro técnicas para a mesma ideia: uma peça que só existe uma vez.</p></div>
  <ul class="tipos__grelha">${categorias.map((c) => `<li><a class="tipo" href="${urlCategoria(c)}">
    ${foto(c.foto, { sizes: '(min-width: 1000px) 23vw, 50vw' })}
    <span class="tipo__rotulo"><strong>${esc(c.nome)}</strong><span>${pecasDe(c.id).length} peças</span></span>
  </a></li>`).join('')}</ul>
</section>

<section class="secao pecas-inicio" aria-labelledby="t-pecas">
  <div class="secao__topo"><h2 id="t-pecas">As mais pedidas</h2><a class="ligacao" href="${url('/pecas/')}">Todas as peças${icone('seta')}</a></div>
  <div class="grelha grelha--4">${d.map((p) => cartao(p, { sizes: '(min-width: 1000px) 23vw, 50vw', segunda: true, categoriaVisivel: true })).join('')}</div>
</section>

<section class="secao quem" aria-labelledby="t-quem">
  <div class="quem__foto">${foto('joana-3d', { sizes: '(min-width: 900px) 40vw, 100vw' })}</div>
  <div class="quem__texto">
    <p class="rotulo">Quem faz</p>
    <blockquote><p>«Dia após dia é uma luta, é difícil, mas a verdade é que eu nunca fui tão feliz na minha vida.»</p></blockquote>
    <p class="quem__assina" id="t-quem">Joana, artesã da Única</p>
    <a class="ligacao" href="${url('/a-unica/')}">A história da Única${icone('seta')}</a>
  </div>
</section>`;
}

function pecasPagina(c) {
  const lista = c ? pecasDe(c.id) : pecas;
  return `<section class="loja">
  <header class="pagina__topo">
    <h1>${c ? esc(c.nome) : 'Todas as peças'}</h1>
    <p>${c ? esc(c.frase) : 'Escolhe a peça e diz-nos o que queres. O pedido segue pelo WhatsApp e recebes o desenho para aprovar.'}</p>
  </header>
  <div class="loja__corpo">
    <nav class="loja__tipos separadores" aria-label="Tipos de peça" data-separadores><div class="separadores__fila">
      <a href="${url('/pecas/')}"${!c ? ' aria-current="page"' : ''}>Todas<span>${pecas.length}</span></a>
      ${categorias.map((x) => `<a href="${urlCategoria(x)}"${c && c.id === x.id ? ' aria-current="page"' : ''}>${esc(x.nome)}<span>${pecasDe(x.id).length}</span></a>`).join('')}
    </div></nav>
    <div class="loja__painel" data-painel>
      <div class="grelha grelha--3">${lista.map((p) => cartao(p, { sizes: '(min-width: 1000px) 25vw, 50vw', segunda: true })).join('')}</div>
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
    ${formPeca(p, { modo: 'listas' })}
  </div>
</article>
${outras.length ? `<section class="secao mais" aria-labelledby="t-mais">
  <div class="secao__topo"><h2 id="t-mais">Mais ${esc(c.nome.toLowerCase())}</h2><a class="ligacao" href="${urlCategoria(c)}">Ver todas${icone('seta')}</a></div>
  <div class="grelha grelha--3">${outras.map((x) => cartao(x, { sizes: '(min-width: 1000px) 31vw, 50vw' })).join('')}</div>
</section>` : ''}`;
}

function pedido() {
  return pedidoCorpo({ classe: 'pedido' });
}

function sobre() {
  return `<section class="sobre">
  <header class="sobre__topo">
    <p class="rotulo">A Única</p>
    <h1>${esc(SOBRE.titulo)}</h1>
    <p class="sobre__linha">${esc(SOBRE.linha)}</p>
  </header>
  <div class="sobre__corpo">
    <figure class="sobre__foto">${foto('joana', { sizes: '(min-width: 900px) 36vw, 100vw', prioridade: true })}</figure>
    <div class="sobre__texto">${SOBRE.texto.map((t) => `<p>${esc(t)}</p>`).join('')}
      <dl class="sobre__factos">${SOBRE.factos.map((f) => `<div><dt>${esc(f.t)}</dt><dd>${esc(f.d)}</dd></div>`).join('')}</dl>
    </div>
  </div>
  <div class="sobre__fotos">
    <figure>${foto('atelie', { sizes: '(min-width: 900px) 50vw, 100vw' })}<figcaption>O ateliê, em ${esc(MARCA.local)}</figcaption></figure>
    <figure>${foto('mesa', { sizes: '(min-width: 900px) 25vw, 50vw' })}<figcaption>A preparar uma peça</figcaption></figure>
    <figure>${foto('bastidor-cao', { sizes: '(min-width: 900px) 25vw, 50vw' })}<figcaption>Ainda no bastidor</figcaption></figure>
  </div>
</section>`;
}

function encomendar() {
  return `<section class="pagina">
  <header class="pagina__topo"><h1>${esc(ENCOMENDAR.titulo)}</h1><p>${esc(ENCOMENDAR.frase)}</p></header>
  <div class="encomendar">
    ${passosHtml('passos')}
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
    <p><strong>Ateliê em ${esc(MARCA.local)}.</strong> ${CONTACTOS.parceria}</p>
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
