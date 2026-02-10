// Binds all "Buy Now" buttons on pages like index.html, shop.html, etc.
// It extracts name/price/img from the existing DOM (no HTML changes needed).

(function () {
  function parsePrice(text) {
    // handles "Rs 4,999", "Rs 4999", etc.
    const nums = (text || '').replace(/[^\d.]/g, '');
    return Number(nums || 0);
  }

  async function add(name, price, img, qty = 1, productId = undefined) {
    const res = await fetch('/api/cart/add', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, price, img, qty, productId })
    });
    if (!res.ok) throw new Error('Failed to add to cart');
    return res.json();
  }

  function bindProductGridButtons() {
    // Your cards look like: <div class="product"> ... <h5 class="p-name">Name</h5> <h4 class="p-price">Rs 123</h4> <button class="buy-btn">Buy Now</button>
    document.querySelectorAll('.product .buy-btn').forEach((btn) => {
      btn.addEventListener('click', async (e) => {
        const card = e.target.closest('.product');
        if (!card) return;
        const nameEl = card.querySelector('.p-name');
        const priceEl = card.querySelector('.p-price');
        const imgEl = card.querySelector('img');
        const name = nameEl ? nameEl.textContent.trim() : 'Item';
        const price = parsePrice(priceEl ? priceEl.textContent : '0');
        const img = imgEl ? imgEl.getAttribute('src') : '';
        try {
          await add(name, price, img, 1);
          alert('Added to cart');
        } catch (err) {
          alert('Could not add to cart');
        }
      });
    });
  }

  function bindSingleProductPage() {
    // For sproduct.html: id="addToCart", quantity <input type="number">, name in <h2>, price nearby
    const spBtn = document.getElementById('addToCart');
    if (!spBtn) return;
    spBtn.addEventListener('click', async () => {
      const container = document.querySelector('.sproduct') || document;
      const nameEl = container.querySelector('h2, .p-name');
      const priceEl = container.querySelector('.p-price, .text-muted');
      const qtyEl = container.querySelector('input[type="number"]');
      const imgEl = container.querySelector('img');

      const name = nameEl ? nameEl.textContent.trim() : 'Item';
      const price = parsePrice(priceEl ? priceEl.textContent : '0');
      const qty = qtyEl ? Number(qtyEl.value || 1) : 1;
      const img = imgEl ? imgEl.getAttribute('src') : '';

      try {
        await add(name, price, img, qty);
        alert('Added to cart');
      } catch (err) {
        alert('Could not add to cart');
      }
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    bindProductGridButtons();
    bindSingleProductPage();
  });
})();
