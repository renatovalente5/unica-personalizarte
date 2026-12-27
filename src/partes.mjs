// Pedaços de HTML que as três propostas usam com a mesma estrutura (o aspeto de cada uma vem do CSS dela):
// a escolha da personalização na ficha, o cartão de uma peça, a página do pedido e as migalhas.
import { MARCA, esc, url, foto, preco, opcoesDe, urlPeca, categoria, icone, fotoUrl, srcsetDe, tamanhoDe } from './util.mjs';
import { LINHAS_DA_FICHA, DESENHO_FEITO, ENCOMENDAR, linhasDaLei } from './conteudo.mjs';

/**
 * O formulário da ficha: as escolhas da peça (pastilhas ou listas), as notas, a quantidade e o botão.
 * Tudo junta-se ao pedido (guardado no browser) e segue pelo WhatsApp a partir da página do pedido.
 * modo: 'pastilhas' (A e C) ou 'listas' (B).
 */
export function formPeca(p, { modo = 'pastilhas', classe = 'escolhas', botao = 'Juntar ao pedido' } = {}) {
  const grupos = opcoesDe(p).map((o, i) => {
    const nomeCampo = `o-${o.id}`;
    if (o.tipo === 'texto') {
      return `<div class="campo">
    <label for="${nomeCampo}">${esc(o.rotulo)} <span class="campo__op">(opcional)</span></label>
    <input id="${nomeCampo}" name="${nomeCampo}" type="text" maxlength="80" autocomplete="off" placeholder="${o.exemplo ? `ex.: ${esc(o.exemplo.replace(/^ex\.:\s*/, ''))}` : ''}" data-rotulo="${esc(o.rotulo)}">
  </div>`;
    }
    if (modo === 'listas') {
      return `<div class="campo">
    <label for="${nomeCampo}">${esc(o.rotulo)}</label>
    <div class="lista"><select id="${nomeCampo}" name="${nomeCampo}" data-rotulo="${esc(o.rotulo)}">
      <option value="">Escolher…</option>
      ${o.valores.map((v) => `<option>${esc(v)}</option>`).join('')}
    </select>${icone('abaixo', 'icone lista__seta')}</div>
    ${o.ajuda ? `<p class="campo__ajuda">${esc(o.ajuda)}</p>` : ''}
  </div>`;
    }
    return `<fieldset class="grupo" data-grupo>
    <legend>${esc(o.rotulo)}<span class="grupo__escolha" data-escolha aria-live="polite"></span></legend>
    <div class="pastilhas">${o.valores.map((v) => `<label class="pastilha"><input type="radio" name="${nomeCampo}" value="${esc(v)}" data-rotulo="${esc(o.rotulo)}"><span>${esc(v)}</span></label>`).join('')}</div>
    ${o.ajuda ? `<p class="campo__ajuda">${esc(o.ajuda)}</p>` : ''}
  </fieldset>`;
  }).join('\n  ');
  return `<form class="${classe}" data-peca="${esc(p.id)}" data-nome="${esc(p.nome)}" novalidate>
  ${grupos}
  <div class="campo">
    <label for="o-notas">Mais alguma coisa? <span class="campo__op">(opcional)</span></label>
    <textarea id="o-notas" name="o-notas" rows="2" maxlength="400" placeholder="ex.: ${DESENHO_FEITO.has(p.id) ? '' : 'a cor da linha, '}para quando precisas" data-rotulo="Notas"></textarea>
  </div>
  <div class="comprar">
    <div class="quantidade" role="group" aria-label="Quantidade">
      <button type="button" data-qtd="-1" aria-label="Menos uma">${icone('menos')}</button>
      <output name="qtd" data-qtd-valor aria-live="polite">1</output>
      <button type="button" data-qtd="1" aria-label="Mais uma">${icone('mais')}</button>
    </div>
    <button class="botao botao--principal comprar__botao" type="submit">${icone('saco')}<span>${esc(botao)}</span></button>
  </div>
  <ul class="linhas-ficha">
    ${[...(DESENHO_FEITO.has(p.id) ? [] : LINHAS_DA_FICHA), ...linhasDaLei(p)].map((l) => `<li>${icone(l.icone)}<span>${l.html}</span></li>`).join('\n    ')}
  </ul>
</form>`;
}

/** O cartão de uma peça (o cartão inteiro leva à ficha; não compra). */
export function cartao(p, { classe = 'cartao', sizes = '(min-width: 1100px) 300px, (min-width: 700px) 33vw, 50vw', segunda = false, categoriaVisivel = false } = {}) {
  const f2 = segunda && p.fotos[1] ? `<span class="${classe}__foto2">${foto(p.fotos[1], { alt: '', sizes })}</span>` : '';
  return `<article class="${classe}">
  <div class="${classe}__foto">${foto(p.fotos[0], { sizes })}${f2}</div>
  <div class="${classe}__texto">
    ${categoriaVisivel ? `<span class="${classe}__cat">${esc(categoria(p.categoria).nome)}</span>` : ''}
    <h3 class="${classe}__nome"><a href="${urlPeca(p)}">${esc(p.nome)}</a></h3>
    ${preco(p, { curto: true })}
  </div>
</article>`;
}

/** A galeria da ficha: a fotografia grande e as miniaturas (ou só a grande, se houver uma). */
export function galeria(p, { classe = 'galeria', sizes = '(min-width: 900px) 50vw, 100vw' } = {}) {
  const principal = foto(p.fotos[0], { sizes, prioridade: true, atributos: 'data-principal' });
  if (p.fotos.length < 2) return `<div class="${classe}" data-galeria><div class="${classe}__principal">${principal}</div></div>`;
  const minis = p.fotos.map((f, i) => `<button type="button" class="${classe}__mini" data-foto data-src="${fotoUrl(f, 720)}" data-srcset="${srcsetDe(f)}" data-alt="${esc(foto(f).match(/alt="([^"]*)"/)[1])}" aria-label="Fotografia ${i + 1} de ${p.fotos.length}" aria-current="${i === 0}">${foto(f, { alt: '', sizes: '96px' })}</button>`).join('');
  return `<div class="${classe}" data-galeria>
  <div class="${classe}__principal">${principal}</div>
  <div class="${classe}__minis">${minis}</div>
</div>`;
}

/** Uma fotografia quadrada mostra-se quadrada: a 4:5 perdia os lados (as pegas das canecas, uma das estatuetas). */
const quadrada = (f) => { const { w, h } = tamanhoDe(f); return Math.abs(w / h - 1) < 0.04; };

/** As fotografias todas, umas por baixo das outras (proposta B) ou numa grelha (proposta C). */
export function fotosTodas(p, { classe = 'fotos', sizes = '(min-width: 900px) 55vw, 100vw' } = {}) {
  return `<div class="${classe}" data-carrossel-caixa>
  <div class="${classe}__lista" data-carrossel>${p.fotos.map((f, i) => `<div class="${classe}__item${quadrada(f) ? ` ${classe}__item--quadrada` : ''}">${foto(f, { sizes, prioridade: i === 0 })}</div>`).join('')}</div>
  ${p.fotos.length > 1 ? `<div class="${classe}__pontos" aria-hidden="true">${p.fotos.map((_, i) => `<span data-ponto aria-current="${i === 0}"></span>`).join('')}</div>` : ''}
</div>`;
}

/** As migalhas da ficha (só na ficha). */
export function migalhas(p, classe = 'migalhas') {
  const c = categoria(p.categoria);
  return `<nav class="${classe}" aria-label="Estás aqui"><ol>
  <li><a href="${url('/pecas/')}">Peças</a></li>
  <li><a href="${url(`/pecas/${c.id}/`)}">${esc(c.nome)}</a></li>
  <li aria-current="page">${esc(p.nome)}</li>
</ol></nav>`;
}

/** O corpo da página do pedido (a lista desenha-se no browser; sem JavaScript diz para escrever no WhatsApp). */
export function pedidoCorpo({ classe = 'pedido', titulo = 'O teu pedido' } = {}) {
  return `<section class="${classe}" data-pedido data-estado="vazio">
  <header class="${classe}__topo">
    <h1>${esc(titulo)}</h1>
    <p class="${classe}__frase">Revê as peças e envia o pedido pelo WhatsApp. Respondemos com o preço, o prazo e o desenho para aprovares.</p>
  </header>
  <div class="${classe}__vazio" data-pedido-vazio>
    <p>Ainda não escolheste nenhuma peça.</p>
    <a class="botao botao--principal" href="${url('/pecas/')}">${icone('seta')}<span>Ver as peças</span></a>
  </div>
  <div class="${classe}__cheio" data-pedido-cheio hidden>
    <ol class="${classe}__lista" data-pedido-lista></ol>
    <div class="${classe}__fim">
      <fieldset class="grupo grupo--entrega"${modosDeEntrega().length ? '' : ' hidden'}>
        <legend>Como queres receber?</legend>
        <div class="pastilhas">
          ${modosDeEntrega().map((m, i) => `<label class="pastilha"><input type="radio" name="entrega" value="${esc(m)}"${i === 0 ? ' checked' : ''}><span>${esc(m)}</span></label>`).join('\n          ')}
        </div>
      </fieldset>
      <div class="campo">
        <label for="p-nome">O teu nome <span class="campo__op">(opcional)</span></label>
        <input id="p-nome" name="p-nome" type="text" maxlength="60" autocomplete="name">
      </div>
      <a class="botao botao--whatsapp ${classe}__enviar" data-enviar href="#" rel="noopener" target="_blank">${icone('whatsapp')}<span>Enviar o pedido pelo WhatsApp</span></a>
      <p class="${classe}__nota">Abre o WhatsApp com o pedido já escrito. Se a peça levar fotografia, envia-a a seguir, na mesma conversa.</p>
      <p class="${classe}__nota">As peças feitas com a tua fotografia, nome ou texto não têm os 14 dias para desistir; as outras têm. <a href="${url('/termos/')}">Termos e condições</a></p>
    </div>
  </div>
  <noscript><p>Para fazer o pedido, <a href="https://wa.me/${MARCA.whatsapp}">escreve-nos no WhatsApp</a>.</p></noscript>
</section>`;
}

/** Os passos de «Como encomendar» (só nessa página, nunca no início). */
export const passosHtml = (classe = 'passos') => `<ol class="${classe}">${ENCOMENDAR.passos.map((s) => `<li><strong>${esc(s.t)}</strong><span>${s.html}</span></li>`).join('')}</ol>`;

/** As maneiras de receber que a Joana tem (content/site.json, pedido): «Envio pelos CTT», «Entrega em mãos». */
export const modosDeEntrega = () => [ENCOMENDAR.envio ? 'Envio pelos CTT' : '', ENCOMENDAR.maos ? 'Entrega em mãos' : ''].filter(Boolean);
/** As mesmas, numa linha (o rodapé). */
export const entregasCurto = () => (ENCOMENDAR.envio && ENCOMENDAR.maos ? 'Envio CTT ou em mãos' : ENCOMENDAR.envio ? 'Envio pelos CTT' : ENCOMENDAR.maos ? 'Entrega em mãos' : '');
