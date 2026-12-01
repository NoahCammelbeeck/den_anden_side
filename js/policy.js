// ===== Club Policy: ét kort, hvis indhold skifter med knapperne =====
// Indholdet "tastes" hurtigt ind tegn for tegn med en blinkende markør – techy vibe.
// Uden JavaScript står alle sektionerne bare under hinanden.

(() => {
  const card = document.querySelector('[data-policy-card]');
  if (!card) return;

  const tabs = [...document.querySelectorAll('[data-policy-tab]')];
  const panels = tabs.map((t) => document.getElementById(t.dataset.policyTab));
  const pathEl = card.querySelector('[data-policy-path]');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const TYPE_MS = 750;            // hele kortet tastes ind på ca. så lang tid
  const originals = new WeakMap(); // tekstnode → den fulde tekst
  let run = 0;                    // afbryder en igangværende tastning
  let cursor = null;

  card.classList.add('is-tabs');

  function textNodes(root) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: (n) => (n.nodeValue.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP),
    });
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    return nodes;
  }

  function restore(root) {
    textNodes(root).forEach((n) => { if (originals.has(n)) n.nodeValue = originals.get(n); });
    cursor?.remove();
  }

  function makeCursor() {
    const c = document.createElement('span');
    c.className = 'policy-cursor';
    c.setAttribute('aria-hidden', 'true');
    return c;
  }

  // Tast teksten i root ind – alle tekstnoder i rækkefølge
  function type(root, onDone) {
    const id = ++run;
    const nodes = textNodes(root);
    nodes.forEach((n) => {
      if (!originals.has(n)) originals.set(n, n.nodeValue);
      n.nodeValue = '';
    });
    const total = nodes.reduce((sum, n) => sum + originals.get(n).length, 0);
    const perFrame = Math.max(2, Math.ceil(total / (TYPE_MS / 16)));

    cursor?.remove();
    cursor = makeCursor();
    let index = 0;
    let pos = 0;

    function step() {
      if (id !== run) return;
      let budget = perFrame;
      while (budget > 0 && index < nodes.length) {
        const node = nodes[index];
        const full = originals.get(node);
        const take = Math.min(budget, full.length - pos);
        pos += take;
        budget -= take;
        node.nodeValue = full.slice(0, pos);
        node.after(cursor);
        if (pos >= full.length) { index += 1; pos = 0; }
      }
      if (index < nodes.length) requestAnimationFrame(step);
      else {
        card.removeAttribute('aria-busy');
        onDone?.();
        // markøren blinker lidt til sidst og forsvinder så
        setTimeout(() => { if (id === run) cursor?.remove(); }, 1400);
      }
    }
    card.setAttribute('aria-busy', 'true');
    requestAnimationFrame(step);
  }

  function show(id, { animate = true, focus = false } = {}) {
    const i = Math.max(0, tabs.findIndex((t) => t.dataset.policyTab === id));
    run += 1;                                         // stop en igangværende tastning
    panels.forEach((p, j) => {
      restore(p);
      p.hidden = j !== i;
    });
    tabs.forEach((t, j) => {
      t.setAttribute('aria-selected', String(j === i));
      t.tabIndex = j === i ? 0 : -1;
    });
    if (focus) tabs[i].focus();

    const path = `> /club-policy/${panels[i].id.replace('-list', '')}`;
    if (!animate || reduce) {
      pathEl.textContent = path;
      card.removeAttribute('aria-busy');
      return;
    }
    // Først "stien", så selve kortet
    pathEl.textContent = path;
    type(pathEl.parentElement, () => type(panels[i]));
  }

  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => {
      if (tab.getAttribute('aria-selected') === 'true') return;
      show(tab.dataset.policyTab);
      history.replaceState(history.state, '', `#${tab.dataset.policyTab}`);
    });
    // Piletaster mellem knapperne
    tab.addEventListener('keydown', (e) => {
      const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (!d) return;
      e.preventDefault();
      const next = tabs[(i + d + tabs.length) % tabs.length];
      show(next.dataset.policyTab, { focus: true });
    });
  });

  // Start på det, adressen peger på (fx policy.html#door), ellers Code of conduct
  const start = location.hash.slice(1);
  show(tabs.some((t) => t.dataset.policyTab === start) ? start : tabs[0].dataset.policyTab);

  document.addEventListener('das:unload', () => { run += 1; }, { once: true });
})();
