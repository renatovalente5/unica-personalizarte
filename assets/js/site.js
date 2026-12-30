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

/* ——— assinatura-r-digital 1.5.0: vem de ~/Websites/_ferramentas/assinatura-r-digital; atualiza-se com o instalar.mjs de lá ——— */
/* No iPhone, por trás da barra do Safari vê-se a página até ao fundo do ecrã; por baixo do fim dela, só a cor de fundo da página: a faixa parecia cortada.
   Ao chegar devagar, o fundo da página passa a ser o da faixa, e a cor de sempre fica por cima dele, numa imagem lisa: à vista não muda nada, e por baixo
   da faixa a cor segue. Mas o Safari mostra o fundo em tudo o que ainda não pintou, e mudá-lo obriga-o a pintar tudo: num impulso, o ecrã ficava escuro 0,1 s.
   Por isso, num impulso até ao fim, e com a página parada nele, a cor vem de uma tira fixa de 12 px, que o Safari estica até ao fundo do ecrã.
   Nos outros programas do iPhone, e com ele deitado, em que os lados também mostram o fundo, há só a tira, que entra quando a faixa a tapa. Por baixo da
   faixa vai mais um bocado da mesma cor, que só se vê no ressalto. Num rodapé em cartão não faz nada.
   Em todos os aparelhos, o <html> tem a classe assinatura-rd-rodape enquanto o rodapé está no ecrã, e assinatura-rd-vista enquanto está a faixa: com a
   primeira sai a barra de compra, com a segunda desviam-se os botões. O ponto e vírgula do princípio separa-o do que o site tiver antes. */
;(function () {
  var html = document.documentElement, body = document.body, faixa = document.querySelector('.assinatura-rd'), rodape, safari, tira, cauda, cimo, pagina = '', escrito, fechada = false, posta = false, dentro = false,
    suja = false, olhou = -1e3, prazo = 0, vez, desce = false, calmo = true, pressa = 0, sobe = 0, toques, andou, dedo, passos = [[0, 0]], seguidas = 0, impulso = 0, partida = 0, tocou = 0, entrada = 0, vem, calma,
    capa, menu, corDoMenu, atento, quadro, espera;
  if (!faixa || !window.IntersectionObserver) return;
  rodape = faixa.closest('footer') || faixa;
  function diz(quem, classe) { new IntersectionObserver(function (es) { html.classList.toggle(classe, es[es.length - 1].isIntersecting); }).observe(quem); }
  diz(faixa, 'assinatura-rd-vista');
  if (!window.CSS || !CSS.supports('-webkit-touch-callout', 'none')) return diz(rodape, 'assinatura-rd-rodape'); // no iPhone é o ver() que a põe
  safari = /iPhone.+Version\/(2[6-9]|[3-9]\d)\./.test(navigator.userAgent); // o Safari com a barra por cima da página: desde o iOS 26
  // a cor de um elemento tal como se vê: o véu dele por cima do que tiver atrás
  function cor(e) {
    var soma = [0, 0, 0], falta = 1, c, n, k, i;
    for (; falta > .001; e = e && e.parentElement) {
      c = e === body && pagina || (e ? getComputedStyle(e).backgroundColor : 'rgb(255, 255, 255)');
      n = (c.match(/[\d.]+(?:e-?\d+)?/g) || []).map(Number); k = /^rgb/.test(c) ? 1 : /^color\(srgb /.test(c) ? 255 : 0;
      if (!k || n.length < 3) return '';
      if (n.length < 4) n[3] = 1;
      for (i = 0; i < 3; i++) soma[i] += n[i] * k * n[3] * falta;
      falta *= 1 - n[3];
    }
    return 'rgb(' + soma.map(Math.round).join(', ') + ')';
  }
  // o que está preso a uma altura do ecrã, de lado a lado: é a meio dela que o Safari lê
  function largo(e) { return e.offsetWidth >= innerWidth * .9; }
  function preso(e) { return largo(e) && /fixed|sticky/.test(getComputedStyle(e).position); }
  function presoEm(y) { for (var e = document.elementFromPoint(innerWidth / 2, y); e; e = e.parentElement) if (e !== tira && preso(e)) return e; }
  // A faixa da hora é ele que a pinta, com a cor do que estiver preso no cimo. Mas se essa cor for meio transparente, ou se houver desfoque, entra nela a do
  // fundo da página: enquanto essa for a da faixa, uma peça que não se vê, por cima do cabeçalho, dá-lhe a cor que lá estava. Por baixo de um menu aberto, não.
  // Num cabeçalho sem cor nenhuma ele não a pinta (vê-se a página a passar), e a peça não entra
  function doCimo() {
    var e = document.elementFromPoint(innerWidth / 2, 4), z = 'auto', turva, c, s;
    if (!presoEm(4)) e = [].find.call(document.querySelectorAll('header'), function (h) { var r = h.getBoundingClientRect(); return preso(h) && r.top < 4 && r.bottom > 4; }); // não se deixa tocar
    for (;; e = e.parentElement) {
      if (!e || e === body) return;
      s = getComputedStyle(e);
      if ((s.backdropFilter || s.webkitBackdropFilter || 'none') !== 'none') turva = true;
      else if (!c && largo(e) && !/, 0\)$/.test(s.backgroundColor)) c = e;
      if ((turva || c) && preso(e)) break;
    }
    if (!turva && /^rgb\(/.test(getComputedStyle(c).backgroundColor)) return;
    cimo.style.backgroundColor = cor(turva ? body : c);
    for (; e; e = e.parentElement) if ((s = getComputedStyle(e).zIndex) !== 'auto') z = s;
    cimo.style.zIndex = z; cimo.style.display = 'block';
  }
  // Por baixo do fim da página o Safari mostra a cor do <body> por cima da do <html>, e às imagens não liga: por isso a cor de sempre passa a imagem, no
  // <html>, que fica atrás de tudo
  function fundo(c) {
    var i = getComputedStyle(html).backgroundImage, d = c && cor(body), h = html.style, b = body.style;
    if (!c === !pagina || c && !d) return;
    cimo.style.display = 'none';
    if (c) { doCimo(); escrito = [h.backgroundColor, h.backgroundImage, b.backgroundColor]; }
    pagina = d;
    h.backgroundColor = c || escrito[0]; b.backgroundColor = c ? 'transparent' : escrito[2];
    h.backgroundImage = c ? (i === 'none' ? '' : i + ', ') + 'linear-gradient(' + d + ', ' + d + ')' : escrito[1];
  }
  // A tira entra na página e sai dela (display), e não só da vista: o Safari só torna a ler o que está fixo na borda de baixo quando uma peça fixa entra ou sai
  function por(c) {
    tira.style.display = 'none';
    if (!c) return;
    tira.getBoundingClientRect(); tira.style.backgroundColor = c; tira.style.display = 'block';
  }
  function presa() { return !!presoEm(innerHeight - 4); }
  // Uma barra de compra ou um aviso que saem a deslizar continuam a existir, e o Safari guardava a cor deles por trás da barra dele. Com o sítio livre, e fora
  // do ressalto (onde não lê), a tira entra um instante com a cor do que lá está a passar e sai: ele larga a cor, e torna a ver-se a página. Se ela for a
  // caminho do fim num impulso, espera: a tira vai entrar para ficar, e faz o mesmo
  function larga() {
    cancelAnimationFrame(vez); if (!posta) por(''); prazo = performance.now() + 2000;
    vez = requestAnimationFrame(function tenta() {
      if (!dentro || posta) return;
      if (presa() || pressa > 4 && entrada < 1 / 0 || scrollY > html.scrollHeight - innerHeight + .5) { if (performance.now() < prazo) vez = requestAnimationFrame(tenta); return; }
      por(cor([faixa, rodape].filter(function (e) { return e.getBoundingClientRect().top < innerHeight + 30; })[0] || body));
      vez = requestAnimationFrame(function () { if (posta) return; por(''); suja = presa(); if (suja) vez = requestAnimationFrame(tenta); });
    });
  }
  // De pé, no Safari, de onde vem a cor: 1 do fundo da página, 2 da tira, 0 de lado nenhum. Até 4 px por ms é o fundo, que só muda com o rodapé a entrar (ou
  // um pouco antes, se ele for baixo): o que aparece por pintar enquanto o Safari pinta tudo outra vez já é o rodapé, e não a página clara
  function sitio(falta, vista, ressalta) {
    var ja = posta ? 2 : pagina ? 1 : 0, livre = scrollY > 0 || !scrollY && (calmo || desce); // em cima, ao puxar a página para baixo, também se vê o fundo
    if (ressalta) return ja || 1; // aqui o Safari não lê a tira: não se troca nada
    if (calmo) return falta > 160 ? 0 : falta > 1 && livre ? 1 : 2;
    if (desce) return ja || (pressa > 4 ? performance.now() > entrada ? 2 : 0 : vista || falta < pressa * 150 + 130 ? 1 : 0);
    // a subir devagar, já é o fundo; num impulso, é a tira até o fim da página sair de trás da barra
    return !ja || falta > 160 ? 0 : livre && sobe < (posta ? .5 : 2) ? 1 : falta < 120 ? 2 : 0;
  }
  function ver() {
    var f = faixa.getBoundingClientRect(), topo = rodape.getBoundingClientRect().top, alto = html.scrollHeight, dePe = safari && innerHeight > innerWidth, t = performance.now(), tapada = f.top <= innerHeight - 11.5, c,
      fecha = f.bottom + scrollY >= alto - 1 && f.width >= html.clientWidth - 1, // a faixa tem de fechar a página, de lado a lado
      lugar = !fecha ? 0 : dePe ? sitio(f.bottom - innerHeight, topo - pressa * 40 < innerHeight, scrollY > alto - innerHeight + .5) : tapada ? 2 : 0, quer = lugar > 1,
      entra = dePe && quer || topo - pressa * 120 < innerHeight && (dentro || !dePe || pressa <= 4 || entrada === 1 / 0); // com a tira a caminho, é quando ela entrar
    if (safari && !suja && (entra !== dentro || t - olhou > 250)) { olhou = t; suja = presa(); }
    if (entra !== dentro) { // já, e não quando o observador avisar: a barra de compra tem de largar o sítio antes de o Safari ler
      html.classList.toggle('assinatura-rd-rodape', dentro = entra);
      if (suja && entra) larga();
    }
    c = fecha ? cor(faixa) : '';
    fundo(lugar === 1 ? c : '');
    if (fecha !== fechada || quer !== posta) { cauda.style.color = c; cauda.style.display = c ? 'block' : 'none'; } // a cauda está sempre posta: a meio de um impulso, o Safari já não a mostrava a tempo
    fechada = fecha;
    if (quer === posta) return;
    posta = quer; por(quer ? c : '');
    if (safari && !quer) { suja = presa(); if (suja && dentro) larga(); }
  }
  function peca(nome, onde) { var e = document.createElement('i'); e.className = 'assinatura-rd__' + nome; e.setAttribute('aria-hidden', 'true'); e.style.display = 'none'; return onde.appendChild(e); }
  tira = peca('tira', faixa); cauda = peca('cauda', faixa); cimo = peca('cimo', body);
  new IntersectionObserver(ver, { threshold: [0, .1, .2, .3, .4, .5, .6, .7, .8, .9, 1] }).observe(rodape);
  addEventListener('resize', ver);
  // Num impulso forte, o Safari só diz por onde vai a página de 100 em 100 ms, ou menos vezes ainda: a primeira notícia já vinha do fim. Por isso conta-se com a
  // pressa e faz-se a conta às horas: um impulso a tantos px por ms ainda anda 499 vezes isso, sempre a abrandar. A tira entra com o rodapé, mas nunca mais de
  // 0,2 s nem menos de 0,11 s antes de a página chegar ao fim. Se afinal ela parar antes, volta tudo atrás; acabado de largar o dedo espera-se mais, que com o
  // telemóvel ocupado ela pode demorar a mexer-se
  function corre(v, largou) {
    var t = performance.now(), x, fim;
    function hora(d) { return d <= 0 ? t : d < x ? t + Math.log(x / (x - d)) * 499 : 1 / 0; } // a que horas já terá andado d px
    calmo = false; pressa = Math.max(0, Math.min(v, 12)); sobe = Math.max(0, -v); x = pressa * 499; fim = hora(faixa.getBoundingClientRect().bottom - innerHeight);
    entrada = Math.max(fim - 200, Math.min(fim - 110, hora(rodape.getBoundingClientRect().top - innerHeight)));
    ver(); clearTimeout(vem); clearTimeout(calma);
    if (entrada > t && entrada < t + 300) vem = setTimeout(ver, entrada - t + 5); // mais do que isto sem notícias é a página que ainda não arrancou
    calma = setTimeout(function () { clearTimeout(vem); calmo = true; pressa = sobe = 0; ver(); }, Math.abs(v) > 1 ? largou ? 1000 : 400 : 200);
  }
  // Sem dedo há pouco tempo, é a própria página que anda: ao deslizar, com um link do menu, avisa a cada desenho; um salto de uma vez só não tem pressa.
  // A pressa mede-se em 60 ms, ou na última notícia se vier de mais longe: entre duas seguidas, um atraso do telemóvel fazia-a parecer metade, ou o dobro.
  // Depois de um impulso do dedo há uma conta mais segura, que não depende das horas: por cada 499 px andados perdeu 1 px por ms. Vale a maior das duas
  addEventListener('scroll', function () {
    var t = performance.now(), u = passos[passos.length - 1], d = scrollY - u[1], w = impulso - (scrollY - partida) / 499, a, v;
    passos = passos.filter(function (x) { return x === u || t - x[0] < 60 && (u[1] - x[1]) * d > 0; }).concat([[t, scrollY]]);
    a = passos[0]; v = (scrollY - a[1]) / Math.max(16, Math.min(t - a[0], calmo ? 100 : 400)); // parada, não se sabe quando arrancou
    if (d && !toques && u[1] >= 0 && u[1] <= html.scrollHeight - innerHeight) desce = d > 0; // o regresso de um ressalto não conta
    if (!toques && t - Math.max(u[0], tocou) > 1500) dedo = false;
    seguidas = t - u[0] < 40 ? seguidas + 1 : 0;
    if (d && (dedo || seguidas > 1)) corre(w * impulso > 0 && w / v > 1 ? w : v); else ver();
  }, { passive: true });
  if (safari) ['touchstart', 'touchmove', 'touchend', 'touchcancel'].forEach(function (nome, i) {
    addEventListener(nome, function (e) {
      var y = i < 2 ? e.touches[0].clientY : 0, d, a; // o clientY, que é a posição do dedo no ecrã: o pageY e o screenY andam com a página
      if (i < 1) { toques = []; andou = false; dedo = true; impulso = 0; }
      if (i < 2) {
        toques = (toques || []).concat([[e.timeStamp, y]]).slice(-6); d = toques[0][1] - y;
        if (Math.abs(d) <= 10) return; // um dedo a tremer
        andou = true; desce = d > 0;
      }
      a = (toques || []).filter(function (x) { return e.timeStamp - x[0] < 100; }); if (i > 1) toques = null; tocou = performance.now(); partida = scrollY;
      dedo = i < 2 || i < 3 && andou; // um toque num link não é impulso: o salto que se segue é da própria página
      impulso = dedo && a[1] ? (a[0][1] - a[a.length - 1][1]) / Math.max(16, e.timeStamp - a[0][0]) : 0;
      if (andou) corre(impulso, i > 1);
    }, { passive: true });
  });
  // Um menu que vai de cima a baixo do ecrã fica com a cor que o Safari já tiver para a borda de baixo, em vez de lhe dar a dele: aberto no fim da página, ficava
  // por baixo dele uma barra da cor da faixa. E se só mudar de sítio ou de opacidade, sem entrar na página nem sair dela, o Safari nem torna a ler. Por isso,
  // depois de cada toque olha-se para a borda e, no desenho em que o menu lá chega, entra por cima dele uma peça da cor dele, que não se vê nem se deixa tocar:
  // a essa o Safari lê-a sempre. Quando o menu já não se vê, a peça sai, e ele torna a ler o que lá estava.
  // O visto() diz se um menu chega à borda, a meio dela, e se tem mais do que tanto de opacidade. O elementFromPoint não chega para isso: num <dialog>, também dá
  // com o véu que ele põe à volta, e não dá com um menu que, ao fechar, já não se deixa tocar
  function visto(e, tanto) {
    var r = e.getBoundingClientRect(), s = getComputedStyle(e), x = innerWidth / 2, y = innerHeight - 4;
    if (r.left > x || r.right < x || r.top > y || r.bottom < y || s.visibility !== 'visible') return;
    if (s.clipPath !== 'none' && s.pointerEvents !== 'none' && !e.contains(document.elementFromPoint(x, y))) return; // um que se feche em círculo larga a borda antes de sair
    for (y = 1; e; e = e.parentElement) y *= getComputedStyle(e).opacity;
    return y > tanto;
  }
  function alto(e) { return e.offsetHeight > innerHeight * .8; }
  function tapa() {
    for (var e = document.elementFromPoint(innerWidth / 2, innerHeight - 4), c, s; e; e = e.parentElement) {
      s = getComputedStyle(e);
      if (!c && e.offsetWidth > innerWidth / 2 && /^rgb\(|^color\([^/]+$|[,/] 0?\.9\d*\)$/.test(s.backgroundColor)) c = e; // um véu, que deixa ver a página, não conta
      // preso ao ecrã, ou pendurado de um cabeçalho que o está; uma secção que pare a meio da página (sticky, da altura do ecrã) não é um menu
      if (c && (s.position === 'fixed' || s.position === 'sticky' && !alto(e) && alto(c))) return (alto(e) || alto(c)) && visto(c, .5) && { menu: c, cor: cor(c) };
    }
  }
  // Por cima de um <dialog> só fica o que está dentro dele (um popover também ficaria, mas o Safari não o lê). O estilo vai aqui, para o do menu não lhe chegar
  function cobre(c) {
    corDoMenu = c;
    if (capa) capa.remove();
    if (!c) return;
    capa = peca('capa', menu.closest('dialog') || body);
    capa.style.cssText = ['all:initial', 'position:fixed', 'inset:auto 0 0', 'z-index:2147483647', 'height:12px', 'pointer-events:none', '-webkit-background-clip:text', 'background-clip:text', 'background-color:' + c, ''].join('!important;');
  }
  function olha() {
    var t = tapa();
    if (t && t.cor) { if (t.menu !== menu || t.cor !== corDoMenu) { menu = t.menu; cobre(t.cor); } } else if (menu && !visto(menu, .05)) { menu = null; cobre(''); }
    clearTimeout(espera); cancelAnimationFrame(quadro);
    if (performance.now() < atento) quadro = requestAnimationFrame(olha); else if (menu) espera = setTimeout(olha, 150); // com ele aberto, para o caso de se fechar sem um toque
  }
  if (safari) addEventListener('click', function () { atento = performance.now() + 1500; cancelAnimationFrame(quadro); quadro = requestAnimationFrame(olha); }, true);
  // acabou de sair o que estava fixo por cima: o Safari tem de tornar a ler
  addEventListener('transitionend', function (e) {
    var q = e.target;
    if (q.nodeType !== 1 || getComputedStyle(q).position !== 'fixed') return;
    if (posta) por(cor(faixa));
    else if (safari && q.offsetWidth >= innerWidth * .9 && q.getBoundingClientRect().top > innerHeight / 2) { suja = true; larga(); }
  });
})();
/* ——— fim da assinatura-r-digital ——— */
