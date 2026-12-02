"use strict";

function priceHTML(p) {
  return `<span class="price">${p.old ? `<del>${money(p.old)}</del>` : ""}${money(p.cents)}</span>`;
}
function productCard(p) {
  const favorite = getFavorites().has(p.id);
  const discount = p.old ? Math.round((1 - p.cents / p.old) * 100) : 0;
  return `<article class="product-card">
    <div class="product-visual ${p.imageStyle}">
      <a href="${productUrl(p.id)}" aria-label="Ver ${escapeHTML(p.name)} de ${escapeHTML(p.brand)}">
        <img src="${photo(p)}" alt="${escapeHTML(p.name + ' · ' + p.brand)}" loading="lazy" width="240" height="205">
      </a>
      ${discount ? `<span class="product-badge">−${discount}%</span>` : ""}
      <button class="favorite" data-favorite="${p.id}" aria-pressed="${favorite}"
        aria-label="${favorite ? "Quitar de" : "Guardar en"} favoritos: ${escapeHTML(p.name)}">${icon("heart")}</button>
    </div>
    <div class="product-content"><p class="product-brand">${escapeHTML(p.brand)}</p>
      <a class="product-title" href="${productUrl(p.id)}">${escapeHTML(p.name)}</a>
      <p class="product-size">${escapeHTML(p.size)}</p>
      <div class="product-buy">${priceHTML(p)}
        <button class="round-add" data-add="${p.id}" aria-label="Agregar ${escapeHTML(p.name)} al carrito">${icon("plus")}</button>
      </div>
    </div>
  </article>`;
}
function refreshFavoriteButtons() {
  const favorites = getFavorites();
  $$("[data-favorite]").forEach(button => {
    const p = byId[button.dataset.favorite];
    if (!p) return;
    const saved = favorites.has(p.id);
    button.setAttribute("aria-pressed", String(saved));
    button.setAttribute("aria-label", (saved ? "Quitar de favoritos: " : "Guardar en favoritos: ") + p.name);
    if (button.classList.contains("favorite-text")) {
      button.innerHTML = icon("heart") + (saved ? "Guardado en favoritos" : "Guardar en favoritos");
    }
  });
}
function renderFavorites() {
  const favorites = getFavorites();
  const items = productos.filter(p => favorites.has(p.id));
  $("#favorites-content").innerHTML = items.length
    ? `<div class="product-grid">${items.map(productCard).join("")}</div>`
    : emptyState("Todavía no tienes favoritos", "Toca el corazón de un producto para tenerlo a mano.", "catalogo.html", "Buscar productos", "heart");
}
async function toggleFavorite(id) {
  await withLock(dataKey("favoritos"), () => {
    const favorites = getFavorites();
    const removing = favorites.has(id);
    if (removing) favorites.delete(id);
    else favorites.add(id);
    if (!save("favoritos", [...favorites])) return toast(storageError);
    if (page === "favoritos") {
      renderFavorites();
      const next = $("#favorites-content button") || $("#favorites-content a");
      next?.focus({ preventScroll: true });
    }
    refreshFavoriteButtons();
    toast(removing ? "Producto quitado de favoritos" : "Producto guardado en favoritos");
  });
}
async function addToBasket(id, quantity = 1) {
  const p = byId[id];
  if (!p) return;
  await withLock("carrito", () => {
    const basket = getBasket();
    const added = Math.min(99 - (basket[id] || 0), Math.max(1, Math.floor(Number(quantity) || 1)));
    if (added < 1) return toast("Puedes agregar hasta 99 unidades por producto.");
    basket[id] = (basket[id] || 0) + added;
    if (!save("carrito", basket)) return toast(storageError);
    updateBadges();
    toast(`${added} × ${p.name} en tu carrito`, true);
  });
}

// Inicio y departamentos.
const slides = [
  { id: "leche", title: "Tu compra<br><em>de cada día.</em>", text: "Desde la leche del desayuno hasta el arroz del almuerzo. Arma tu lista con los productos de nuestro minimarket familiar." },
  { id: "arroz", title: "Los básicos<br><em>de tu cocina.</em>", text: "Encuentra arroz, café y aceite en nuestra despensa. Guarda tus favoritos para la próxima compra." },
  { id: "papas", title: "Del mercado<br><em>a tu mesa.</em>", text: "Papas para el locro y manzanas para la lonchera. Elige lo que necesitas y calcula cuánto llevar." }
];
function selectSlide(index) {
  const slide = slides[index];
  if (!slide) return;
  const p = byId[slide.id];
  $("#hero-title").innerHTML = slide.title;
  $("#hero-description").textContent = slide.text;
  $("#hero-image").src = photo(p);
  $("#hero-image").alt = p.name + " de " + p.brand;
  $("#hero-image").classList.toggle("hero-photo", p.imageStyle === "photo");
  $("#hero-brand").textContent = p.brand + " · " + p.size;
  $("#hero-product-link").textContent = p.name;
  $("#hero-product-link").href = productUrl(p.id);
  $("#hero-price").textContent = money(p.cents);
  $("#hero-add").dataset.add = p.id;
  $("#hero-add").setAttribute("aria-label", "Agregar " + p.name + " al carrito");
  $$("[data-slide]").forEach(button => {
    const active = Number(button.dataset.slide) === index;
    button.classList.toggle("active", active);
    button.setAttribute("aria-pressed", String(active));
  });
}
function renderHome() {
  selectSlide(0);
  $("#quick-categories").innerHTML = categorias.map(c =>
    `<a class="quick-category" href="${categoryUrl(c.name)}">${icon(c.icon)}
      <b>${c.name}</b><span>${categoryCount(c.name)}</span></a>`).join("");
  $("#featured-products").innerHTML = productos.filter(p => p.featured).map(productCard).join("");
}
function renderCategories() {
  $("#category-grid").innerHTML = categorias.map(c => {
    const p = byId[c.image];
    return `<a class="category-card" href="${categoryUrl(c.name)}">
      <div class="category-picture ${p.imageStyle}"><img src="${photo(p)}" alt="" loading="lazy"></div>
      <h2>${c.name}</h2><p>${c.text}</p><span class="category-cta">${icon(c.icon)} ${categoryCount(c.name)}</span></a>`;
  }).join("");
}

// El catálogo y las colecciones usan el mismo buscador.
const sortValues = ["featured", "price-up", "price-down", "name"];
const filterState = { cat: params.get("cat") || "Todos", q: params.get("q") || "",
  sort: sortValues.includes(params.get("orden")) ? params.get("orden") : "featured" };
function collectionProducts() {
  const type = $("[data-collection]").dataset.collection;
  if (type === "featured") return productos.filter(p => p.featured);
  if (type === "offers") return productos.filter(p => p.old);
  if (type === "new") return productos.filter(p => p.isNew);
  if (type === "popular") return [...productos].sort((a, b) => a.rank - b.rank).slice(0, 6);
  return [...productos];
}
function renderCatalog() {
  const base = collectionProducts();
  const groups = [{ name: "Todos", icon: "grid" }, ...categorias.filter(c => base.some(p => p.cat === c.name))];
  if (!groups.some(c => c.name === filterState.cat)) filterState.cat = "Todos";
  $("#category-filters").innerHTML = groups.map(c => {
    const active = filterState.cat === c.name;
    return `<button class="filter ${active ? "active" : ""}" data-category="${c.name}" aria-pressed="${active}">
      ${icon(c.icon)}${c.name}</button>`;
  }).join("");
  const query = normalize(filterState.q.trim());
  const items = base.filter(p => (filterState.cat === "Todos" || p.cat === filterState.cat)
    && normalize([p.name, p.brand, p.cat, p.size].join(" ")).includes(query));
  if (filterState.sort === "price-up") items.sort((a, b) => a.cents - b.cents);
  if (filterState.sort === "price-down") items.sort((a, b) => b.cents - a.cents);
  if (filterState.sort === "name") items.sort((a, b) => a.name.localeCompare(b.name, "es"));
  $("#products").innerHTML = items.map(productCard).join("");
  $("#empty").hidden = items.length > 0;
  $("#result-count").textContent = items.length + (items.length === 1 ? " producto" : " productos")
    + (query ? " para “" + filterState.q.trim() + "”" : "");
  $("#clear-filters").hidden = !filterState.q && filterState.cat === "Todos" && filterState.sort === "featured";
  // Guardar los filtros en la URL hace que «Volver» conserve la búsqueda.
  if (location.protocol !== "file:") {
    const url = new URL(location.href);
    for (const [key, value] of [["q", filterState.q], ["cat", filterState.cat === "Todos" ? "" : filterState.cat],
      ["orden", filterState.sort === "featured" ? "" : filterState.sort]]) {
      if (value) url.searchParams.set(key, value);
      else url.searchParams.delete(key);
    }
    if (url.href !== location.href) history.replaceState(history.state, "", url);
  }
}
function resetFilters() {
  Object.assign(filterState, { cat: "Todos", q: "", sort: "featured" });
  $("#catalog-search").value = "";
  $("#sort").value = "featured";
  renderCatalog();
  $("#catalog-search").focus();
}
function renderDetail() {
  const p = byId[params.get("id")];
  if (!p) {
    $("#product-detail").innerHTML = emptyState("Producto no encontrado", "Elige un producto desde el catálogo.");
    $(".related-section").hidden = true;
    return;
  }
  document.title = p.name + " · Minimarket Los Gatos";
  $("#product-detail").innerHTML = `<div class="detail-layout">
    <div class="detail-image ${p.imageStyle}"><img src="${photo(p)}" alt="${escapeHTML(p.brand + ' · ' + p.name)}" fetchpriority="high"></div>
    <div class="detail-copy"><p class="eyebrow"><a href="${categoryUrl(p.cat)}">${p.cat}</a> / ${p.brand}</p>
      <h1>${p.name}</h1><p class="product-size">${p.size}</p>
      <p class="description">${escapeHTML(p.desc)}</p>${priceHTML(p)}
      <div class="detail-actions"><div class="quantity">
        <button data-detail-step="-1" aria-label="Reducir cantidad">−</button>
        <label class="sr-only" for="detail-qty">Cantidad</label>
        <input id="detail-qty" type="number" min="1" max="99" value="1" inputmode="numeric">
        <button data-detail-step="1" aria-label="Aumentar cantidad">+</button></div>
        <button class="button primary" data-detail-add="${p.id}">Agregar al carrito ${icon("bag")}</button>
      </div><button class="favorite-text" data-favorite="${p.id}"></button>
      <p class="detail-note">Precio referencial en USD. Consulta la disponibilidad en el minimarket.</p>
    </div></div>`;
  const related = [...productos.filter(item => item.cat === p.cat && item.id !== p.id),
    ...productos.filter(item => item.cat !== p.cat)].slice(0, 4);
  $("#related-products").innerHTML = related.map(productCard).join("");
  $("#detail-qty").addEventListener("change", event => {
    event.target.value = Math.min(99, Math.max(1, Math.floor(Number(event.target.value) || 1)));
  });
  refreshFavoriteButtons();
}

document.addEventListener("click", event => {
  const el = event.target.closest("button");
  if (!el) return;
  if (el.dataset.add) addToBasket(el.dataset.add);
  if (el.dataset.favorite) toggleFavorite(el.dataset.favorite);
  if (el.dataset.slide !== undefined) selectSlide(Number(el.dataset.slide));
  if (el.dataset.category) {
    filterState.cat = el.dataset.category;
    renderCatalog();
    $$("[data-category]").find(button => button.dataset.category === filterState.cat)?.focus({ preventScroll: true });
  }
  if (el.id === "clear-filters" || el.id === "reset-empty") resetFilters();
  if (el.dataset.detailStep) {
    const input = $("#detail-qty");
    input.value = Math.max(1, Math.min(99, (Number(input.value) || 1) + Number(el.dataset.detailStep)));
  }
  if (el.dataset.detailAdd) addToBasket(el.dataset.detailAdd, $("#detail-qty").value);
});
if (page === "index") renderHome();
if (page === "categorias") renderCategories();
if (page === "favoritos") renderFavorites();
if (page === "producto") renderDetail();
if ($("[data-collection]")) {
  $("#catalog-search").value = filterState.q;
  $("#global-search").value = filterState.q;
  $("#sort").value = filterState.sort;
  $("#catalog-search").addEventListener("input", event => {
    filterState.q = event.target.value;
    renderCatalog();
  });
  $("#sort").addEventListener("change", event => {
    filterState.sort = event.target.value;
    renderCatalog();
  });
  renderCatalog();
}
document.addEventListener("datos:actualizados", () => {
  if (page === "favoritos") renderFavorites();
  refreshFavoriteButtons();
});
