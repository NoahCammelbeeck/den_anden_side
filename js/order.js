// ===== Tak for dit køb (order.html) =====
// Viser kvitteringen, som js/checkout.js gemte lige før.

(() => {
  const CART = window.DAS_CART;
  const box = document.querySelector('[data-order]');
  if (!box || !CART) return;

  let order = null;
  try { order = JSON.parse(sessionStorage.getItem('das-last-order')); } catch { /* ignore */ }
  if (!order) return;                       // ingen ordre: bare tak + knap til forsiden

  const kr = CART.kr;
  const esc = (s = '') => String(s).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
  const $ = (sel) => document.querySelector(sel);

  $('[data-order-name]').textContent = order.firstName;
  $('[data-order-lead]').textContent = 'Your order is confirmed. We look forward to seeing you on the other side.';
  $('[data-order-number]').textContent = order.number;
  $('[data-order-date]').textContent = new Date(order.date).toLocaleDateString('en-GB', {
    day: 'numeric', month: 'short', year: 'numeric',
  });

  $('[data-order-items]').innerHTML = order.items.map((item) => {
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
  }).join('');

  $('[data-order-total]').textContent = kr(order.total);
  if (order.discount) {
    $('[data-order-discount-rows]').hidden = false;
    $('[data-order-subtotal]').textContent = kr(order.subtotal);
    $('[data-order-discount-label]').textContent = `Merch discount (${order.discountPercent}%)`;
    $('[data-order-discount]').textContent = `−${kr(order.discount)}`;
  }
  $('[data-order-email]').textContent = `A confirmation has been sent to ${order.email}`;
  $('[data-order-method]').textContent = `Paid with ${order.method}`;
  $('[data-order-newsletter]').hidden = !order.newsletter;
  box.hidden = false;
})();
