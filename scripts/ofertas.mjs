// Componente "Ofertas recentes": o mesmo HTML na home, em /promos e em doações.
// Estilo em assets/css/ofertas.css, comportamento em assets/js/ofertas.js.
// Cada página escreve o próprio título e escolhe o fundo; a lista é sempre esta.

import { linkAmazon } from './amazon.mjs';

// Loja nova: entra em LOJAS (nome no filtro e no cartão) e em ASSOCIADO (o "da"/"do" do aviso).
export const LOJAS = { amazon: 'Amazon', mercadolivre: 'Mercado Livre' };
const ASSOCIADO = { amazon: 'da Amazon', mercadolivre: 'do Mercado Livre' };

// Aviso obrigatório do Amazon Associados (não alterar o texto).
export const AVISO_AMAZON = 'Como Associado da Amazon, a REF: ganha com compras qualificadas.';
export const REL_AMAZON = 'target="_blank" rel="sponsored nofollow noopener"';
const avisoLoja = (loja) => (loja === 'amazon' ? AVISO_AMAZON
  : `Como Associado ${ASSOCIADO[loja] || LOJAS[loja] || loja}, a REF: ganha com compras qualificadas.`);

const e = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const brl = (n) => `R$ ${n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const diaMes = (iso) => new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', timeZone: 'America/Sao_Paulo' }).format(new Date(iso));

// Ofertas que podem entrar no site, da mais nova para a mais antiga.
// Amazon só com ASIN: sem ele não há como escrever o link com a tag, então o cartão não entra.
function ofertasValidas(dados) {
  return (dados?.ofertas || [])
    .filter((o) => !o.exemplo && o.imagem)
    .filter((o) => o.loja !== 'amazon' || /^[A-Z0-9]{10}$/.test(o.asin || ''))
    .sort((a, b) => (a.data < b.data ? 1 : -1));
}

// Ofertas separadas por loja, até "quantas" por loja. Ordem do filtro: Amazon, Mercado Livre, lojas novas.
export function ofertasPorLoja(dados, quantas) {
  const porLoja = {};
  for (const o of ofertasValidas(dados)) (porLoja[o.loja] ||= []).push(o);
  return [...new Set(['amazon', 'mercadolivre', ...Object.keys(porLoja)])]
    .filter((l) => porLoja[l]?.length)
    .map((loja) => ({ loja, ofertas: porLoja[loja].slice(0, quantas) }));
}

// Destino do cartão: Amazon direto na loja (link pronto no HTML, com a tag da REF:);
// as outras lojas seguem para a página da oferta, que leva para os grupos.
function destino(o, raiz, extra) {
  if (o.loja === 'amazon') return `href="${linkAmazon(o.asin)}" ${REL_AMAZON}`;
  return `href="${raiz}promos/oferta/?id=${encodeURIComponent(o.id)}${extra}"`;
}

function cartao(o, raiz, extra, oculto) {
  const pct = o.precoDe > o.preco ? Math.round((1 - o.preco / o.precoDe) * 100) : 0;
  // A data vai pronta (23/11); ofertas.js troca por "hoje", "ontem", "há N dias".
  return `      <a class="of-cartao" ${destino(o, raiz, extra)} data-loja="${e(o.loja)}" data-id="${e(o.id)}"${oculto ? ' hidden' : ''}>
        <span class="of-foto"><img src="${raiz}${e(o.imagem)}" alt="" loading="lazy">${pct > 0 ? `<span class="of-selo">-${pct}%</span>` : ''}</span>
        <span class="of-texto"><span class="of-loja">${e(LOJAS[o.loja] || o.loja)} · <time datetime="${e(o.data)}">${diaMes(o.data)}</time></span><span class="of-titulo">${e(o.titulo)}</span>${pct > 0 ? `<span class="of-de">de ${brl(o.precoDe)}</span>` : ''}<span class="of-por">Apareceu por</span><span class="of-preco">${brl(o.preco)}</span></span>
      </a>`;
}

/**
 * HTML do componente, ou '' quando há menos de `minimo` ofertas.
 * raiz:   caminho até a raiz do site ('' na home, '../' em /promos/…)
 * id:     id da lista (único na página)
 * fim:    último cartão { titulo, texto, href }
 * extra:  parâmetros a mais no link da página da oferta (ex.: '&de=home')
 * dica:   mostra "Role a lista e toque para ver"
 */
export function listaOfertas(dados, { raiz = '', id = 'trilho', quantas = 30, minimo = 3, fim, extra = '', dica = false } = {}) {
  const grupos = ofertasPorLoja(dados, quantas);
  if (grupos.reduce((n, g) => n + g.ofertas.length, 0) < minimo) return '';
  const botoes = grupos.map(({ loja }, i) =>
    `<button type="button" role="tab" data-loja="${e(loja)}" data-aviso="${e(avisoLoja(loja))}" aria-selected="${i === 0}">${e(LOJAS[loja] || loja)}</button>`).join('');
  const cartoes = grupos.flatMap(({ ofertas }, g) => ofertas.map((o) => cartao(o, raiz, extra, g > 0)));
  return `<div class="ofertas-lista">
    <div class="of-filtro" role="tablist" aria-label="Loja"${grupos.length < 2 ? ' hidden' : ''}>${botoes}</div>
    <p class="of-aviso" aria-live="polite">${e(avisoLoja(grupos[0].loja))}</p>${dica ? `
    <p class="of-dica">Role a lista e toque para ver</p>` : ''}
    <div class="of-trilho" id="${e(id)}" tabindex="0" aria-label="Ofertas, role a lista" data-visiveis="6">
${cartoes.join('\n')}${fim ? `
      <a class="of-cartao of-fim" href="${e(fim.href)}"><strong>${e(fim.titulo)}</strong><span>${e(fim.texto)}</span></a>` : ''}
    </div>
  </div>`;
}
