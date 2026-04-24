// ============================================================
// firebase.js — Shopido Firebase Backend Integration
// ============================================================
// Replace the firebaseConfig values below with your own project credentials
// from: https://console.firebase.google.com → Project Settings → Your Apps
// ============================================================

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  updateProfile,
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import {
  getFirestore,
  doc,
  setDoc,
  getDoc,
  updateDoc,
  collection,
  addDoc,
  getDocs,
  query,
  where,
  orderBy,
  deleteDoc,
  serverTimestamp,
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

// ─── YOUR FIREBASE CONFIG ───────────────────────────────────
 const firebaseConfig = {
    apiKey: "AIzaSyCviJvv4JN2oeHTsKsJuCzzg2HNI4Pc7Fs",
    authDomain: "shop-62bb8.firebaseapp.com",
    projectId: "shop-62bb8",
    storageBucket: "shop-62bb8.firebasestorage.app",
    messagingSenderId: "621218728916",
    appId: "1:621218728916:web:9d9922b940490adba06441"
  };
// ────────────────────────────────────────────────────────────

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

// ─── AUTH HELPERS ────────────────────────────────────────────

/** Register a new user; enforces age ≥ 18 */
export async function registerUser({ name, email, phone, dob, password }) {
  const birthDate = new Date(dob);
  const today = new Date();
  let age = today.getFullYear() - birthDate.getFullYear();
  const m = today.getMonth() - birthDate.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) age--;
  if (age < 18) throw new Error("You must be 18 or older to register.");

  const cred = await createUserWithEmailAndPassword(auth, email, password);
  await updateProfile(cred.user, { displayName: name });

  await setDoc(doc(db, "users", cred.user.uid), {
    uid: cred.user.uid,
    name,
    email,
    phone,
    dob,
    createdAt: serverTimestamp(),
    theme: "light",
  });
  return cred.user;
}

/** Sign in with email */
export async function loginUser(email, password) {
  const cred = await signInWithEmailAndPassword(auth, email, password);
  return cred.user;
}

/** Sign out */
export async function logoutUser() {
  await signOut(auth);
}

/** Watch auth state; callback receives user or null */
export function watchAuth(callback) {
  return onAuthStateChanged(auth, callback);
}

// ─── USER PROFILE ────────────────────────────────────────────

export async function getUserProfile(uid) {
  const snap = await getDoc(doc(db, "users", uid));
  return snap.exists() ? snap.data() : null;
}

export async function updateUserProfile(uid, data) {
  await updateDoc(doc(db, "users", uid), data);
}

// ─── PRODUCTS ────────────────────────────────────────────────

export async function getProducts(category = null) {
  const ref = collection(db, "products");
  const q = category
    ? query(ref, where("category", "==", category))
    : query(ref);
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function seedProducts() {
  const sample = [
    { name: "AirPods Pro", price: 249, category: "Electronics", vendor: "TechVault", rating: 4.8, reviews: 2341, img: "https://images.unsplash.com/photo-1588423771073-b8903fead85b?w=400", badge: "Best Seller" },
    { name: "Mechanical Keyboard", price: 129, category: "Electronics", vendor: "KeyCraft", rating: 4.6, reviews: 876, img: "https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=400", badge: "Top Rated" },
    { name: "Linen Blazer", price: 89, category: "Fashion", vendor: "StyleCo", rating: 4.4, reviews: 512, img: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400", badge: "" },
    { name: "Yoga Mat Pro", price: 55, category: "Sports", vendor: "FitZone", rating: 4.7, reviews: 1204, img: "https://images.unsplash.com/photo-1601925228076-4bf12c6e3a3b?w=400", badge: "New" },
    { name: "Ceramic Mug Set", price: 38, category: "Home", vendor: "CozyCraft", rating: 4.5, reviews: 341, img: "https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?w=400", badge: "" },
    { name: "Running Shoes", price: 119, category: "Sports", vendor: "SpeedStep", rating: 4.6, reviews: 987, img: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=400", badge: "Sale" },
    { name: "Desk Lamp LED", price: 44, category: "Home", vendor: "LightHouse", rating: 4.3, reviews: 654, img: "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=400", badge: "" },
    { name: "Skincare Bundle", price: 72, category: "Beauty", vendor: "GlowLab", rating: 4.9, reviews: 3120, img: "https://images.unsplash.com/photo-1556228578-8c89e6adf883?w=400", badge: "Best Seller" },
    { name: "Novel: Deep Space", price: 17, category: "Books", vendor: "PageTurn", rating: 4.7, reviews: 445, img: "https://images.unsplash.com/photo-1481627834876-b7833e8f5570?w=400", badge: "" },
    { name: "Bluetooth Speaker", price: 79, category: "Electronics", vendor: "SoundWave", rating: 4.5, reviews: 1567, img: "https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=400", badge: "Top Rated" },
    { name: "Sunglasses Classic", price: 62, category: "Fashion", vendor: "ShadeHouse", rating: 4.4, reviews: 289, img: "https://images.unsplash.com/photo-1572635196237-14b3f281503f?w=400", badge: "" },
    { name: "Protein Powder", price: 45, category: "Sports", vendor: "NutriBoost", rating: 4.6, reviews: 2100, img: "https://images.unsplash.com/photo-1593095948071-474c5cc2989d?w=400", badge: "New" },
  ];

  for (const p of sample) {
    await addDoc(collection(db, "products"), { ...p, stock: 50, createdAt: serverTimestamp() });
  }
}

// ─── CART ────────────────────────────────────────────────────

export async function getCart(uid) {
  const ref = collection(db, "users", uid, "cart");
  const snap = await getDocs(ref);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function addToCart(uid, product) {
  const ref = collection(db, "users", uid, "cart");
  const existing = await getDocs(query(ref, where("productId", "==", product.id)));
  if (!existing.empty) {
    const docId = existing.docs[0].id;
    const cur = existing.docs[0].data().qty || 1;
    await updateDoc(doc(db, "users", uid, "cart", docId), { qty: cur + 1 });
  } else {
    await addDoc(ref, {
      productId: product.id,
      name: product.name,
      price: product.price,
      img: product.img,
      vendor: product.vendor,
      qty: 1,
      addedAt: serverTimestamp(),
    });
  }
}

export async function updateCartQty(uid, cartItemId, qty) {
  if (qty < 1) {
    await removeFromCart(uid, cartItemId);
  } else {
    await updateDoc(doc(db, "users", uid, "cart", cartItemId), { qty });
  }
}

export async function removeFromCart(uid, cartItemId) {
  await deleteDoc(doc(db, "users", uid, "cart", cartItemId));
}

export async function clearCart(uid) {
  const items = await getCart(uid);
  for (const item of items) {
    await deleteDoc(doc(db, "users", uid, "cart", item.id));
  }
}

// ─── ORDERS ──────────────────────────────────────────────────

export async function placeOrder(uid, cartItems, total) {
  const ordersRef = collection(db, "users", uid, "orders");
  const orderId = await addDoc(ordersRef, {
    items: cartItems,
    total,
    status: "Processing",
    placedAt: serverTimestamp(),
  });
  await clearCart(uid);
  return orderId.id;
}

export async function getOrders(uid) {
  const ref = collection(db, "users", uid, "orders");
  const q = query(ref, orderBy("placedAt", "desc"));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

// ─── SETTINGS ────────────────────────────────────────────────

export async function saveSettings(uid, settings) {
  await updateDoc(doc(db, "users", uid), { settings });
}

export async function getSettings(uid) {
  const snap = await getDoc(doc(db, "users", uid));
  return snap.exists() ? snap.data().settings || {} : {};
}
