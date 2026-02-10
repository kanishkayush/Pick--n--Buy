function parsePriceText(text){
  // e.g. "Rs 4,999" / "Rs 4999"
  const num = (text || '').replace(/[^\d]/g,'');
  return Number(num || 0);
}

async function addToCartFromCard(card){
  const nameEl = card.querySelector('.p-name, h5, h4');
  const priceEl = card.querySelector('.p-price, h4, .price');
  const imgEl = card.querySelector('img');
  const name = nameEl ? nameEl.textContent.trim() : 'Item';
  const price = priceEl ? parsePriceText(priceEl.textContent) : 0;
  const img = imgEl ? imgEl.getAttribute('src') : '';
  const payload = { name, price, img, qty: 1 };

  const res = await fetch('/api/cart/add', {
    method:'POST',
    headers:{'Content-Type':'application/json'},
    body: JSON.stringify(payload)
  });
  if(res.status===401){ location.href='signup.html'; return; }
  const data = await res.json();
  alert(`${name} added! Items: ${data.count}, Subtotal: Rs ${data.subtotal}`);
}

async function addFromSProduct(){
  const page = document.querySelector('.sproduct');
  if(!page) return;
  const btn = document.getElementById('addToCart');
  if(!btn) return;

  btn.addEventListener('click', async ()=>{
    const container = btn.closest('.sproduct') || document;
    const title = container.querySelector('h2, h1');
    const priceEl = container.querySelector('.text-muted, .price, h4');
    const imgEl = container.querySelector('img');
    const qtyEl = container.querySelector('input[type="number"]');

    const name = title ? title.textContent.trim() : 'Item';
    const price = priceEl ? parsePriceText(priceEl.textContent) : 0;
    const img = imgEl ? imgEl.getAttribute('src') : '';
    const qty = qtyEl ? Math.max(1, parseInt(qtyEl.value || '1', 10)) : 1;

    const res = await fetch('/api/cart/add', {
      method:'POST',
      headers:{'Content-Type':'application/json'},
      body: JSON.stringify({ name, price, img, qty })
    });
    if(res.status===401){ location.href='signup.html'; return; }
    const data = await res.json();
    alert(`${name} added! Items: ${data.count}, Subtotal: Rs ${data.subtotal}`);
  });
}

window.addEventListener('DOMContentLoaded', ()=>{
  // Bind to all Buy Now buttons in product grids
  document.body.addEventListener('click', async (e)=>{
    const btn = e.target.closest('.buy-btn');
    if(!btn) return;
    const card = btn.closest('.product') || btn.closest('[data-product-card]') || btn.parentElement;
    try { await addToCartFromCard(card); } catch(err){ alert('Failed to add to cart'); }
  });

  // Single product page
  addFromSProduct();
});
