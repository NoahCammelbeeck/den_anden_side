// ===== Kurv =====
// Gemmer varer i browseren, viser antallet ved "cart" i menuen
// og åbner kurv-popoveren (K_bsflow_frame.svg), når man klikker på "cart".

window.DAS_CART = (() => {
  const KEY = 'das-cart';
  const MAX_QTY = 10;

  function read() {
    try { return JSON.parse(localStorage.getItem(KEY)) || []; }
    catch { return []; }
  }
  function write(items) {
    try { localStorage.setItem(KEY, JSON.stringify(items)); } catch { /* ignore */ }
    updateBadge();
    document.dispatchEvent(new Event('das:cartchange'));
  }

  // Samme vare med samme valg lægges sammen
  function add(item) {
    const items = read();
    const key = JSON.stringify([item.type, item.id, item.options || {}]);
    const existing = items.find((i) => JSON.stringify([i.type, i.id, i.options || {}]) === key);
    if (existing) {
      existing.qty = Math.min(MAX_QTY, existing.qty + item.qty);
      Object.assign(existing, { image: item.image ?? existing.image, meta: item.meta ?? existing.meta });
    } else {
      items.push(item);
    }
    write(items);
  }

  function setQty(index, qty) {
    const items = read();
    if (!items[index]) return;
    items[index].qty = Math.min(MAX_QTY, Math.max(1, qty));
    write(items);
  }

  function remove(index) {
    const items = read();
    items.splice(index, 1);
    write(items);
  }

  function clear() { write([]); }

  /* ---------- Rabatter fundet i darkshoppen (hard mode) ----------
     Gælder merch i kurven og trækkes fra ved checkout. */
  const DISC_KEY = 'das-discounts';
  const MERCH = ['merch'];
  function discounts() {
    try { return JSON.parse(localStorage.getItem(DISC_KEY)) || []; }
    catch { return []; }
  }
  function addDiscount(d) {
    const list = discounts();
    if (list.some((x) => x.id === d.id)) return;
    list.push({ id: d.id, percent: d.percent });
    try { localStorage.setItem(DISC_KEY, JSON.stringify(list)); } catch { /* ignore */ }
    document.dispatchEvent(new Event('das:cartchange'));
  }
  function clearDiscounts() {
    try { localStorage.removeItem(DISC_KEY); } catch { /* ignore */ }
  }
  const discountPercent = () => Math.min(100, discounts().reduce((s, d) => s + d.percent, 0));
  const subtotal = () => read().reduce((sum, i) => sum + (i.price || 0) * i.qty, 0);
  const merchTotal = () => read()
    .filter((i) => MERCH.includes(i.type))
    .reduce((sum, i) => sum + (i.price || 0) * i.qty, 0);
  const discountAmount = () => Math.round((merchTotal() * discountPercent()) / 100);

  const kr = (n) => `${Number(n || 0).toLocaleString('da-DK')} kr`;

  // Undertekst til varen: dato/sted for events, valg for merch og gavekort
  function metaLines(item) {
    if (Array.isArray(item.meta) && item.meta.length) return item.meta;
    const o = item.options || {};
    const lines = [];
    if (o.color) lines.push(`Color: ${o.color}`);
    if (o.size) lines.push(`Size: ${o.size}`);
    if (o.amount) lines.push(`Amount: ${kr(o.amount)}`);
    return lines;
  }

  const count = () => read().reduce((sum, i) => sum + i.qty, 0);
  const total = () => subtotal() - discountAmount();

  function updateBadge() {
    const n = count();
    document.querySelectorAll('[data-cart-count]').forEach((el) => {
      el.textContent = n ? ` (${n})` : '';
    });
  }

  document.addEventListener('DOMContentLoaded', updateBadge);
  document.addEventListener('das:pageload', updateBadge);   // efter sideskift (js/router.js)

  return {
    add, read, count, total, subtotal, setQty, remove, clear, kr, metaLines, MAX_QTY,
    discounts, addDiscount, clearDiscounts, discountPercent, discountAmount,
  };
})();


/* =========================================================
   KURV-POPOVER
   1) De tre lilla streger løber fra "cart" i menuen ned til kurven.
   2) Kurven folder sig ud oppefra og ned (som Code of Conduct-boksen).
   Computer: kolonne 10–12. Mobil/tablet: hele bredden.
   Designet er 343 designpx bredt – --k skalerer det til boksens bredde.
   ========================================================= */
(() => {
  const CART = window.DAS_CART;
  const DESIGN_W = 343;
  const PIPE_SPAN = 72;        // højden på stregernes to buer (designpx)
  const PIPE_RUN = 129;        // hvor langt til venstre stregerne ender, målt fra den højre streg
  const PIPES_MS = 650;
  const UNFOLD_MS = 520;

  const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const kr = (n) => `${Number(n || 0).toLocaleString('da-DK')} kr`;
  const esc = (s = '') => String(s).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));

  const X_ICON = `
    <svg viewBox="302 19 13 14" aria-hidden="true">
      <path d="M313.125 33L303.105 19H304.805L314.825 33H313.125ZM302.165 33L307.865 25.02L308.825 26.12L303.905 33H302.165ZM309.125 26.04L308.125 25.02L312.445 19H314.165L309.125 26.04Z" fill="currentColor"/>
    </svg>`;

  let dialog = null;
  let origin = null;           // "cart"-linket i menuen
  let busy = false;

  function build() {
    dialog = document.createElement('dialog');
    dialog.className = 'cart-pop';
    dialog.setAttribute('aria-labelledby', 'cart-pop-title');
    dialog.innerHTML = `
      <svg class="cart-pop__pipes" data-cart-pipes aria-hidden="true">
        <path pathLength="1"/><path pathLength="1"/><path pathLength="1"/>
      </svg>
      <div class="cart-pop__panel" data-cart-panel>
        <div class="cart-pop__frame" data-cart-frame></div>
        <div class="cart-pop__content" data-cart-content>
          <button class="cart-pop__close btn-state" type="button" data-cart-close aria-label="Luk kurven">${X_ICON}</button>
          <h2 class="cart-pop__title" id="cart-pop-title">Items in cart</h2>
          <ul class="cart-pop__list" data-cart-list></ul>
          <p class="cart-pop__status" data-cart-status aria-live="polite"></p>
          <a class="cart-pop__checkout btn-state" href="checkout.html" data-cart-checkout>Checkout</a>
        </div>
      </div>`;

    dialog.querySelector('[data-cart-close]').addEventListener('click', close);
    // Klik uden for kurven lukker den
    dialog.addEventListener('click', (e) => { if (e.target === dialog) close(); });
    dialog.addEventListener('cancel', (e) => { e.preventDefault(); close(); });

    // Antal, slet
    dialog.querySelector('[data-cart-list]').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-cart-action]');
      if (!btn) return;
      const index = Number(btn.closest('[data-index]').dataset.index);
      const item = CART.read()[index];
      if (!item) return;
      const action = btn.dataset.cartAction;
      if (action === 'plus') CART.setQty(index, item.qty + 1);
      if (action === 'minus') CART.setQty(index, item.qty - 1);
      if (action === 'delete') CART.remove(index);
    });

    // Checkout: videre til checkout.html (js/router.js skifter siden) – ikke med en tom kurv
    dialog.querySelector('[data-cart-checkout]').addEventListener('click', (e) => {
      if (CART.count()) return;
      e.preventDefault();
      dialog.querySelector('[data-cart-status]').textContent = 'Your cart is empty';
    });

    document.body.appendChild(dialog);
    return dialog;
  }

  const metaFor = CART.metaLines;

  function render() {
    if (!dialog) return;
    const items = CART.read();
    const list = dialog.querySelector('[data-cart-list]');
    dialog.querySelector('[data-cart-status]').textContent = '';
    dialog.querySelector('[data-cart-checkout]').setAttribute('aria-disabled', String(!items.length));

    if (!items.length) {
      list.innerHTML = '<li class="cart-pop__empty">Your cart is empty</li>';
      return;
    }

    list.innerHTML = items.map((item, i) => {
      // Events: dato + lille sted-linje. Merch: alle valg i samme størrelse.
      const fromEvent = Array.isArray(item.meta) && item.meta.length;
      const meta = metaFor(item);
      const [first, ...rest] = meta;
      const restHTML = rest.map((l) => (fromEvent ? `<small>${esc(l)}</small>` : `<br>${esc(l)}`)).join('');
      const image = item.image
        ? `<img src="${esc(item.image)}" alt="">`
        : '<img class="cart-item__symbol" src="assets/symbol.svg" alt="">';
      return `
        <li class="cart-item" data-index="${i}">
          <div class="cart-item__image">${image}</div>
          <div class="cart-item__info">
            <p class="cart-item__name">${esc(item.name)}</p>
            <div class="cart-item__row">
              <p class="cart-item__meta">${esc(first || '')}${restHTML}</p>
              <button class="cart-item__step btn-state" type="button" data-cart-action="minus" aria-label="En mindre"
                ${item.qty <= 1 ? 'disabled' : ''}>–</button>
              <span class="cart-item__qty" aria-label="Antal">${item.qty}</span>
              <button class="cart-item__step btn-state" type="button" data-cart-action="plus" aria-label="En mere"
                ${item.qty >= CART.MAX_QTY ? 'disabled' : ''}>+</button>
            </div>
          </div>
          <div class="cart-item__foot">
            <button class="cart-item__delete btn-state" type="button" data-cart-action="delete">Delete</button>
            <span class="cart-item__price">${kr((item.price || 0) * item.qty)}</span>
          </div>
        </li>`;
    }).join('');
  }

  document.addEventListener('das:cartchange', render);

  /* ---------- Placering ---------- */
  function place() {
    const root = getComputedStyle(document.documentElement);
    const vw = document.documentElement.clientWidth;
    const vh = window.innerHeight;
    const edge = parseFloat(root.getPropertyValue('--edge')) || 40;
    const gap = parseFloat(root.getPropertyValue('--gap')) || 20;
    const headerH = parseFloat(root.getPropertyValue('--header-h')) || 88;
    const col = (vw - 2 * edge - 11 * gap) / 12;

    const right = vw - edge;
    const width = vw > 960 ? 3 * col + 2 * gap : vw - 2 * edge;
    const left = right - width;
    const k = Math.min(width / DESIGN_W, 1.4);

    // Stregerne starter lige under "cart" og ender i kurvens top
    const link = origin?.getBoundingClientRect();
    const startY = link ? link.bottom + 4 : headerH - 20;
    const panelTop = Math.max(startY + PIPE_SPAN + 6, headerH + 54);
    const drop = panelTop - startY - PIPE_SPAN;        // det lodrette stykke før første bue
    const xR = right - 6;                              // højre streg

    const pipes = dialog.querySelector('[data-cart-pipes]');
    const svgLeft = xR - PIPE_RUN - 4;
    Object.assign(pipes.style, {
      left: `${svgLeft}px`, top: `${startY}px`,
      width: `${PIPE_RUN + 8}px`, height: `${panelTop - startY + 2}px`,
    });
    // Tre parallelle streger (9px imellem), som i designet
    const R = xR - svgLeft;
    pipes.querySelectorAll('path').forEach((path, i) => {
      const x = R - 18 + i * 9;
      const r1 = 27 + i * 9;                // første bue: inderste streg har mindst radius
      const r2 = 45 - i * 9;                // anden bue: omvendt
      const hx = R - 84;
      path.setAttribute('d',
        `M${x} 0V${drop}A${r1} ${r1} 0 0 1 ${x - r1} ${drop + r1}H${hx}` +
        `A${r2} ${r2} 0 0 0 ${hx - r2} ${drop + r1 + r2}V${drop + PIPE_SPAN + 2}`);
    });

    // Bunden: lige over READ-knappen, hvis den står i højre side – ellers skærmens kant
    let bottom = vh - edge;
    const read = document.querySelector('.radio-btn--read');
    const r = read?.getBoundingClientRect();
    if (vw > 960 && r && r.height && r.top > panelTop + 300) bottom = r.top - 9;
    const height = Math.max(260, bottom - panelTop);

    const panel = dialog.querySelector('[data-cart-panel]');
    Object.assign(panel.style, { left: `${left}px`, top: `${panelTop}px`, width: `${width}px`, height: `${height}px` });
    panel.style.setProperty('--k', k.toFixed(4));
  }

  /* ---------- Åbn / luk ---------- */
  const anim = (el, frames, ms, easing, extra = {}) =>
    el.animate(frames, { duration: ms, easing, fill: 'both', ...extra });

  function open(link) {
    if (busy) return;
    if (!dialog || !document.contains(dialog)) build();
    if (dialog.open) { close(); return; }
    origin = link;
    render();
    dialog.showModal();
    place();
    link?.classList.add('is-open');
    link?.setAttribute('aria-expanded', 'true');

    const paths = dialog.querySelectorAll('[data-cart-pipes] path');
    const frame = dialog.querySelector('[data-cart-frame]');
    const content = dialog.querySelector('[data-cart-content]');
    dialog.getAnimations({ subtree: true }).forEach((a) => a.cancel());
    if (reduceMotion()) return;

    busy = true;
    // 1) stregerne løber
    paths.forEach((p, i) => anim(p, [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }],
      PIPES_MS, 'cubic-bezier(0.5, 0, 0.3, 1)', { delay: i * 60 }));
    // 2) kurven folder sig ud oppefra og ned
    anim(frame, [{ clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)' }],
      UNFOLD_MS, 'cubic-bezier(0.2, 0.8, 0.2, 1)', { delay: PIPES_MS + 60 });
    const last = anim(content, [{ opacity: 0 }, { opacity: 0, offset: 0.55 }, { opacity: 1 }],
      UNFOLD_MS + 150, 'ease', { delay: PIPES_MS + 60 });
    last.onfinish = () => { busy = false; };
  }

  function close() {
    if (!dialog?.open) return;
    const link = origin && document.contains(origin) ? origin : null;
    const done = () => {
      dialog.close();
      dialog.getAnimations({ subtree: true }).forEach((a) => a.cancel());
      link?.classList.remove('is-open');
      link?.setAttribute('aria-expanded', 'false');
      link?.focus({ preventScroll: true });
      busy = false;
    };
    if (reduceMotion()) { done(); return; }

    busy = true;
    const paths = dialog.querySelectorAll('[data-cart-pipes] path');
    const frame = dialog.querySelector('[data-cart-frame]');
    const content = dialog.querySelector('[data-cart-content]');
    // Omvendt: kurven folder sig op, så trækker stregerne sig tilbage
    anim(content, [{ opacity: 1 }, { opacity: 0 }], 140, 'ease');
    anim(frame, [{ clipPath: 'inset(0 0 0% 0)' }, { clipPath: 'inset(0 0 100% 0)' }],
      360, 'cubic-bezier(0.6, 0, 0.8, 0.2)');
    let last;
    paths.forEach((p, i) => {
      last = anim(p, [{ strokeDashoffset: 0 }, { strokeDashoffset: 1 }],
        380, 'cubic-bezier(0.6, 0, 0.8, 0.2)', { delay: 340 + (2 - i) * 40 });
    });
    last.onfinish = done;
  }

  window.addEventListener('resize', () => { if (dialog?.open) place(); });
  document.addEventListener('das:unload', () => { if (dialog?.open) dialog.close(); dialog = null; });

  // Ét lyttepunkt for hele siden – virker også efter sideskift (js/router.js)
  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[href="#cart"]');
    if (!link) return;
    e.preventDefault();
    open(link);
  });
})();
