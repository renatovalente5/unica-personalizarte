// A lista das páginas, igual nas três propostas (cada proposta faz o corpo de cada uma à sua maneira).
import { MARCA, pecas, categorias, jpgDe, tamanhoDe, absoluto, url, fotoUrl, opcoesDe } from './util.mjs';
import { TERMOS, PRIVACIDADE, ENCOMENDAR, SOBRE, CONTACTOS } from './conteudo.mjs';
import { ldInicio } from './layout.mjs';

const migalhasLd = (itens) => ({
  '@context': 'https://schema.org', '@type': 'BreadcrumbList',
  itemListElement: itens.map(([nome, caminho], i) => ({ '@type': 'ListItem', position: i + 1, name: nome, item: absoluto(caminho) })),
});

export function listaDePaginas(v) {
  const L = [];
  L.push({ id: 'inicio', caminho: '/', inicio: true, titulo: MARCA.nomeLongo, corpo: v.inicio(), ld: ldInicio() });
  L.push({
    id: 'pecas', caminho: '/pecas/', titulo: 'Peças', corpo: v.pecas(null),
    descricao: 'Sweatshirts, hoodies e t-shirts com retrato bordado ou estampadas, tote bags, peças de bebé, canecas com fotografia e retratos 3D. Pedidos pelo WhatsApp.',
    ld: [migalhasLd([['Início', '/'], ['Peças', '/pecas/']])],
  });
  for (const c of categorias) {
    L.push({
      id: 'pecas', sub: c.id, caminho: `/pecas/${c.id}/`, titulo: c.nome, corpo: v.pecas(c), classe: 'pg-categoria',
      descricao: `${c.nome} da Única: ${c.frase.charAt(0).toLowerCase()}${c.frase.slice(1)}`,
      ld: [migalhasLd([['Início', '/'], ['Peças', '/pecas/'], [c.nome, `/pecas/${c.id}/`]])],
    });
  }
  for (const p of pecas) {
    const f = p.fotos[0];
    const c = categorias.find((x) => x.id === p.categoria);
    const ld = {
      '@context': 'https://schema.org', '@type': 'Product', name: p.nome, description: p.frase,
      image: p.fotos.map(jpgDe), brand: { '@type': 'Brand', name: MARCA.nomeLongo }, category: c.nome,
    };
    if (typeof p.preco === 'number') ld.offers = { '@type': 'Offer', price: p.preco.toFixed(2), priceCurrency: 'EUR', availability: 'https://schema.org/MadeToOrder', url: absoluto(`/pecas/${p.categoria}/${p.id}/`) };
    L.push({
      id: 'peca', peca: p, caminho: `/pecas/${p.categoria}/${p.id}/`, titulo: p.nome, corpo: v.peca(p), descricao: p.frase,
      imagem: jpgDe(f), imagemW: tamanhoDe(f).w, imagemH: tamanhoDe(f).h,
      ld: [ld, migalhasLd([['Início', '/'], ['Peças', '/pecas/'], [c.nome, `/pecas/${c.id}/`], [p.nome, `/pecas/${p.categoria}/${p.id}/`]])],
    });
  }
  L.push({ id: 'pedido', caminho: '/pedido/', titulo: 'O teu pedido', corpo: v.pedido(), indexar: false, descricao: 'As peças que escolheste. O pedido segue pelo WhatsApp.' });
  L.push({ id: 'unica', caminho: '/sobre/', titulo: 'Sobre', corpo: v.sobre(), descricao: SOBRE.descricao || `${SOBRE.titulo} ${SOBRE.linha} ${SOBRE.textoSimples}`.trim() });
  L.push({ id: 'encomendar', caminho: '/como-encomendar/', titulo: ENCOMENDAR.titulo, corpo: v.encomendar(), descricao: ENCOMENDAR.descricao || ENCOMENDAR.frase });
  L.push({ id: 'contactos', caminho: '/contactos/', titulo: CONTACTOS.titulo, corpo: v.contactos(), descricao: `Fala com a Única ${CONTACTOS.canais.map((c) => (c.t === 'Email' ? 'por email' : `pelo ${c.t}`)).join(', ').replace(/, ([^,]*)$/, ' ou $1')}. Ateliê em ${MARCA.local}.` });
  L.push({ id: 'termos', caminho: '/termos/', titulo: TERMOS.titulo, corpo: v.legal(TERMOS), indexar: false, classe: 'pg-legal' });
  L.push({ id: 'privacidade', caminho: '/privacidade/', titulo: PRIVACIDADE.titulo, corpo: v.legal(PRIVACIDADE), indexar: false, classe: 'pg-legal' });
  L.push({ id: 'erro', caminho: '/404.html', titulo: 'Página não encontrada', corpo: v.erro(), indexar: false });
  return L;
}

/** As peças para o pedido (assets partilhados, ligações desta proposta). */
export function pecasJson() {
  return pecas.map((p) => ({
    id: p.id,
    nome: p.nome,
    categoria: categorias.find((c) => c.id === p.categoria).nome,
    url: url(`/pecas/${p.categoria}/${p.id}/`),
    foto: fotoUrl(p.fotos[0], 360),
    preco: typeof p.preco === 'number' ? p.preco : null,
    desde: !!p.desde,
    opcoes: opcoesDe(p).map((o) => o.rotulo),
  }));
}
