// Renders the cart table on cart.html and handles remove/update + grand total

(function () {
  function qs(sel, root = document) { return root.querySelector(sel); }
  function qsa(sel, root = document) { return Array.from(root.querySelectorAll(sel)); }

  async function fetchCart() {
    const res = await fetch('/api/cart');
    if (!res.ok) throw new Error('Failed to load cart');
    return res.json();
  }

  async function removeItem(name) {
    const res = await fetch('/api/cart/remove', {
      method: 'POST',
      headers: {'Content-Type':'application/json'},
      body: JSON.stringify({ name })
    });
    if (!res.ok) throw new Error('Failed to remove');
    return res.json();
  }

  async function updateQty(name, qty) {
    const res = await fetch('/api/cart/update', {
      method: 'POST',
      headers: {'Content-Type':'application/json'},
      body: JSON.stringify({ name, qty })
    });
    if (!res.ok) throw new Error('Failed to update');
    return res.json();
  }

  function render(tbody, data) {
    const rows = (data.items || []).map(it => {
      const line = it.price * it.qty;
      return `
        <tr>
          <td><a href="#" class="remove" data-name="${it.name}"><i class="fas fa-trash-alt"></i></a></td>
          <td><img src="${it.img || ''}" alt="" style="max-width:64px"></td>
          <td><h5>${it.name}</h5></td>
          <td>Rs ${it.price}</td>
          <td>
            <input class="w-25 pl-1 qty" value="${it.qty}" type="number" min="1" data-name="${it.name}">
          </td>
          <td><h5>Rs ${line}</h5></td>
        </tr>
      `;
    }).join('');

    tbody.innerHTML = rows || `<tr><td colspan="6">Your cart is empty.</td></tr>`;

    // Add or update total row
    const trow = document.createElement('tr');
    trow.innerHTML = `
      <td colspan="5" style="text-align:right"><strong>Grand Total:</strong></td>
      <td><h5>Rs ${data.subtotal || 0}</h5></td>`;
    tbody.appendChild(trow);
  }

  async function init() {
    const tbody = qs('#cart-body');
    if (!tbody) return;

    let data = await fetchCart();
    render(tbody, data);

    tbody.addEventListener('click', async (e) => {
      const a = e.target.closest('a.remove');
      if (!a) return;
      e.preventDefault();
      const name = a.dataset.name;
      data = await removeItem(name);
      render(tbody, data);
    });

    tbody.addEventListener('change', async (e) => {
      const input = e.target.closest('input.qty');
      if (!input) return;
      const qty = Number(input.value || 1);
      const name = input.dataset.name;
      if (qty < 1) { input.value = 1; return; }
      data = await updateQty(name, qty);
      render(tbody, data);
    });
  }

  document.addEventListener('DOMContentLoaded', init);
})();
