// ===== Shop: darkshop (hard mode) + lightshop (easy mode) =====

(async () => {
  // Produkterne hentes via js/api.js (Supabase eller js/products.js)
  let PRODUCTS = [];
  try { PRODUCTS = window.DAS_API ? await window.DAS_API.getProducts() : (window.DAS_PRODUCTS || []); }
  catch (err) { console.error(err); PRODUCTS = window.DAS_PRODUCTS || []; }
  const productURL = (id) => `product.html?type=merch&id=${encodeURIComponent(id)}`;
  const DISCOUNTS = window.DAS_DISCOUNTS || [];

  // Mørkets område i designets koordinater (1512px bred side)
  const FIELD = { width: 1512, top: 1090, height: 2100 };
  // Breddegrad 5 ligger på y=1146 og 100 på y=3153 i designet
  const LAT = { y5: 1146, step: (3153.36 - 1146) / 19 };

  const area = document.querySelector('.shop-area');
  const playground = document.querySelector('[data-playground]');
  const dark = document.querySelector('[data-dark]');
  const darkItems = document.querySelector('[data-dark-items]');
  const latitude = document.querySelector('[data-latitude]');
  const darkshop = document.querySelector('[data-darkshop]');
  const lightshop = document.querySelector('[data-lightshop]');
  const grid = document.querySelector('[data-product-grid]');
  const modeSwitch = document.querySelector('[data-mode-switch]');
  const modeLabel = document.querySelector('[data-mode-label]');
  const shopSearch = document.querySelector('[data-shop-search]');
  const shopSearchText = document.querySelector('[data-shop-search-text]');
  const shopSearchIcon = document.querySelector('[data-shop-search-icon]');
  if (!area || !playground) return;

  /* ---------- Fund ----------
     Gemmes kun mens siden er åben – ved genindlæsning er alt mørkt igen */
  const found = new Set();

  // Ryd op efter en tidligere version, der gemte fund i browseren
  try { localStorage.removeItem('das-shop-found'); } catch { /* ignore */ }

  /* ---------- Hjælpere ---------- */
  const pct = (n, of) => `${(n / of) * 100}%`;

  const formatKr = (n) =>
    `${n.toLocaleString('da-DK', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} kr`;

  function escapeHTML(str = '') {
    return String(str).replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    }[c]));
  }

  function place(el, { x, y, w, h }) {
    el.style.order = Math.round(y);   // rækkefølge, når tingene stables på mobil
    el.style.left = pct(x, FIELD.width);
    el.style.top = pct(y - FIELD.top, FIELD.height);
    el.style.width = pct(w, FIELD.width);
    el.style.height = pct(h, FIELD.height);
  }

  /* ================= DARKSHOP ================= */

  // Breddegrader 5–100
  for (let lat = 5; lat <= 100; lat += 5) {
    const li = document.createElement('li');
    li.textContent = lat;
    const y = LAT.y5 + ((lat - 5) / 5) * LAT.step;
    li.style.top = pct(y - FIELD.top, FIELD.height);
    latitude.appendChild(li);
  }

  // Merch
  PRODUCTS.filter((p) => p.dark).forEach((p) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'dark-item';
    btn.dataset.id = p.id;
    btn.tabIndex = -1;                    // kan først fokuseres, når den er fundet
    btn.setAttribute('aria-hidden', 'true');
    btn.innerHTML = `<img src="${p.image}" alt="${escapeHTML(p.name)}" draggable="false">`;
    place(btn, p.dark);
    btn.addEventListener('click', () => {
      if (btn.classList.contains('is-found')) window.DAS_ROUTER ? window.DAS_ROUTER.go(productURL(p.id)) : (location.href = productURL(p.id));
    });
    darkItems.appendChild(btn);
  });

  // Rabatkoder
  DISCOUNTS.forEach((d) => {
    const el = document.createElement('div');
    el.className = 'dark-item dark-discount';
    el.dataset.id = d.id;
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = `
      <span class="dark-discount__value">${d.percent}%</span>
      <span class="dark-discount__text">Discount<br>at checkout</span>`;
    place(el, d.dark);
    darkItems.appendChild(el);
  });

  const darkEls = [...darkItems.querySelectorAll('.dark-item')];

  // Rabatter man allerede har fundet, står som fundet, når man kommer tilbage
  const saved = new Set((window.DAS_CART?.discounts() || []).map((d) => d.id));
  darkEls.filter((el) => el.classList.contains('dark-discount') && saved.has(el.dataset.id)).forEach((el) => {
    el.classList.add('is-found');
    el.removeAttribute('aria-hidden');
    found.add(el.dataset.id);
  });

  function markFound(el) {
    if (el.classList.contains('is-found')) return;
    el.classList.add('is-found');
    el.removeAttribute('aria-hidden');
    if (el.tagName === 'BUTTON') {
      el.tabIndex = 0;
      el.setAttribute('aria-label', `${el.querySelector('img').alt} – se i shoppen`);
    }
    found.add(el.dataset.id);
    // Fundne rabatter gemmes i kurven, så de trækkes fra ved checkout
    const disc = DISCOUNTS.find((d) => d.id === el.dataset.id);
    if (disc) window.DAS_CART?.addDiscount(disc);
  }

  /* ---------- Lyset ---------- */
  let radius = 160;
  let rects = [];          // cache af elementernes placering

  function measure() {
    const pg = playground.getBoundingClientRect();
    radius = Math.max(90, pg.width * 0.105);   // ca. 160px i 1512px-bredde
    dark.style.setProperty('--r', `${radius}px`);
    rects = darkEls.filter((el) => el.offsetParent !== null).map((el) => {   // skjulte (rabatter på mobil) tæller ikke
      const r = el.getBoundingClientRect();
      return { el, x: r.left - pg.left, y: r.top - pg.top, w: r.width, h: r.height };
    });
  }

  const scanner = document.querySelector('[data-scanner]');   // boksen rundt om musen
  // Mobil/tablet: man scroller varerne ind under en scanner midt på skærmen
  const centerMode = window.matchMedia('(max-width: 960px)');

  let prevY = null;   // forrige lys-position (mobil), så hurtige scroll ikke springer ting over

  function shine(clientX, clientY) {
    const pg = playground.getBoundingClientRect();
    const x = clientX - pg.left;
    const y = clientY - pg.top;
    dark.style.setProperty('--x', `${x}px`);
    dark.style.setProperty('--y', `${y}px`);
    if (scanner) {
      scanner.style.setProperty('--x', `${clientX}px`);
      scanner.style.setProperty('--y', `${clientY}px`);
      scanner.classList.add('is-active');
    }

    // Fundet, når lyset rammer ind over midten af tingen.
    // Mobil/tablet: lyset er et vandret bælte, så kun højden tæller – og en ting
    // tæller også, hvis man scroller hurtigt hen over den mellem to scroll-events.
    const band = centerMode.matches;
    const fromY = band && prevY !== null ? Math.min(prevY, y) : y;
    const toY = band && prevY !== null ? Math.max(prevY, y) : y;
    prevY = band ? y : null;

    let changed = false;
    rects.forEach(({ el, x: ex, y: ey, w, h }) => {
      if (el.classList.contains('is-found')) return;
      const insetX = w * 0.2;
      const insetY = h * 0.2;
      const inX = band || (x > ex + insetX && x < ex + w - insetX);
      const inY = toY > ey + insetY && fromY < ey + h - insetY;
      if (inX && inY) {
        markFound(el);
        changed = true;
      }
    });
    if (changed) updateStats();
  }

  function hideLight() {
    prevY = null;
    dark.style.setProperty('--x', '-9999px');
    dark.style.setProperty('--y', '-9999px');
    scanner?.classList.remove('is-active');
  }

  let last = null;   // sidste musposition – så lyset følger med, når man scroller

  // Mobil/tablet: lyset sidder midt på skærmen – vis det, når midten er over mørket
  function scanCenter() {
    if (!centerMode.matches || darkshop.hidden) return;
    measure();   // tingene står i en kolonne, der kan flytte sig, mens billeder indlæses
    const pg = playground.getBoundingClientRect();
    const cx = window.innerWidth / 2;
    const cy = window.innerHeight / 2;
    if (cy < pg.top || cy > pg.bottom) hideLight();
    else shine(cx, cy);
  }

  /* ---------- Søge-lyd (assets/audio/search-loop.mp3) ----------
     Looper, mens musen leder i mørket (hard mode, computer), og toner ud,
     når musen forlader feltet. Lyden kører videre i det skjulte, så den
     fortsætter, hvor den slap, når man kommer tilbage. Web Audio giver et loop uden hak. */
  const searchSound = (() => {
    const SRC = 'assets/audio/search-loop.mp3';
    const VOLUME = 0.8 * 10 ** (4 / 20);   // +4 dB (≈ 1.27) – filen topper ved −9 dB, så den klipper ikke
    const FADE = 0.25;                // sekunder
    let ctx = null;
    let gain = null;
    let started = null;               // Promise, når lyden er hentet og kører
    let fallback = null;              // <audio>, hvis Web Audio ikke kan hente filen (fx file://)
    let wanted = false;
    let suspendTimer = null;

    function unlock() {                // skal ske i et klik (browserens autoplay-regler)
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!ctx && AC) {
        ctx = new AC();
        gain = ctx.createGain();
        gain.gain.value = 0;
        gain.connect(ctx.destination);
      }
      ctx?.resume?.();
      if (!started) started = load();
    }

    async function load() {
      try {
        if (!ctx) throw new Error('no web audio');
        const data = await fetch(SRC).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject()));
        const buffer = await ctx.decodeAudioData(data);
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.loop = true;
        source.connect(gain);
        source.start();
      } catch {
        fallback = new Audio(SRC);
        fallback.loop = true;
        fallback.volume = 0;
      }
      apply();
    }

    function apply() {
      clearTimeout(suspendTimer);
      if (fallback) {
        if (wanted) fallback.play().catch(() => {});
        fadeElement(wanted ? Math.min(1, VOLUME) : 0);   // <audio> kan max 1
        return;
      }
      if (!ctx || !gain) return;
      const now = ctx.currentTime;
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(gain.gain.value, now);
      gain.gain.linearRampToValueAtTime(wanted ? VOLUME : 0, now + FADE);
      if (wanted) ctx.resume();
      else suspendTimer = setTimeout(() => { if (!wanted) ctx.suspend(); }, FADE * 1000 + 100);
    }

    let fadeRaf = 0;
    function fadeElement(target) {
      cancelAnimationFrame(fadeRaf);
      const from = fallback.volume;
      const t0 = performance.now();
      const step = (t) => {
        const k = Math.min(1, (t - t0) / (FADE * 1000));
        fallback.volume = from + (target - from) * k;
        if (k < 1) fadeRaf = requestAnimationFrame(step);
        else if (!target) fallback.pause();
      };
      fadeRaf = requestAnimationFrame(step);
    }

    function set(on) {
      on = on && !centerMode.matches && !darkshop.hidden;
      if (on === wanted) return;
      wanted = on;
      if (on && !started) unlock();
      apply();
    }

    function stop() {
      wanted = false;
      clearTimeout(suspendTimer);
      fallback?.pause();
      ctx?.close?.();
      ctx = null;
    }

    return { unlock, set, stop };
  })();

  // Klik på switchen (eller i feltet) låser lyden op, så den må spille
  modeSwitch?.addEventListener('click', () => searchSound.unlock());

  // Computer: lyset følger musen
  playground.addEventListener('pointerenter', (e) => {
    measure();
    if (e.pointerType === 'mouse') searchSound.set(true);
  });
  playground.addEventListener('pointermove', (e) => {
    if (centerMode.matches) return;
    last = { x: e.clientX, y: e.clientY };
    shine(last.x, last.y);
  });
  playground.addEventListener('pointerdown', (e) => {
    if (centerMode.matches) return;
    searchSound.unlock();
    if (e.pointerType === 'mouse') searchSound.set(true);
    measure();
    last = { x: e.clientX, y: e.clientY };
    shine(last.x, last.y);
  });
  playground.addEventListener('pointerleave', (e) => {
    if (e.pointerType === 'mouse' && !centerMode.matches) { last = null; hideLight(); }
    searchSound.set(false);
  });

  // Lyttere på window fjernes igen, når man skifter side (js/router.js)
  const cleanup = new AbortController();
  document.addEventListener('das:unload', () => { cleanup.abort(); hideLight(); searchSound.stop(); }, { once: true });
  window.addEventListener('scroll', () => {
    if (centerMode.matches) scanCenter();
    else if (last) shine(last.x, last.y);
  }, { passive: true, signal: cleanup.signal });
  window.addEventListener('resize', () => { measure(); scanCenter(); }, { signal: cleanup.signal });
  centerMode.addEventListener('change', () => { last = null; hideLight(); measure(); scanCenter(); }, { signal: cleanup.signal });
  measure();
  scanCenter();

  /* ---------- Stats ---------- */
  const totalDiscount = DISCOUNTS.reduce((sum, d) => sum + d.percent, 0);

  function updateStats() {
    const hidden = PRODUCTS.filter((p) => p.dark);
    const merchFound = hidden.filter((p) => found.has(p.id)).length;
    const discount = DISCOUNTS.filter((d) => found.has(d.id)).reduce((s, d) => s + d.percent, 0);

    document.querySelectorAll('[data-discount-value]').forEach((el) => { el.textContent = `${discount}%`; });
    document.querySelectorAll('[data-discount-bar]').forEach((el) => {
      el.style.width = totalDiscount ? `${(discount / totalDiscount) * 100}%` : '0';
    });
    document.querySelectorAll('[data-discount-text]').forEach((el) => {
      el.textContent = discount >= totalDiscount ? 'All found' : 'Find the rest';
    });
    document.querySelectorAll('[data-merch-value]').forEach((el) => {
      el.textContent = `${merchFound}/${hidden.length}`;
    });
    document.querySelectorAll('[data-merch-bar]').forEach((el) => {
      el.style.width = `${(merchFound / (hidden.length || 1)) * 100}%`;
    });
  }

  /* ================= LIGHTSHOP ================= */
  grid.innerHTML = PRODUCTS.map((p) => {
    const colors = (p.colors || []).map((c) => `<span style="background:${typeof c === 'string' ? c : c.hex}"></span>`).join('');
    const price = p.price != null ? formatKr(p.price) : 'TBA';
    const old = p.oldPrice != null ? `<span class="product-card__old">${formatKr(p.oldPrice)}</span>` : '';

    return `
      <li>
        <a class="product-card" id="product-${p.id}" href="${productURL(p.id)}" aria-label="${escapeHTML(p.name)}">
          <img class="product-card__image" src="${p.image}" alt="" loading="lazy">
          <div class="product-card__info">
            <div class="product-card__main">
              ${p.soldOut ? '<p class="product-card__sold">Sold out</p>' : ''}
              <div class="product-card__meta">
                <h2 class="product-card__name">${escapeHTML(p.name)}</h2>
                ${colors ? `<div class="product-card__colors" aria-label="Farver">${colors}</div>` : ''}
                <p class="product-card__price">
                  <span class="product-card__now">${price}</span>
                  ${old}
                </p>
              </div>
            </div>
          </div>
        </a>
      </li>`;
  }).join('');

  /* ================= SKIFT MELLEM SHOPS ================= */
  function setMode(mode) {
    if (mode === 'light') searchSound.set(false);
    const light = mode === 'light';
    area.dataset.mode = mode;
    darkshop.hidden = light;
    lightshop.hidden = !light;
    modeSwitch.setAttribute('aria-checked', String(light));
    modeLabel.innerHTML = light ? 'Hard<br>mode' : 'Easy<br>mode';
    // Teksten ved switchen: lokker til hard mode i easy mode – øjet hører kun til hard mode
    if (shopSearchText) shopSearchText.textContent = light ? 'Switch to get discounts' : 'Search the dark for merch';
    if (shopSearchIcon) shopSearchIcon.hidden = light;

    if (light) hideLight();
    else requestAnimationFrame(() => { measure(); scanCenter(); });
  }

  // I easy mode skifter teksten "Switch to get discounts" også til hard mode
  shopSearch?.addEventListener('click', (e) => {
    if (area.dataset.mode !== 'light') return;
    e.preventDefault();
    setMode('dark');
  });

  modeSwitch.addEventListener('click', () => {
    setMode(area.dataset.mode === 'dark' ? 'light' : 'dark');
  });

  // Computer: åbner i easy mode (lightshop), og man kan skifte til hard mode.
  // Mobil/tablet: kun darkshop – ingen knap og ingen rabatter (styres i shop.css).
  setMode(centerMode.matches ? 'dark' : 'light');
  centerMode.addEventListener('change', () => {
    if (centerMode.matches) setMode('dark');
  }, { signal: cleanup.signal });
  updateStats();
})();
