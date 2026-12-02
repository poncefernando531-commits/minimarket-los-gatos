"use strict";

// La cabecera y el pie se editan aquí una sola vez para todo el sitio.
const collections = [["ofertas", "Ofertas"], ["destacados", "Destacados"],
  ["novedades", "Novedades"], ["vendidos", "Más elegidos"]];
function navLink(file, label) {
  const state = page === file ? ' class="active" aria-current="page"' : "";
  return `<a href="${file}.html"${state}>${label}</a>`;
}
$("#cabecera").outerHTML = `
  ${simbolos}
  <a class="skip" href="#contenido">Ir al contenido</a>
  <div class="announcement"><div class="wrap">
    <span>Minimarket familiar</span><span>${icon("pin")} San Gabriel · Carchi, Ecuador</span>
  </div></div>
  <header class="site-header"><div class="wrap header-inner">
    <a class="brand" href="index.html" aria-label="Minimarket Los Gatos, inicio">
      <img src="imagenes/logo.png" alt="Minimarket Los Gatos" width="92" height="89">
    </a>
    <nav id="site-menu" class="main-nav" aria-label="Navegación principal">
      ${navLink("index", "Inicio")}${navLink("catalogo", "Catálogo")}${navLink("categorias", "Categorías")}
      <details class="discover"><summary>Descubrir ${icon("down")}</summary>
        <div class="discover-menu">${collections.map(([file, label]) => navLink(file, label)).join("")}
          ${navLink("nosotros", "Nuestra historia")}
        </div>
      </details>
      <a href="cuenta.html" class="mobile-only">Mi espacio</a>
      <a href="pedidos.html" class="mobile-only">Mis pedidos</a>
    </nav>
    <form class="header-search" action="catalogo.html" role="search">
      <label for="global-search" class="sr-only">Buscar en el catálogo</label>
      <input id="global-search" name="q" type="search" placeholder="Buscar en el catálogo" maxlength="90">
      <button type="submit" aria-label="Buscar">${icon("search")}</button>
    </form>
    <div class="header-actions">
      <a class="icon-button mobile-search" href="catalogo.html#catalog-search" aria-label="Buscar productos">${icon("search")}</a>
      <a class="icon-button favorites-link" href="favoritos.html" aria-label="Mis favoritos" title="Mis favoritos">${icon("heart")}</a>
      <a class="icon-button notice-link" href="notificaciones.html" aria-label="Notificaciones" title="Notificaciones">
        ${icon("bell")}<span id="notice-indicator" class="notice-indicator" hidden></span>
      </a>
      <a class="icon-button account-link" href="cuenta.html" aria-label="Mi espacio" title="Mi espacio">${icon("user")}</a>
      <a class="cart-link" href="carrito.html" aria-label="Mi carrito">${icon("bag")}<span id="cart-count">0</span></a>
      <button class="icon-button menu-toggle" type="button" aria-label="Abrir menú" aria-expanded="false" aria-controls="site-menu">${icon("menu")}</button>
    </div>
  </div></header>`;

$("#pie").outerHTML = `<footer class="site-footer"><div class="wrap footer-main">
  <div><strong>Minimarket Los Gatos</strong><p>San Gabriel · Carchi · Ecuador</p></div>
  <nav aria-label="Enlaces al pie">
    <a href="nosotros.html">Nuestra historia</a><a href="nosotros.html#preguntas">Preguntas frecuentes</a>
    <a href="listas.html">Mis listas</a><a href="pedidos.html">Mis pedidos</a><a href="cuenta.html">Mi espacio</a>
  </nav>
  <div class="footer-base"><span>© ${new Date().getFullYear()} Minimarket Los Gatos</span>
    <span>Prototipo académico · Precios referenciales en USD</span></div>
</div></footer><div id="toast" class="toast" role="status" aria-live="polite"></div>`;

const personalPages = [
  ["cuenta", "user", "Mi perfil"], ["favoritos", "heart", "Favoritos"], ["listas", "list", "Listas"],
  ["pedidos", "receipt", "Pedidos"], ["notificaciones", "bell", "Avisos"], ["configuracion", "settings", "Ajustes"]
];
if ($("#menu-personal")) {
  $("#menu-personal").innerHTML = personalPages.map(([file, symbol, label]) => {
    const selected = file === page || (file === "cuenta" && page === "editar-perfil");
    return `<a href="${file}.html"${selected ? ' aria-current="page"' : ""}>${icon(symbol)}${label}</a>`;
  }).join("");
}

let toastTimer;
function toast(message, link = false) {
  const el = $("#toast");
  el.innerHTML = `${icon("check")}<span>${escapeHTML(message)}</span>${link ? '<a href="carrito.html">Ver carrito</a>' : ""}`;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 3500);
}
function emptyState(title, message, href = "catalogo.html", label = "Explorar catálogo", symbol = "bag") {
  return `<div class="empty-state">${icon(symbol)}<h2>${escapeHTML(title)}</h2>
    <p>${escapeHTML(message)}</p><a class="button primary" href="${href}">${escapeHTML(label)}</a></div>`;
}
function updateBadges() {
  const n = quantityOf(basketRows());
  $("#cart-count").textContent = n;
  $(".cart-link").setAttribute("aria-label", `Mi carrito, ${n} ${n === 1 ? "unidad" : "unidades"}`);
  const unread = unreadCount();
  $("#notice-indicator").hidden = unread === 0;
  $(".notice-link").setAttribute("aria-label", unread ? `Notificaciones, ${unread} sin leer` : "Notificaciones");
}
function setMenu(open) {
  $("#site-menu").classList.toggle("open", open);
  const toggle = $(".menu-toggle");
  toggle.setAttribute("aria-expanded", String(open));
  toggle.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú");
}
const previousPage = document.referrer ? new URL(document.referrer) : null;
const canGoBack = previousPage && history.length > 1 && previousPage.origin === location.origin
  && new URL(".", previousPage).href === new URL(".", location.href).href;
if (canGoBack) {
  $$("[data-back]").forEach(link => {
    if (previousPage.pathname !== new URL(link.href).pathname) {
      link.innerHTML = icon("back") + " Volver a la pantalla anterior";
    }
  });
}
document.addEventListener("click", event => {
  if (event.target.closest(".menu-toggle")) setMenu(!$("#site-menu").classList.contains("open"));
  if (!event.target.closest(".discover")) $(".discover").open = false;
  const back = event.target.closest("[data-back]");
  if (back && canGoBack && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
    event.preventDefault();
    history.back();
  }
});
document.addEventListener("keydown", event => {
  if (event.key !== "Escape") return;
  if ($(".discover").open) {
    $(".discover").open = false;
    $(".discover summary").focus();
  } else if ($("#site-menu").classList.contains("open")) {
    setMenu(false);
    $(".menu-toggle").focus();
  }
});
window.addEventListener("pageshow", event => {
  if (event.persisted && refreshIdentity()) document.dispatchEvent(new Event("datos:actualizados"));
});
window.addEventListener("storage", event => {
  if ((event.key === null || event.key.startsWith(prefix)) && refreshIdentity()) {
    document.dispatchEvent(new Event("datos:actualizados"));
  }
});
document.addEventListener("datos:actualizados", () => { applyPreferences(); updateBadges(); });
updateBadges();
