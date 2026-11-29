// Proposta C «Retalho»: branca e luminosa, com o laranja do acento do logótipo como cor principal e o castanho
// nas letras; cantos muito redondos. Comfortaa nos títulos (geométrica e redonda, como «Personalizarte») e Golos
// Text no texto. Cabeçalho em cápsula a flutuar (no telemóvel, uma fila de pastilhas em vez do menu); capa ao
// centro com uma faixa de fotografias; loja em filas por tipo; ficha com as fotografias numa grelha.
import { MARCA, ANO, esc, url, foto, logotipo, icone, curva, preco, categorias, pecasDe, peca as pecaPorId, urlCategoria, pecas, categoria, waUrl, WA_GERAL, instagramUrl } from './util.mjs';
import { INICIO, ENCOMENDAR, SOBRE, CONTACTOS, ERRO, canalHtml, livro, identificacao } from './conteudo.mjs';
import { formPeca, cartao, fotosTodas, migalhas, pedidoCorpo, passosHtml } from './partes.mjs';

const MENU = [
  { id: 'pecas', t: 'Peças', href: '/pecas/' },
  { id: 'unica', t: 'Sobre nós', href: '/sobre-nos/' },
  { id: 'encomendar', t: 'Como encomendar', href: '/como-encomendar/' },
  { id: 'contactos', t: 'Contactos', href: '/contactos/' },
];
const atual = (pg, id) => (pg.id === id || (id === 'pecas' && pg.id === 'peca') ? ' aria-current="page"' : '');
const PATUDOS = ['sweatshirt-bordada', 'hoodie-bordado', 'placa', 'bases-copos', 'porta-chaves', 'garrafa-termica'];

function cabecalho(pg) {
  return `<header class="topo">
  <div class="topo__capsula">
    <a class="topo__marca" href="${url('/')}" aria-label="ÚNICA Personalizarte, início">${logotipo('nome', { classe: 'topo__logo' })}</a>
    <nav class="topo__menu" aria-label="Menu principal"><ul>
      ${MENU.map((m) => `<li><a href="${url(m.href)}"${atual(pg, m.id)}>${m.t}</a></li>`).join('')}
    </ul></nav>
    <a class="topo__pedido" href="${url('/pedido/')}" data-pedido-link aria-label="O teu pedido">${icone('saco')}<span class="topo__pedido-t">Pedido</span><span class="contador" data-pedido-n hidden>0</span></a>
  </div>
</header>`;
}

function rodape() {
  return `<footer class="rodape">
  <div class="rodape__cartao">
    <div class="rodape__marca">
      ${logotipo('logo', { classe: 'rodape__logo' })}
      <p>${esc(MARCA.lema)}</p>
      <a class="botao botao--branco" href="${waUrl(WA_GERAL)}" rel="noopener" target="_blank">${icone('whatsapp')}<span>Falar no WhatsApp</span></a>
    </div>
    <div class="rodape__col"><h2>Peças</h2><ul>${categorias.map((c) => `<li><a href="${urlCategoria(c)}">${esc(c.nome)}</a></li>`).join('')}</ul></div>
    <div class="rodape__col"><h2>Ajuda</h2><ul>
      <li><a href="${url('/como-encomendar/')}">Como encomendar</a></li>
      <li><a href="${url('/pedido/')}">O teu pedido</a></li>
      <li><a href="${url('/sobre-nos/')}">Sobre nós</a></li>
      <li><a href="${url('/contactos/')}">Contactos</a></li>
    </ul></div>
    <div class="rodape__col"><h2>Segue-nos</h2><ul class="rodape__redes">
      <li><a href="${instagramUrl()}" rel="noopener" target="_blank">${icone('instagram')}<span>Instagram</span></a></li>
      <li><a href="${esc(MARCA.facebook)}" rel="noopener" target="_blank">${icone('facebook')}<span>Facebook</span></a></li>
    </ul><p class="rodape__onde">${icone('local')}<span>Ateliê em ${esc(MARCA.local)}</span></p></div>
  </div>
  <div class="rodape__base">
    <span class="rodape__copy">© ${ANO} ${esc(MARCA.nomeLongo)}</span>
    <span class="rodape__legais"><a href="${url('/termos/')}">Termos</a><a href="${url('/privacidade/')}">Privacidade</a>${livro()}</span>
  </div>
</footer>`;
}

/** A fila de pastilhas dos tipos de peça (no telemóvel faz de menu, na página das peças troca o painel). */
function pastilhas(c, { separadores = false, classe = 'pastilhas-tipo' } = {}) {
  return `<nav class="${classe}${separadores ? ' separadores' : ''}" aria-label="Tipos de peça"${separadores ? ' data-separadores' : ''}><div class="separadores__fila">
  <a href="${url('/pecas/')}"${separadores && !c ? ' aria-current="page"' : ''}>Todas</a>
  ${categorias.map((x) => `<a href="${urlCategoria(x)}"${c && c.id === x.id ? ' aria-current="page"' : ''}>${esc(x.nome)}</a>`).join('')}
</div></nav>`;
}

// ——— páginas ———
function inicio() {
  const faixa = ['sweat-mae', 'toalha-faisca', 'tshirt-maquina', 'bebe-manta-gabriel', 'sweat-bailarina'];
  const legendas = ['Bordado a cores', 'Toalhas', 'No ateliê', 'Para o bebé', 'Retrato bordado'];
  return `<section class="capa">
  <p class="capa__sobre">${esc(INICIO.sobretitulo)}</p>
  <h1>A tua fotografia, numa peça <span class="sublinhado">única${curva()}</span></h1>
  <p class="capa__frase">Pessoas, patudos e momentos especiais, bordados, estampados ou impressos no ateliê, em ${esc(MARCA.local)}. Pedes pelo WhatsApp e aprovas o desenho antes.</p>
  <div class="capa__botoes">
    <a class="botao botao--principal" href="${url('/pecas/')}"><span>Ver as peças</span>${icone('seta')}</a>
    <a class="botao botao--suave" href="${url('/como-encomendar/')}"><span>Como encomendar</span></a>
  </div>
  <ul class="faixa" aria-label="Peças feitas na Única">${faixa.map((f, i) => `<li><figure>${foto(f, { sizes: '(min-width: 900px) 18vw, 40vw', prioridade: i < 3 })}<figcaption>${legendas[i]}</figcaption></figure></li>`).join('')}</ul>
</section>

<section class="secao tipos" aria-labelledby="t-tipos">
  <h2 id="t-tipos" class="secao__titulo">Escolhe como queres</h2>
  <ul class="tipos__grelha">${categorias.map((c) => `<li><a class="tipo" href="${urlCategoria(c)}">
    <span class="tipo__foto">${foto(c.foto, { sizes: '(min-width: 900px) 24vw, 46vw' })}</span>
    <span class="tipo__nome">${esc(c.nome)}</span>
  </a></li>`).join('')}</ul>
</section>

<section class="secao patudos" aria-labelledby="t-patudos" data-fila-caixa>
  <div class="secao__topo">
    <h2 id="t-patudos" class="secao__titulo">${icone('pata', 'icone patudos__pata')}Para quem tem patudos</h2>
    <div class="setas"><button type="button" data-fila-ant aria-label="Anteriores">${icone('esquerda')}</button><button type="button" data-fila-seg aria-label="Seguintes">${icone('direita')}</button></div>
  </div>
  <div class="fila" data-fila>${PATUDOS.map(pecaPorId).map((p) => cartao(p, { sizes: '(min-width: 1100px) 260px, 60vw', categoriaVisivel: true })).join('')}</div>
</section>

<section class="secao quem" aria-labelledby="t-quem">
  <div class="quem__foto">${foto('joana-rosto', { sizes: '140px' })}</div>
  <div class="quem__texto">
    <h2 id="t-quem">${esc(SOBRE.titulo)}</h2>
    <p>${esc(SOBRE.linha)}</p>
    <a class="ligacao" href="${url('/sobre-nos/')}">A minha história${icone('seta')}</a>
  </div>
</section>`;
}

function pecasPagina(c) {
  const painel = c
    ? `<div class="grelha">${pecasDe(c.id).map((p) => cartao(p, { sizes: '(min-width: 1100px) 260px, (min-width: 700px) 30vw, 46vw' })).join('')}</div>`
    : categorias.map((x) => `<section class="fila-tipo" aria-labelledby="t-${x.id}" data-fila-caixa>
    <div class="fila-tipo__topo"><h2 id="t-${x.id}">${esc(x.nome)}</h2><a class="ligacao" href="${urlCategoria(x)}">Ver as ${pecasDe(x.id).length}${icone('seta')}</a></div>
    <div class="fila" data-fila>${pecasDe(x.id).map((p) => cartao(p, { sizes: '(min-width: 1100px) 260px, 60vw' })).join('')}</div>
  </section>`).join('');
  return `<section class="loja">
  <header class="pagina__topo">
    <h1>${c ? esc(c.nome) : 'Peças'}</h1>
    <p>${c ? esc(c.frase) : 'Escolhe a peça e diz-nos o que queres. O pedido segue pelo WhatsApp e recebes o desenho para aprovar.'}</p>
  </header>
  ${pastilhas(c, { separadores: true })}
  <div class="loja__painel" data-painel>${painel}</div>
</section>`;
}

function peca(p) {
  const c = categoria(p.categoria);
  const outras = pecasDe(p.categoria).filter((x) => x.id !== p.id).slice(0, 4);
  return `<article class="ficha">
  ${fotosTodas(p, { sizes: '(min-width: 900px) 30vw, 100vw' })}
  <div class="ficha__info">
    ${migalhas(p)}
    <h1>${esc(p.nome)}</h1>
    ${preco(p)}
    <p class="ficha__frase">${esc(p.frase)}</p>
    ${formPeca(p, { modo: 'pastilhas' })}
  </div>
</article>
${outras.length ? `<section class="secao mais" aria-labelledby="t-mais" data-fila-caixa>
  <div class="secao__topo"><h2 id="t-mais" class="secao__titulo">Também em ${esc(c.nome.toLowerCase())}</h2></div>
  <div class="fila" data-fila>${outras.map((x) => cartao(x, { sizes: '(min-width: 1100px) 260px, 60vw' })).join('')}</div>
</section>` : ''}`;
}

function pedido() {
  return pedidoCorpo({ classe: 'pedido' });
}

function sobre() {
  return `<section class="sobre">
  <div class="sobre__foto">${foto('joana-rosto', { sizes: '180px', prioridade: true })}</div>
  <p class="capa__sobre">Sobre nós</p>
  <h1>${esc(SOBRE.titulo)}</h1>
  <p class="sobre__linha">${esc(SOBRE.linha)}</p>
  <div class="sobre__texto">${SOBRE.texto.map((t) => `<p>${esc(t)}</p>`).join('')}</div>
  <ul class="sobre__factos">${SOBRE.factos.map((f) => `<li><strong>${esc(f.t)}</strong><span>${esc(f.d)}</span></li>`).join('')}</ul>
</section>
<section class="secao sobre__fotos" aria-label="No ateliê">
  <figure>${foto('atelie', { sizes: '(min-width: 900px) 46vw, 100vw' })}</figure>
  <figure>${foto('mesa', { sizes: '(min-width: 900px) 23vw, 50vw' })}</figure>
  <figure>${foto('joana-3d', { sizes: '(min-width: 900px) 23vw, 50vw' })}</figure>
</section>`;
}

function encomendar() {
  return `<section class="pagina">
  <header class="pagina__topo"><h1>${esc(ENCOMENDAR.titulo)}</h1><p>${esc(ENCOMENDAR.frase)}</p></header>
  ${passosHtml('passos')}
  <div class="info-lista">
    ${ENCOMENDAR.entregas.map((x) => `<div class="info">${icone(x.icone)}<div><h2>${esc(x.t)}</h2><p>${x.d}</p></div></div>`).join('')}
    <div class="info">${icone('presente')}<div><h2>Pagamento</h2><p>${ENCOMENDAR.pagamento}</p></div></div>
    <div class="info">${icone('agulha')}<div><h2>Prazo</h2><p>${ENCOMENDAR.prazo}</p></div></div>
  </div>
  <p class="pagina__acao"><a class="botao botao--principal" href="${url('/pecas/')}"><span>Escolher uma peça</span>${icone('seta')}</a></p>
</section>`;
}

function contactos() {
  return `<section class="pagina contactos">
  <header class="pagina__topo"><h1>${esc(CONTACTOS.titulo)}</h1><p>${esc(CONTACTOS.frase)}</p></header>
  <div class="canais">${CONTACTOS.canais.map((c) => canalHtml(c, 'canal')).join('')}</div>
  <p class="contactos__nota">${icone('local')}<span>Ateliê em ${esc(MARCA.local)}. ${CONTACTOS.parceria}</span></p>
  <details class="contactos__dados"><summary>Dados de quem vende</summary>${identificacao()}</details>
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
  nome: 'Retalho',
  tema: '#FFFFFF',
  fontes: ['comfortaa-500-700-normal.woff2', 'golos-text-400-700-normal.woff2'],
  cabecalho, rodape, inicio, pecas: pecasPagina, peca, pedido, sobre, encomendar, contactos, legal, erro,
};
