// ===== FRIDAY / SATURDAY på forsiden =====
// Knapperne fører direkte til singleviewet for den næste fredag/lørdag.
// Data hentes via js/api.js. Findes der intet event den dag (eller kan data
// ikke hentes), fører knappen til eventsiden i stedet.

(() => {
  const WEEKDAY = { friday: 5, saturday: 6 }; // JS: søndag = 0
  const ctas = document.querySelectorAll('[data-event-day]');
  if (!ctas.length || !window.DAS_API) return;

  // "2026-11-27" → lokal dato (undgår tidszone-forskydning)
  function parseDate(iso) {
    const [y, m, d] = iso.split('-').map(Number);
    return new Date(y, m - 1, d);
  }

  window.DAS_API.getUpcomingEvents()
    .then((events) => {
      ctas.forEach((cta) => {
        const ev = events.find((e) => parseDate(e.date).getDay() === WEEKDAY[cta.dataset.eventDay]);
        if (!ev) return;
        cta.href = `product.html?type=event&id=${encodeURIComponent(ev.id)}`;
        cta.setAttribute('aria-label', `${cta.dataset.eventDay}: ${ev.title}`);
      });
    })
    .catch((err) => console.error(err));
})();
