// Página /acoes/: a ação da vez no cartão principal e o histórico em "Ações passadas".
// Dados: data/acao.json (ação da vez) e data/acoes.json (histórico, mais nova primeiro).
// O histórico é atualizado por scripts/arquivar-acao.mjs: troque só o acao.json.

(function () {
  const $ = (id) => document.getElementById(id);
  const raiz = document.body.dataset.raiz || '';

  function el(tag, attrs = {}, ...filhos) {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v === null || v === undefined || v === false) continue;
      if (k === 'class') node.className = v;
      else node.setAttribute(k, v === true ? '' : v);
    }
    for (const f of filhos) if (f !== null && f !== undefined) node.append(f);
    return node;
  }

  async function carregar(nome) {
    const r = await fetch(`${raiz}data/${nome}.json`, { cache: 'no-store' });
    if (!r.ok) throw new Error(`data/${nome}.json: ${r.status}`);
    return r.json();
  }

  // "2026-12-01" vale até o fim desse dia, no horário de quem abre a página.
  function fimDoDia(iso) {
    const [a, m, d] = iso.split('-').map(Number);
    return new Date(a, m - 1, d, 23, 59, 59);
  }

  function noAr(acao) {
    if (!acao || !acao.ativa) return false;
    return !acao.prazo || fimDoDia(acao.prazo) >= new Date();
  }

  function montarAtual(acao) {
    $('acao-nome').textContent = acao.nome;
    $('acao-descricao').textContent = acao.descricao;
    $('acao-codigo').textContent = acao.codigo || '';
    if (acao.complemento) {
      $('acao-complemento').textContent = acao.complemento;
      $('acao-complemento').hidden = false;
    }
    if (acao.imagem) {
      const img = $('acao-imagem');
      img.src = raiz + acao.imagem;
      img.alt = acao.imagemAlt || '';
      img.hidden = false;
    }
    if (acao.detalhes?.length) {
      $('acao-detalhes').replaceChildren(
        ...acao.detalhes.map((d) => el('div', {}, el('dt', {}, d.rotulo), el('dd', {}, d.valor))));
      $('acao-detalhes').hidden = false;
    }
    if (acao.prazo) {
      const [, m, d] = acao.prazo.split('-');
      $('acao-prazo').textContent = `até ${d}/${m}`;
    }
    $('acao').hidden = false;
  }

  function montarPassadas(lista) {
    if (!lista.length) return;
    const trilho = $('passadas-trilho');
    trilho.replaceChildren(...lista.map((a) =>
      el('li', { class: 'passada' },
        a.imagem ? el('img', { src: raiz + a.imagem, alt: a.imagemAlt || '', loading: 'lazy', width: 1080, height: 1080 }) : null,
        el('div', { class: 'passada-texto' },
          el('p', { class: 'micro' }, [a.codigo, 'Encerrada'].filter(Boolean).join(' · ')),
          el('h3', {}, a.nome),
          a.complemento ? el('p', { class: 'passada-complemento' }, a.complemento) : null))));
    $('passadas').hidden = false;

    // Setas: um cartão por toque; somem quando tudo cabe na tela.
    const passo = () => (trilho.firstElementChild?.offsetWidth || 0) +
      (parseFloat(getComputedStyle(trilho).columnGap) || 0);
    const voltar = $('passadas-voltar');
    const avancar = $('passadas-avancar');
    voltar.addEventListener('click', () => trilho.scrollBy({ left: -passo(), behavior: 'smooth' }));
    avancar.addEventListener('click', () => trilho.scrollBy({ left: passo(), behavior: 'smooth' }));
    const atualizar = () => {
      const max = trilho.scrollWidth - trilho.clientWidth;
      voltar.parentElement.hidden = max <= 2;
      voltar.disabled = trilho.scrollLeft <= 2;
      avancar.disabled = trilho.scrollLeft >= max - 2;
    };
    trilho.addEventListener('scroll', atualizar, { passive: true });
    window.addEventListener('resize', atualizar);
    window.addEventListener('load', atualizar);
    atualizar();
  }

  async function iniciar() {
    const [acao, acoes] = await Promise.allSettled(['acao', 'acoes'].map(carregar));
    [acao, acoes].filter((r) => r.status === 'rejected').forEach((f) => console.error('[REF:]', f.reason));

    const atual = acao.status === 'fulfilled' && noAr(acao.value) ? acao.value : null;
    if (atual) montarAtual(atual);
    else $('sem-acao').hidden = false;

    const historico = acoes.status === 'fulfilled' && Array.isArray(acoes.value) ? acoes.value : [];
    montarPassadas(historico.filter((a) => !atual || a.codigo !== atual.codigo));
  }

  iniciar();
})();
