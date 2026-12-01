// ===== Singleview =====
// Viser ét event, ét stykke merch, et gavekort eller en Clubbemarked-dag.
// Typen og id'et læses fra adressen: product.html?type=merch&id=owh

(() => {
  const API = window.DAS_API;
  const CART = window.DAS_CART;

  const card = document.querySelector('[data-sv]');
  if (!card || !API) return;

  const $ = (sel) => card.querySelector(sel);
  const els = {
    pipes: $('[data-sv-pipes]'),
    media: $('[data-sv-media]'),
    title: $('[data-sv-title]'),
    meta: $('[data-sv-meta]'),
    form: $('[data-sv-form]'),
    qty: $('[data-qty-value]'),
    priceLabel: $('[data-price-label]'),
    priceNow: $('[data-price-now]'),
    priceOld: $('[data-price-old]'),
    desc: $('[data-sv-desc]'),
    options: $('[data-sv-options]'),
    msg: $('[data-sv-msg]'),
    cartBtn: $('[data-add-to-cart]'),
    cartLabel: $('[data-cart-label]'),
  };

  const params = new URLSearchParams(location.search);
  const type = params.get('type') || 'merch';
  const id = params.get('id');

  const MAX_QTY = 10;
  let qty = 1;
  let item = null;           // det viste produkt/event, normaliseret
  const chosen = {};         // valgte muligheder (farve, størrelse, beløb)

  /* ---------- Hjælpere ---------- */
  const formatKr = (n) =>
    `${Number(n).toLocaleString('da-DK', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} kr`;

  function escapeHTML(str = '') {
    return String(str).replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    }[c]));
  }

  function parseDate(iso) {
    const [y, m, d] = iso.split('-').map(Number);
    return new Date(y, m - 1, d);
  }

  // "Friday 4/12/2026"
  function formatDate(iso) {
    const d = parseDate(iso);
    const weekday = d.toLocaleDateString('en-GB', { weekday: 'long' });
    return `${weekday} ${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`;
  }

  // Overskrift ud fra line-up: "BAUGRUPPE90+ / Lisa Korver / & more"
  function headlineFromLineup(lineup, fallback) {
    if (!lineup || !lineup.length) return [fallback];
    const lines = lineup.slice(0, 2);
    if (lineup.length > 2) lines.push('& more');
    return lines;
  }

  /* ---------- Hent data ---------- */
  async function load() {
    switch (type) {
      case 'event': {
        const ev = id ? await API.getEvent(id) : (await API.getUpcomingEvents())[0];
        if (!ev) return null;
        return {
          kind: 'event',
          cartType: 'event',
          id: ev.id,
          name: ev.title,
          titleLines: headlineFromLineup(ev.lineup, ev.title),
          meta: [formatDate(ev.date), ev.venue],
          image: ev.poster,
          price: ev.price,
          oldPrice: ev.oldPrice,
          priceLabel: 'Price',
          description: ev.description,
        };
      }
      case 'market': {
        const m = await API.getMarket(id);
        if (!m) return null;
        const time = [m.startTime, m.endTime].filter(Boolean).map((t) => t.slice(0, 5)).join('–');
        return {
          kind: 'market',
          cartType: 'market-stall',
          id: m.id,
          name: `${m.title} – stall`,
          titleLines: [m.title, 'Book a stall'],
          meta: [formatDate(m.date), time, m.venue].filter(Boolean),
          image: m.poster,
          price: m.price,
          oldPrice: m.oldPrice,
          priceLabel: 'Price',
          description: m.description,
          maxQty: m.stallsLeft,
          date: m.date,
        };
      }
      case 'giftcard':
        return {
          kind: 'giftcard',
          cartType: 'giftcard',
          id: 'giftcard',
          name: 'DAS Gift Card',
          titleLines: ['DAS', 'Gift Card'],
          meta: [],
          image: '',
          price: API.GIFTCARD_AMOUNTS[0],
          oldPrice: null,
          priceLabel: 'Price',
          description:
            'Give someone a night out at DAS. The card works at the entrance and in the bar at ' +
            'Den Anden Side (not online) and must be used within a year. Pick it up at the club ' +
            'or have it sent as a letter.',
          amounts: API.GIFTCARD_AMOUNTS,
        };
      default: {
        const p = await API.getProduct(id);
        if (!p) return null;
        return {
          kind: 'merch',
          cartType: 'merch',
          id: p.id,
          name: p.name,
          titleLines: [p.name],
          meta: [],
          image: p.image,
          price: p.price,
          oldPrice: p.oldPrice,
          priceLabel: 'Price',
          description: p.description,
          colors: p.colors || [],
          sizes: p.sizes || [],
          soldOut: p.soldOut,
        };
      }
    }
  }

  /* ---------- Visning ---------- */
  function renderMedia() {
    const { kind, image, name } = item;

    if (kind === 'giftcard') {
      els.media.innerHTML = `
        <div class="sv-giftcard" aria-hidden="true">
          <img class="sv-giftcard__symbol" src="assets/symbol.svg" alt="">
          <span class="sv-giftcard__label">Gift Card</span>
          <span class="sv-giftcard__amount" data-giftcard-amount>${formatKr(chosen.amount || item.amounts[0]).replace(',00', '')}</span>
        </div>`;
      return;
    }

    if (kind === 'market' && !image) {
      els.media.innerHTML = `
        <div class="sv-poster" aria-hidden="true">
          <span class="sv-poster__title">Clubbe&shy;marked</span>
          <span class="sv-poster__date">${escapeHTML(item.meta[0])}</span>
        </div>`;
      return;
    }

    els.media.innerHTML = image
      ? `<img class="sv-card__image" src="${escapeHTML(image)}" alt="${escapeHTML(name)}">`
      : '';
  }

  function renderPrice() {
    const unit = item.kind === 'giftcard' ? (chosen.amount || item.price) : item.price;
    els.priceLabel.textContent = item.priceLabel;
    els.priceNow.textContent = unit != null ? formatKr(unit) : 'TBA';
    els.priceOld.textContent = item.oldPrice != null ? formatKr(item.oldPrice) : '';
  }

  function makeSelect(name, label, values) {
    const options = values
      .map((v) => `<option value="${escapeHTML(v.value)}">${escapeHTML(v.label)}</option>`)
      .join('');
    return `
      <label class="sv-select">
        <span class="sr-only">${escapeHTML(label)}</span>
        <select name="${name}" data-option="${name}" required>
          <option value="" selected disabled>${escapeHTML(label)}</option>
          ${options}
        </select>
        <svg class="sv-select__icon" viewBox="0 0 14 12" aria-hidden="true"><path d="M0 1h14M0 6h14M0 11h14" stroke="currentColor" stroke-width="2"/></svg>
      </label>`;
  }

  function renderOptions() {
    const parts = [];
    if (item.kind === 'merch') {
      if (item.colors.length) {
        parts.push(makeSelect('color', 'Choose Color', item.colors.map((c) => ({ value: c.name, label: c.name }))));
      }
      if (item.sizes.length) {
        parts.push(makeSelect('size', 'Choose Size', item.sizes.map((s) => ({ value: s, label: s }))));
      }
    }
    if (item.kind === 'giftcard') {
      parts.push(makeSelect('amount', 'Choose Amount', item.amounts.map((a) => ({ value: a, label: formatKr(a) }))));
    }

    els.options.innerHTML = parts.join('');
    els.options.hidden = !parts.length;
    els.options.dataset.count = parts.length;

    els.options.querySelectorAll('select').forEach((sel) => {
      sel.addEventListener('change', () => {
        const key = sel.dataset.option;
        chosen[key] = key === 'amount' ? Number(sel.value) : sel.value;
        sel.closest('.sv-select').classList.add('is-chosen');
        els.msg.textContent = '';
        if (key === 'amount') {
          renderPrice();
          const label = card.querySelector('[data-giftcard-amount]');
          if (label) label.textContent = formatKr(chosen.amount).replace(',00', '');
        }
      });
    });
  }

  function render() {
    card.dataset.kind = item.kind;
    document.title = `${item.name} – Den Anden Side`;

    // Rørene fra designet: event-udgaven til event/marked, merch-udgaven til merch/gavekort
    const pipes = item.kind === 'event' || item.kind === 'market' ? 'event' : 'merch';
    els.pipes.src = `assets/product/pipes-${pipes}.svg`;

    els.title.innerHTML = item.titleLines.map(escapeHTML).join('<br>');
    els.meta.hidden = !item.meta.length;
    els.meta.innerHTML = item.meta.map(escapeHTML).join('<br>');
    els.desc.textContent = item.description || 'More info coming soon.';

    renderMedia();
    renderPrice();
    renderOptions();
    updateQty(0);

    fitTitle();
    joinPipes();

    if (item.soldOut) {
      els.cartBtn.disabled = true;
      els.cartLabel.innerHTML = 'Sold<br>Out';
    }
    card.removeAttribute('aria-busy');
  }

  /* ---------- De nederste lilla streger ----------
     I designet ender de tre streger nederst til venstre (x 736) ved "Choose Color".
     Er der færre valg, fortsætter de vandret: hen til det ene valg,
     eller helt over til stregerne, der bøjer ned i højre side (x 988).
     Tallene er designpx i rør-SVG'ens viewBox (40 183 1069 755). */
  const joinSvg = card.querySelector('[data-sv-join]');

  function joinPipes() {
    if (!joinSvg) return;
    joinSvg.innerHTML = '';
    joinSvg.classList.remove('is-drawn');
    const usesMerchPipes = item && !(item.kind === 'event' || item.kind === 'market');
    const count = Number(els.options.dataset.count || 0);
    if (!usesMerchPipes || count >= 2) return;

    let end = 988;
    if (count === 1) {
      const box = card.getBoundingClientRect();
      const opt = els.options.getBoundingClientRect();
      end = 40 + ((opt.left - box.left) / box.width) * 1069;
    }
    // De tre streger flugter med stregerne til venstre (y 829 / 838 / 847).
    // Stregerne i højre side ligger 2px lavere (y 831 / 840 / 849), så til sidst
    // glider de umærkeligt ned over de sidste 40 designpx.
    joinSvg.innerHTML = [829, 838, 847].map((y, i) => {
      const d = count === 0
        ? `M735 ${y}H948C962 ${y} 974 ${y + 2} 988 ${y + 2}`
        : `M735 ${y}H${end.toFixed(1)}`;
      return `<path class="pipe" d="${d}" pathLength="1" style="--len:${Math.round(end - 735)};--i:${2 - i}"/>`;
    }).join('');
    window.DAS_PIPES?.draw(joinSvg);      // tegnes, når kortet vises (js/main.js)
  }

  /* ---------- Titel og undertitel må ikke ramme Amount-boksen ----------
     Overskriften har plads fra toppen af kortet ned til Amount-rækken
     (47–352 designpx). Er der for meget tekst, gøres titlen mindre. */
  const head = card.querySelector('.sv-card__head');
  const mobile = window.matchMedia('(max-width: 960px)');

  function fitTitle() {
    if (!item) return;
    els.title.style.setProperty('--fit', 1);
    if (mobile.matches) return;
    const u = card.clientWidth / 1065;           // 1 designpixel i px
    const maxHeight = 305 * u;
    for (let fit = 1; fit > 0.5 && head.offsetHeight > maxHeight; fit -= 0.05) {
      els.title.style.setProperty('--fit', fit.toFixed(2));
    }
  }

  // Lyttere på window fjernes igen ved sideskift (js/router.js)
  const cleanup = new AbortController();
  document.addEventListener('das:unload', () => cleanup.abort(), { once: true });
  window.addEventListener('resize', fitTitle, { signal: cleanup.signal });
  document.fonts?.ready.then(fitTitle);

  function renderNotFound(message) {
    card.dataset.kind = 'empty';
    els.title.textContent = message;
    els.meta.hidden = true;
    els.form.hidden = true;
    els.pipes.hidden = true;
    card.removeAttribute('aria-busy');
  }

  /* ---------- Antal ---------- */
  function updateQty(step) {
    const max = Math.max(1, Math.min(MAX_QTY, item?.maxQty ?? MAX_QTY));
    qty = Math.min(max, Math.max(1, qty + step));
    els.qty.textContent = qty;
  }

  card.querySelectorAll('[data-qty-step]').forEach((btn) => {
    btn.addEventListener('click', () => updateQty(Number(btn.dataset.qtyStep)));
  });

  /* ---------- Læg i kurv ---------- */
  els.form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!item || item.soldOut) return;

    // Alle valg skal være truffet
    const missing = [...els.options.querySelectorAll('select')].find((s) => !s.value);
    if (missing) {
      els.msg.textContent = `${missing.options[0].textContent} first`;
      missing.focus();
      return;
    }

    const unit = item.kind === 'giftcard' ? chosen.amount : item.price;
    CART?.add({
      type: item.cartType,
      id: item.id,
      name: item.name,
      price: unit,
      qty,
      options: { ...chosen },
      image: item.kind === 'giftcard' ? '' : (item.image || ''),
      // Undertekst i kurven: dato/sted for events og marked
      meta: item.kind === 'event' || item.kind === 'market' ? item.meta : undefined,
    });

    els.msg.textContent = `Added ${qty} to cart`;
    els.cartLabel.innerHTML = 'Added&nbsp;✓';
    setTimeout(() => { els.cartLabel.innerHTML = 'Put In<br>Cart'; }, 1600);
  });

  /* ---------- Start ---------- */
  load()
    .then((data) => {
      if (!data) return renderNotFound('Not found');
      item = data;
      render();
    })
    .catch((err) => {
      console.error(err);
      renderNotFound('Could not load');
    });
})();
