"use strict";

// Datos y utilidades compartidos por todas las páginas.
const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => Array.from(document.querySelectorAll(selector));
const page = document.body.dataset.page;
const params = new URLSearchParams(location.search);
const byId = Object.assign(Object.create(null), Object.fromEntries(productos.map(p => [p.id, p])));
const money = cents => "$" + (cents / 100).toFixed(2).replace(".", ",");
const normalize = value => String(value).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const escapeHTML = value => String(value ?? "").replace(/[&<>"']/g, ch =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]);
const icon = name => `<svg class="icon" aria-hidden="true" focusable="false"><use href="#i-${name}"></use></svg>`;
const photo = p => "imagenes/" + p.image;
const productUrl = id => "producto.html?id=" + encodeURIComponent(id);
const categoryUrl = name => "catalogo.html?cat=" + encodeURIComponent(name);
const categoryCount = name => {
  const n = productos.filter(p => p.cat === name).length;
  return n + (n === 1 ? " producto" : " productos");
};
const dateLabel = date => new Intl.DateTimeFormat("es-EC", {
  day: "numeric", month: "long", year: "numeric", timeZone: "America/Guayaquil"
}).format(new Date(date));

const prefix = "los-gatos.";
function readLocal(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(prefix + key)) ?? fallback;
  } catch {
    return fallback;
  }
}
function writeLocal(key, value) {
  try {
    localStorage.setItem(prefix + key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
function readSession() {
  try {
    return JSON.parse(sessionStorage.getItem(prefix + "sesion"));
  } catch {
    return null;
  }
}
function accountKey(email) {
  return "acceso." + encodeURIComponent(email.trim().toLowerCase());
}
function currentAccount() {
  const session = readSession();
  if (!session || typeof session.email !== "string") return null;
  const account = readLocal(accountKey(session.email), null);
  return account && account.revision === session.revision ? account : null;
}
const account = currentAccount();

// El carrito y los ajustes pertenecen al navegador. El resto pertenece a
// la cuenta activa, o al invitado. Las claves antiguas del invitado se conservan.
function dataKey(key) {
  if (!account || key === "carrito" || key === "ajustes") return key;
  return "espacio." + encodeURIComponent(account.email) + "." + key;
}
const read = (key, fallback) => readLocal(dataKey(key), fallback);
const save = (key, data) => writeLocal(dataKey(key), data);
const storageError = "El navegador no pudo guardar el cambio. Revisa si permite el almacenamiento local.";
function getProfile() {
  const profile = read("perfil", null);
  if (!profile || typeof profile.name !== "string" || !profile.name.trim()) {
    return account ? { name: account.name, category: "" } : null;
  }
  return { name: profile.name.trim().slice(0, 60),
    category: categorias.some(c => c.name === profile.category) ? profile.category : "" };
}
function getBasket() {
  const value = read("carrito", {});
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  return Object.fromEntries(Object.entries(value).filter(([id, qty]) =>
    byId[id] && Number.isInteger(qty) && qty > 0 && qty <= 99));
}
function getFavorites() {
  const value = read("favoritos", []);
  return new Set(Array.isArray(value) ? value.filter(id => byId[id]) : []);
}
function validSnapshot(item) {
  return item && typeof item.id === "string" && Number.isFinite(Date.parse(item.date))
    && Array.isArray(item.items) && item.items.length > 0 && item.items.every(row =>
      row && typeof row.name === "string" && typeof row.size === "string"
      && Number.isInteger(row.qty) && row.qty > 0 && row.qty <= 99
      && Number.isSafeInteger(row.cents) && row.cents >= 0 && row.cents < 1000000);
}
function getLists() {
  const saved = read("listas", []);
  return Array.isArray(saved) ? saved.filter(validSnapshot).slice(0, 10) : [];
}
function getOrders() {
  const saved = read("pedidos", []);
  return Array.isArray(saved) ? saved.filter(order => validSnapshot(order)
    && /^\d{4}-\d{2}-\d{2}$/.test(order.day) && Number.isFinite(Date.parse(order.day))
    && typeof order.slot === "string" && ["confirmado", "cancelado"].includes(order.status)) : [];
}
const quantityOf = rows => rows.reduce((sum, row) => sum + row.qty, 0);
const listTotal = list => list.items.reduce((sum, row) => sum + row.qty * row.cents, 0);
const basketRows = (basket = getBasket()) => Object.entries(basket).map(([id, qty]) => {
  const p = byId[id];
  return { id, name: p.name, size: p.size, cents: p.cents, qty };
});
function newId(label) {
  const bytes = crypto.getRandomValues(new Uint8Array(5));
  return label + "-" + Array.from(bytes, n => n.toString(16).padStart(2, "0")).join("").toUpperCase();
}
function listSnapshot(name = "", note = "", rows = basketRows(), id = newId("LG")) {
  return { id, date: new Date().toISOString(), name, note, items: rows };
}

// Navegadores actuales coordinan los cambios del carrito incluso entre pestañas.
function withLock(name, change) {
  if (navigator.locks) return navigator.locks.request(prefix + name, change);
  return Promise.resolve().then(change);
}
function preferences() {
  const value = read("ajustes", {});
  return { compact: value?.compact === true, motionOff: value?.motionOff === true };
}
function applyPreferences() {
  const pref = preferences();
  document.documentElement.classList.toggle("compact", pref.compact);
  document.documentElement.classList.toggle("no-motion", pref.motionOff);
}
function orderEvents() {
  return getOrders().flatMap(order => {
    const events = [{ id: order.id + ".nuevo", order: order.id, date: order.date,
      title: "Retiro confirmado", icon: "circleCheck" }];
    if (order.status === "cancelado" && Number.isFinite(Date.parse(order.cancelledAt))) {
      events.push({ id: order.id + ".cancelado", order: order.id, date: order.cancelledAt,
        title: "Retiro cancelado", icon: "archive" });
    }
    return events;
  }).sort((a, b) => Date.parse(b.date) - Date.parse(a.date));
}
function readEvents() {
  const value = read("avisos-leidos", []);
  return new Set(Array.isArray(value) ? value : []);
}
function unreadCount() {
  const seen = readEvents();
  return orderEvents().filter(event => !seen.has(event.id)).length;
}
function refreshIdentity() {
  const active = currentAccount();
  if ((active?.email ?? null) !== (account?.email ?? null) || active?.revision !== account?.revision) {
    location.reload();
    return false;
  }
  return true;
}
applyPreferences();
