// Filtro de ofertas por loja (Amazon / Mercado Livre / …) na home, em /promos e em doações.
// Os cartões já vêm todos no HTML (scripts/gerar-campanhas.mjs), cada um com data-loja;
// aqui só se mostra a loja escolhida, troca o aviso de associado e ajusta a caixa com rolagem.
(function () {
  // A caixa mostra N cartões inteiros (data-visiveis); os outros rolam dentro dela.
  function ajustarCaixa(lista) {
    const n = Number(lista.dataset.visiveis || 0);
    if (!n) return;
    const visiveis = [...lista.children].filter((c) => !c.hidden);
    const proximo = visiveis[n];
    if (!proximo) { lista.style.maxHeight = ''; return; }
    const estilo = getComputedStyle(lista);
    lista.style.maxHeight =
      `${proximo.offsetTop - visiveis[0].offsetTop - (parseFloat(estilo.rowGap) || 0) + 2 * parseFloat(estilo.paddingTop)}px`;
  }

  document.querySelectorAll('.filtro-lojas').forEach((filtro) => {
    const lista = document.getElementById(filtro.dataset.alvo);
    const aviso = filtro.parentElement.querySelector('.aviso-loja');
    if (!lista) return;

    function mostrar(loja) {
      for (const c of lista.children) {
        if (c.dataset.loja) c.hidden = c.dataset.loja !== loja; // o cartão "ver todos" fica sempre
      }
      for (const b of filtro.querySelectorAll('button')) {
        const ativo = b.dataset.loja === loja;
        b.setAttribute('aria-selected', String(ativo));
        if (ativo && aviso) aviso.textContent = b.dataset.aviso;
      }
      lista.scrollTop = 0;
      ajustarCaixa(lista);
    }

    filtro.addEventListener('click', (ev) => {
      const b = ev.target.closest('button[data-loja]');
      if (b) mostrar(b.dataset.loja);
    });
  });

  const caixas = [...document.querySelectorAll('[data-visiveis]')];
  const ajustarTodas = () => caixas.forEach(ajustarCaixa);
  ajustarTodas();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(ajustarTodas);
  window.addEventListener('load', ajustarTodas);
  window.addEventListener('resize', ajustarTodas);
})();
