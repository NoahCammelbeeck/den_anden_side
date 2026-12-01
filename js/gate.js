// ===== Adgangskode til siden =====
// Indlæses først i <head> på alle sider, så intet vises før koden er tastet.
// Koden gemmes ikke i klartekst – kun en hash af den.
// OBS: det er en simpel "lås på døren" til en statisk side, ikke rigtig sikkerhed.
(function () {
  const KEY = 'das-access';
  const HASH = 'a2cffe81';          // hash af koden

  function hash(str) {              // FNV-1a (32 bit)
    let h = 0x811c9dc5;
    for (const b of new TextEncoder().encode(str)) {
      h ^= b;
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    return h.toString(16).padStart(8, '0');
  }

  let ok = false;
  try { ok = localStorage.getItem(KEY) === HASH; } catch (e) {}
  if (ok) return;

  const root = document.documentElement;
  root.classList.add('gate-locked');

  // Styles ligger her, så låsen virker før resten af CSS'en er hentet
  const style = document.createElement('style');
  style.textContent = `
    html.gate-locked, html.gate-locked body { overflow: hidden !important; }
    html.gate-locked body { visibility: hidden; }
    .gate {
      visibility: visible;
      position: fixed; inset: 0; z-index: 99999;
      display: flex; align-items: center; justify-content: center;
      padding: 24px;
      background: var(--bg, #0E0E0D);
      color: var(--white, #fff);
      font-family: var(--font-main, system-ui, sans-serif);
    }
    .gate__form { display: flex; flex-direction: column; align-items: center; gap: 22px; width: min(100%, 340px); }
    .gate__symbol { width: 72px; height: auto; }
    .gate__title { color: var(--lilac, #8B65FF); font-size: 28px; font-weight: 200; letter-spacing: .08em; text-transform: uppercase; text-align: center; }
    .gate__row { display: flex; width: 100%; }
    .gate__input {
      flex: 1; min-width: 0; height: 48px; padding: 0 14px;
      border: 2px solid var(--white, #fff); border-right: 0; border-radius: 0;
      background: transparent; color: inherit; font: inherit; font-size: 16px;
    }
    .gate__input:focus { outline: none; border-color: var(--lime, #CAFF00); }
    .gate__btn {
      height: 48px; padding: 0 18px;
      border: 2px solid var(--lime, #CAFF00); background: var(--lime-10, rgba(202,255,0,.1));
      color: var(--lime, #CAFF00); font: inherit; font-size: 15px; letter-spacing: .08em;
      text-transform: uppercase; cursor: pointer; transition: filter 150ms ease;
    }
    .gate__btn:hover, .gate__btn:focus-visible { filter: drop-shadow(0 0 8px var(--lime, #CAFF00)); outline: none; }
    .gate__error { min-height: 1.2em; color: #A49386; font-size: 14px; font-style: italic; }
    .gate.is-wrong .gate__row { animation: gate-shake 300ms; }
    @keyframes gate-shake { 25% { transform: translateX(-6px); } 75% { transform: translateX(6px); } }
  `;
  document.head.appendChild(style);

  function build() {
    const gate = document.createElement('div');
    gate.className = 'gate';
    gate.innerHTML = `
      <form class="gate__form" autocomplete="off">
        <img class="gate__symbol" src="assets/symbol.svg" alt="">
        <h1 class="gate__title">Den Anden Side</h1>
        <label class="sr-only" for="gate-code">Kode</label>
        <div class="gate__row">
          <input class="gate__input" id="gate-code" type="password" placeholder="Enter code" autofocus>
          <button class="gate__btn" type="submit">Enter</button>
        </div>
        <p class="gate__error" aria-live="polite"></p>
      </form>`;
    document.body.prepend(gate);

    const form = gate.querySelector('form');
    const input = gate.querySelector('input');
    const error = gate.querySelector('.gate__error');
    input.focus();

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (hash(input.value.trim()) === HASH) {
        try { localStorage.setItem(KEY, HASH); } catch (err) {}
        gate.remove();
        root.classList.remove('gate-locked');
      } else {
        error.textContent = 'Wrong code';
        gate.classList.remove('is-wrong');
        void gate.offsetWidth;
        gate.classList.add('is-wrong');
        input.select();
      }
    });
  }

  if (document.body) build();
  else document.addEventListener('DOMContentLoaded', build);
})();
