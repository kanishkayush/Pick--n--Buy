function rs(n){ return `Rs ${n}`; }

async function fetchCart(){
  const res = await fetch('/api/cart');
  if(res.status===401){
    const tbody = document.getElementById('cart-body');
    if(tbody) tbody.innerHTML = `<tr><td colspan="6">Please <a href="signup.html">sign up / log in</a> to view your cart.</td></tr>`;
    document.getElementById('grand-total').textContent = rs(0);
    return null;
  }
  return res.json();
}

async function updateQty(name, qty){
  const res = await fetch('/api/cart/update',{
    method:'POST',
    headers:{'Content-Type':'application/json'},
    body: JSON.stringify({ name, qty })
  });
  return res.json();
}

async function removeItem(name){
  const res = await fetch('/api/cart/remove',{
    method:'POST',
    headers:{'Content-Type':'application/json'},
    body: JSON.stringify({ name })
  });
  return res.json();
}

async function clearCart(){
  const res = await fetch('/api/cart/clear',{ method:'POST' });
  return res.json();
}

function renderCart(data){
  const tbody = document.getElementById('cart-body');
  const totalEl = document.getElementById('grand-total');
  if(!tbody || !totalEl) return;

  if(!data || !data.items || !data.items.length){
    tbody.innerHTML = `<tr><td colspan="6">Your cart is empty.</td></tr>`;
    totalEl.textContent = rs(0);
    return;
  }

  tbody.innerHTML = data.items.map(it=>{
    const line = it.price * it.qty;
    return `
      <tr data-name="${it.name}">
        <td><a href="#" class="remove"><i class="fas fa-trash-alt"></i></a></td>
        <td><img src="${it.img || ''}" style="max-height:60px" alt=""></td>
        <td><h5>${it.name}</h5></td>
        <td>${rs(it.price)}</td>
        <td><input class="w-25 pl-1 qty" value="${it.qty}" type="number" min="1"></td>
        <td><h5 class="line-total">${rs(line)}</h5></td>
      </tr>
    `;
  }).join('');

  totalEl.textContent = rs(data.subtotal);

  // Bind qty change / remove
  tbody.querySelectorAll('input.qty').forEach(inp=>{
    inp.addEventListener('change', async (e)=>{
      const tr = e.target.closest('tr');
      const name = tr.getAttribute('data-name');
      const qty = Math.max(1, parseInt(e.target.value || '1', 10));
      const updated = await updateQty(name, qty);
      renderCart(updated);
    });
  });

  tbody.querySelectorAll('a.remove').forEach(a=>{
    a.addEventListener('click', async (e)=>{
      e.preventDefault();
      const tr = e.target.closest('tr');
      const name = tr.getAttribute('data-name');
      const updated = await removeItem(name);
      renderCart(updated);
    });
  });
}

window.addEventListener('DOMContentLoaded', async ()=>{
  const data = await fetchCart();
  if(data) renderCart(data);

  const clearBtn = document.getElementById('clear-cart');
  if(clearBtn){
    clearBtn.addEventListener('click', async ()=>{
      const updated = await clearCart();
      renderCart(updated);
    });
  }
});
