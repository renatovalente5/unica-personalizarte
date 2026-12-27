// O site da ÚNICA (as três propostas usam este ficheiro): o pedido guardado no browser e o envio pelo WhatsApp,
// as escolhas da ficha, a galeria, o menu, as filas que deslizam, os separadores que trocam no sítio e a barrinha
// das propostas a sair no fim da página. Sem dependências.
/* As visitas do site: a página e de onde se veio, sem cookies nem nada guardado no browser. Recarregar ou voltar atrás não é outra visita. */
try { if (!navigator.webdriver) navigator.sendBeacon('/visita', JSON.stringify({ c: location.pathname, o: /^(reload|back_forward)$/.test((performance.getEntriesByType('navigation')[0] || {}).type) ? location.hostname : document.referrer ? new URL(document.referrer).hostname : '' })); } catch (e) { /* contar nunca estraga a página */ }

(() => {
  const H = document.documentElement;
  const BASE = H.dataset.base || '';
  const WA = H.dataset.wa || '';
  const CHAVE = 'unica:pedido';
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (v) => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const euros = (n) => (Number.isInteger(n) ? `${n} €` : `${n.toFixed(2).replace('.', ',')} €`);

  // ——— as peças (pecas.json desta proposta, pedido uma vez) ———
  let pedidoPecas = null;
  const lerPecas = () => (pedidoPecas ||= fetch(BASE + '/pecas.json').then((r) => r.json()).catch(() => []));

  // ——— o pedido: [{ id, ops: [[rótulo, valor], …], n }] ———
  const ler = () => { try { const l = JSON.parse(localStorage.getItem(CHAVE) || '[]'); return Array.isArray(l) ? l : []; } catch { return []; } };
  const gravar = (l) => { try { localStorage.setItem(CHAVE, JSON.stringify(l)); } catch { /* sem armazenamento */ } contar(); };
  const total = (l = ler()) => l.reduce((s, x) => s + (x.n || 0), 0);
  function contar() {
    const n = total();
    for (const el of $$('[data-pedido-n]')) { el.textContent = n; el.hidden = n === 0; }
    for (const a of $$('[data-pedido-link]')) a.setAttribute('aria-label', n ? `O teu pedido, ${n} ${n === 1 ? 'peça' : 'peças'}` : 'O teu pedido, vazio');
  }
  const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  function juntar(id, ops, n) {
    const l = ler();
    const x = l.find((i) => i.id === id && igual(i.ops, ops));
    if (x) x.n = Math.min(50, x.n + n); else l.push({ id, ops, n });
    gravar(l);
  }
  window.addEventListener('storage', (e) => { if (e.key === CHAVE) { contar(); desenharPedido(); } });

  // ——— aviso de «juntaste ao pedido» ———
  let tempo;
  function avisar(html) {
    let a = $('.aviso-pedido');
    if (!a) {
      a = document.createElement('div');
      a.className = 'aviso-pedido';
      a.setAttribute('role', 'status');
      document.body.appendChild(a);
    }
    a.innerHTML = html;
    a.classList.add('aviso-pedido--ver');
    clearTimeout(tempo);
    tempo = setTimeout(() => a.classList.remove('aviso-pedido--ver'), 5000);
  }

  // ——— a ficha: as escolhas, a quantidade e juntar ao pedido ———
  for (const f of $$('form[data-peca]')) {
    const qtd = $('[data-qtd-valor]', f);
    let n = 1;
    f.addEventListener('click', (e) => {
      const b = e.target.closest('[data-qtd]');
      if (!b) return;
      n = Math.max(1, Math.min(50, n + Number(b.dataset.qtd)));
      if (qtd) qtd.textContent = n;
    });
    f.addEventListener('change', (e) => {
      const r = e.target;
      if (r.type !== 'radio') return;
      const g = r.closest('[data-grupo]');
      const s = g && $('[data-escolha]', g);
      if (s) s.textContent = r.value;
    });
    f.addEventListener('submit', (e) => {
      e.preventDefault();
      const ops = [];
      const vistos = new Set();
      for (const el of $$('input, select, textarea', f)) {
        if (!el.name || !el.name.startsWith('o-') || vistos.has(el.name)) continue;
        let v = '';
        if (el.type === 'radio') {
          vistos.add(el.name);
          const c = $(`input[name="${CSS.escape(el.name)}"]:checked`, f);
          v = c ? c.value : '';
        } else v = (el.value || '').trim().replace(/\s+/g, ' ');
        if (v) ops.push([el.dataset.rotulo || '', v]);
      }
      juntar(f.dataset.peca, ops, n);
      avisar(`<svg class="icone" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg><span>Juntaste ao pedido: <strong>${esc(f.dataset.nome)}</strong>${n > 1 ? ` × ${n}` : ''}</span><a href="${BASE}/pedido/">Ver o pedido</a>`);
      // a ficha volta ao início para a próxima peça
      f.reset();
      $$('[data-escolha]', f).forEach((s) => { s.textContent = ''; });
      n = 1;
      if (qtd) qtd.textContent = '1';
    });
  }

  // ——— a página do pedido ———
  const caixa = $('[data-pedido]');
  let estado = null;
  async function desenharPedido() {
    if (!caixa) return;
    const pecas = await lerPecas();
    const porId = Object.fromEntries(pecas.map((p) => [p.id, p]));
    const l = ler().filter((x) => porId[x.id]);
    caixa.dataset.estado = l.length ? 'cheio' : 'vazio';
    $('[data-pedido-vazio]', caixa).hidden = l.length > 0;
    $('[data-pedido-cheio]', caixa).hidden = l.length === 0;
    const lista = $('[data-pedido-lista]', caixa);
    lista.innerHTML = l.map((x, i) => {
      const p = porId[x.id];
      const precoTxt = typeof p.preco === 'number' ? `${p.desde ? 'desde ' : ''}${euros(p.preco)}` : 'preço no orçamento';
      // uma escolha que já diz o preço («Grande (desde 50 €)») não fica ao lado do preço da peça («desde 40 €»)
      const escolhaComPreco = x.ops.some(([, v]) => /\d\s*€/.test(v));
      return `<li class="linha-pedido">
  <a class="linha-pedido__foto" href="${esc(p.url)}" tabindex="-1" aria-hidden="true"><img src="${esc(p.foto)}" alt="" width="84" height="105" loading="lazy"></a>
  <div class="linha-pedido__texto">
    <a class="linha-pedido__nome" href="${esc(p.url)}">${esc(p.nome)}</a>
    <ul class="linha-pedido__ops">${x.ops.map(([r, v]) => `<li>${r ? `${esc(r)}: ` : ''}${esc(v)}</li>`).join('')}${escolhaComPreco ? '' : `<li>${esc(precoTxt)}</li>`}</ul>
  </div>
  <div class="linha-pedido__acoes">
    <div class="linha-pedido__qtd" role="group" aria-label="Quantidade de ${esc(p.nome)}">
      <button type="button" data-menos="${i}" aria-label="Menos uma">−</button>
      <output aria-live="polite">${x.n}</output>
      <button type="button" data-mais="${i}" aria-label="Mais uma">+</button>
    </div>
    <button type="button" class="linha-pedido__tirar" data-tirar="${i}">Tirar</button>
  </div>
</li>`;
    }).join('');
    estado = { l, porId };
    atualizarEnvio();
  }
  // a mensagem do WhatsApp (sem redesenhar a lista: um redesenho ao sair do campo do nome comia o toque seguinte)
  function atualizarEnvio() {
    const a = $('[data-enviar]', caixa);
    if (!a || !estado) return;
    const { l, porId } = estado;
    const entrega = $('input[name="entrega"]:checked', caixa)?.value || '';
    const nome = ($('#p-nome', caixa)?.value || '').trim();
    const linhas = [];
    l.forEach((x, i) => {
      const p = porId[x.id];
      linhas.push(`${i + 1}) ${p.nome} × ${x.n}`);
      for (const [r, v] of x.ops) linhas.push(`   – ${r ? `${r}: ` : ''}${v}`);
    });
    const texto = [
      'Olá! Quero fazer este pedido:',
      '',
      ...linhas,
      '',
      entrega ? `Entrega: ${entrega}` : '',
      nome ? `Nome: ${nome}` : '',
      '',
      'Se for preciso fotografia, envio-a aqui na conversa. Podem dizer-me o preço e o prazo?',
      '',
      // as condições vão na conversa, que é o que fica com quem compra (DL 24/2014, art. 6.º)
      `Condições: ${new URL(`${BASE}/termos/`, location.href).href}`,
    ].filter((x, i, arr) => !(x === '' && (i === 0 || arr[i - 1] === ''))).join('\n');
    a.href = `https://wa.me/${WA}?text=${encodeURIComponent(texto)}`;
  }
  if (caixa) {
    caixa.addEventListener('click', async (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      const l = ler();
      if (b.dataset.mais != null) { const x = l[+b.dataset.mais]; if (x) x.n = Math.min(50, x.n + 1); }
      else if (b.dataset.menos != null) { const i = +b.dataset.menos; if (l[i]) { l[i].n -= 1; if (l[i].n <= 0) l.splice(i, 1); } }
      else if (b.dataset.tirar != null) l.splice(+b.dataset.tirar, 1);
      else return;
      // a lista redesenha-se: o foco volta ao mesmo botão da mesma linha; se a linha saiu, ao da seguinte (ou da
      // última); sem linhas, ao «Ver as peças» (antes ia para o início da página e quem usa o teclado perdia o sítio)
      const tipo = b.dataset.mais != null ? 'mais' : b.dataset.menos != null ? 'menos' : 'tirar';
      const i = Number(b.dataset[tipo]);
      const tinhaFoco = document.activeElement === b;
      gravar(l);
      await desenharPedido();
      if (!tinhaFoco) return;
      const iguais = $$(`[data-${tipo}]`, caixa);
      (iguais[Math.min(i, iguais.length - 1)] || $('[data-pedido-vazio] a', caixa))?.focus();
    });
    caixa.addEventListener('change', (e) => { if (e.target.name === 'entrega' || e.target.id === 'p-nome') atualizarEnvio(); });
    caixa.addEventListener('input', (e) => { if (e.target.id === 'p-nome') atualizarEnvio(); });
    desenharPedido();
  }

  // ——— galeria: miniaturas que trocam a fotografia grande ———
  for (const g of $$('[data-galeria]')) {
    const principal = $('[data-principal]', g);
    g.addEventListener('click', (e) => {
      const b = e.target.closest('[data-foto]');
      if (!b || !principal) return;
      principal.src = b.dataset.src;
      principal.srcset = b.dataset.srcset || '';
      principal.alt = b.dataset.alt || '';
      $$('[data-foto]', g).forEach((x) => x.setAttribute('aria-current', String(x === b)));
    });
  }
  // carrossel com pontos (fotografias da ficha nas propostas B e C, no telemóvel)
  for (const c of $$('[data-carrossel]')) {
    const itens = $$(':scope > *', c);
    const pontos = $$('[data-ponto]', c.parentElement);
    if (!pontos.length) continue;
    const io = new IntersectionObserver((es) => {
      for (const e of es) {
        if (e.intersectionRatio < 0.6) continue;
        const i = itens.indexOf(e.target);
        pontos.forEach((p, k) => p.setAttribute('aria-current', String(k === i)));
      }
    }, { root: c, threshold: [0.6] });
    itens.forEach((i) => io.observe(i));
  }

  // ——— filas que deslizam, com setas no computador ———
  for (const f of $$('[data-fila]')) {
    const cx = f.closest('[data-fila-caixa]');
    if (!cx) continue;
    const ant = $('[data-fila-ant]', cx);
    const seg = $('[data-fila-seg]', cx);
    const passo = () => Math.max(240, f.clientWidth * 0.8);
    const ver = () => {
      if (ant) ant.disabled = f.scrollLeft < 8;
      if (seg) seg.disabled = f.scrollLeft + f.clientWidth >= f.scrollWidth - 8;
    };
    ant?.addEventListener('click', () => f.scrollBy({ left: -passo(), behavior: 'smooth' }));
    seg?.addEventListener('click', () => f.scrollBy({ left: passo(), behavior: 'smooth' }));
    f.addEventListener('scroll', ver, { passive: true });
    addEventListener('resize', ver);
    ver();
  }

  // ——— o menu (gaveta) ———
  const gaveta = $('[data-gaveta]');
  const abrir = $('[data-menu-abrir]');
  if (gaveta && abrir) {
    abrir.addEventListener('click', () => { gaveta.showModal(); abrir.setAttribute('aria-expanded', 'true'); });
    gaveta.addEventListener('close', () => abrir.setAttribute('aria-expanded', 'false'));
    $('[data-menu-fechar]', gaveta)?.addEventListener('click', () => gaveta.close());
    gaveta.addEventListener('click', (e) => { if (e.target === gaveta) gaveta.close(); });
  }

  // ——— separadores das peças: trocam só o painel, sem subir a página ———
  const sep = $('[data-separadores]');
  const painel = $('[data-painel]');
  if (sep && painel && window.fetch && history.pushState) {
    const trocar = async (href, empurrar) => {
      try {
        const r = await fetch(href);
        if (!r.ok) throw new Error(r.status);
        const html = await r.text();
        const doc = new DOMParser().parseFromString(html, 'text/html');
        const novo = $('[data-painel]', doc);
        if (!novo) throw new Error('sem painel');
        painel.innerHTML = novo.innerHTML;
        for (const t of ['.pagina__topo', '.loja__topo']) { const a = $(t), b = $(t, doc); if (a && b) a.innerHTML = b.innerHTML; }
        const alvo = new URL(href, location.href).pathname;
        for (const a of $$('a', sep)) {
          if (new URL(a.href, location.href).pathname === alvo) a.setAttribute('aria-current', 'page');
          else a.removeAttribute('aria-current');
        }
        document.title = doc.title;
        if (empurrar) history.pushState({ painel: true }, '', href);
        // escolhido a meio da lista (a lista encolhe e a página ficava no fim, às vezes só com o rodapé à vista):
        // sobe até ao título do tipo escolhido; perto do topo não mexe (é para isso que troca no sítio)
        const topo = $('.pagina__topo') || $('.loja__topo') || painel;
        const cabecalho = $('.topo')?.offsetHeight || 0;
        const y = topo.getBoundingClientRect().top;
        if (y < cabecalho) window.scrollTo({ top: Math.max(0, y + scrollY - cabecalho - 12), behavior: 'instant' });
      } catch { location.href = href; }
    };
    sep.addEventListener('click', (e) => {
      const a = e.target.closest('a');
      if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      trocar(a.href, true);
    });
    addEventListener('popstate', () => trocar(location.href, false));
  }

  // ——— os fixos (barrinha das propostas e o aviso) saem quando o fim do rodapé lhes chega ———
  const fixos = $$('.propostas');
  const ultima = () => $('.rodape__base') || $('footer');
  function noFim() {
    const u = ultima();
    if (!u) return;
    const r = u.getBoundingClientRect();
    for (const f of fixos) {
      const topoDescanso = innerHeight - f.offsetHeight - 14;
      f.classList.toggle('no-fim', r.bottom > topoDescanso - 4 && r.top < innerHeight);
    }
  }
  if (fixos.length) {
    addEventListener('scroll', noFim, { passive: true });
    addEventListener('resize', noFim);
    if (window.ResizeObserver) new ResizeObserver(noFim).observe(document.body);
    noFim();
  }

  // ——— o cabeçalho encolhe um pouco ao descer: depois dos 120 px, e só volta abaixo dos 40 (a banda, 80 px, é maior
  // do que a altura que ele devolve à página, 18 px: no fim de uma página curta nunca fica a pulsar). Decide também ao
  // chegar (recarregar repõe a posição sem «scroll») e só anima depois de esse estado estar pintado ———
  if ($('.topo')) {
    let pequeno = false;
    const decidir = () => {
      const p = pequeno ? scrollY > 40 : scrollY > 120;
      if (p !== pequeno) H.classList.toggle('topo-pequeno', (pequeno = p));
    };
    decidir();
    addEventListener('scroll', decidir, { passive: true });
    document.addEventListener('visibilitychange', decidir);
    addEventListener('pageshow', () => {
      decidir();
      requestAnimationFrame(() => requestAnimationFrame(() => H.classList.add('topo-armado')));
    });
  }

  const menosMovimento = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ——— a capa: as fotografias das peças, umas a seguir às outras (a Joana pediu-as no lugar do vídeo, 30 nov 2026).
  // Só a 1.ª vem com a página; cada uma das outras carrega um pouco antes da sua vez (a do lado do servidor traz
  // data-src/data-srcset). Sem botões por cima (como no vídeo). Quem pediu menos movimento fica com a 1.ª; fora do
  // ecrã, ou com o separador escondido, pára ———
  const capa = $('[data-capa-fotos]');
  if (capa && !menosMovimento) {
    const slides = $$('.capa__foto', capa);
    const carregar = (s) => {
      const img = $('img', s);
      if (img && img.dataset.srcset) { img.srcset = img.dataset.srcset; img.src = img.dataset.src; delete img.dataset.srcset; delete img.dataset.src; }
      return img;
    };
    const pronta = (img) => !img || (img.complete && img.naturalWidth > 0);
    let i = 0;
    let relogio = null;
    let visivel = true;
    const MOSTRA = 4200;
    const passar = () => {
      const seguinte = (i + 1) % slides.length;
      const img = carregar(slides[seguinte]);
      // se a seguinte ainda não chegou, espera por ela (nunca se mostra um quadro vazio)
      if (!pronta(img)) { img.addEventListener('load', () => { if (relogio) { clearTimeout(relogio); relogio = setTimeout(passar, 400); } }, { once: true }); relogio = setTimeout(passar, 1500); return; }
      const antes = slides[i];
      antes.classList.remove('esta');
      antes.classList.add('saiu');
      slides[seguinte].classList.add('esta');
      setTimeout(() => antes.classList.remove('saiu'), 1300);
      i = seguinte;
      carregar(slides[(i + 1) % slides.length]);
      relogio = setTimeout(passar, MOSTRA);
    };
    const andar = () => { if (!relogio && visivel && !document.hidden && slides.length > 1) relogio = setTimeout(passar, MOSTRA); };
    const parar = () => { clearTimeout(relogio); relogio = null; };
    if (slides.length > 1) {
      addEventListener('load', () => { carregar(slides[1]); andar(); }, { once: true });
      if (document.readyState === 'complete') { carregar(slides[1]); andar(); }
      if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => { visivel = e.isIntersecting; if (visivel) andar(); else parar(); }).observe(capa);
      document.addEventListener('visibilitychange', () => (document.hidden ? parar() : andar()));
    }
  }

  // ——— o vídeo do processo (a máquina a bordar), sem botão: só carrega e anda quando está à vista; quem pediu menos
  // movimento fica com o 1.º fotograma ———
  const video = $('[data-video] video');
  if (video && !menosMovimento && 'IntersectionObserver' in window) {
    new IntersectionObserver(([e]) => { if (e.isIntersecting) video.play()?.catch(() => {}); else video.pause(); }, { rootMargin: '200px 0px' }).observe(video);
  }

  // ——— os painéis presos ao lado (a ficha, o «Como encomendar», a fotografia da «Sobre»): o CSS prende-os pelo fundo
  // quando são mais altos do que o ecrã, e para isso precisa da altura deles (--alto) ———
  for (const el of $$('.ficha__info, .encomendar__info, .sobre__foto')) {
    const medir = () => el.style.setProperty('--alto', `${el.offsetHeight}px`);
    medir();
    if (window.ResizeObserver) new ResizeObserver(medir).observe(el);
  }

  contar();
})();

/* ——— assinatura-r-digital 1.3.1: vem de ~/Websites/_ferramentas/assinatura-r-digital; atualiza-se com o instalar.mjs de lá ——— */
/* No iPhone, por trás da barra do Safari via-se a cor da página, e a faixa parecia cortada. O Safari pinta essa zona com a cor do que estiver fixo no
   fundo do ecrã, mas não a lê enquanto a página ressalta no fim: por isso a cor entra mal o rodapé lá chega, numa tira de 12 px, e já está certa quando
   a faixa aparece. Por baixo da faixa vai mais um bocado da mesma cor, que só se vê no ressalto. Noutros programas do iPhone, sem essa zona, a tira só
   entra quando a faixa a tapa. O fundo da página não se muda, porque o Safari usa-o também na faixa da hora. Num rodapé em cartão não faz nada.
   Em todos os aparelhos, o <html> tem a classe assinatura-rd-rodape enquanto o rodapé está no ecrã, e assinatura-rd-vista enquanto está a faixa: com a
   primeira sai a barra de compra, com a segunda desviam-se os botões. O ponto e vírgula do princípio separa-o do que o site tiver antes. */
;(function () {
  var html = document.documentElement, faixa = document.querySelector('.assinatura-rd'), rodape, cedo, tira, cauda, fechada = false, posta = false, pressa = 0, toques, dedo, onde = 0, quando = 0, impulso = 0, largou = 0, calma;
  if (!faixa || !window.IntersectionObserver) return;
  rodape = faixa.closest('footer') || faixa;
  function diz(quem, classe) { new IntersectionObserver(function (es) { html.classList.toggle(classe, es[es.length - 1].isIntersecting); }).observe(quem); }
  diz(rodape, 'assinatura-rd-rodape'); diz(faixa, 'assinatura-rd-vista');
  if (!window.CSS || !CSS.supports('-webkit-touch-callout', 'none')) return;
  cedo = /iPhone.+Version\/(2[6-9]|[3-9]\d)\./.test(navigator.userAgent); // o Safari com a barra por cima da página: desde o iOS 26
  // a cor da faixa tal como se vê: o véu dela por cima do que tiver atrás
  function cor() {
    var soma = [0, 0, 0], falta = 1, e, c, n, k, i;
    for (e = faixa; falta > .001; e = e && e.parentElement) {
      c = e ? getComputedStyle(e).backgroundColor : 'rgb(255, 255, 255)';
      n = (c.match(/[\d.]+(?:e-?\d+)?/g) || []).map(Number); k = /^rgb/.test(c) ? 1 : /^color\(srgb /.test(c) ? 255 : 0;
      if (!k || n.length < 3) return '';
      if (n.length < 4) n[3] = 1;
      for (i = 0; i < 3; i++) soma[i] += n[i] * k * n[3] * falta;
      falta *= 1 - n[3];
    }
    return 'rgb(' + soma.map(Math.round).join(', ') + ')';
  }
  // entra na página e sai dela (display), e não só da vista: o Safari só torna a ler quando uma peça fixa entra ou sai
  function por(c) { tira.style.backgroundColor = c; tira.style.display = c ? 'block' : 'none'; }
  function ver() {
    // a faixa tem de fechar a página, de lado a lado. No Safari a tira entra já com 48 px de rodapé: com menos, via-se por baixo dos cantos redondos
    var f = faixa.getBoundingClientRect(), chao = rodape.getBoundingClientRect().top, c,
      fecha = f.bottom + scrollY >= html.scrollHeight - 1 && f.width >= html.clientWidth - 1,
      quer = fecha && (posta && pressa > 0 || (cedo ? chao - pressa * 120 : f.top) <= innerHeight - (cedo ? 48 : 12) + .5); // depois de entrar, fica enquanto a página descer: há notícias mal medidas, e a cor piscava
    if (fecha === fechada && quer === posta) return;
    c = fecha ? cor() : '';
    cauda.style.color = c; cauda.style.display = c ? 'block' : 'none'; // a cauda está sempre posta: a meio de um impulso, o Safari já não a mostrava a tempo
    if (quer !== posta) {
      html.classList.toggle('assinatura-rd-rodape', quer || chao < innerHeight); // já, e não quando o observador avisar: a barra de compra tem de largar o sítio antes de o Safari ler
      por(quer ? c : '');
    }
    fechada = fecha; posta = quer;
  }
  function peca(nome) { var e = document.createElement('i'); e.className = 'assinatura-rd__' + nome; e.setAttribute('aria-hidden', 'true'); return faixa.appendChild(e); }
  tira = peca('tira'); cauda = peca('cauda'); por(''); cauda.style.display = 'none';
  new IntersectionObserver(ver, { threshold: [0, .1, .2, .3, .4, .5, .6, .7, .8, .9, 1] }).observe(rodape);
  addEventListener('resize', ver);
  // Enquanto encolhe a barra dele, o Safari só diz por onde vai a página de 100 em 100 ms. Num rodapé curto, com um impulso forte, a primeira notícia já
  // vinha do ressalto, tarde demais para ele ler. Por isso conta-se com a pressa do dedo, em px por ms: se o rodapé lá chega antes da notícia seguinte,
  // a cor entra já. Se afinal a página parar antes, sai. Logo depois de levantar o dedo vale a pressa dele: as primeiras notícias ainda vêm atrasadas
  function corre(v) { pressa = Math.max(0, Math.min(v, 12)); ver(); clearTimeout(calma); calma = setTimeout(function () { pressa = 0; if (!toques) dedo = false; ver(); }, 200); }
  addEventListener('scroll', function () {
    var t = performance.now(), v = (scrollY - onde) / Math.max(16, Math.min(t - quando, 100));
    onde = scrollY; quando = t;
    if (dedo && v) corre(t - largou < 200 ? Math.max(v, impulso) : v); else ver();
  }, { passive: true });
  if (cedo) ['touchstart', 'touchmove', 'touchend', 'touchcancel'].forEach(function (nome, i) {
    addEventListener(nome, function (e) {
      var a;
      if (i < 1) { toques = []; dedo = true; impulso = 0; }
      if (i < 2) { toques = (toques || []).concat([[e.timeStamp, e.touches[0].screenY]]).slice(-4); return; }
      a = toques; toques = null; largou = performance.now();
      if (i < 3 && a && a[1]) impulso = (a[0][1] - a[a.length - 1][1]) / Math.max(16, e.timeStamp - a[0][0]);
      dedo = impulso > .3; // um toque num link não é impulso: o salto que se segue é da própria página
      if (dedo) corre(impulso);
    }, { passive: true });
  });
  // acabou de sair o que estava fixo por cima (a barra de compra, o aviso dos cookies): a tira torna a entrar, para o Safari a ler
  addEventListener('transitionend', function (e) {
    if (posta && e.target.nodeType === 1 && getComputedStyle(e.target).position === 'fixed') { por(''); tira.getBoundingClientRect(); por(cor()); }
  });
})();
/* ——— fim da assinatura-r-digital ——— */
