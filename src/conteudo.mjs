// Os textos das páginas: os da marca (content/site.json), as duas páginas que a Joana escreve (content/paginas/) e as
// páginas legais. Os textos da lei vêm da legal-comum; o que a marca ainda não disse aparece «[por confirmar: …]»
// (só na pré-visualização). A identificação NÃO vai no rodapé: Contactos, Termos e Privacidade. O Livro de
// Reclamações só no rodapé, discreto.
import {
  COMO_SE_FAZ_A_ENCOMENDA, LIVRE_RESOLUCAO, SEM_LIVRE_RESOLUCAO_PERSONALIZADO, FORMULARIO_LIVRE_RESOLUCAO, formularioLivreResolucao,
  avisoDe, avisosPeloNome, correioDe, textoGarantia, ralHtml, destinatariosHtml, direitosHtml, LIVRO_URL, livroReclamacoes,
} from '../legal-comum/index.mjs';
import { MARCA, PAGINAS, esc, url, existePagina, porConfirmar, waUrl, WA_GERAL, instagramUrl, icone } from './util.mjs';
import { lerPagina, paragrafos, emLinha, semNumero, listaDeFotos } from './paginas-texto.mjs';

const e = MARCA.empresa;
const P = MARCA.pedido;
const MARCADORES = { marca: MARCA.nome, localidade: MARCA.local };
const md = { url, marcadores: MARCADORES, existe: existePagina };
const valor = (v, falta) => (typeof v === 'string' && v.trim() ? esc(v.trim()) : porConfirmar(falta));
const emailHtml = MARCA.email ? `<a href="mailto:${esc(MARCA.email)}">${esc(MARCA.email)}</a>` : porConfirmar('email');
const paragrafosLegais = (t) => t.split('\n\n').map((x) => `<p>${esc(x)}</p>`).join('');
const temTexto = (v) => typeof v === 'string' && v.trim() !== '';

export const identificacao = () => `<ul class="identificacao">
  <li><span>Nome</span> ${valor(e.nome, 'nome de quem vende')}</li>
  <li><span>NIF</span> ${valor(e.nif, 'NIF')}</li>
  <li><span>Morada</span> ${valor(e.morada, 'morada')}</li>
  <li><span>Email</span> ${emailHtml}</li>
</ul>`;

export const livro = () => livroReclamacoes({ variante: 'discreto' });

/** As linhas da ficha de uma peça (por baixo do botão). */
export const LINHAS_DA_FICHA = [
  { icone: 'camera', html: 'Se a peça levar fotografia, envias depois na conversa do WhatsApp.' },
  { icone: 'lapis', html: 'Antes de fazermos a peça, recebes o desenho para aprovar.' },
];
/** As peças com o desenho já feito: não levam fotografia nem desenho para aprovar. */
export const DESENHO_FEITO = new Set(['canecas-tematicas', 'sweatshirt-ew-people', 'sweatshirt-dog-mom', 'sweatshirt-love', 'sweatshirt-parafuso', 'sweatshirt-projeto', 'tshirt-overthinker', 'tshirt-favourite-problem']);

/* O que a lei quer junto da peça, antes do pedido: se há 14 dias para desistir (DL 24/2014, art. 4.º, n.º 1, m) e p)), quem a faz,
   com a morada e o email, e o aviso de segurança que ela pede (Reg. (UE) 2023/988, art. 19.º). O aviso das peças de bebé sai do
   nome (legal-comum), e serve também para as que a Joana juntar no painel. */
const AVISO_DE = Object.freeze({ vela: 'vela', 'estatueta-patudo': 'decoracao-infantil', 'estatueta-pessoas': 'decoracao-infantil', 'bola-natal': 'decoracao-infantil' });
export function avisoDaPeca(p) {
  const chaves = [...new Set([...avisosPeloNome(p.nome), AVISO_DE[p.id]].filter(Boolean))];
  if (!chaves.length) return null;
  // numa ficha com várias peças («Babetes, fraldas e prende-chuchas»), diz-se de qual é
  const varias = chaves.includes('prende-chupeta') && /,| e /.test(p.nome);
  return { rotulo: varias ? 'Atenção, prende-chuchas:' : 'Atenção:', texto: avisoDe(chaves) };
}
export function linhasDaLei(p) {
  const aviso = avisoDaPeca(p);
  const mais = `<a href="${url('/termos/')}#livre-resolucao">Saber mais</a>`;
  return [
    { icone: 'certo', html: `${DESENHO_FEITO.has(p.id) ? 'Tens 14 dias para desistir, a contar do dia em que a recebes.' : 'Feita com a tua fotografia, nome ou texto, não tem os 14 dias para desistir.'} ${mais}` },
    { icone: 'maos', html: `Feito por: ${[MARCA.nomeLongo || MARCA.nome, e.morada, MARCA.email].filter(temTexto).map((x) => esc(x.trim())).join(' · ')}` },
    ...(aviso ? [{ icone: 'olho', html: `<strong>${aviso.rotulo}</strong> ${esc(aviso.texto)}` }] : []),
  ];
}

// ——— Como encomendar (content/paginas/como-encomendar.md + as entregas, o pagamento e o prazo do site.json) ———
const como = lerPagina(PAGINAS['como-encomendar']);
const portes = temTexto(P.portes) ? esc(P.portes.trim()) : porConfirmar('portes');
const entregas = [];
// os portes com o rótulo (o painel pede-os curtos, como nos termos: «3,50 € em Portugal continental»)
if (temTexto(P.envio)) entregas.push({ icone: 'carrinha', t: 'Pelos CTT', d: `${esc(P.envio.trim())} Portes: ${portes}${temTexto(P.portes) ? '.' : ''}` });
if (temTexto(P.maos)) entregas.push({ icone: 'maos', t: 'Em mãos', d: esc(P.maos.trim()) });
export const ENCOMENDAR = {
  titulo: como.cabeca.titulo || 'Como encomendar',
  frase: como.cabeca.subtitulo || '',
  descricao: como.cabeca.descricao || '',
  introHtml: como.intro ? paragrafos(como.intro, md) : '',
  passos: como.seccoes.map((s) => ({ t: semNumero(s.titulo), html: s.texto.split(/\n{2,}/).map((x) => emLinha(x.trim().replace(/\n/g, ' '), md)).filter(Boolean).join('<br>') })),
  entregas,
  pagamento: temTexto(P.pagamento) ? esc(P.pagamento.trim()) : porConfirmar('formas de pagamento'),
  prazo: temTexto(P.prazo) ? esc(P.prazo.trim()) : porConfirmar('prazo de cada peça'),
  envio: temTexto(P.envio) ? esc(P.envio.trim()) : '',
  portes,
  maos: temTexto(P.maos) ? esc(P.maos.trim()) : '',
  passosLegais: () => COMO_SE_FAZ_A_ENCOMENDA({ canal: 'whatsapp', pagamentos: [], urlTermos: url('/termos/'), arquivo: 'o tempo que a lei obriga', classe: 'passos-legais' }),
};

// ——— Sobre (content/paginas/sobre.md) ———
const sobre = lerPagina(PAGINAS.sobre);
const sobreParagrafos = sobre.intro.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
export const SOBRE = {
  titulo: sobre.cabeca.titulo,
  linha: sobre.cabeca.subtitulo || '',
  descricao: sobre.cabeca.descricao || '',
  foto: sobre.cabeca.foto || '',
  fotos: listaDeFotos(sobre.cabeca.fotos).slice(0, 3),
  textoHtml: [paragrafos(sobre.intro, md), ...sobre.seccoes.map((s) => `<h2>${emLinha(s.titulo, md)}</h2>\n${paragrafos(s.texto, md)}`)].join('\n'),
  textoSimples: sobreParagrafos[0] || '',
  // o começo do texto (os dois primeiros parágrafos), na secção «Sobre mim e a ÚNICA» da página inicial
  comecoHtml: paragrafos(sobreParagrafos.slice(0, 2).join('\n\n'), md),
};

// ——— Contactos ———
const canais = [{ icone: 'whatsapp', t: 'WhatsApp', d: 'Enviar uma mensagem', href: waUrl(WA_GERAL), externo: true }];
if (MARCA.instagram) canais.push({ icone: 'instagram', t: 'Instagram', d: '@' + MARCA.instagram, href: instagramUrl(), externo: true });
if (MARCA.facebook) canais.push({ icone: 'facebook', t: 'Facebook', d: MARCA.facebookNome, href: MARCA.facebook, externo: true });
if (MARCA.email) canais.push({ icone: 'email', t: 'Email', d: MARCA.email, href: `mailto:${MARCA.email}` });
export const CONTACTOS = {
  titulo: 'Contactos',
  frase: 'Para pedidos, orçamentos ou só para nos mostrares a fotografia e perguntares se dá.',
  canais,
  exposicao: esc(MARCA.exposicao),
};
// o email, se não couber, parte a seguir ao «@» (e não a meio de uma palavra)
export const canalHtml = (c, classe) => `<a class="${classe}" href="${esc(c.href)}"${c.externo ? ' rel="noopener" target="_blank"' : ''}>
  <span class="${classe}__icone">${icone(c.icone)}</span>
  <span class="${classe}__texto"><strong>${esc(c.t)}</strong><span>${c.icone === 'email' ? esc(c.d).replace('@', '@<wbr>') : esc(c.d)}</span></span>
  ${icone('seta', `icone ${classe}__seta`)}
</a>`;

// ——— Páginas legais (noindex e fora do mapa do site) ———
export const TERMOS = {
  titulo: 'Termos e condições',
  frase: 'As condições dos pedidos à ÚNICA.',
  html: () => `
<h2>1. Quem vende</h2>
${identificacao()}
<h2>2. Como se faz o pedido</h2>
<p>O site serve para escolher a peça e escrever o pedido; o pedido segue pelo WhatsApp e a encomenda fica feita na conversa.</p>
${ENCOMENDAR.passosLegais()}
<h2>3. Preços e pagamento</h2>
<p>Os preços são finais, com os impostos incluídos. Muitas peças dependem do tamanho e do tipo de bordado: o preço certo vem no resumo que lhe enviamos antes de confirmar, com os portes. Formas de pagamento: ${ENCOMENDAR.pagamento}.</p>
<h2>4. Entregas</h2>
<p>${ENCOMENDAR.envio ? `${ENCOMENDAR.envio} Portes: ${ENCOMENDAR.portes}. ` : ''}${ENCOMENDAR.maos ? `${ENCOMENDAR.maos} ` : ''}Prazo: ${ENCOMENDAR.prazo}. Sem outra data combinada, entregamos no máximo em 30 dias.</p>
<h2 id="livre-resolucao">5. Direito de livre resolução</h2>
<p>${esc(SEM_LIVRE_RESOLUCAO_PERSONALIZADO)}</p>
<p>${esc(LIVRE_RESOLUCAO)}</p>
<p>Pode dizer-nos por mensagem, por email para ${emailHtml} ou usar este formulário:</p>
<pre>${esc([e.nome, e.morada, MARCA.email].every(temTexto) ? formularioLivreResolucao({ nome: e.nome.trim(), morada: e.morada.trim(), email: MARCA.email }) : FORMULARIO_LIVRE_RESOLUCAO)}</pre>
<h2>6. Garantia</h2>
${paragrafosLegais(textoGarantia())}
<h2>7. Litígios e reclamações</h2>
${ralHtml({ ambito: 'local', concelhos: [MARCA.local] })}
<p>Pode também usar o <a href="${LIVRO_URL}" rel="noopener" target="_blank">Livro de Reclamações Eletrónico</a>.</p>`,
};

export const PRIVACIDADE = {
  titulo: 'Política de privacidade',
  frase: 'Que dados tratamos, para quê, e os seus direitos.',
  html: () => `
<h2>Quem trata os dados</h2>
${identificacao()}
<h2>Que dados e para quê</h2>
<ul>
  <li><strong>Mensagens:</strong> o nome, o número e o que nos escreve no WhatsApp, no Instagram ou no Facebook, para responder e tratar do pedido. Guardamos estas mensagens enquanto fizerem falta para isso.</li>
  <li><strong>Fotografias:</strong> as que nos envia para fazermos a peça. Usamo-las só para isso e apagamo-las depois de a peça estar entregue, salvo se nos autorizar a mostrar o trabalho.</li>
  <li><strong>Encomendas:</strong> nome, morada de entrega, contacto e NIF (se o der), para enviar e faturar a encomenda (execução do contrato e obrigações fiscais). Guardamos as encomendas o tempo que a lei obriga; as faturas, 10 anos.</li>
  <li><strong>Este site</strong> não usa cookies e não tem formulários que nos enviem dados. O pedido fica guardado só no seu browser (armazenamento local), para não se perder de página para página; não nos chega nada até o enviar pelo WhatsApp.</li>
  <li><strong>Visitas:</strong> para saber quantas são, contamos as páginas vistas no próprio site, sem guardar nada no seu browser nem o endereço IP: só a página, de onde veio a visita (por exemplo, do Google) e o país (interesse legítimo).</li>
</ul>
<h2>A quem os damos</h2>
${destinatariosHtml({ alojamento: 'cloudflare', dns: 'cloudflare', email: correioDe(MARCA.email), whatsapp: true, instagram: true, pagamentos: ['mbway-manual'], entregas: 'ctt', faturas: true, manutencao: { nome: 'R-Digital' } }, { formato: 'lista' })}
<h2>Os seus direitos</h2>
${direitos()}`,
};

/** Os direitos; sem o email da marca, o sítio dele fica «[por confirmar: email]». */
function direitos() {
  if (MARCA.email) return direitosHtml({ email: MARCA.email });
  return direitosHtml({ email: 'x@x.pt' }).replace('<a href="mailto:x@x.pt">x@x.pt</a>', porConfirmar('email'));
}

export const ERRO = {
  titulo: 'Esta página não existe.',
  frase: 'Mas as peças continuam todas aqui.',
};

export { esc, url, icone };
