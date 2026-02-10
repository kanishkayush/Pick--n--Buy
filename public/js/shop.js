// Helper: find name/price/img from your existing DOM cards
function extractProductFromCard(card){
  const nameEl  = card.querySelector('.p-name, h5, h3, .title, .product-name');
  const priceEl = card.querySelector('.p-price, .price, h4');
  const imgEl   = card.querySelector('img');

  const name  = nameEl ? nameEl.textContent.trim() : 'Product';
  const priceText = priceEl ? priceEl.textContent.replace(/[^\d]/g,'') : '0';
  const price = parseInt(priceText || '0', 10);
  const img   = imgEl ? imgEl.getAttribute('src') : '';

  return { name, price, img };
}

async function addToCart(payload){
  const res = await fetch('/api/cart/add', {
    method:'POST',
    headers:{'Content-Type':'application/json'},
    body: JSON.stringify(payload)
  });
  if(res.status===401){ location.href='/signup.html'; return; }
  const data = await res.json();
  alert(`Added to cart. Items: ${data.count}, Subtotal: Rs ${data.subtotal}`);
}

window.addEventListener('DOMContentLoaded', ()=>{
  // For cards with a .buy-btn (index/shop pages)
  document.body.addEventListener('click', (e)=>{
    const btn = e.target.closest('.buy-btn');
    if(!btn) return;

    // The product card is the closest ancestor with class .product (fallback to parent)
    const card = btn.closest('.product') || btn.closest('[data-product]') || btn.parentElement;
    const p = extractProductFromCard(card);
    if(!p.price){ alert('Could not read price from the card. Ensure price text has numbers.'); return; }
    addToCart({ name: p.name, price: p.price, img: p.img, qty: 1 });
  });

  // Single-product page: “Add to Cart” with qty
  const spBtn = document.getElementById('addToCart');
  if(spBtn){
    spBtn.addEventListener('click', ()=>{
      const wrap = document.querySelector('.sproduct') || document;
      const qtyEl = wrap.querySelector('input[type="number"]');
      const qty = parseInt(qtyEl ? qtyEl.value : '1', 10) || 1;

      // For sproduct, name/price/img are typically on the page
      const nameEl  = wrap.querySelector('h2, .p-name');
      const priceEl = wrap.querySelector('.text-muted, .p-price, .price, h4');
      const imgEl   = wrap.querySelector('img');

      const name  = nameEl ? nameEl.textContent.trim() : 'Product';
      const price = parseInt((priceEl ? priceEl.textContent : '').replace(/[^\d]/g,''), 10) || 0;
      const img   = imgEl ? imgEl.getAttribute('src') : '';

      if(!price){ alert('Could not read price.'); return; }
      addToCart({ name, price, img, qty });
    });
  }
});
