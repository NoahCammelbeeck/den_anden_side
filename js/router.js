// ===== Sideskift uden genindlæsning =====
// Når man klikker på et link til en anden side på sitet, henter vi den nye
// side med fetch og bytter indholdet ud, i stedet for at browseren
// genindlæser alt. Den skjulte SoundCloud-iframe bliver liggende, så
// radioen spiller videre uden afbrud.
//
// - Header og radio-iframe bliver stående; resten af <body> byttes.
// - Sidens egne scripts (fx shop.js, product.js) køres igen for den nye side.
// - Fælles scripts (radio, API, kurv …) indlæses kun én gang.
// - Tilbage/frem-knapperne i browseren virker som normalt.
// - Går noget galt, falder vi tilbage til et almindeligt sideskift.

window.DAS_ROUTER = (() => {
  // Scripts der kun skal køre én gang (de husker tilstand eller definerer data)
  const RUN_ONCE = /(soundcloud\.com|\/main\.js|\/router\.js|\/config\.js|\/products\.js|\/demo-data\.js|\/api\.js|\/cart\.js)/;

  // Virker kun, når siden køres fra en server (fx Live Server i VS Code).
  // Åbnes filen direkte (file://), må browseren ikke hente andre sider med fetch –
  // så skifter vi side på almindelig vis, og main.js fortsætter radioen bagefter.
  const supported = location.protocol !== 'file:' &&
    'fetch' in window && 'pushState' in history && 'DOMParser' in window;
  if (!supported && location.protocol === 'file:') {
    console.info('[DAS] Åbn siden med Live Server, så radioen kan spille uden afbrud mellem sider.');
  }
  let loading = null;

  /* ---------- Hvilke links håndterer vi? ---------- */
  function shouldHandle(a, e) {
    if (e.defaultPrevented || e.button !== 0) return false;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return false;   // ny fane osv.
    if (a.target && a.target !== '_self') return false;
    if (a.hasAttribute('download') || a.dataset.noRouter !== undefined) return false;

    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin) return false;
    if (!/(\.html|\/)$/.test(url.pathname)) return false;                // kun sider, ikke filer
    // Anker på samme side (#about) klarer browseren selv
    if (url.pathname === location.pathname && url.search === location.search && url.hash) return false;
    return true;
  }

  document.addEventListener('click', (e) => {
    if (!supported) return;
    const a = e.target.closest('a[href]');
    if (!a || !shouldHandle(a, e)) return;
    e.preventDefault();
    go(a.href);
  });

  // Kun en ny side, hvis adressen (uden #) er ændret – et klik på et #-link
  // (fx "DAS Merch" → #shop-area) udløser også popstate, men skal bare scrolle
  let shownPage = location.pathname + location.search;
  document.addEventListener('das:pageload', () => { shownPage = location.pathname + location.search; });
  window.addEventListener('popstate', () => {
    if (location.pathname + location.search === shownPage) return;
    load(location.href, { push: false });
  });

  /* ---------- Skift side ---------- */
  function go(href) {
    // Relative adresser (fx "product.html?id=…" fra darkshoppen) gøres fulde,
    // ellers fejler resten af sideskiftet, og siden når aldrig at hente data
    href = new URL(href, location.href).href;
    if (!supported) { location.href = href; return; }
    if (href === location.href) { window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
    load(href, { push: true });
  }

  async function load(href, { push }) {
    const token = (loading = {});                       // nyeste klik vinder
    document.documentElement.classList.add('is-loading');

    let doc;
    try {
      const res = await fetch(href, { headers: { 'X-Requested-With': 'das-router' } });
      if (!res.ok) throw new Error(res.status);
      doc = new DOMParser().parseFromString(await res.text(), 'text/html');
      if (token !== loading) return;
      await addStyles(doc);
      if (token !== loading) return;
    } catch (err) {
      location.href = href;                             // almindeligt sideskift
      return;
    }

    document.dispatchEvent(new Event('das:unload'));   // sider kan rydde op
    if (push) history.pushState({}, '', href);

    document.title = doc.title;
    swapBody(doc);
    removeOldStyles(doc);

    const hash = new URL(href).hash;
    const target = hash && document.getElementById(decodeURIComponent(hash.slice(1)));
    if (target) target.scrollIntoView();
    else window.scrollTo({ top: 0, behavior: 'instant' });

    await runScripts(doc);
    document.documentElement.classList.remove('is-loading');
    document.dispatchEvent(new Event('das:pageload'));
  }

  /* ---------- Stylesheets ---------- */
  const styleHref = (link) => link.getAttribute('href');

  function addStyles(doc) {
    const have = new Set([...document.querySelectorAll('link[rel="stylesheet"]')].map(styleHref));
    const loads = [...doc.querySelectorAll('link[rel="stylesheet"]')]
      .filter((l) => !have.has(styleHref(l)))
      .map((l) => new Promise((resolve) => {
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = styleHref(l);
        link.onload = link.onerror = resolve;
        document.head.appendChild(link);
      }));
    return Promise.all(loads);
  }

  function removeOldStyles(doc) {
    const keep = new Set([...doc.querySelectorAll('link[rel="stylesheet"]')].map(styleHref));
    document.querySelectorAll('link[rel="stylesheet"]').forEach((l) => {
      if (!keep.has(styleHref(l))) l.remove();
    });
  }

  /* ---------- Indhold ---------- */
  const isPersistent = (el) =>
    el.matches('header.site-header, [data-sc-widget], script');

  function swapBody(doc) {
    const body = document.body;
    const header = body.querySelector('header.site-header');

    // Fjern alt det gamle indhold
    [...body.children].forEach((el) => { if (!isPersistent(el)) el.remove(); });

    // Sæt det nye ind lige efter headeren
    const fresh = [...doc.body.children]
      .filter((el) => !isPersistent(el))
      .map((el) => document.importNode(el, true));
    if (header) header.after(...fresh);
    else body.prepend(...fresh);

    // Opdatér menuen (fx hvilken side der er aktiv)
    const newNav = doc.querySelector('header.site-header .main-nav');
    const nav = header?.querySelector('.main-nav');
    if (newNav && nav) nav.innerHTML = newNav.innerHTML;

    body.className = doc.body.className;
  }

  /* ---------- Scripts ---------- */
  async function runScripts(doc) {
    const loaded = new Set([...document.scripts].map((s) => s.src));
    for (const old of doc.querySelectorAll('script[src]')) {
      const src = new URL(old.getAttribute('src'), location.href).href;
      if (RUN_ONCE.test(src) && loaded.has(src)) continue;

      // Fjern en tidligere kopi af samme sidescript, og kør det igen
      document.querySelectorAll(`script[src="${old.getAttribute('src')}"]`).forEach((s) => s.remove());
      await new Promise((resolve) => {
        const s = document.createElement('script');
        s.src = old.getAttribute('src');
        s.onload = s.onerror = resolve;
        document.body.appendChild(s);
      });
    }
  }

  return { go };
})();
