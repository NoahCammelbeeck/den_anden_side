// ===== DAS API =====
// Ét sted at hente indhold fra: events, merch og Clubbemarked-dage.
// Data kommer fra Supabase (se supabase/schema.sql og js/config.js).
// Er Supabase ikke sat op endnu, bruges eksempeldata fra
// js/products.js og js/demo-data.js, så siderne virker alligevel.

window.DAS_API = (() => {
  const { SUPABASE_URL = '', SUPABASE_ANON_KEY = '' } = window.DAS_CONFIG || {};
  const USE_SUPABASE = SUPABASE_URL.startsWith('https://') && !SUPABASE_URL.includes('DIT-PROJEKT-ID');

  // Gavekort er faste beløb – ret dem her
  const GIFTCARD_AMOUNTS = [100, 250, 500, 750, 1000];

  /* ---------- Hjælpere ---------- */
  function todayISO() {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }

  async function rest(table, query) {
    // Ny "publishable key" (sb_publishable_…) sendes kun som apikey.
    // Gammel "anon key" (eyJ…) sendes også som Bearer-token.
    const headers = { apikey: SUPABASE_ANON_KEY };
    if (SUPABASE_ANON_KEY.startsWith('eyJ')) headers.Authorization = `Bearer ${SUPABASE_ANON_KEY}`;
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${table}?${query}`, { headers });
    if (!res.ok) throw new Error(`Supabase svarede ${res.status} (${table})`);
    return res.json();
  }

  // Farver kan være "#hex" eller { name, hex }
  const normColor = (c) => (typeof c === 'string' ? { name: c, hex: c } : c);

  // Database-felter → samme form som products.js
  const localById = () => Object.fromEntries((window.DAS_PRODUCTS || []).map((p) => [p.id, p]));

  function mapProduct(row) {
    const local = localById()[row.id] || {};
    return {
      id: row.id,
      name: row.name,
      description: row.description || '',
      image: row.image_url || local.image || '',
      price: row.price,
      oldPrice: row.old_price,
      colors: (row.colors || []).map(normColor),
      sizes: row.sizes || [],
      soldOut: !!row.sold_out,
      dark: local.dark || null,          // placering i darkshop styres lokalt
    };
  }

  function mapLocalProduct(p) {
    return { ...p, colors: (p.colors || []).map(normColor), sizes: p.sizes || [], description: p.description || '' };
  }

  const mapEvent = (row) => ({
    id: String(row.id),
    title: row.title,
    date: row.date,
    startTime: row.start_time,
    endTime: row.end_time,
    lineup: row.lineup || [],
    description: row.description || '',
    city: row.city || 'Copenhagen',
    venue: row.venue || 'Den anden side',
    poster: row.poster_url || '',
    price: row.price,
    oldPrice: row.old_price,
    ticketUrl: row.ticket_url || '',
  });

  const mapMarket = (row) => ({
    id: String(row.id),
    title: row.title,
    date: row.date,
    startTime: row.start_time,
    endTime: row.end_time,
    description: row.description || '',
    venue: row.venue || 'Den anden side',
    poster: row.image_url || '',
    price: row.price,
    oldPrice: row.old_price,
    stallsLeft: row.stalls_left,
  });

  /* ---------- Offentlige funktioner ---------- */
  async function getProducts() {
    if (!USE_SUPABASE) return (window.DAS_PRODUCTS || []).map(mapLocalProduct);
    const rows = await rest('products', 'select=*&order=sort.asc,name.asc');
    return rows.map(mapProduct);
  }

  async function getProduct(id) {
    if (!USE_SUPABASE) {
      const p = (window.DAS_PRODUCTS || []).find((x) => x.id === id);
      return p ? mapLocalProduct(p) : null;
    }
    const rows = await rest('products', `select=*&id=eq.${encodeURIComponent(id)}&limit=1`);
    return rows[0] ? mapProduct(rows[0]) : null;
  }

  async function getUpcomingEvents() {
    if (!USE_SUPABASE) {
      return (window.DAS_DEMO_EVENTS || []).filter((e) => e.date >= todayISO());
    }
    const rows = await rest('events', `select=*&date=gte.${todayISO()}&order=date.asc,start_time.asc&limit=30`);
    return rows.map(mapEvent);
  }

  async function getEvent(id) {
    if (!USE_SUPABASE) return (window.DAS_DEMO_EVENTS || []).find((e) => e.id === String(id)) || null;
    const rows = await rest('events', `select=*&id=eq.${encodeURIComponent(id)}&limit=1`);
    return rows[0] ? mapEvent(rows[0]) : null;
  }

  // Uden id: den næste kommende markedsdag
  async function getMarket(id) {
    if (!USE_SUPABASE) {
      const list = (window.DAS_DEMO_MARKETS || []).filter((m) => m.date >= todayISO());
      return (id ? list.find((m) => m.id === String(id)) : list[0]) || null;
    }
    const query = id
      ? `select=*&id=eq.${encodeURIComponent(id)}&limit=1`
      : `select=*&date=gte.${todayISO()}&order=date.asc&limit=1`;
    const rows = await rest('market_days', query);
    return rows[0] ? mapMarket(rows[0]) : null;
  }

  return {
    usingSupabase: USE_SUPABASE,
    GIFTCARD_AMOUNTS,
    getProducts,
    getProduct,
    getUpcomingEvents,
    getEvent,
    getMarket,
  };
})();
