// Proposta A «Ponto»: o creme e o castanho do logótipo, o laranja do acento só nos pormenores, a curva do logótipo
// a sublinhar, e o pesponto (o traço tracejado da linha de bordar) a separar. Baloo 2 nos títulos (redonda como
// as letras de «ÚNICA») e Instrument Sans no texto. Cabeçalho clássico: logótipo, menu ao centro, o pedido.
import { MARCA, ANO, esc, url, foto, logotipo, icone, curva, preco, categorias, pecasDe, destaques, urlCategoria, urlPeca, pecas, categoria, waUrl, WA_GERAL, instagramUrl } from './util.mjs';
import { INICIO, ENCOMENDAR, SOBRE, CONTACTOS, ERRO, canalHtml, livro, identificacao } from './conteudo.mjs';
import { formPeca, cartao, galeria, migalhas, pedidoCorpo, passosHtml } from './partes.mjs';

const MENU = [
  { id: 'pecas', t: 'Peças', href: '/pecas/' },
  { id: 'unica', t: 'Sobre nós', href: '/sobre-nos/' },
  { id: 'encomendar', t: 'Como encomendar', href: '/como-encomendar/' },
  { id: 'contactos', t: 'Contactos', href: '/contactos/' },
];
const atual = (pg, id) => (pg.id === id || (id === 'pecas' && pg.id === 'peca') ? ' aria-current="page"' : '');

function cabecalho(pg) {
  return `<header class="topo" data-topo>
  <div class="topo__dentro">
    <a class="topo__marca" href="${url('/')}" aria-label="ÚNICA Personalizarte, início">${logotipo('nome', { classe: 'topo__logo' })}</a>
    <nav class="topo__menu" aria-label="Menu principal"><ul>
      ${MENU.map((m) => `<li><a href="${url(m.href)}"${atual(pg, m.id)}>${m.t}</a></li>`).join('')}
    </ul></nav>
    <div class="topo__acoes">
      <a class="topo__pedido" href="${url('/pedido/')}" data-pedido-link aria-label="O teu pedido">${icone('saco')}<span class="topo__pedido-t">Pedido</span><span class="contador" data-pedido-n hidden>0</span></a>
      <button class="topo__abrir" type="button" data-menu-abrir aria-expanded="false" aria-controls="gaveta">${icone('menu')}<span class="visualmente-escondido">Abrir o menu</span></button>
    </div>
  </div>
</header>
<dialog class="gaveta" id="gaveta" data-gaveta aria-label="Menu">
  <div class="gaveta__topo">${logotipo('nome', { classe: 'gaveta__logo' })}<button type="button" class="gaveta__fechar" data-menu-fechar>${icone('fechar')}<span class="visualmente-escondido">Fechar o menu</span></button></div>
  <nav aria-label="Menu"><ul class="gaveta__lista">
    ${MENU.map((m) => `<li><a href="${url(m.href)}"${atual(pg, m.id)}>${m.t}${icone('direita')}</a></li>`).join('')}
  </ul>
  <ul class="gaveta__cats">${categorias.map((c) => `<li><a href="${urlCategoria(c)}">${foto(c.foto, { alt: '', sizes: '64px' })}<span>${esc(c.nome)}</span></a></li>`).join('')}</ul></nav>
  <a class="botao botao--suave gaveta__wa" href="${waUrl(WA_GERAL)}" rel="noopener" target="_blank">${icone('whatsapp')}<span>Falar no WhatsApp</span></a>
</dialog>`;
}

function rodape() {
  return `<footer class="rodape">
  <div class="rodape__dentro">
    <div class="rodape__marca">
      ${logotipo('logo', { classe: 'rodape__logo' })}
      <p>${esc(MARCA.lema)}</p>
      <div class="rodape__redes">
        <a href="${instagramUrl()}" rel="noopener" target="_blank" aria-label="Instagram">${icone('instagram')}</a>
        <a href="${esc(MARCA.facebook)}" rel="noopener" target="_blank" aria-label="Facebook">${icone('facebook')}</a>
        <a href="${waUrl(WA_GERAL)}" rel="noopener" target="_blank" aria-label="WhatsApp">${icone('whatsapp')}</a>
      </div>
    </div>
    <div class="rodape__col"><h2>Peças</h2><ul>${categorias.map((c) => `<li><a href="${urlCategoria(c)}">${esc(c.nome)}</a></li>`).join('')}</ul></div>
    <div class="rodape__col"><h2>Ajuda</h2><ul>
      <li><a href="${url('/como-encomendar/')}">Como encomendar</a></li>
      <li><a href="${url('/pedido/')}">O teu pedido</a></li>
      <li><a href="${url('/sobre-nos/')}">Sobre nós</a></li>
      <li><a href="${url('/contactos/')}">Contactos</a></li>
    </ul></div>
    <div class="rodape__col rodape__col--enc"><h2>Encomendas</h2><ul>
      <li>${icone('whatsapp')}<a href="${waUrl(WA_GERAL)}" rel="noopener" target="_blank">Pedidos pelo WhatsApp</a></li>
      <li>${icone('lapis')}<span>Desenho para aprovares antes</span></li>
      <li>${icone('carrinha')}<span>Envio pelos CTT ou em mãos</span></li>
      <li>${icone('local')}<span>Ateliê em ${esc(MARCA.local)}</span></li>
    </ul></div>
  </div>
  <div class="rodape__base">
    <span class="rodape__copy">© ${ANO} ${esc(MARCA.nomeLongo)}</span>
    <span class="rodape__legais"><a href="${url('/termos/')}">Termos</a><a href="${url('/privacidade/')}">Privacidade</a>${livro()}</span>
  </div>
</footer>`;
}

// ——— páginas ———
function inicio() {
  const d = destaques(8);
  return `<section class="capa">
  <div class="capa__texto">
    <p class="capa__sobre">${esc(INICIO.sobretitulo)}</p>
    <h1>Transformo fotografias em <span class="sublinhado">lembranças únicas${curva()}</span></h1>
    <p class="capa__frase">${esc(INICIO.frase)}</p>
    <div class="capa__botoes">
      <a class="botao botao--principal" href="${url('/pecas/')}"><span>Ver as peças</span>${icone('seta')}</a>
      <a class="botao botao--linha" href="${url('/como-encomendar/')}"><span>Como encomendar</span></a>
    </div>
    <ul class="confianca">${INICIO.confianca.map((c) => `<li>${icone(c.icone)}<span>${esc(c.t)}</span></li>`).join('')}</ul>
  </div>
  <div class="capa__mosaico">
    <figure class="mosaico__a">${foto('tshirt-maquina', { sizes: '(min-width: 900px) 26vw, 50vw', prioridade: true })}<figcaption>No ateliê</figcaption></figure>
    <figure class="mosaico__b">${foto('sweat-mae', { sizes: '(min-width: 900px) 20vw, 45vw', prioridade: true })}<figcaption>Bordado a cores</figcaption></figure>
    <figure class="mosaico__c">${foto('bebe-manta-gabriel', { sizes: '(min-width: 900px) 20vw, 45vw' })}<figcaption>Para o bebé</figcaption></figure>
  </div>
</section>

<section class="secao linhas" aria-labelledby="t-linhas">
  <div class="secao__topo"><h2 id="t-linhas">Quatro formas de personalizar</h2></div>
  <ul class="linhas__lista">${categorias.map((c) => `<li><a class="linha-cat" href="${urlCategoria(c)}">
    <span class="linha-cat__foto">${foto(c.foto, { sizes: '(min-width: 900px) 24vw, 46vw' })}</span>
    <span class="linha-cat__nome">${esc(c.nome)}${icone('seta')}</span>
  </a></li>`).join('')}</ul>
</section>

<section class="secao destaques" aria-labelledby="t-destaques" data-fila-caixa>
  <div class="secao__topo"><h2 id="t-destaques">As mais pedidas</h2>
    <div class="setas"><button type="button" data-fila-ant aria-label="Anteriores">${icone('esquerda')}</button><button type="button" data-fila-seg aria-label="Seguintes">${icone('direita')}</button></div>
    <a class="secao__mais" href="${url('/pecas/')}">Ver todas${icone('seta')}</a></div>
  <div class="fila" data-fila>${d.map((p) => cartao(p, { sizes: '(min-width: 1100px) 270px, (min-width: 700px) 30vw, 62vw' })).join('')}</div>
</section>

<section class="secao quem" aria-labelledby="t-quem">
  <div class="quem__cartao">
    <div class="quem__foto">${foto('joana', { sizes: '(min-width: 900px) 320px, 40vw' })}</div>
    <div class="quem__texto">
      <h2 id="t-quem">${esc(SOBRE.titulo)}</h2>
      <p class="quem__linha">${esc(SOBRE.linha)}</p>
      <p>${esc(SOBRE.texto[0])}</p>
      <a class="ligacao" href="${url('/sobre-nos/')}">Conhecer a Única${icone('seta')}</a>
    </div>
  </div>
</section>`;
}

function pecasPagina(c) {
  const lista = c ? pecasDe(c.id) : pecas;
  return `<section class="loja">
  <header class="pagina__topo">
    <h1>${c ? esc(c.nome) : 'Peças'}</h1>
    <p>${c ? esc(c.frase) : 'Escolhe a peça e diz-nos o que queres. O pedido segue pelo WhatsApp e recebes o desenho para aprovar.'}</p>
  </header>
  <nav class="separadores" aria-label="Tipos de peça" data-separadores><div class="separadores__fila">
    <a href="${url('/pecas/')}"${!c ? ' aria-current="page"' : ''}>Todas</a>
    ${categorias.map((x) => `<a href="${urlCategoria(x)}"${c && c.id === x.id ? ' aria-current="page"' : ''}>${esc(x.nome)}</a>`).join('')}
  </div></nav>
  <div class="loja__painel" data-painel>
    <div class="grelha">${lista.map((p) => cartao(p, { sizes: '(min-width: 1100px) 270px, (min-width: 700px) 30vw, 46vw', segunda: true })).join('')}</div>
  </div>
</section>`;
}

function peca(p) {
  const c = categoria(p.categoria);
  const outras = pecasDe(p.categoria).filter((x) => x.id !== p.id).slice(0, 4);
  return `${migalhas(p)}
<article class="ficha">
  ${galeria(p)}
  <div class="ficha__info">
    <p class="ficha__cat"><a href="${urlCategoria(c)}">${esc(c.nome)}</a></p>
    <h1>${esc(p.nome)}</h1>
    ${preco(p)}
    <p class="ficha__frase">${esc(p.frase)}</p>
    ${formPeca(p)}
  </div>
</article>
${outras.length ? `<section class="secao mais" aria-labelledby="t-mais">
  <div class="secao__topo"><h2 id="t-mais">Também em ${esc(c.nome.toLowerCase())}</h2></div>
  <div class="grelha grelha--4">${outras.map((x) => cartao(x, { sizes: '(min-width: 1100px) 270px, 46vw' })).join('')}</div>
</section>` : ''}`;
}

function pedido() {
  return pedidoCorpo({ classe: 'pedido' });
}

function sobre() {
  return `<section class="sobre">
  <div class="sobre__foto">${foto('joana', { sizes: '(min-width: 900px) 40vw, 100vw', prioridade: true })}</div>
  <div class="sobre__texto">
    <p class="capa__sobre">Sobre nós</p>
    <h1>${esc(SOBRE.titulo)}</h1>
    <p class="sobre__linha">${esc(SOBRE.linha)}</p>
    ${SOBRE.texto.map((t) => `<p>${esc(t)}</p>`).join('')}
  </div>
</section>
<section class="secao factos" aria-label="A Única em três linhas">
  <ul>${SOBRE.factos.map((f) => `<li><strong>${esc(f.t)}</strong><span>${esc(f.d)}</span></li>`).join('')}</ul>
</section>
<section class="secao atelie" aria-labelledby="t-atelie">
  <div class="secao__topo"><h2 id="t-atelie">No ateliê</h2></div>
  <div class="atelie__fotos">
    <figure>${foto('atelie', { sizes: '(min-width: 900px) 50vw, 100vw' })}</figure>
    <figure>${foto('mesa', { sizes: '(min-width: 900px) 25vw, 50vw' })}</figure>
    <figure>${foto('tshirt-maquina', { sizes: '(min-width: 900px) 25vw, 50vw' })}</figure>
  </div>
</section>`;
}

function encomendar() {
  return `<section class="pagina">
  <header class="pagina__topo"><h1>${esc(ENCOMENDAR.titulo)}</h1><p>${esc(ENCOMENDAR.frase)}</p></header>
  ${passosHtml('passos')}
  <div class="info-grelha">
    ${ENCOMENDAR.entregas.map((x) => `<div class="info">${icone(x.icone)}<h2>${esc(x.t)}</h2><p>${x.d}</p></div>`).join('')}
    <div class="info">${icone('presente')}<h2>Pagamento</h2><p>${ENCOMENDAR.pagamento}</p></div>
    <div class="info">${icone('agulha')}<h2>Prazo</h2><p>${ENCOMENDAR.prazo}</p></div>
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
  nome: 'Ponto',
  tema: '#FBF4EC',
  fontes: ['baloo-2-500-800-normal.woff2', 'instrument-sans-400-700-normal.woff2'],
  cabecalho, rodape, inicio, pecas: pecasPagina, peca, pedido, sobre, encomendar, contactos, legal, erro,
};
