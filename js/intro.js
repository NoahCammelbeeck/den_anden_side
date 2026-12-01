// ===== Intro =====
// Første gang man åbner siden: udefra → ind gennem døren → mørke →
// gangen → club policy → ind gennem døren til forsiden.
// Vises igen med ?intro i adressen (fx index.html?intro).

(() => {
  const root = document.documentElement;
  const intro = document.querySelector('[data-intro]');
  if (!intro) return;

  // Allerede set (eller man kommer tilbage til forsiden via menuen)
  if (!root.classList.contains('intro-active')) {
    intro.remove();
    return;
  }

  const outside = intro.querySelector('[data-intro-outside]');
  const inside = intro.querySelector('[data-intro-inside]');
  const outsideCam = outside.querySelector('[data-camera]');
  const insideCam = inside.querySelector('[data-camera]');
  const world = intro.querySelector('[data-world]');
  const policy = intro.querySelector('[data-intro-policy]');
  const accept = intro.querySelector('[data-intro-accept]');
  const enter = intro.querySelector('[data-intro-enter]');
  const exterior = outside.querySelector('img');

  // Tider i millisekunder – ret dem her
  const TIMING = {
    outside: 1200,       // trin 1: så længe man ser klubben udefra
    outsideZoom: 1400,   // kameraet kører ind gennem døren
    dark: 2400,          // trin 2: mørke
    beforePolicy: 900,   // trin 3: gangen, før club policy kommer frem
    insideZoom: 1800,    // trin 5: ind gennem døren til forsiden
  };

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  // Forsiden ses gennem døren – start altid fra toppen
  window.scrollTo(0, 0);

  /* ---------- Dørene (i designets koordinater) ---------- */
  // intro_1: billedet er 1349 × 768, døren er 436–509 × 378–491
  const OUTSIDE = { w: 1349, h: 768, door: { x: 436, y: 378, w: 73, h: 114 } };
  // intro_3: "verdenen" er 1562 × 1129, udsnittet har midte i 781, 603,
  // døråbningen er 621–935 × 329–968
  const INSIDE = { cx: 781, cy: 603, door: { x: 621, y: 329, w: 314, h: 640 } };

  // Hvor meget gangen skal skaleres for at dække skærmen (som object-fit: cover)
  function insideScale() {
    return Math.max(window.innerWidth / 1512, window.innerHeight / 982);
  }
  function layoutWorld() {
    world.style.setProperty('--s', insideScale());
    layoutOutside();
  }

  // Dørens placering på skærmen → hvor kameraet skal zoome hen
  // Billedet dækker skærmen; på smalle skærme flyttes det, så døren er i midten
  function layoutOutside() {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const s = Math.max(vw / OUTSIDE.w, vh / OUTSIDE.h);
    const d = OUTSIDE.door;
    const imgW = OUTSIDE.w * s;
    const left = Math.min(0, Math.max(vw - imgW, vw / 2 - (d.x + d.w / 2) * s));
    const top = (vh - OUTSIDE.h * s) / 2;
    exterior.style.objectPosition = `${left}px ${top}px`;
    return { s, left, top };
  }

  function outsideDoor() {
    const { s, left, top } = layoutOutside();
    const d = OUTSIDE.door;
    return {
      x: left + (d.x + d.w / 2) * s,
      y: top + (d.y + d.h / 2) * s,
      w: d.w * s,
      h: d.h * s,
    };
  }
  function insideDoor() {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const s = insideScale();
    const d = INSIDE.door;
    return {
      x: vw / 2 + (d.x + d.w / 2 - INSIDE.cx) * s,
      y: vh / 2 + (d.y + d.h / 2 - INSIDE.cy) * s,
      w: d.w * s,
      h: d.h * s,
    };
  }

  // Kør kameraet ind gennem en dør, til den fylder hele skærmen
  async function zoomInto(camera, door, ms) {
    if (reduceMotion) return;
    const zoom = Math.max(window.innerWidth / door.w, window.innerHeight / door.h) * 1.6;
    camera.style.transformOrigin = `${door.x}px ${door.y}px`;
    camera.style.setProperty('--zoom-time', `${ms}ms`);
    camera.classList.add('is-zooming');
    camera.getBoundingClientRect();                 // start transitionen
    camera.style.transform = `scale(${zoom})`;
    await wait(ms);
  }

  const imageReady = (img) =>
    img.complete ? Promise.resolve() : new Promise((r) => { img.onload = img.onerror = r; });

  /* ---------- Loading ----------
     Hent alt, introen bruger, før den starter – ellers kan billeder og
     video poppe ind undervejs, så det ser ud som om siden indlæses to gange.
     Højst 10 sekunder; derefter starter introen alligevel. */
  const loader = intro.querySelector('[data-intro-loader]');
  const progressBar = intro.querySelector('[data-intro-progress]');

  function preloadImage(img) {
    if (img.complete && img.naturalWidth) return img.decode?.().catch(() => {}) || Promise.resolve();
    return new Promise((resolve) => {
      img.addEventListener('load', () => (img.decode?.() || Promise.resolve()).catch(() => {}).then(resolve), { once: true });
      img.addEventListener('error', resolve, { once: true });
    });
  }

  function preloadVideo(v) {
    if (!v || v.readyState >= 3) return Promise.resolve();   // nok data til at spille
    return new Promise((resolve) => {
      ['canplay', 'canplaythrough', 'error'].forEach((t) => v.addEventListener(t, resolve, { once: true }));
      v.load?.();
    });
  }

  async function preload() {
    const heroVideo = document.querySelector('.hero__video');
    const tasks = [
      ...[...intro.querySelectorAll('img')].map(preloadImage),
      preloadVideo(heroVideo),
      document.fonts?.ready || Promise.resolve(),
    ];
    let done = 0;
    tasks.forEach((t) => t.then(() => {
      done += 1;
      progressBar.style.width = `${(done / tasks.length) * 100}%`;
    }));
    await Promise.race([Promise.all(tasks), wait(10000)]);
    progressBar.style.width = '100%';
    await wait(250);

    // Klar: vis "Go to website". Klikket starter musikken med det samme – browsere
    // tillader først lyd, når man har klikket på siden.
    const start = intro.querySelector('[data-intro-start]');
    loader.classList.add('is-ready');
    intro.removeAttribute('aria-busy');
    start.hidden = false;
    start.focus({ preventScroll: true });
    await new Promise((resolve) => start.addEventListener('click', resolve, { once: true }));
    startRadio();

    loader.classList.add('is-done');
    await wait(300);
  }

  /* ---------- Forløbet ---------- */
  /* ---------- Radioen ----------
     Starter med klikket på "Go to website" efter loading – lavt, som musik bag en
     dør – og skrues op, når man går ind gennem døren til forsiden. */
  const RADIO_API = window.DAS_RADIO;
  const MUFFLED = 25;   // lydstyrke under introen (0–100)

  function startRadio() {
    if (!RADIO_API) return;
    RADIO_API.setVolume(MUFFLED);
    RADIO_API.play();
  }

  async function run() {
    layoutWorld();
    window.addEventListener('resize', layoutWorld);
    await preload();

    // Trin 1: udefra – kort pause, så ind gennem døren
    await imageReady(exterior);
    outside.classList.add('is-visible');
    await wait(400 + TIMING.outside);              // fade ind + pause
    await zoomInto(outsideCam, outsideDoor(), TIMING.outsideZoom);

    // Trin 2: mørke
    outside.classList.remove('is-visible');
    await wait(TIMING.dark);

    // Trin 3: gangen og forsiden (gennem døren) fader ind sammen
    intro.classList.add('is-open');                 // døren viser forsiden fra start
    await wait(1000);
    await wait(TIMING.beforePolicy);

    // Trin 4: club policy
    policy.classList.add('is-visible');
    intro.classList.add('is-policy');
    fitPolicyText();
    accept.focus({ preventScroll: true });
    await new Promise((resolve) => {
      policy.addEventListener('submit', (e) => {
        e.preventDefault();
        if (accept.checked) resolve();
      });
    });

    // Trin 5: ind gennem døren til forsiden
    policy.classList.remove('is-visible');
    intro.classList.remove('is-policy');
    await wait(500);
    intro.classList.add('is-entering');             // forsiden bliver klar i døren
    RADIO_API?.fadeTo(100, TIMING.insideZoom + 700); // og musikken kommer helt frem
    await zoomInto(insideCam, insideDoor(), TIMING.insideZoom);
    finish();
  }

  // Policy-teksten skal kunne være i boksen – ellers gøres den lidt mindre
  function fitPolicyText() {
    const list = policy.querySelector('.intro-policy__list');
    for (let size = 10.5; size >= 7.5 && list.scrollHeight > list.clientHeight + 1; size -= 0.5) {
      list.style.setProperty('--list-size', `${size - 0.5}px`);
    }
  }

  function finish() {
    try { localStorage.setItem('das-intro-seen', '1'); } catch { /* ignore */ }
    window.removeEventListener('resize', layoutWorld);
    intro.classList.add('is-done');
    setTimeout(() => {
      root.classList.remove('intro-active');
      intro.remove();
      // Fjern ?intro fra adressen igen
      if (/[?&]intro\b/.test(location.search)) {
        history.replaceState(history.state, '', location.pathname + location.hash);
      }
    }, 700);
  }

  // ENTER kan først trykkes, når man har sat flueben
  accept.addEventListener('change', () => { enter.disabled = !accept.checked; });

  run();
})();
