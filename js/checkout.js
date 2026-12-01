// ===== Checkout (checkout.html) =====
// Trin 1: email, fornavn, efternavn, telefon (+ nyhedsbrev)
// Trin 2: kort eller MobilePay. Kurven vises hele vejen, så man ved, hvad man køber.
// Det er et skoleprojekt: der trækkes ingen penge, og kortoplysninger gemmes eller sendes aldrig.
// Efter "køb" gemmes en kvittering (uden kortdata) og man sendes til order.html.

(() => {
  const CART = window.DAS_CART;
  const form = document.querySelector('[data-co-form]');
  if (!form || !CART) return;

  const ORDER_KEY = 'das-last-order';
  const steps = [...form.querySelectorAll('[data-step]')];
  const kr = CART.kr;
  const esc = (s = '') => String(s).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));

  /* ---------- Kurven ---------- */
  function lineHTML(item) {
    const meta = CART.metaLines(item);
    const image = item.image
      ? `<img src="${esc(item.image)}" alt="">`
      : '<img class="co-line__symbol" src="assets/symbol.svg" alt="">';
    return `
      <li class="co-line">
        <div class="co-line__image">${image}</div>
        <div>
          <p class="co-line__name">${esc(item.name)}</p>
          <p class="co-line__meta">${[...meta, `Qty: ${item.qty}`].map(esc).join('<br>')}</p>
        </div>
        <span class="co-line__price">${kr((item.price || 0) * item.qty)}</span>
      </li>`;
  }

  let paid = false;
  const cleanup = new AbortController();
  document.addEventListener('das:unload', () => cleanup.abort(), { once: true });

  function renderCart() {
    if (paid) return;
    const items = CART.read();
    const empty = !items.length;
    document.querySelector('[data-co-items]').innerHTML = items.map(lineHTML).join('');
    document.querySelector('[data-co-total]').textContent = kr(CART.total());
    // Rabat fra darkshoppen (gælder merch)
    const off = CART.discountAmount();
    document.querySelector('[data-co-discount-rows]').hidden = !off;
    document.querySelector('[data-co-subtotal]').textContent = kr(CART.subtotal());
    document.querySelector('[data-co-discount-label]').textContent = `Merch discount (${CART.discountPercent()}%)`;
    document.querySelector('[data-co-discount]').textContent = `−${kr(off)}`;
    document.querySelector('[data-co-pay-total]').textContent = kr(CART.total());
    document.querySelector('.co-summary').hidden = empty;
    document.querySelector('[data-co-empty]').hidden = !empty;
    form.hidden = empty;
  }
  renderCart();
  document.addEventListener('das:cartchange', renderCart, { signal: cleanup.signal });

  /* ---------- Validering ---------- */
  const digits = (v) => v.replace(/\D/g, '');

  const rules = {
    email: (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? '' : 'Enter a valid email'),
    firstName: (v) => (v.trim() ? '' : 'Enter your first name'),
    lastName: (v) => (v.trim() ? '' : 'Enter your last name'),
    phone: (v) => (digits(v).length >= 8 ? '' : 'Enter a valid phone number'),
    cardName: (v) => (v.trim() ? '' : 'Enter the name on the card'),
    // Det er en demo: alle kortnumre med 12–19 cifre og en gyldig måned godtages
    cardNumber: (v) => {
      const d = digits(v);
      return d.length >= 12 && d.length <= 19 ? '' : 'Enter the card number';
    },
    cardExpiry: (v) => {
      const m = /^(\d{2})\/(\d{2})$/.exec(v);
      return m && +m[1] >= 1 && +m[1] <= 12 ? '' : 'Use MM/YY';
    },
    cardCvc: (v) => (/^\d{3,4}$/.test(v) ? '' : '3 or 4 digits'),
  };

  function check(input) {
    const rule = rules[input.name];
    if (!rule) return true;
    const msg = rule(input.value);
    const field = input.closest('.co-field');
    field.classList.toggle('is-invalid', Boolean(msg));
    field.querySelector('.co-field__error').textContent = msg;
    return !msg;
  }

  function checkAll(container) {
    const inputs = [...container.querySelectorAll('.co-input')]
      .filter((i) => !i.closest('[hidden]'));
    const bad = inputs.filter((i) => !check(i));
    bad[0]?.focus();
    return !bad.length;
  }

  // Ret fejl løbende, når man har været i et felt
  form.addEventListener('focusout', (e) => { if (e.target.matches('.co-input') && e.target.value) check(e.target); });
  form.addEventListener('input', (e) => {
    const input = e.target;
    if (input.dataset.format) format(input);
    if (input.closest('.is-invalid')) check(input);
  });

  /* ---------- Formatering af kortfelter ---------- */
  function format(input) {
    const d = digits(input.value);
    if (input.dataset.format === 'card') input.value = d.slice(0, 19).replace(/(\d{4})(?=\d)/g, '$1 ');
    if (input.dataset.format === 'expiry') input.value = d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2, 4)}` : d;
    if (input.dataset.format === 'cvc') input.value = d.slice(0, 4);
  }

  /* ---------- Trin ---------- */
  function goTo(n) {
    steps.forEach((s) => { s.hidden = Number(s.dataset.step) !== n; });
    document.querySelectorAll('[data-step-label]').forEach((li) => {
      const step = Number(li.dataset.stepLabel);
      li.classList.toggle('is-active', step === n);
      li.classList.toggle('is-done', step < n);
      if (step === n) li.setAttribute('aria-current', 'step');
      else li.removeAttribute('aria-current');
    });
    const top = document.querySelector('.co__intro').getBoundingClientRect().top + window.scrollY;
    const headerH = document.querySelector('.site-header')?.offsetHeight || 0;
    if (window.scrollY > top) window.scrollTo({ top: top - headerH - 20 });
    steps[n - 1].querySelector('input:not([type="radio"]), button')?.focus({ preventScroll: true });
  }

  form.querySelector('[data-co-next]').addEventListener('click', () => {
    if (checkAll(steps[0])) goTo(2);
  });
  form.querySelector('[data-co-back]').addEventListener('click', () => goTo(1));

  // Klik på trinene øverst: tilbage til "Your info", eller frem til betaling når info er i orden
  document.querySelectorAll('[data-step-label]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const step = Number(btn.dataset.stepLabel);
      if (step === 1) goTo(1);
      else if (checkAll(steps[0])) goTo(2);
    });
  });

  // Enter i trin 1 = videre, ikke betal
  steps[0].addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.matches('input:not([type="checkbox"])')) {
      e.preventDefault();
      form.querySelector('[data-co-next]').click();
    }
  });

  /* ---------- Betalingsmetode ---------- */
  function setMethod(method) {
    steps[1].dataset.method = method;
    form.querySelectorAll('[data-method-panel]').forEach((p) => { p.hidden = p.dataset.methodPanel !== method; });
  }
  form.querySelectorAll('input[name="method"]').forEach((r) => {
    r.addEventListener('change', () => setMethod(r.value));
  });
  setMethod(form.querySelector('input[name="method"]:checked').value);

  /* ---------- Betal ---------- */
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!CART.count()) return;
    if (!checkAll(steps[0])) { goTo(1); return; }
    const method = form.elements.method.value;
    if (method === 'card' && !checkAll(steps[1])) return;

    const data = new FormData(form);
    const order = {
      number: `DAS-${Date.now().toString(36).toUpperCase().slice(-6)}`,
      date: new Date().toISOString(),
      firstName: data.get('firstName').trim(),
      lastName: data.get('lastName').trim(),
      email: data.get('email').trim(),
      newsletter: data.get('newsletter') === 'on',
      method: method === 'card' ? `Card ending in ${digits(data.get('cardNumber')).slice(-4)}` : 'MobilePay',
      items: CART.read(),
      subtotal: CART.subtotal(),
      discountPercent: CART.discountPercent(),
      discount: CART.discountAmount(),
      total: CART.total(),
    };
    // Kortfelterne tømmes – de gemmes ingen steder
    ['cardName', 'cardNumber', 'cardExpiry', 'cardCvc'].forEach((n) => { form.elements[n].value = ''; });

    paid = true;
    try { sessionStorage.setItem(ORDER_KEY, JSON.stringify(order)); } catch { /* ignore */ }
    if (order.discount) CART.clearDiscounts();     // en fundet rabat bruges én gang
    CART.clear();

    // Via et link, så js/router.js skifter siden uden at radioen stopper.
    // Sker det ikke (fx når siden er åbnet som fil), går vi direkte til tak-siden.
    const link = document.createElement('a');
    link.href = 'order.html';
    link.hidden = true;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => {
      if (!/order\.html$/.test(location.pathname)) location.href = 'order.html';
    }, 1500);
  });
})();
