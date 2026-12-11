// Componente "Ofertas recentes" (HTML em scripts/ofertas.mjs, estilo em assets/css/ofertas.css).
// Os cartões já vêm todos no HTML, cada um com data-loja (Amazon com link direto e a tag da REF:).
// Aqui: filtro por loja e aviso de associado, caixa com rolagem, data relativa, parâmetros
// do anúncio nos links internos e registro do clique da Amazon no Pixel.
(function () {
  const params = new URLSearchParams(location.search);
  const utm = params.get('utm_content') || '';
  const utms = new URLSearchParams();
  params.forEach((v, k) => { if (k.startsWith('utm_')) utms.set(k, v); });

  // "2026-11-15T17:36:27+00:00" → hoje / ontem / há N dias, no horário de quem abre a página.
  const quando = (iso) => {
    const dias = Math.floor((new Date().setHours(0, 0, 0, 0) - new Date(iso).setHours(0, 0, 0, 0)) / 864e5);
    return dias <= 0 ? 'hoje' : dias === 1 ? 'ontem' : `há ${dias} dias`;
  };

  // A caixa mostra N cartões inteiros (data-visiveis); os outros rolam dentro dela.
  function ajustarCaixa(lista) {
    const n = Number(lista.dataset.visiveis || 0);
    const visiveis = [...lista.children].filter((c) => !c.hidden);
    const proximo = visiveis[n];
    if (!n || !proximo) { lista.style.maxHeight = ''; return; }
    const estilo = getComputedStyle(lista);
    lista.style.maxHeight =
      `${proximo.offsetTop - visiveis[0].offsetTop - (parseFloat(estilo.rowGap) || 0) + 2 * parseFloat(estilo.paddingTop)}px`;
  }

  const listas = [];
  document.querySelectorAll('.ofertas-lista').forEach((bloco) => {
    const lista = bloco.querySelector('.of-trilho');
    const filtro = bloco.querySelector('.of-filtro');
    const aviso = bloco.querySelector('.of-aviso');
    if (!lista) return;
    listas.push(lista);

    lista.querySelectorAll('time[datetime]').forEach((t) => { t.textContent = quando(t.dateTime); });

    if ([...utms].length) {
      lista.querySelectorAll('a.of-cartao[href*="promos/oferta/"]').forEach((a) => {
        a.href += `${a.href.includes('?') ? '&' : '?'}${utms}`;
      });
    }

    // Clique na Amazon: registra no Pixel sem trocar o link nem segurar a navegação.
    lista.querySelectorAll('a.of-cartao[data-loja="amazon"]').forEach((a) => {
      a.addEventListener('click', () => {
        if (!window.REF || !window.REF.evento) return;
        const dados = { content_category: 'amazon', content_ids: [a.dataset.id],
          content_name: a.querySelector('.of-titulo')?.textContent || '' };
        if (utm) dados.utm_content = utm;
        window.REF.evento('ViewContent', dados);
      });
    });

    if (!filtro) return;
    filtro.addEventListener('click', (ev) => {
      const botao = ev.target.closest('button[data-loja]');
      if (!botao) return;
      const loja = botao.dataset.loja;
      for (const c of lista.children) {
        if (c.dataset.loja) c.hidden = c.dataset.loja !== loja; // o último cartão (of-fim) fica sempre
      }
      for (const b of filtro.querySelectorAll('button')) b.setAttribute('aria-selected', String(b === botao));
      if (aviso) aviso.textContent = botao.dataset.aviso;
      lista.scrollTop = 0;
      ajustarCaixa(lista);
    });
  });

  const ajustarTodas = () => listas.forEach(ajustarCaixa);
  ajustarTodas();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(ajustarTodas);
  window.addEventListener('load', ajustarTodas);
  window.addEventListener('resize', ajustarTodas);
})();
