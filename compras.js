"use strict";

// Carrito, listas reutilizables y comprobantes. Todos los importes son centavos.
function summaryHTML(rows, actions = false) {
  const units = quantityOf(rows);
  const amount = listTotal({ items: rows });
  return `<aside class="summary-card"><h2>Tu resumen</h2>
    ${actions ? `<div class="summary-line"><span>Unidades</span><b>${units}</b></div>` :
      rows.map(row => `<div class="summary-line"><span>${row.qty} × ${escapeHTML(row.name)}</span>
        <b>${money(row.cents * row.qty)}</b></div>`).join("")}
    <div class="summary-line summary-total"><span>Total referencial</span><strong>${money(amount)}</strong></div>
    <p class="summary-note">Precios de muestra en dólares de EE. UU.</p>
    ${actions ? `<a class="button primary" href="retiro.html">${icon("store")} Programar retiro</a>
      <a class="button outline" href="finalizar.html">${icon("list")} Guardar como lista</a>
      <button class="text-button" data-download-cart>Descargar carrito en TXT</button>` : ""}
  </aside>`;
}
function renderCart() {
  const rows = basketRows();
  if (!rows.length) {
    $("#cart-content").innerHTML = emptyState("Tu carrito está vacío", "Elige un producto para empezar tu compra.");
    return;
  }
  const items = rows.map(row => {
    const p = byId[row.id];
    return `<article class="cart-row">
      <a class="cart-image ${p.imageStyle}" href="${productUrl(p.id)}"><img src="${photo(p)}" alt="${escapeHTML(p.name)}"></a>
      <div><h2><a href="${productUrl(p.id)}">${p.name}</a></h2><p>${p.size} · ${money(p.cents)} c/u</p>
        <div class="quantity">
          <button data-step="-1" data-id="${p.id}" aria-label="Restar ${p.name}">−</button>
          <span aria-label="Cantidad de ${p.name}">${row.qty}</span>
          <button data-step="1" data-id="${p.id}" aria-label="Sumar ${p.name}" ${row.qty >= 99 ? "disabled" : ""}>+</button>
        </div></div>
      <div class="cart-row-end"><b>${money(p.cents * row.qty)}</b>
        <button class="remove" data-remove="${p.id}" aria-label="Quitar ${p.name} del carrito">Quitar</button></div>
    </article>`;
  }).join("");
  $("#cart-content").innerHTML = `<div class="cart-layout"><div><div class="cart-list">${items}</div>
    <div class="cart-footer"><a class="text-link" href="catalogo.html">Añadir más productos</a>
      <button class="text-button" data-empty-cart>Vaciar carrito</button></div></div>${summaryHTML(rows, true)}</div>`;
}
async function changeBasket(id, delta, remove = false) {
  await withLock("carrito", () => {
    const basket = getBasket();
    if (!basket[id]) return renderCart();
    const qty = remove ? 0 : Math.min(99, basket[id] + delta);
    if (qty > 0) basket[id] = qty;
    else delete basket[id];
    if (!save("carrito", basket)) return toast(storageError);
    updateBadges();
    renderCart();
    const next = $$(`[data-id="${id}"]`).find(b => Number(b.dataset.step) === delta && !b.disabled);
    (next || $("#cart-content button") || $("#cart-content a"))?.focus({ preventScroll: true });
    if (qty === 0) toast("Producto quitado del carrito");
  });
}
function downloadList(list) {
  if (!list?.items?.length) return;
  const lines = ["MINIMARKET LOS GATOS", list.name || "Mi lista de compras", list.id, dateLabel(list.date),
    "San Gabriel · Carchi · Ecuador", "",
    ...list.items.map(row => `${row.qty} × ${row.name} (${row.size}) — ${money(row.cents * row.qty)}`),
    "", "Total referencial en USD: " + money(listTotal(list)), list.note ? "Nota: " + list.note : "",
    "Lista de compras guardada en este dispositivo."];
  const file = new Blob(["\uFEFF" + lines.join("\r\n")], { type: "text/plain;charset=utf-8" });
  const link = document.createElement("a");
  const url = URL.createObjectURL(file);
  link.href = url;
  link.download = list.id + "-Los-Gatos.txt";
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  toast("Lista preparada para descargar");
}
function renderLists() {
  const lists = getLists();
  $("#lists-content").innerHTML = lists.length ? `<div class="records">${lists.map(list =>
    `<article class="record"><span class="record-icon">${icon("list")}</span><div>
      <a class="record-title" href="confirmacion.html?id=${encodeURIComponent(list.id)}">${escapeHTML(list.name || "Mi lista de compras")}</a>
      <p>${dateLabel(list.date)} · ${quantityOf(list.items)} unidades · ${money(listTotal(list))}</p></div>
      <button class="button outline" data-reuse="${escapeHTML(list.id)}">Añadir al carrito</button></article>`
  ).join("")}</div>` : emptyState("Aún no has guardado listas",
    "Agrega productos al carrito y elige «Guardar como lista» para reutilizarlos otro día.", "carrito.html", "Ver carrito", "list");
}
async function reuseList(id) {
  const list = getLists().find(item => item.id === id);
  if (!list) return;
  await withLock("carrito", () => {
    const basket = getBasket();
    let added = 0;
    for (const row of list.items) {
      if (!byId[row.id]) continue;
      const qty = Math.min(row.qty, 99 - (basket[row.id] || 0));
      basket[row.id] = (basket[row.id] || 0) + qty;
      added += qty;
    }
    if (!added) return toast("No hay unidades disponibles para añadir a este carrito.", true);
    if (!save("carrito", basket)) return toast(storageError);
    updateBadges();
    toast(`${added} ${added === 1 ? "unidad añadida" : "unidades añadidas"} al carrito`, true);
  });
}
function receiptLines(record) {
  return record.items.map(row => `<div class="saved-line"><div>${row.qty} × ${escapeHTML(row.name)}
    <small>${escapeHTML(row.size)}</small></div><b>${money(row.cents * row.qty)}</b></div>`).join("")
    + `<div class="summary-line summary-total"><span>Total referencial</span><b>${money(listTotal(record))}</b></div>`;
}
function renderListReceipt() {
  const list = getLists().find(item => item.id === params.get("id"));
  if (!list) {
    $("#confirmation-content").innerHTML = emptyState("Lista no encontrada",
      "Puedes consultar las listas guardadas en tu espacio.", "listas.html", "Mis listas", "list");
    return;
  }
  $("#confirmation-content").innerHTML = `<div class="receipt-head">${icon("circleCheck")}<h1>Lista guardada</h1>
    <p>Ya puedes descargarla o volver a añadir sus productos al carrito.</p></div>
    <article class="saved-list"><div class="receipt-meta"><span>${escapeHTML(list.id)}</span><span>${dateLabel(list.date)}</span></div>
      <h2>${escapeHTML(list.name || "Mi lista de compras")}</h2>${receiptLines(list)}
      ${list.note ? `<p class="saved-note"><b>Tu nota</b><br>${escapeHTML(list.note)}</p>` : ""}
      <div class="button-row"><button class="button primary" data-download-list="${escapeHTML(list.id)}">${icon("download")} Descargar TXT</button>
        <a class="button outline" href="listas.html">Mis listas</a></div></article>`;
}

// Días ofrecidos por el prototipo a partir de mañana, en la hora de Ecuador.
const pickupSlots = ["09:00–11:00", "14:00–16:00", "16:00–18:00"];
function pickupDays(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en", { timeZone: "America/Guayaquil",
    year: "numeric", month: "numeric", day: "numeric" }).formatToParts(now);
  const part = type => Number(parts.find(p => p.type === type).value);
  return [1, 2, 3].map(offset => new Date(Date.UTC(part("year"), part("month") - 1, part("day") + offset)).toISOString().slice(0, 10));
}
function pickupLabel(day) {
  return new Intl.DateTimeFormat("es-EC", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" })
    .format(new Date(day + "T12:00:00Z"));
}
let shownBasket = "";
function updateCheckout() {
  const rows = basketRows();
  shownBasket = JSON.stringify(rows);
  $("#checkout-layout").hidden = !rows.length;
  $("#checkout-empty").hidden = !!rows.length;
  if (!rows.length) {
    $("#checkout-empty").innerHTML = emptyState("Primero agrega productos", "Elige lo que necesitas y vuelve al carrito.");
  } else {
    $("#checkout-summary").innerHTML = summaryHTML(rows);
  }
}
function fillPickupDays() {
  $("#pickup-day").innerHTML = '<option value="">Selecciona un día</option>' + pickupDays().map(day =>
    `<option value="${day}">${pickupLabel(day)}</option>`).join("");
}
function setupCheckout() {
  updateCheckout();
  const form = $("#checkout-form");
  if (page === "retiro") {
    fillPickupDays();
    $("#pickup-slot").innerHTML = '<option value="">Selecciona un horario</option>' + pickupSlots.map(slot => `<option>${slot}</option>`).join("");
    $("#pickup-name").value = getProfile()?.name || "";
  }
  const idPrefix = page === "retiro" ? "RG" : "LG";
  let requestId = newId(idPrefix);
  let leaving = false;
  window.addEventListener("pageshow", event => {
    if (!event.persisted) return;
    requestId = newId(idPrefix);
    leaving = false;
    form.querySelector("[type=submit]").disabled = false;
  });
  form.addEventListener("submit", async event => {
    event.preventDefault();
    const button = form.querySelector("[type=submit]");
    if (button.disabled) return;
    button.disabled = true;
    try {
      await withLock("carrito", () => {
        const rows = basketRows();
        if (!rows.length || JSON.stringify(rows) !== shownBasket) {
          updateCheckout();
          return toast("El carrito cambió. Revisa el resumen antes de continuar.");
        }
        const data = new FormData(form);
        const name = String(data.get("nombre") || "").trim();
        if (!name) {
          form.elements.nombre.setCustomValidity("Escribe un nombre para continuar.");
          form.elements.nombre.reportValidity();
          return;
        }
        const note = String(data.get("nota") || "").trim();
        if (page === "finalizar") {
          const list = listSnapshot(name, note, rows, requestId);
          const lists = getLists();
          if (!lists.some(saved => saved.id === requestId)
              && !save("listas", [list, ...lists].slice(0, 10))) return toast(storageError);
          leaving = true;
          location.href = "confirmacion.html?id=" + encodeURIComponent(list.id);
          return;
        }
        const day = data.get("dia");
        const slot = data.get("horario");
        if (!pickupDays().includes(day) || !pickupSlots.includes(slot)) {
          fillPickupDays();
          return toast("Vuelve a elegir el día y el horario de retiro.");
        }
        const orders = getOrders();
        const order = { ...listSnapshot(name, note, rows, requestId), day, slot, status: "confirmado" };
        if (!orders.some(saved => saved.id === requestId) && !save("pedidos", [order, ...orders])) return toast(storageError);
        if (!save("carrito", {})) {
          save("pedidos", orders);
          return toast(storageError);
        }
        leaving = true;
        location.replace("pedido.html?id=" + encodeURIComponent(requestId));
      });
    } finally { if (!leaving) button.disabled = false; }
  });
  form.elements.nombre.addEventListener("input", () => form.elements.nombre.setCustomValidity(""));
}

const statusLabel = status => status === "cancelado" ? "Cancelado" : "Confirmado";
function statusChip(status) {
  return `<span class="status-chip ${status === "cancelado" ? "cancelled" : ""}">${statusLabel(status)}</span>`;
}
function renderOrders() {
  const orders = getOrders();
  const filter = $("#order-filter").value;
  const visible = orders.filter(order => !filter || order.status === filter);
  $("#order-result").textContent = visible.length + (visible.length === 1 ? " pedido" : " pedidos");
  if (!orders.length) {
    $("#orders-content").innerHTML = emptyState("Todavía no tienes pedidos",
      "Confirma un retiro de prueba desde el carrito para ver su comprobante aquí.", "carrito.html", "Ir al carrito", "receipt");
    return;
  }
  if (!visible.length) {
    $("#orders-content").innerHTML = '<div class="empty-state"><h2>Sin pedidos con este estado</h2><button class="button outline" id="all-orders">Ver todos</button></div>';
    return;
  }
  $("#orders-content").innerHTML = `<div class="records">${visible.map(order =>
    `<a class="record" href="pedido.html?id=${encodeURIComponent(order.id)}">
      <span class="record-icon">${icon("store")}</span><div><b class="record-title">Retiro en tienda</b>
      <p>${escapeHTML(order.id)} · ${pickupLabel(order.day)} · ${escapeHTML(order.slot)}</p></div>
      <div class="record-end">${statusChip(order.status)}<b>${money(listTotal(order))}</b></div></a>`
  ).join("")}</div>`;
}
function renderOrder() {
  const order = getOrders().find(saved => saved.id === params.get("id"));
  if (!order) {
    $("#order-content").innerHTML = emptyState("Pedido no encontrado", "Consulta los retiros de tu perfil o de tu sesión de invitado.",
      "pedidos.html", "Ver mis pedidos", "receipt");
    return;
  }
  $("#order-content").innerHTML = `<div class="receipt-head">${icon(order.status === "cancelado" ? "archive" : "circleCheck")}
    <h1>Retiro ${statusLabel(order.status).toLowerCase()}</h1><p>Simulación académica. El comprobante queda guardado en este navegador.</p></div>
    <article class="saved-list order-ticket"><div class="receipt-meta"><b>${escapeHTML(order.id)}</b>${statusChip(order.status)}</div>
      <h2>Comprobante de retiro</h2>
      <dl class="pickup-details"><div><dt>A nombre de</dt><dd>${escapeHTML(order.name)}</dd></div>
        <div><dt>Minimarket</dt><dd>Los Gatos · San Gabriel</dd></div>
        <div><dt>Día de retiro</dt><dd>${pickupLabel(order.day)}</dd></div>
        <div><dt>Horario de prueba</dt><dd>${escapeHTML(order.slot)}</dd></div></dl>
      ${receiptLines(order)}
      ${order.note ? `<p class="saved-note"><b>Tu nota</b><br>${escapeHTML(order.note)}</p>` : ""}
      <div class="button-row no-print">
        <button class="button primary" data-print>${icon("print")} Imprimir comprobante</button>
        <a class="button outline" href="pedidos.html">Mis pedidos</a>
        ${order.status === "confirmado" ? '<button class="text-button" id="ask-cancel">Cancelar retiro</button>' : ""}
      </div>
      <div id="cancel-panel" class="inline-confirm no-print" hidden><b>¿Cancelar este retiro de prueba?</b>
        <p>El comprobante quedará en tu historial con el estado «Cancelado».</p>
        <div class="button-row"><button class="button outline" id="keep-order">Conservar retiro</button>
          <button class="button primary" id="confirm-cancel">Sí, cancelar retiro</button></div></div>
    </article>`;
}
async function cancelOrder() {
  await withLock("carrito", () => {
    const orders = getOrders();
    const order = orders.find(item => item.id === params.get("id"));
    if (!order || order.status !== "confirmado") return renderOrder();
    order.status = "cancelado";
    order.cancelledAt = new Date().toISOString();
    if (!save("pedidos", orders)) return toast(storageError);
    renderOrder();
    updateBadges();
    toast("Retiro cancelado");
    $("#order-content h1").setAttribute("tabindex", "-1");
    $("#order-content h1").focus();
  });
}
function renderNotifications() {
  const seen = readEvents();
  const all = orderEvents();
  const onlyUnread = $("#notice-filter").value === "sin-leer";
  const visible = all.filter(note => !onlyUnread || !seen.has(note.id));
  $("#read-all").disabled = !all.some(note => !seen.has(note.id));
  $("#notice-result").textContent = unreadCount() + " sin leer";
  if (!all.length) {
    $("#notifications-content").innerHTML = emptyState("Todavía no hay avisos",
      "Aquí aparecerán las confirmaciones y cancelaciones de tus retiros de prueba.", "pedidos.html", "Ver mis pedidos", "bell");
  } else if (!visible.length) {
    $("#notifications-content").innerHTML = '<div class="empty-state"><h2>Estás al día</h2><button id="show-notices" class="button outline">Ver todos los avisos</button></div>';
  } else {
    $("#notifications-content").innerHTML = `<div class="records">${visible.map(note =>
      `<article class="record ${seen.has(note.id) ? "" : "unread"}"><span class="record-icon">${icon(note.icon)}</span>
        <div><a href="pedido.html?id=${encodeURIComponent(note.order)}" class="record-title">${note.title}</a>
        <p>${escapeHTML(note.order)} · ${dateLabel(note.date)}</p></div>
        ${seen.has(note.id) ? '<span class="muted">Leído</span>'
          : `<button class="button outline" data-read="${escapeHTML(note.id)}">Marcar como leído</button>`}</article>`
    ).join("")}</div>`;
  }
}
async function markRead(ids) {
  await withLock(dataKey("avisos-leidos"), () => {
    const seen = readEvents();
    ids.forEach(id => seen.add(id));
    if (!save("avisos-leidos", [...seen])) return toast(storageError);
    renderNotifications();
    updateBadges();
    $("#notice-filter").focus({ preventScroll: true });
  });
}

document.addEventListener("click", event => {
  const el = event.target.closest("button");
  if (!el) return;
  if (el.dataset.step) changeBasket(el.dataset.id, Number(el.dataset.step));
  if (el.dataset.remove) changeBasket(el.dataset.remove, 0, true);
  if (el.hasAttribute("data-empty-cart")) {
    const dialog = $("#clear-dialog");
    if (dialog.showModal) dialog.showModal();
    else dialog.setAttribute("open", "");
  }
  if (el.hasAttribute("data-clear-confirm")) {
    withLock("carrito", () => {
      if (!save("carrito", {})) return toast(storageError);
      updateBadges(); renderCart(); toast("Carrito vacío");
      $("#cart-content a")?.focus();
    });
  }
  if (el.hasAttribute("data-download-cart")) downloadList(listSnapshot());
  if (el.dataset.downloadList) downloadList(getLists().find(list => list.id === el.dataset.downloadList));
  if (el.dataset.reuse) reuseList(el.dataset.reuse);
  if (el.hasAttribute("data-print")) window.print();
  if (el.id === "ask-cancel") { $("#cancel-panel").hidden = false; $("#keep-order").focus(); }
  if (el.id === "keep-order") { $("#cancel-panel").hidden = true; $("#ask-cancel").focus(); }
  if (el.id === "confirm-cancel") cancelOrder();
  if (el.id === "all-orders") { $("#order-filter").value = ""; renderOrders(); $("#order-filter").focus(); }
  if (el.dataset.read) markRead([el.dataset.read]);
  if (el.id === "read-all") markRead(orderEvents().map(note => note.id));
  if (el.id === "show-notices") { $("#notice-filter").value = ""; renderNotifications(); $("#notice-filter").focus(); }
});
const renderPage = { carrito: renderCart, listas: renderLists, confirmacion: renderListReceipt,
  pedidos: renderOrders, pedido: renderOrder, notificaciones: renderNotifications };
if (page === "finalizar" || page === "retiro") setupCheckout();
if (page === "pedidos") $("#order-filter").addEventListener("change", renderOrders);
if (page === "notificaciones") $("#notice-filter").addEventListener("change", renderNotifications);
renderPage[page]?.();
document.addEventListener("datos:actualizados", () => {
  if (page === "finalizar" || page === "retiro") updateCheckout();
  renderPage[page]?.();
});
