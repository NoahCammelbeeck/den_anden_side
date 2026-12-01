// ===== Eventsiden =====
// Friday / Saturday viser den næste fredag og lørdag.
// Future Events viser resten af de kommende events som plakat-kort – 3 ad gangen.
// Alt hentes via js/api.js, og hvert event linker til sin singleview.

(() => {
  const API = window.DAS_API;
  const list = document.querySelector('[data-event-list]');
  const moreBtn = document.querySelector('[data-more-events]');
  const days = document.querySelectorAll('[data-day]');
  if (!API || !list) return;

  const PAGE_SIZE = 3;                          // én række ad gangen – resten kommer med "Show More"
  const WEEKDAY = { friday: 5, saturday: 6 };   // JS: søndag = 0
  let rest = [];                                // events til Future Events
  let shown = 0;

  /* ---------- Hjælpere ---------- */
  function parseDate(iso) {
    const [y, m, d] = iso.split('-').map(Number);
    return new Date(y, m - 1, d);
  }

  // "FRI, 27 NOV"
  const formatShort = (iso) => {
    const d = parseDate(iso);
    const wd = d.toLocaleDateString('en-GB', { weekday: 'short' });
    const mo = d.toLocaleDateString('en-GB', { month: 'short' });
    return `${wd}, ${d.getDate()} ${mo}`.toUpperCase();
  };

  // "Fri, 4 Dec 2026"
  const formatLong = (iso) => {
    const d = parseDate(iso);
    const wd = d.toLocaleDateString('en-GB', { weekday: 'short' });
    const mo = d.toLocaleDateString('en-GB', { month: 'short' });
    return `${wd}, ${d.getDate()} ${mo} ${d.getFullYear()}`;
  };

  const eventURL = (ev) => `product.html?type=event&id=${encodeURIComponent(ev.id)}`;

  function escapeHTML(str = '') {
    return String(str).replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    }[c]));
  }

  const place = (ev) => `${escapeHTML(ev.city || 'Copenhagen')},<br>${escapeHTML(ev.venue)}`;

  const poster = (ev, cls) => ev.poster
    ? `<img class="${cls}" src="${escapeHTML(ev.poster)}" alt="" loading="lazy">`
    : `<span class="${cls} ${cls}--empty" aria-hidden="true"></span>`;

  /* ---------- Friday / Saturday ---------- */
  function renderDay(card, ev) {
    const slot = card.querySelector('[data-day-event]');
    if (!ev) {
      card.removeAttribute('href');
      slot.innerHTML = '<p class="ev-day__empty">No event announced yet</p>';
      return;
    }
    card.href = eventURL(ev);
    card.setAttribute('aria-label', `${card.dataset.day}: ${ev.title}`);
    slot.innerHTML = `
      ${poster(ev, 'ev-day__poster')}
      <div class="ev-day__info">
        <p class="ev-day__title">${escapeHTML(ev.title)}</p>
        <p class="ev-day__date">${formatShort(ev.date)}</p>
        <p class="ev-day__place">${place(ev)}</p>
      </div>
      <span class="ev-day__tickets">Tickets</span>`;
  }

  /* ---------- Future Events: plakat-kort ---------- */
  function rowHTML(ev) {
    return `
      <li>
        <a class="ev-card btn-state" href="${eventURL(ev)}">
          ${poster(ev, 'ev-card__poster')}
          <p class="ev-card__date">${formatLong(ev.date)}</p>
          <div class="ev-card__info">
            <h2 class="ev-card__title">${escapeHTML(ev.title)}</h2>
            <p class="ev-card__place">${place(ev)}</p>
          </div>
        </a>
      </li>`;
  }

  function showMore() {
    const next = rest.slice(shown, shown + PAGE_SIZE);
    list.insertAdjacentHTML('beforeend', next.map(rowHTML).join(''));
    shown += next.length;
    moreBtn.hidden = shown >= rest.length;
  }

  moreBtn.addEventListener('click', showMore);

  /* ---------- Start ---------- */
  API.getUpcomingEvents()
    .then((events) => {
      const featured = {};
      days.forEach((card) => {
        const ev = events.find((e) => parseDate(e.date).getDay() === WEEKDAY[card.dataset.day]);
        featured[card.dataset.day] = ev;
        renderDay(card, ev);
      });

      // Weekendens to events står allerede øverst
      rest = events.filter((e) => e !== featured.friday && e !== featured.saturday);
      if (!rest.length) list.innerHTML = '<li class="ev-list__empty">No future events announced yet</li>';
      showMore();
    })
    .catch((err) => {
      console.error(err);
      days.forEach((card) => renderDay(card, null));
      list.innerHTML = '<li class="ev-list__empty">Could not load events</li>';
    });
})();
