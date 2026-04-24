// ============================================================
// app.js — Shopido Application Logic
// ============================================================

import {
  auth, db,
  registerUser, loginUser, logoutUser, watchAuth,
  getUserProfile, updateUserProfile,
  getProducts, seedProducts,
  getCart, addToCart, updateCartQty, removeFromCart, clearCart,
  placeOrder, getOrders,
  saveSettings, getSettings,
} from "./firebase.js";

// ──────────────────────────────────────────────────────────────
// STATE
// ──────────────────────────────────────────────────────────────
let currentUser = null;
let allProducts  = [];
let cartItems    = [];
let currentCategory = "All";
let searchQuery     = "";

// ──────────────────────────────────────────────────────────────
// BOOT — Watch Firebase auth
// ──────────────────────────────────────────────────────────────
watchAuth(async (user) => {
  if (user) {
    currentUser = user;
    showApp();
    await Promise.all([
      loadProducts(),
      loadCart(),
      loadProfile(),
      loadSettings(),
    ]);
  } else {
    currentUser = null;
    showAuth();
  }
});

// ──────────────────────────────────────────────────────────────
// SCREEN SWITCHING
// ──────────────────────────────────────────────────────────────
function showAuth() {
  document.getElementById("auth-screen").classList.remove("hidden");
  document.getElementById("app-screen").classList.add("hidden");
}
function showApp() {
  document.getElementById("auth-screen").classList.add("hidden");
  document.getElementById("app-screen").classList.remove("hidden");
}

// ──────────────────────────────────────────────────────────────
// NAVIGATION
// ──────────────────────────────────────────────────────────────
const PAGES = ["home", "cart", "orders", "profile", "settings"];

window.navigateTo = function(page) {
  PAGES.forEach(p => {
    document.getElementById(`page-${p}`)?.classList.remove("active");
    document.getElementById(`footer-${p}`)?.classList.remove("active");
  });
  document.getElementById(`page-${page}`)?.classList.add("active");
  document.getElementById(`footer-${page}`)?.classList.add("active");

  if (page === "cart")    renderCart();
  if (page === "orders")  renderOrders();
  if (page === "profile") renderProfile();

  window.scrollTo({ top: 0, behavior: "smooth" });
};

// ──────────────────────────────────────────────────────────────
// AUTH
// ──────────────────────────────────────────────────────────────
window.switchAuthTab = function(tab) {
  document.getElementById("tab-login").classList.toggle("active",    tab === "login");
  document.getElementById("tab-register").classList.toggle("active", tab === "register");
  document.getElementById("form-login").classList.toggle("hidden",    tab !== "login");
  document.getElementById("form-register").classList.toggle("hidden", tab !== "register");
};

window.handleLogin = async function() {
  const email = document.getElementById("login-email").value.trim();
  const pass  = document.getElementById("login-password").value;
  const errEl = document.getElementById("login-error");
  errEl.classList.remove("show");

  if (!email || !pass) { showError(errEl, "Please fill in all fields."); return; }

  try {
    await loginUser(email, pass);
    // watchAuth fires automatically
  } catch (e) {
    showError(errEl, friendlyAuthError(e.code));
  }
};

window.handleRegister = async function() {
  const name     = document.getElementById("reg-name").value.trim();
  const email    = document.getElementById("reg-email").value.trim();
  const phone    = document.getElementById("reg-phone").value.trim();
  const dob      = document.getElementById("reg-dob").value;
  const password = document.getElementById("reg-password").value;
  const errEl    = document.getElementById("reg-error");
  errEl.classList.remove("show");

  if (!name || !email || !phone || !dob || !password) {
    showError(errEl, "Please fill in all fields."); return;
  }
  try {
    await registerUser({ name, email, phone, dob, password });
    // watchAuth fires automatically
  } catch (e) {
    showError(errEl, e.message || friendlyAuthError(e.code));
  }
};

window.handleLogout = async function() {
  await logoutUser();
  showToast("Signed out. See you soon! 👋", "info");
};

function friendlyAuthError(code) {
  const map = {
    "auth/user-not-found":       "No account found with that email.",
    "auth/wrong-password":       "Incorrect password. Try again.",
    "auth/invalid-email":        "Please enter a valid email address.",
    "auth/email-already-in-use": "This email is already registered.",
    "auth/weak-password":        "Password must be at least 6 characters.",
    "auth/invalid-credential":   "Invalid email or password.",
  };
  return map[code] || "An error occurred. Please try again.";
}

function showError(el, msg) {
  el.textContent = msg;
  el.classList.add("show");
}

// ──────────────────────────────────────────────────────────────
// PRODUCTS
// ──────────────────────────────────────────────────────────────
async function loadProducts() {
  const grid = document.getElementById("products-grid");
  grid.innerHTML = `<div class="loading-page"><div class="spinner"></div></div>`;
  try {
    allProducts = await getProducts();
    // If Firestore is empty, seed sample data
    if (allProducts.length === 0) {
      await seedProducts();
      allProducts = await getProducts();
    }
    renderProducts();
  } catch (e) {
    // Demo mode: render offline mock data
    allProducts = getMockProducts();
    renderProducts();
  }
}

function getMockProducts() {
  return [
    { id:"p1",  name:"AirPods Pro",         price:249, category:"Electronics", vendor:"TechVault",  rating:4.8, reviews:2341, img:"https://images.unsplash.com/photo-1588423771073-b8903fead85b?w=400", badge:"Best Seller" },
    { id:"p2",  name:"Mechanical Keyboard",  price:129, category:"Electronics", vendor:"KeyCraft",   rating:4.6, reviews:876,  img:"https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=400", badge:"Top Rated" },
    { id:"p3",  name:"Linen Blazer",         price:89,  category:"Fashion",     vendor:"StyleCo",    rating:4.4, reviews:512,  img:"https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400", badge:"" },
    { id:"p4",  name:"Yoga Mat Pro",         price:55,  category:"Sports",      vendor:"FitZone",    rating:4.7, reviews:1204, img:"https://images.unsplash.com/photo-1601925228076-4bf12c6e3a3b?w=400", badge:"New" },
    { id:"p5",  name:"Ceramic Mug Set",      price:38,  category:"Home",        vendor:"CozyCraft",  rating:4.5, reviews:341,  img:"https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?w=400", badge:"" },
    { id:"p6",  name:"Running Shoes",        price:119, category:"Sports",      vendor:"SpeedStep",  rating:4.6, reviews:987,  img:"https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=400", badge:"Sale" },
    { id:"p7",  name:"Desk Lamp LED",        price:44,  category:"Home",        vendor:"LightHouse", rating:4.3, reviews:654,  img:"https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=400", badge:"" },
    { id:"p8",  name:"Skincare Bundle",      price:72,  category:"Beauty",      vendor:"GlowLab",    rating:4.9, reviews:3120, img:"https://images.unsplash.com/photo-1556228578-8c89e6adf883?w=400", badge:"Best Seller" },
    { id:"p9",  name:"Novel: Deep Space",    price:17,  category:"Books",       vendor:"PageTurn",   rating:4.7, reviews:445,  img:"https://images.unsplash.com/photo-1481627834876-b7833e8f5570?w=400", badge:"" },
    { id:"p10", name:"Bluetooth Speaker",    price:79,  category:"Electronics", vendor:"SoundWave",  rating:4.5, reviews:1567, img:"https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=400", badge:"Top Rated" },
    { id:"p11", name:"Sunglasses Classic",   price:62,  category:"Fashion",     vendor:"ShadeHouse", rating:4.4, reviews:289,  img:"https://images.unsplash.com/photo-1572635196237-14b3f281503f?w=400", badge:"" },
    { id:"p12", name:"Protein Powder",       price:45,  category:"Sports",      vendor:"NutriBoost", rating:4.6, reviews:2100, img:"https://images.unsplash.com/photo-1593095948071-474c5cc2989d?w=400", badge:"New" },
  ];
}

window.filterByCategory = function(cat, el) {
  currentCategory = cat;
  document.querySelectorAll(".cat-chip").forEach(c => c.classList.remove("active"));
  el.classList.add("active");
  renderProducts();
};

window.filterProducts = function() {
  searchQuery = document.getElementById("search-input").value.toLowerCase();
  renderProducts();
};

function renderProducts() {
  const grid = document.getElementById("products-grid");
  let filtered = allProducts.filter(p => {
    const matchCat    = currentCategory === "All" || p.category === currentCategory;
    const matchSearch = !searchQuery || p.name.toLowerCase().includes(searchQuery) || p.vendor.toLowerCase().includes(searchQuery);
    return matchCat && matchSearch;
  });

  document.getElementById("products-section-title").textContent =
    currentCategory === "All" ? "Featured Products" : currentCategory;
  document.getElementById("products-count").textContent = `${filtered.length} items`;

  if (filtered.length === 0) {
    grid.innerHTML = `
      <div class="empty-state" style="grid-column:1/-1;">
        <div class="empty-icon">🔍</div>
        <div class="empty-title">No products found</div>
        <p class="empty-sub">Try a different category or search term.</p>
      </div>`;
    return;
  }

  grid.innerHTML = filtered.map(p => `
    <div class="product-card" onclick="openProductModal('${p.id}')">
      <div class="product-img-wrap">
        ${p.badge ? `<span class="product-badge badge ${badgeClass(p.badge)}">${p.badge}</span>` : ""}
        <img src="${p.img}" alt="${p.name}" loading="lazy" onerror="this.src='https://via.placeholder.com/300x300?text=Product'" />
        <button class="product-quick-add" onclick="quickAddToCart(event, '${p.id}')" title="Add to Cart">
          <svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
        </button>
      </div>
      <div class="product-info">
        <div class="product-vendor">${p.vendor}</div>
        <div class="product-name">${p.name}</div>
        <div class="product-rating">
          <span class="stars">${starsHTML(p.rating)}</span>
          <span class="rating-count">(${(p.reviews || 0).toLocaleString()})</span>
        </div>
        <div class="product-price">$${p.price.toFixed(2)}</div>
      </div>
    </div>`).join("");
}

function badgeClass(b) {
  if (b === "Best Seller") return "badge-coral";
  if (b === "Top Rated")   return "badge-teal";
  if (b === "New")         return "badge-amber";
  if (b === "Sale")        return "badge-navy";
  return "badge-coral";
}
function starsHTML(r) {
  const full = Math.floor(r);
  let s = "★".repeat(full);
  if (r % 1 >= 0.5) s += "½";
  return s || "★";
}

// ──────────────────────────────────────────────────────────────
// PRODUCT MODAL
// ──────────────────────────────────────────────────────────────
window.openProductModal = function(productId) {
  const p = allProducts.find(x => x.id === productId);
  if (!p) return;
  const modal = document.getElementById("product-modal");
  document.getElementById("product-modal-content").innerHTML = `
    <img src="${p.img}" alt="${p.name}" style="width:100%;height:220px;object-fit:cover;border-radius:var(--radius-md);margin-bottom:16px;" onerror="this.src='https://via.placeholder.com/400x220?text=Product'" />
    ${p.badge ? `<span class="badge ${badgeClass(p.badge)}" style="margin-bottom:10px;display:inline-flex;">${p.badge}</span>` : ""}
    <div style="font-size:.8125rem;color:var(--text-3);font-weight:600;text-transform:uppercase;letter-spacing:.05em;margin-bottom:4px;">${p.vendor}</div>
    <div class="modal-title">${p.name}</div>
    <div style="display:flex;align-items:center;gap:8px;margin-bottom:12px;">
      <span class="stars" style="color:var(--amber);font-size:1rem;">${starsHTML(p.rating)}</span>
      <span style="font-weight:700;">${p.rating}</span>
      <span style="color:var(--text-3);font-size:.875rem;">(${(p.reviews||0).toLocaleString()} reviews)</span>
    </div>
    <p style="color:var(--text-2);margin-bottom:16px;line-height:1.6;">
      Premium quality ${p.name.toLowerCase()} from ${p.vendor}. Designed for everyday use with exceptional durability and style. Available in multiple variants.
    </p>
    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:20px;">
      <div style="font-family:var(--font-display);font-size:1.75rem;font-weight:800;color:var(--coral);">$${p.price.toFixed(2)}</div>
      <span style="color:var(--teal);font-weight:600;font-size:.875rem;">✓ In Stock</span>
    </div>
    <button class="btn btn-primary btn-full btn-lg" onclick="addProductToCart('${p.id}')">
      <svg width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>
      Add to Cart
    </button>
  `;
  modal.classList.add("open");
};

window.closeProductModal = function(e) {
  if (!e || e.target === document.getElementById("product-modal"))
    document.getElementById("product-modal").classList.remove("open");
};

window.quickAddToCart = async function(e, productId) {
  e.stopPropagation();
  const p = allProducts.find(x => x.id === productId);
  if (!p || !currentUser) return;
  await addProductToCart(productId, false);
};

window.addProductToCart = async function(productId, closeModal = true) {
  if (!currentUser) { showToast("Please sign in first.", "error"); return; }
  const p = allProducts.find(x => x.id === productId);
  if (!p) return;
  try {
    await addToCart(currentUser.uid, p);
    cartItems = await getCart(currentUser.uid);
    updateCartBadge();
    showToast(`${p.name} added to cart 🛒`, "success");
    if (closeModal) document.getElementById("product-modal").classList.remove("open");
  } catch(e) {
    // Offline demo mode
    const existing = cartItems.find(c => c.productId === productId);
    if (existing) { existing.qty++; }
    else { cartItems.push({ id: Date.now().toString(), productId: p.id, name: p.name, price: p.price, img: p.img, vendor: p.vendor, qty: 1 }); }
    updateCartBadge();
    showToast(`${p.name} added to cart 🛒`, "success");
    if (closeModal) document.getElementById("product-modal").classList.remove("open");
  }
};

// ──────────────────────────────────────────────────────────────
// CART
// ──────────────────────────────────────────────────────────────
async function loadCart() {
  if (!currentUser) return;
  try {
    cartItems = await getCart(currentUser.uid);
  } catch { cartItems = []; }
  updateCartBadge();
}

function updateCartBadge() {
  const count = cartItems.reduce((s, i) => s + (i.qty || 1), 0);
  const badges = [
    document.getElementById("header-cart-count"),
    document.getElementById("footer-cart-count"),
  ];
  badges.forEach(b => {
    if (!b) return;
    b.textContent = count;
    b.classList.toggle("hidden", count === 0);
  });
}

async function renderCart() {
  const list = document.getElementById("cart-list");
  const summaryBlock = document.getElementById("cart-summary-block");
  if (cartItems.length === 0) {
    list.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">🛒</div>
        <div class="empty-title">Your cart is empty</div>
        <p class="empty-sub">Discover great products and add them here.</p>
        <button class="btn btn-primary" onclick="navigateTo('home')" style="margin-top:8px;">Browse Products</button>
      </div>`;
    summaryBlock.classList.add("hidden");
    return;
  }

  list.innerHTML = `<div style="display:flex;flex-direction:column;gap:12px;">
    ${cartItems.map(item => `
      <div class="cart-item" id="cart-item-${item.id}">
        <img class="cart-item-img" src="${item.img}" alt="${item.name}" onerror="this.src='https://via.placeholder.com/72?text=?'" />
        <div class="cart-item-info">
          <div class="cart-item-name">${item.name}</div>
          <div class="cart-item-vendor">${item.vendor}</div>
          <div class="cart-item-price">$${item.price.toFixed(2)}</div>
          <div class="qty-control">
            <button class="qty-btn" onclick="changeQty('${item.id}', -1)">−</button>
            <span class="qty-num">${item.qty || 1}</span>
            <button class="qty-btn" onclick="changeQty('${item.id}', 1)">+</button>
          </div>
        </div>
        <button class="cart-remove" onclick="removeItem('${item.id}')" title="Remove">
          <svg width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6m5 0V4a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v2"/></svg>
        </button>
      </div>
    `).join("")}
  </div>`;

  const subtotal = cartItems.reduce((s, i) => s + i.price * (i.qty || 1), 0);
  const tax      = subtotal * 0.08;
  const total    = subtotal + tax;
  document.getElementById("cart-subtotal").textContent = `$${subtotal.toFixed(2)}`;
  document.getElementById("cart-tax").textContent      = `$${tax.toFixed(2)}`;
  document.getElementById("cart-total").textContent    = `$${total.toFixed(2)}`;
  summaryBlock.classList.remove("hidden");
}

window.changeQty = async function(itemId, delta) {
  const item = cartItems.find(i => i.id === itemId);
  if (!item) return;
  const newQty = (item.qty || 1) + delta;
  if (newQty < 1) { await removeItem(itemId); return; }
  item.qty = newQty;
  try { await updateCartQty(currentUser.uid, itemId, newQty); } catch {}
  updateCartBadge();
  renderCart();
};

window.removeItem = async function(itemId) {
  cartItems = cartItems.filter(i => i.id !== itemId);
  try { await removeFromCart(currentUser.uid, itemId); } catch {}
  updateCartBadge();
  renderCart();
  showToast("Item removed from cart.", "info");
};

window.clearCartUI = async function() {
  cartItems = [];
  try { await clearCart(currentUser.uid); } catch {}
  updateCartBadge();
  renderCart();
  showToast("Cart cleared.", "info");
};

window.handleCheckout = async function() {
  if (!currentUser || cartItems.length === 0) return;
  const subtotal = cartItems.reduce((s, i) => s + i.price * (i.qty || 1), 0);
  const total    = subtotal * 1.08;
  try {
    await placeOrder(currentUser.uid, cartItems, total);
  } catch(e) {
    // Offline demo mode — clear local cart
  }
  cartItems = [];
  updateCartBadge();
  document.getElementById("order-success-modal").classList.add("open");
};

window.closeOrderModal = function(e) {
  if (!e || e.target === document.getElementById("order-success-modal"))
    document.getElementById("order-success-modal").classList.remove("open");
};

// ──────────────────────────────────────────────────────────────
// ORDERS
// ──────────────────────────────────────────────────────────────
async function renderOrders() {
  const container = document.getElementById("orders-list");
  container.innerHTML = `<div class="loading-page"><div class="spinner"></div></div>`;
  let orders = [];
  try { orders = await getOrders(currentUser.uid); } catch {}

  if (orders.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">📦</div>
        <div class="empty-title">No orders yet</div>
        <p class="empty-sub">Start shopping to see your orders here.</p>
        <button class="btn btn-primary" onclick="navigateTo('home')" style="margin-top:8px;">Shop Now</button>
      </div>`;
    return;
  }

  const statusCycle = ["Processing", "Shipped", "Delivered"];
  container.innerHTML = orders.map((order, i) => {
    const status  = order.status || statusCycle[i % 3];
    const date    = order.placedAt?.toDate ? order.placedAt.toDate().toLocaleDateString("en-US", { year:"numeric",month:"short",day:"numeric" }) : "Recent";
    const thumbs  = (order.items || []).slice(0, 4).map(it =>
      `<img class="order-thumb" src="${it.img}" alt="${it.name}" onerror="this.src='https://via.placeholder.com/48?text=?'" />`
    ).join("");
    const statusClass = status === "Processing" ? "status-processing" : status === "Shipped" ? "status-shipped" : "status-delivered";
    return `
      <div class="order-card">
        <div class="order-header">
          <div>
            <div class="order-id">Order #${order.id.slice(0,8).toUpperCase()}</div>
            <div class="order-date">${date}</div>
          </div>
          <span class="status-pill ${statusClass}">${status}</span>
        </div>
        <div class="order-body">
          <div class="order-items-row">${thumbs}</div>
          <div style="font-size:.875rem;color:var(--text-2);">${(order.items||[]).length} item${(order.items||[]).length !== 1 ? "s" : ""}</div>
        </div>
        <div class="order-footer">
          <div style="font-size:.875rem;color:var(--text-2);">Total</div>
          <div style="font-family:var(--font-display);font-weight:700;color:var(--coral);">$${(order.total||0).toFixed(2)}</div>
        </div>
      </div>`;
  }).join("");
}

// ──────────────────────────────────────────────────────────────
// PROFILE
// ──────────────────────────────────────────────────────────────
async function loadProfile() {
  if (!currentUser) return;
  try {
    const profile = await getUserProfile(currentUser.uid);
    if (profile) renderProfileData(profile);
  } catch {
    renderProfileData({ name: currentUser.displayName || "User", email: currentUser.email, phone: "", dob: "" });
  }
}

function renderProfileData(profile) {
  const name = profile.name || currentUser?.displayName || "User";
  document.getElementById("profile-hero-name").textContent  = name;
  document.getElementById("profile-hero-email").textContent = profile.email || "";
  document.getElementById("profile-avatar-char").textContent = name.charAt(0).toUpperCase();
  document.getElementById("pf-name").value  = name;
  document.getElementById("pf-email").value = profile.email || "";
  document.getElementById("pf-phone").value = profile.phone || "";
  document.getElementById("pf-dob").value   = profile.dob   || "";
}

function renderProfile() {
  loadProfile();
}

window.saveProfile = async function() {
  if (!currentUser) return;
  const data = {
    name:  document.getElementById("pf-name").value.trim(),
    email: document.getElementById("pf-email").value.trim(),
    phone: document.getElementById("pf-phone").value.trim(),
    dob:   document.getElementById("pf-dob").value,
  };
  try {
    await updateUserProfile(currentUser.uid, data);
  } catch {}
  // Update UI immediately
  document.getElementById("profile-hero-name").textContent  = data.name;
  document.getElementById("profile-hero-email").textContent = data.email;
  document.getElementById("profile-avatar-char").textContent = data.name.charAt(0).toUpperCase();
  showToast("Profile updated successfully! ✓", "success");
};

// ──────────────────────────────────────────────────────────────
// SETTINGS
// ──────────────────────────────────────────────────────────────
async function loadSettings() {
  // Load theme from localStorage for instant apply
  const savedTheme = localStorage.getItem("shopido-theme") || "light";
  applyTheme(savedTheme);
  document.getElementById("toggle-dark-mode").checked = (savedTheme === "dark");

  if (!currentUser) return;
  try {
    const settings = await getSettings(currentUser.uid);
    if (settings.darkMode !== undefined) {
      document.getElementById("toggle-dark-mode").checked  = settings.darkMode;
      applyTheme(settings.darkMode ? "dark" : "light");
    }
    if (settings.orderNotif  !== undefined) document.getElementById("toggle-order-notif").checked  = settings.orderNotif;
    if (settings.promoEmails !== undefined) document.getElementById("toggle-promo").checked         = settings.promoEmails;
    if (settings.autoCoupons !== undefined) document.getElementById("toggle-coupons").checked       = settings.autoCoupons;
    if (settings.personalize !== undefined) document.getElementById("toggle-personalize").checked   = settings.personalize;
    if (settings.compact     !== undefined) {
      document.getElementById("toggle-compact").checked = settings.compact;
      if (settings.compact) document.getElementById("products-grid").classList.add("compact");
    }
  } catch {}
}

function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  localStorage.setItem("shopido-theme", theme);
}

window.toggleDarkMode = function(on) {
  applyTheme(on ? "dark" : "light");
  saveSetting("darkMode", on);
  showToast(on ? "Dark mode enabled 🌙" : "Light mode enabled ☀️", "info");
};

window.toggleCompactView = function(on) {
  const grid = document.getElementById("products-grid");
  if (on) { grid.style.gridTemplateColumns = "repeat(auto-fill, minmax(150px,1fr))"; }
  else    { grid.style.gridTemplateColumns = ""; }
  saveSetting("compact", on);
};

window.saveSetting = async function(key, value) {
  if (!currentUser) return;
  try {
    const current = await getSettings(currentUser.uid);
    await saveSettings(currentUser.uid, { ...current, [key]: value });
  } catch {}
};

// ──────────────────────────────────────────────────────────────
// TOAST
// ──────────────────────────────────────────────────────────────
window.showToast = function(msg, type = "info") {
  const container = document.getElementById("toast-container");
  const toast = document.createElement("div");
  toast.className = `toast ${type}`;
  const icons = { success: "✅", error: "❌", info: "ℹ️" };
  toast.innerHTML = `<span>${icons[type] || ""}</span><span>${msg}</span>`;
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.animation = "toastOut .3s ease forwards";
    setTimeout(() => toast.remove(), 300);
  }, 3000);
};
