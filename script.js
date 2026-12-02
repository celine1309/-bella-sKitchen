/* =============================================
   BELLA'S KITCHEN — script.js
   Navbar, Menu Filter, Scroll Reveal,
   Shopping Cart, Checkout & Receipt
   ============================================= */

/* ---- Navbar: scroll effect + active link ---- */
const navbar    = document.getElementById('navbar');
const navLinks  = document.querySelectorAll('.nav-link');
const sections  = document.querySelectorAll('section[id]');

window.addEventListener('scroll', () => {
  navbar.classList.toggle('scrolled', window.scrollY > 60);

  let current = '';
  sections.forEach(sec => {
    if (window.scrollY >= sec.offsetTop - 100) current = sec.getAttribute('id');
  });
  navLinks.forEach(link => {
    link.classList.toggle('active', link.getAttribute('href') === '#' + current);
  });
});

/* ---- Hamburger menu ---- */
const hamburger = document.getElementById('hamburger');
const navMenu   = document.getElementById('navLinks');

hamburger.addEventListener('click', () => {
  navMenu.classList.toggle('open');
  hamburger.classList.toggle('open');
});

navMenu.querySelectorAll('.nav-link').forEach(link => {
  link.addEventListener('click', () => {
    navMenu.classList.remove('open');
    hamburger.classList.remove('open');
  });
});

/* ---- Menu Filter ---- */
const filterBtns = document.querySelectorAll('.filter-btn');
const menuCards  = document.querySelectorAll('.menu-card');

filterBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    filterBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');

    const filter = btn.dataset.filter;
    menuCards.forEach(card => {
      const match = filter === 'all' || card.dataset.category === filter;
      if (match) {
        card.classList.remove('hidden');
        card.style.animation = 'none';
        void card.offsetWidth;
        card.style.animation = 'fadeInUp 0.4s ease both';
      } else {
        card.classList.add('hidden');
      }
    });
  });
});

/* ---- Scroll Reveal ---- */
const revealEls = document.querySelectorAll(
  '.menu-card, .about-grid, .contact-grid, .stat-item, .contact-card'
);
revealEls.forEach(el => el.classList.add('reveal'));

const revealObserver = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
      revealObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.12 });

revealEls.forEach(el => revealObserver.observe(el));

/* =============================================
   SHOPPING CART
   ============================================= */

let cart = []; // { name, price, img, qty }

/* -- DOM refs -- */
const cartNavBtn      = document.getElementById('cartNavBtn');
const cartNavBadge    = document.getElementById('cartNavBadge');
const cartDrawer      = document.getElementById('cartDrawer');
const cartBackdrop    = document.getElementById('cartBackdrop');
const cartDrawerClose = document.getElementById('cartDrawerClose');
const cartItemsWrap   = document.getElementById('cartItemsWrap');
const cartEmpty       = document.getElementById('cartEmpty');
const cartFooter      = document.getElementById('cartFooter');
const cartItemCount   = document.getElementById('cartItemCount');
const cartTotalPrice  = document.getElementById('cartTotalPrice');
const cartClearBtn    = document.getElementById('cartClearBtn');
const btnCheckout     = document.getElementById('btnCheckout');
const toast           = document.getElementById('toast');
const toastText       = document.getElementById('toastText');

/* ---- Open / Close drawer ---- */
function openCart() {
  cartDrawer.classList.add('open');
  cartBackdrop.classList.add('show');
  document.body.style.overflow = 'hidden';
}
function closeCart() {
  cartDrawer.classList.remove('open');
  cartBackdrop.classList.remove('show');
  document.body.style.overflow = '';
}

cartNavBtn.addEventListener('click', openCart);
cartDrawerClose.addEventListener('click', closeCart);
cartBackdrop.addEventListener('click', closeCart);

/* ---- Show Toast ---- */
function showToast(msg) {
  toastText.textContent = msg;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 2600);
}

/* ---- Format price ---- */
function formatRp(num) {
  return 'Rp ' + num.toLocaleString('id-ID');
}

/* ---- Add to Cart ---- */
document.querySelectorAll('.card-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const name  = btn.dataset.name;
    const price = parseInt(btn.dataset.price);
    const img   = btn.dataset.img;

    const existing = cart.find(i => i.name === name);
    if (existing) {
      existing.qty++;
    } else {
      cart.push({ name, price, img, qty: 1 });
    }

    renderCart();
    showToast(`${name} ditambahkan ke keranjang!`);

    /* Animate button */
    btn.innerHTML = '<i class="fas fa-check"></i> Ditambahkan!';
    btn.style.background = '#2ecc71';
    setTimeout(() => {
      btn.innerHTML = '<i class="fas fa-cart-plus"></i> Add to Cart';
      btn.style.background = '';
    }, 1500);
  });
});

/* ---- Clear Cart ---- */
cartClearBtn.addEventListener('click', () => {
  if (cart.length === 0) return;
  if (confirm('Kosongkan semua item dari keranjang?')) {
    cart = [];
    renderCart();
  }
});

/* ---- Render Cart ---- */
function renderCart() {
  /* Badge */
  const totalQty = cart.reduce((s, i) => s + i.qty, 0);
  cartNavBadge.textContent = totalQty;
  cartNavBadge.classList.toggle('zero', totalQty === 0);

  /* Total */
  const total = cart.reduce((s, i) => s + i.price * i.qty, 0);
  cartTotalPrice.textContent = formatRp(total);
  cartItemCount.textContent  = totalQty + ' item';

  /* Empty / filled state */
  if (cart.length === 0) {
    cartItemsWrap.style.display = 'none';
    cartEmpty.classList.add('show');
    cartFooter.style.display = 'none';
  } else {
    cartItemsWrap.style.display = 'flex';
    cartEmpty.classList.remove('show');
    cartFooter.style.display = 'flex';
  }

  /* Build items */
  cartItemsWrap.innerHTML = '';
  cart.forEach((item, idx) => {
    const subtotal = item.price * item.qty;
    const div = document.createElement('div');
    div.className = 'cart-item';
    div.innerHTML = `
      <div class="cart-item-img">
        <img src="${item.img}" alt="${item.name}" />
      </div>
      <div class="cart-item-info">
        <div class="cart-item-name">${item.name}</div>
        <div class="cart-item-price">${formatRp(item.price)} / porsi</div>
        <div class="cart-item-subtotal">${formatRp(subtotal)}</div>
      </div>
      <div class="cart-item-controls">
        <div class="qty-row">
          <button class="qty-btn" data-idx="${idx}" data-action="dec">−</button>
          <span class="qty-num">${item.qty}</span>
          <button class="qty-btn" data-idx="${idx}" data-action="inc">+</button>
        </div>
        <button class="cart-item-delete" data-idx="${idx}" title="Hapus">
          <i class="fas fa-trash-alt"></i>
        </button>
      </div>`;
    cartItemsWrap.appendChild(div);
  });

  /* Qty & delete events */
  cartItemsWrap.querySelectorAll('.qty-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const idx    = parseInt(btn.dataset.idx);
      const action = btn.dataset.action;
      if (action === 'inc') {
        cart[idx].qty++;
      } else {
        cart[idx].qty--;
        if (cart[idx].qty <= 0) cart.splice(idx, 1);
      }
      renderCart();
    });
  });

  cartItemsWrap.querySelectorAll('.cart-item-delete').forEach(btn => {
    btn.addEventListener('click', () => {
      const idx = parseInt(btn.dataset.idx);
      cart.splice(idx, 1);
      renderCart();
    });
  });
}

/* Initial render */
renderCart();

/* =============================================
   CHECKOUT MODAL
   ============================================= */
const checkoutOverlay  = document.getElementById('checkoutOverlay');
const checkoutClose    = document.getElementById('checkoutClose');
const btnBackCart      = document.getElementById('btnBackCart');
const btnConfirmPay    = document.getElementById('btnConfirmPay');
const checkoutOrderList = document.getElementById('checkoutOrderList');
const checkoutTotal    = document.getElementById('checkoutTotal');
const inputName        = document.getElementById('inputName');
const inputNote        = document.getElementById('inputNote');
const detailQris       = document.getElementById('detailQris');
const detailTransfer   = document.getElementById('detailTransfer');

/* Open Checkout */
btnCheckout.addEventListener('click', () => {
  if (cart.length === 0) { showToast('Keranjang masih kosong!'); return; }
  populateCheckout();
  closeCart();
  checkoutOverlay.classList.add('show');
  document.body.style.overflow = 'hidden';
});

function closeCheckout() {
  checkoutOverlay.classList.remove('show');
  document.body.style.overflow = '';
}

checkoutClose.addEventListener('click', closeCheckout);
checkoutOverlay.addEventListener('click', e => {
  if (e.target === checkoutOverlay) closeCheckout();
});

btnBackCart.addEventListener('click', () => {
  closeCheckout();
  openCart();
});

function populateCheckout() {
  checkoutOrderList.innerHTML = '';
  const total = cart.reduce((s, i) => s + i.price * i.qty, 0);

  cart.forEach(item => {
    const row = document.createElement('div');
    row.className = 'checkout-order-row';
    row.innerHTML = `
      <span>${item.name} x${item.qty}</span>
      <span>${formatRp(item.price * item.qty)}</span>`;
    checkoutOrderList.appendChild(row);
  });

  checkoutTotal.textContent = formatRp(total);
}

/* Payment method toggle */
document.querySelectorAll('input[name="payment"]').forEach(radio => {
  radio.addEventListener('change', () => {
    detailQris.classList.remove('show');
    detailTransfer.classList.remove('show');
    if (radio.value === 'qris')     detailQris.classList.add('show');
    if (radio.value === 'transfer') detailTransfer.classList.add('show');
  });
});

/* Copy rekening helpers */
function copyRek() {
  navigator.clipboard.writeText('1234567890').then(() => showToast('No. rekening BCA disalin!'));
}
function copyRek2() {
  navigator.clipboard.writeText('0987654321').then(() => showToast('No. rekening BNI disalin!'));
}

/* =============================================
   CONFIRM PAYMENT → RECEIPT
   ============================================= */
const receiptOverlay  = document.getElementById('receiptOverlay');
const receiptBody     = document.getElementById('receiptBody');
const btnReceiptClose = document.getElementById('btnReceiptClose');

btnConfirmPay.addEventListener('click', () => {
  const name = inputName.value.trim();
  if (!name) {
    inputName.focus();
    inputName.style.borderColor = '#e74c3c';
    showToast('Mohon isi nama pemesan terlebih dahulu.');
    setTimeout(() => { inputName.style.borderColor = ''; }, 2000);
    return;
  }

  const note    = inputNote.value.trim() || '—';
  const method  = document.querySelector('input[name="payment"]:checked').value;
  const total   = cart.reduce((s, i) => s + i.price * i.qty, 0);
  const orderNo = 'BK-' + Date.now().toString().slice(-6);
  const now     = new Date();
  const timeStr = now.toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });

  const methodLabel = { cash: '💵 Cash (Bayar di Kasir)', qris: '📱 QRIS', transfer: '🏦 Transfer Bank' };

  /* Build receipt */
  receiptBody.innerHTML = `
    <div class="receipt-info-row"><span>No. Pesanan</span><span>${orderNo}</span></div>
    <div class="receipt-info-row"><span>Waktu</span><span>${timeStr}</span></div>
    <div class="receipt-info-row"><span>Nama</span><span>${escapeHtml(name)}</span></div>
    <div class="receipt-info-row"><span>Catatan</span><span>${escapeHtml(note)}</span></div>
    <div class="receipt-info-row"><span>Pembayaran</span><span>${methodLabel[method]}</span></div>
    <p class="receipt-items-title">Detail Pesanan</p>
    ${cart.map(i => `
      <div class="receipt-item-row">
        <span>${i.name} x${i.qty}</span>
        <span>${formatRp(i.price * i.qty)}</span>
      </div>`).join('')}
    <div class="receipt-grand-total">
      <span>Total Pembayaran</span>
      <strong>${formatRp(total)}</strong>
    </div>`;

  /* Close checkout, open receipt */
  closeCheckout();
  receiptOverlay.classList.add('show');
  document.body.style.overflow = 'hidden';

  /* Reset */
  cart = [];
  renderCart();
  inputName.value = '';
  inputNote.value = '';
  document.querySelector('input[name="payment"][value="cash"]').checked = true;
  detailQris.classList.remove('show');
  detailTransfer.classList.remove('show');
});

btnReceiptClose.addEventListener('click', () => {
  receiptOverlay.classList.remove('show');
  document.body.style.overflow = '';
});

receiptOverlay.addEventListener('click', e => {
  if (e.target === receiptOverlay) {
    receiptOverlay.classList.remove('show');
    document.body.style.overflow = '';
  }
});




