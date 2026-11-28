// O conteúdo que as três propostas partilham (cada uma arruma-o à sua maneira): os textos da marca, como se
// encomenda e as páginas legais. Os textos da lei vêm da legal-comum; o que a marca ainda não disse aparece
// «[por confirmar: …]» (só na pré-visualização). A identificação NÃO vai no rodapé: Contactos, Termos e
// Privacidade. O Livro de Reclamações só no rodapé, discreto.
import {
  COMO_SE_FAZ_A_ENCOMENDA, LIVRE_RESOLUCAO, SEM_LIVRE_RESOLUCAO_PERSONALIZADO, FORMULARIO_LIVRE_RESOLUCAO,
  textoGarantia, ralHtml, destinatariosHtml, direitosHtml, LIVRO_URL, livroReclamacoes,
} from '../legal-comum/index.mjs';
import { MARCA, esc, url, porConfirmar, waUrl, WA_GERAL, instagramUrl, icone } from './util.mjs';

const e = MARCA.empresa;
const valor = (v, falta) => (typeof v === 'string' && v.trim() ? esc(v.trim()) : porConfirmar(falta));
const emailHtml = MARCA.email ? `<a href="mailto:${esc(MARCA.email)}">${esc(MARCA.email)}</a>` : porConfirmar('email');
const paragrafos = (t) => t.split('\n\n').map((x) => `<p>${esc(x)}</p>`).join('');
const E = MARCA.envios;

export const identificacao = () => `<ul class="identificacao">
  <li><span>Nome</span> ${valor(e.nome, 'nome de quem vende')}</li>
  <li><span>NIF</span> ${valor(e.nif, 'NIF')}</li>
  <li><span>Morada</span> ${valor(e.morada, 'morada')}</li>
  <li><span>Email</span> ${emailHtml}</li>
</ul>`;

export const livro = () => livroReclamacoes({ variante: 'discreto' });

// ——— A página inicial (as frases; cada proposta arruma-as) ———
export const INICIO = {
  sobretitulo: 'Bordado · Estampado · UV · 3D',
  titulo: MARCA.promessa,
  frase: MARCA.frase,
  confianca: [
    { icone: 'lapis', t: 'Desenho para aprovares' },
    { icone: 'whatsapp', t: 'Pedido pelo WhatsApp' },
    { icone: 'carrinha', t: 'Envio CTT ou em mãos' },
  ],
};

/** As linhas da ficha de uma peça (por baixo do botão). */
export const LINHAS_DA_FICHA = [
  { icone: 'camera', html: 'A fotografia envias depois, na conversa do WhatsApp.' },
  { icone: 'lapis', html: 'Antes de fazermos a peça, recebes o desenho para aprovar.' },
];

// ——— Como encomendar ———
export const ENCOMENDAR = {
  titulo: 'Como encomendar',
  frase: 'Escolhes a peça aqui no site e o pedido segue pelo WhatsApp, já escrito. O resto combinamos na conversa.',
  passos: MARCA.processo,
  entregas: [
    { icone: 'carrinha', t: 'Pelos CTT', d: `${E.ctt} ${E.portes ? esc(E.portes) : porConfirmar('portes')}` },
    { icone: 'maos', t: 'Em mãos', d: E.maos },
  ],
  pagamento: MARCA.pagamentos ? esc(MARCA.pagamentos.join(', ')) : porConfirmar('formas de pagamento'),
  prazo: E.prazo ? esc(E.prazo) : porConfirmar('prazo de cada peça'),
  passosLegais: () => COMO_SE_FAZ_A_ENCOMENDA({ canal: 'whatsapp', pagamentos: MARCA.pagamentos || [], urlTermos: url('/termos/'), classe: 'passos-legais' }),
};

// ——— A Única ———
export const SOBRE = {
  titulo: MARCA.quem.titulo,
  linha: MARCA.quem.linha,
  texto: MARCA.quem.texto,
  factos: [
    { t: 'Ateliê em Vila do Conde', d: 'Onde cada peça é desenhada, bordada e embrulhada.' },
    { t: 'Do desenho à peça', d: 'Transformamos a fotografia num desenho e o desenho na tua peça.' },
    { t: 'Quatro técnicas', d: 'Bordado, estampado DTF, impressão UV e 3D.' },
  ],
};

// ——— Contactos ———
export const CONTACTOS = {
  titulo: 'Contactos',
  frase: 'Para pedidos, orçamentos ou só para nos mostrares a fotografia e perguntares se dá.',
  canais: [
    { icone: 'whatsapp', t: 'WhatsApp', d: 'Enviar uma mensagem', href: waUrl(WA_GERAL), externo: true },
    { icone: 'instagram', t: 'Instagram', d: '@' + MARCA.instagram, href: instagramUrl(), externo: true },
    { icone: 'facebook', t: 'Facebook', d: 'Unica Bordados', href: MARCA.facebook, externo: true },
  ],
  parceria: `Algumas peças estão em exposição no ${esc(MARCA.parceria.nome)}, ${esc(MARCA.parceria.o_que)} em ${esc(MARCA.parceria.onde)}.`,
};
export const canalHtml = (c, classe) => `<a class="${classe}" href="${esc(c.href)}"${c.externo ? ' rel="noopener" target="_blank"' : ''}>
  <span class="${classe}__icone">${icone(c.icone)}</span>
  <span class="${classe}__texto"><strong>${esc(c.t)}</strong><span>${esc(c.d)}</span></span>
  ${icone('seta', `icone ${classe}__seta`)}
</a>`;

// ——— Páginas legais (iguais nas três; noindex e fora do mapa do site) ———
export const TERMOS = {
  titulo: 'Termos e condições',
  frase: 'As condições dos pedidos à Única.',
  html: () => `
<h2>1. Quem vende</h2>
${identificacao()}
<h2>2. Como se faz o pedido</h2>
<p>O site serve para escolher a peça e escrever o pedido; o pedido segue pelo WhatsApp e a encomenda fica feita na conversa.</p>
${ENCOMENDAR.passosLegais()}
<h2>3. Preços e pagamento</h2>
<p>Os preços incluem IVA. Muitas peças dependem do tamanho e do tipo de bordado: o preço certo vem no resumo que lhe enviamos antes de confirmar, com os portes. Formas de pagamento: ${ENCOMENDAR.pagamento}.</p>
<h2>4. Entregas</h2>
<p>${esc(E.ctt)} Portes: ${E.portes ? esc(E.portes) : porConfirmar('portes')}. ${esc(E.maos)} Prazo: ${ENCOMENDAR.prazo}.</p>
<h2 id="livre-resolucao">5. Direito de livre resolução</h2>
<p>${esc(SEM_LIVRE_RESOLUCAO_PERSONALIZADO)}</p>
<p>${esc(LIVRE_RESOLUCAO)}</p>
<p>Pode dizer-nos por mensagem, por email para ${emailHtml} ou usar este formulário:</p>
<pre>${esc(FORMULARIO_LIVRE_RESOLUCAO)}</pre>
<h2>6. Garantia</h2>
${paragrafos(textoGarantia())}
<h2>7. Litígios e reclamações</h2>
${ralHtml({ ambito: 'local', concelhos: ['Vila do Conde'] })}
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
  <li><strong>Mensagens:</strong> o nome, o número e o que nos escreve no WhatsApp, no Instagram ou no Facebook, para responder e tratar do pedido (12 meses).</li>
  <li><strong>Fotografias:</strong> as que nos envia para fazermos a peça. Usamo-las só para isso e apagamo-las depois de a peça estar entregue, salvo se nos autorizar a mostrar o trabalho.</li>
  <li><strong>Encomendas:</strong> nome, morada de entrega, contacto e NIF (se o der), para enviar e faturar a encomenda (execução do contrato e obrigações fiscais). Guardamos as encomendas 10 anos, como a lei fiscal obriga.</li>
  <li><strong>Este site</strong> não usa cookies nem estatísticas e não tem formulários que nos enviem dados. O pedido fica guardado só no seu browser (armazenamento local), para não se perder de página para página; não nos chega nada até o enviar pelo WhatsApp.</li>
</ul>
<h2>A quem os damos</h2>
${destinatariosHtml({ alojamento: 'github', whatsapp: true, instagram: true }, { formato: 'lista' })}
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
