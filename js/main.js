// ===== Den Anden Side – fælles for alle sider: VISUALS + radio =====

// Radioen afspiller klubbens SoundCloud-profil. SoundCloud lægger det nyeste
// upload først, så radioen spiller altid det seneste mix – uden at vi skal
// rette noget, når der kommer et nyt. Titel og "hear more"-link hentes fra
// det track, der spiller.
const STATIONS = [
  {
    title: 'DAS RADIO',
    url: 'https://soundcloud.com/denandensidecph',
    startAt: 4 * 60 * 1000,   // første gang der trykkes play, starter mixet 4 minutter inde
  },
];

// Siden skiftes uden genindlæsning (js/router.js), så radioen kan spille videre.
// initWidget kører én gang; initPage kører ved hver ny side.
document.addEventListener('DOMContentLoaded', () => {
  initWidget();
  initPage();
});
document.addEventListener('das:pageload', initPage);

/* ---------- CODE OF CONDUCT ----------
   "READ: Code of Conduct" over radioen: knappens firkant udvider sig til
   club policy-boksen (club_policy.svg). Bygges af JS, så det virker på alle sider. */
const CODE_OF_CONDUCT = [
  'Feel the room and consider how you influence it',
  'Don’t assume gender or pronouns',
  'No discriminatory language or actions of any kind',
  'Take the time to listen and learn and be aware of your privileges',
  'No pictures or videos of any kind inside the club',
  'Dancefloor is for dancing; don’t have loud conversations or use your phones',
  'Ask for consent and respect your own and other’s boundaries',
  'Don’t stare at or approach other guests non-consensually',
  'Take care of yourself and each other, and consume responsibly',
  'The darkroom is for intimate and consensual play only',
];

// Popover fra club_policy.svg (330 × 524 designpx) – med titlen "Code of Conduct". READ-knappens firkant
// udvider sig til boksen, der lægger sig i de tre sidste kolonner over radioen.
// --k (sat her) skalerer designet til den bredde, boksen får.
const COC_W = 330;
const COC_H = 524;

const COC_X = `
  <svg viewBox="302 19 13 14" aria-hidden="true">
    <path d="M313.125 33L303.105 19H304.805L314.825 33H313.125ZM302.165 33L307.865 25.02L308.825 26.12L303.905 33H302.165ZM309.125 26.04L308.125 25.02L312.445 19H314.165L309.125 26.04Z" fill="currentColor"/>
  </svg>`;

function buildCodeOfConduct() {
  const dialog = document.createElement('dialog');
  dialog.className = 'coc';
  dialog.dataset.coc = '';
  dialog.setAttribute('aria-labelledby', 'coc-title');
  dialog.innerHTML = `
    <div class="coc__frame" data-coc-frame></div>
    <div class="coc__content" data-coc-content>
      <button class="coc__close btn-state" type="button" data-coc-close aria-label="Luk">${COC_X}</button>
      <h2 class="coc__title" id="coc-title">Code of Conduct</h2>
      <ul class="coc__list" data-coc-list>
        ${CODE_OF_CONDUCT.map((rule) => `<li>${rule}</li>`).join('')}
      </ul>
    </div>`;

  dialog.querySelector('[data-coc-close]').addEventListener('click', () => closeCodeOfConduct());
  // Klik uden for boksen lukker den
  dialog.addEventListener('click', (e) => { if (e.target === dialog) closeCodeOfConduct(); });
  // Escape: fold sammen i stedet for at lukke brat
  dialog.addEventListener('cancel', (e) => { e.preventDefault(); closeCodeOfConduct(); });
  document.body.appendChild(dialog);
  return dialog;
}

let cocOrigin = null;   // READ-knappen, boksen voksede ud af

// Placering: computer = kolonne 10–12 (de tre sidste); mobil/tablet = hele bredden.
// Bunden flugter med READ-knappens bund, så boksen vokser op fra knappen.
function placeCodeOfConduct(dialog, origin) {
  const root = getComputedStyle(document.documentElement);
  const vw = document.documentElement.clientWidth;
  const vh = window.innerHeight;
  const edge = parseFloat(root.getPropertyValue('--edge')) || 40;
  const gap = parseFloat(root.getPropertyValue('--gap')) || 20;
  const headerH = parseFloat(root.getPropertyValue('--header-h')) || 88;
  const col = (vw - 2 * edge - 11 * gap) / 12;

  let left;
  let width;
  if (vw > 960) {
    left = edge + 9 * (col + gap);
    width = 3 * col + 2 * gap;
  } else {
    width = Math.min(vw - 2 * edge, COC_W * 1.3);
    left = vw - edge - width;
  }

  // Skaler, men aldrig højere end der er plads til under headeren
  const room = vh - headerH - 2 * gap;
  const k = Math.min(width / COC_W, room / COC_H);
  width = COC_W * k;
  const height = COC_H * k;
  if (vw > 960) left = edge + 9 * (col + gap) + (3 * col + 2 * gap - width);   // højrestillet i kolonnerne

  const btn = origin?.getBoundingClientRect();
  let top = btn ? btn.bottom - height : (vh - height) / 2;
  top = Math.max(headerH + gap, Math.min(top, vh - gap - height));

  Object.assign(dialog.style, { left: `${left}px`, top: `${top}px`, width: `${width}px`, height: `${height}px` });
  dialog.style.setProperty('--k', k.toFixed(4));

  // Teksten skal kunne være i boksen – ellers lidt mindre
  const list = dialog.querySelector('[data-coc-list]');
  list.style.removeProperty('--list-size');
  for (let size = 10.5; size >= 7.5 && list.scrollHeight > list.clientHeight + 1; size -= 0.5) {
    list.style.setProperty('--list-size', size - 0.5);
  }
}

// Knappens firkant, målt i forhold til boksen (til top/right/bottom/left)
function insetFrom(dialog, origin) {
  const box = dialog.getBoundingClientRect();
  const btn = origin.getBoundingClientRect();
  return {
    top: `${btn.top - box.top}px`,
    left: `${btn.left - box.left}px`,
    right: `${box.right - btn.right}px`,
    bottom: `${box.bottom - btn.bottom}px`,
  };
}
const INSET_FULL = { top: '0px', left: '0px', right: '0px', bottom: '0px' };

const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function openCodeOfConduct(origin) {
  const dialog = document.querySelector('[data-coc]') || buildCodeOfConduct();
  const frame = dialog.querySelector('[data-coc-frame]');
  const content = dialog.querySelector('[data-coc-content]');
  cocOrigin = origin;
  dialog.showModal();
  placeCodeOfConduct(dialog, origin);
  origin?.classList.add('is-expanded');            // knappen "bliver" til boksen

  if (!origin || reduceMotion()) return;
  frame.animate([insetFrom(dialog, origin), INSET_FULL],
    { duration: 480, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' });
  content.animate([{ opacity: 0 }, { opacity: 0, offset: 0.6 }, { opacity: 1 }],
    { duration: 600, easing: 'ease' });
}

function closeCodeOfConduct() {
  const dialog = document.querySelector('[data-coc]');
  if (!dialog?.open) return;
  const frame = dialog.querySelector('[data-coc-frame]');
  const content = dialog.querySelector('[data-coc-content]');
  const origin = cocOrigin && document.contains(cocOrigin) ? cocOrigin : null;
  const done = () => {
    dialog.close();
    dialog.getAnimations({ subtree: true }).forEach((x) => x.cancel());
    origin?.classList.remove('is-expanded');
    origin?.focus({ preventScroll: true });
  };
  if (!origin || reduceMotion()) { done(); return; }

  // Krymp tilbage til knappens firkant
  content.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 150, fill: 'forwards' });
  frame.animate([INSET_FULL, insetFrom(dialog, origin)],
    { duration: 380, easing: 'cubic-bezier(0.6, 0, 0.8, 0.2)', fill: 'forwards' }).onfinish = done;
}

window.addEventListener('resize', () => {
  const dialog = document.querySelector('[data-coc]');
  if (dialog?.open) placeCodeOfConduct(dialog, cocOrigin);
});

// Ét lyttepunkt for hele siden – virker også efter sideskift (js/router.js)
document.addEventListener('click', (e) => {
  const link = e.target.closest('a[href="#code-of-conduct"]');
  if (!link) return;
  e.preventDefault();
  // Fold ud fra hele radio-kassen "READ: Code of Conduct"
  openCodeOfConduct(link);
});

// Nyhedsbrev i footeren. Ét lyttepunkt – virker også efter sideskift (js/router.js).
// Der er ingen server til tilmeldinger endnu, så emailen gemmes kun i browseren.
document.addEventListener('submit', (e) => {
  const form = e.target.closest('[data-newsletter]');
  if (!form) return;
  e.preventDefault();
  const input = form.querySelector('input[type="email"]');
  const msg = form.querySelector('[data-newsletter-msg]');
  const email = input.value.trim();
  const ok = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
  form.classList.toggle('is-invalid', !ok);
  if (!ok) {
    msg.textContent = 'Enter a valid email';
    input.focus();
    return;
  }
  try { localStorage.setItem('das-newsletter', email); } catch { /* ignore */ }
  input.value = '';
  msg.textContent = `Thanks! News about our events will be sent to ${email}.`;
});

/* ---------- KLIK-TILSTAND (design system: default → hover → click) ----------
   Klik gør knappen hvid. :active varer kun, mens musen er nede, så vi holder
   "is-clicked" et øjeblik længere, så man faktisk ser det hvide klik. */
(() => {
  const CLICKABLE = 'a[href], button:not(:disabled), [role="tab"], summary, .co-method, .co-check, select';
  const HOLD_MS = 220;

  function press(el) {
    if (!el) return;
    clearTimeout(el._clickTimer);
    el.classList.add('is-clicked');
  }
  function release(el) {
    if (!el?.classList.contains('is-clicked')) return;
    clearTimeout(el._clickTimer);
    el._clickTimer = setTimeout(() => el.classList.remove('is-clicked'), HOLD_MS);
  }

  let pressed = null;
  document.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    pressed = e.target.closest(CLICKABLE);
    press(pressed);
  }, true);
  ['pointerup', 'pointercancel', 'dragstart'].forEach((type) => {
    document.addEventListener(type, () => { release(pressed); pressed = null; }, true);
  });

  // Tastatur: Enter/mellemrum giver samme hvide klik
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const el = document.activeElement?.closest?.(CLICKABLE);
    if (el && !el.matches('select')) { press(el); release(el); }
  }, true);
})();

function initPage() {
  initVisuals();
  initPlayerUI();
  initPipes();
}

/* ---------- DE LILLA STREGER: tegnes, ligesom i kurv-popoveren ----------
   Rør-billeder med data-pipes byttes ud med det samme SVG lagt direkte ind på
   siden, så hver streg kan "løbe" (stroke-dashoffset). Rør-SVG'erne er lavet,
   så hver ledning er én sammenhængende streg (class="pipe").
   Singleview: stregerne løber ind, når kortet er hentet.
   data-pipes="scroll" (forsiden): stregerne folder sig ud, mens man scroller. Virker ikke som fil (file://) – så står billedet bare stille. */
window.DAS_PIPES = (() => {
  const cache = new Map();
  const reduce = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const io = 'IntersectionObserver' in window
    ? new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        io.unobserve(en.target);
        whenShown(en.target, () => en.target.classList.add('is-drawn'));
      });
    }, { threshold: 0.25 })
    : null;

  // Vent, hvis stregerne ligger i noget, der stadig henter (aria-busy)
  function whenShown(el, cb) {
    const busy = el.closest('[aria-busy="true"]');
    if (!busy) { requestAnimationFrame(cb); return; }
    const mo = new MutationObserver(() => {
      if (busy.getAttribute('aria-busy') === 'true') return;
      mo.disconnect();
      requestAnimationFrame(cb);
    });
    mo.observe(busy, { attributes: true, attributeFilter: ['aria-busy'] });
  }

  /* Scroll-tilstand (fx forsiden): stregerne folder sig ud i takt med, at man scroller.
     Start: når stregen er 90% nede på skærmen · færdig: når dens bund er 65% nede. */
  const scrolled = new Set();
  let ticking = false;

  function updateScroll() {
    ticking = false;
    const vh = window.innerHeight;
    scrolled.forEach((svg) => {
      if (!svg.isConnected) { scrolled.delete(svg); return; }
      const r = svg.getBoundingClientRect();
      const start = vh * 0.9;
      const span = start - vh * 0.65 + r.height;
      const progress = Math.min(1, Math.max(0, (start - r.top) / span));
      svg.querySelectorAll('.pipe').forEach((path) => {
        const i = Number(getComputedStyle(path).getPropertyValue('--i')) || 0;
        const p = Math.min(1, Math.max(0, progress * 1.12 - i * 0.06));    // lille forskydning
        path.style.strokeDashoffset = String(1 - p);
      });
    });
  }
  const onScroll = () => {
    if (ticking || !scrolled.size) return;
    ticking = true;
    requestAnimationFrame(updateScroll);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);

  function draw(svg, mode) {
    svg.classList.remove('is-drawn');
    if (reduce() || !io) { svg.classList.add('is-drawn'); return; }
    if (mode === 'scroll') {
      svg.classList.add('is-scroll');
      scrolled.add(svg);
      requestAnimationFrame(updateScroll);
      return;
    }
    io.unobserve(svg);
    io.observe(svg);
  }

  async function inline(img) {
    const src = img.getAttribute('src');
    if (!src) return;
    try {
      if (!cache.has(src)) cache.set(src, fetch(src).then((r) => (r.ok ? r.text() : Promise.reject())));
      const text = await cache.get(src);
      if (img.getAttribute('src') !== src) return;            // skiftet imens
      const svg = new DOMParser().parseFromString(text, 'image/svg+xml').documentElement;
      if (!svg || svg.nodeName !== 'svg' || !svg.hasAttribute('data-pipes-anim')) return;
      svg.querySelector('style')?.remove();
      svg.setAttribute('class', `${img.className} pipes-live`);
      svg.setAttribute('aria-hidden', 'true');
      svg.removeAttribute('data-pipes-anim');

      const old = img.nextElementSibling;
      if (old?.matches('.pipes-live[data-pipes-for]')) old.remove();
      svg.setAttribute('data-pipes-for', '');
      img.after(document.importNode(svg, true));
      img.classList.add('pipes-src');
      draw(img.nextElementSibling, img.dataset.pipes);
    } catch { /* fx file:// – billedet bliver bare stående */ }
  }

  function init(root = document) {
    root.querySelectorAll('img[data-pipes]').forEach((img) => {
      if (img.dataset.pipesReady) return;
      img.dataset.pipesReady = '1';
      img.addEventListener('load', () => inline(img));   // fx når singleview skifter event/merch-rør
      inline(img);
    });
  }

  return { init, draw };
})();

function initPipes() {
  window.DAS_PIPES.init();
}

/* ---------- VISUALS: pause/afspil animation (og evt. video) ---------- */
function initVisuals() {
  const btn = document.querySelector('[data-visuals-toggle]');
  if (!btn) return;
  const video = document.querySelector('.hero__video');

  const setRunning = (running) => {
    btn.setAttribute('aria-pressed', String(running));
    document.body.classList.toggle('visuals-paused', !running);
    if (video) running ? video.play().catch(() => {}) : video.pause();
  };

  btn.addEventListener('click', () => {
    setRunning(btn.getAttribute('aria-pressed') !== 'true');
  });

  // Brugere der har slået animationer fra i styresystemet, starter med visuals på pause
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    setRunning(false);
  }
}

/* ---------- RADIO-AFSPILLER (SoundCloud Widget API) ----------
   Lyden afspilles af en skjult SoundCloud-iframe, der ligger uden for <main>
   og derfor overlever sideskift. Vores egne knapper styrer den:
   https://developers.soundcloud.com/docs/api/html5-widget

   RADIO husker tilstanden, så knapperne på en ny side straks viser,
   om der spilles, hvor langt man er, og hvilken kanal der er valgt. */
const RADIO = {
  widget: null,
  station: STATIONS[0],
  isPlaying: false,
  duration: 0,        // i millisekunder
  progress: 0,        // 0–100
  position: 0,        // i millisekunder
  isDragging: false,  // så progress ikke hopper mens man trækker
  ready: false,       // SoundCloud-afspilleren er klar
  wantsPlay: false,   // play() blev kaldt, før afspilleren var klar
  userPaused: false,  // brugeren har selv trykket pause
  volume: 100,        // 0–100
  started: false,     // er mixet startet endnu (så vi kun springer til startAt én gang)
};

/* Lille API, så introen kan starte radioen og styre lydstyrken.
   SoundCloud-afspilleren er en iframe fra et andet domæne, så lyden kan
   ikke filtreres (fx lowpass) – kun startes, stoppes og skrues op/ned. */
let volumeTimer = null;
window.DAS_RADIO = {
  play() {
    if (RADIO.ready) RADIO.widget.play();
    else RADIO.wantsPlay = true;
  },
  isPlaying: () => RADIO.isPlaying,
  setVolume(v) {
    clearInterval(volumeTimer);
    RADIO.volume = v;
    if (RADIO.ready) RADIO.widget.setVolume(v);
  },
  // Skru gradvist op/ned til v over ms millisekunder
  fadeTo(v, ms = 1500) {
    clearInterval(volumeTimer);
    const start = RADIO.volume;
    const t0 = performance.now();
    volumeTimer = setInterval(() => {
      const t = Math.min(1, (performance.now() - t0) / ms);
      RADIO.volume = Math.round(start + (v - start) * t);
      if (RADIO.ready) RADIO.widget.setVolume(RADIO.volume);
      if (t === 1) clearInterval(volumeTimer);
    }, 50);
  },
};

// Elementerne på den side, der vises lige nu
const ui = () => ({
  playBtn: document.querySelector('[data-play-toggle]'),
  progress: document.querySelector('[data-player-progress]'),
  title: document.querySelector('[data-player-title]'),
  moreLink: document.querySelector('[data-player-more]'),
});

function paintPlayer() {
  const { playBtn, progress, title, moreLink } = ui();
  if (playBtn) {
    playBtn.setAttribute('aria-pressed', String(RADIO.isPlaying));
    playBtn.setAttribute('aria-label', RADIO.isPlaying ? 'Pause' : 'Afspil');
  }
  if (progress && !RADIO.isDragging) {
    progress.value = RADIO.progress;
    progress.style.setProperty('--p', `${RADIO.progress}%`);
  }
  if (title) title.textContent = RADIO.station.title;
  if (moreLink) moreLink.href = RADIO.station.trackUrl || RADIO.station.url;
}

// Kører kun én gang: forbinder til iframen og lytter på SoundCloud
function initWidget() {
  const iframe = document.querySelector('[data-sc-widget]');
  if (!iframe || !window.SC) return;

  const widget = (RADIO.widget = SC.Widget(iframe));
  const E = SC.Widget.Events;
  const fetchDuration = () => widget.getDuration((ms) => { RADIO.duration = ms; });

  // Nødløsning, hvis siden blev genindlæst helt (fx åbnet som fil uden
  // Live Server): fortsæt fra samme sted, som man var nået til.
  const resume = readResume();
  if (resume) {
    RADIO.progress = resume.progress;
    paintPlayer();
  }

  // Titel og link fra det track, der spiller lige nu (det nyeste på profilen)
  const fetchSound = () => widget.getCurrentSound((sound) => {
    if (!sound) return;
    RADIO.station.title = sound.title;
    RADIO.station.trackUrl = sound.permalink_url;
    paintPlayer();
  });

  widget.bind(E.READY, () => {
    RADIO.ready = true;
    fetchDuration();
    fetchSound();
    widget.setVolume(RADIO.volume);
    // browseren kan blokere autoplay – så trykker man selv play
    if (resume?.playing || RADIO.wantsPlay) widget.play();
  });
  widget.bind(E.PLAY, () => {
    RADIO.isPlaying = true;
    fetchDuration();
    fetchSound();
    if (resume && !resume.done) {         // spring til hvor man var nået
      resume.done = true;
      widget.seekTo(resume.position);
    } else if (!RADIO.started && RADIO.station.startAt) {
      widget.seekTo(RADIO.station.startAt);   // start 4 minutter inde i mixet
    }
    RADIO.started = true;
    paintPlayer();
  });
  widget.bind(E.PAUSE, () => { RADIO.isPlaying = false; paintPlayer(); });
  widget.bind(E.FINISH, () => { RADIO.isPlaying = false; paintPlayer(); });
  widget.bind(E.PLAY_PROGRESS, (e) => {
    RADIO.progress = e.relativePosition * 100;
    RADIO.position = e.currentPosition;
    paintPlayer();
  });
}

/* ---------- Radioen starter med det samme ----------
   Browsere tillader først lyd efter et klik eller tastetryk. Introen klarer det selv
   ("Go to website"). Kommer man ind uden intro (set før, eller en anden side), forsøger
   vi at starte med det samme, og ellers ved det første klik/tastetryk på siden –
   fx når man taster koden ind. Har man selv sat radioen på pause, lader vi den være. */
(() => {
  const introRuns = () => document.documentElement.classList.contains('intro-active');
  if (!introRuns()) RADIO.wantsPlay = true;

  const kick = (e) => {
    if (introRuns() || RADIO.isPlaying || RADIO.userPaused) return;
    if (e.target.closest?.('.player, [data-sc-widget]')) return;   // afspillerens egne knapper styrer selv
    window.DAS_RADIO.play();
  };
  const opts = { capture: true };
  ['pointerdown', 'keydown'].forEach((type) => document.addEventListener(type, kick, opts));
  // Når den kører, behøver vi ikke lytte mere
  const stopWhenPlaying = setInterval(() => {
    if (!RADIO.isPlaying) return;
    ['pointerdown', 'keydown'].forEach((type) => document.removeEventListener(type, kick, opts));
    clearInterval(stopWhenPlaying);
  }, 1000);
})();

/* Gem/læs radioens tilstand ved fuld genindlæsning (sessionStorage = kun denne fane) */
const RESUME_KEY = 'das-radio';

window.addEventListener('pagehide', () => {
  try {
    sessionStorage.setItem(RESUME_KEY, JSON.stringify({
      url: RADIO.station.url,
      position: RADIO.position || 0,
      progress: RADIO.progress,
      playing: RADIO.isPlaying,
      time: Date.now(),
    }));
  } catch { /* ignore */ }
});

function readResume() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(RESUME_KEY));
    sessionStorage.removeItem(RESUME_KEY);
    // Kun hvis det er samme kanal og under 10 minutter siden
    if (!saved || saved.url !== RADIO.station.url || Date.now() - saved.time > 600000) return null;
    return saved;
  } catch { return null; }
}

// Kører på hver side: kobler sidens knapper til den samme afspiller
function initPlayerUI() {
  const { playBtn, progress } = ui();
  const widget = RADIO.widget;
  if (!playBtn || !widget) return;

  paintPlayer();

  // Play / pause
  playBtn.addEventListener('click', () => {
    RADIO.userPaused = RADIO.isPlaying;      // har man selv sat på pause, starter vi den ikke igen
    RADIO.isPlaying ? widget.pause() : widget.play();
  });

  // -30s / +30s
  document.querySelectorAll('[data-seek]').forEach((btn) => {
    btn.addEventListener('click', () => {
      widget.getPosition((pos) => {
        const next = pos + Number(btn.dataset.seek) * 1000;
        widget.seekTo(Math.min(Math.max(next, 0), RADIO.duration || next));
      });
    });
  });

  // Træk i progress-baren
  if (progress) {
    progress.addEventListener('input', () => {
      RADIO.isDragging = true;
      progress.style.setProperty('--p', `${progress.value}%`);
    });
    progress.addEventListener('change', () => {
      if (RADIO.duration) widget.seekTo((progress.value / 100) * RADIO.duration);
      RADIO.isDragging = false;
    });
  }
}
