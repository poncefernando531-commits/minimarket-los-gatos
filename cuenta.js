"use strict";

// Cuenta de demostración local. Las claves se verifican mediante Web Crypto.
function toHex(buffer) {
  return Array.from(new Uint8Array(buffer), byte => byte.toString(16).padStart(2, "0")).join("");
}
function randomHex(n) { return toHex(crypto.getRandomValues(new Uint8Array(n))); }
async function fingerprint(secret, salt) {
  const text = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", text.encode(secret), "PBKDF2", false, ["deriveBits"]);
  const result = await crypto.subtle.deriveBits({
    name: "PBKDF2", salt: text.encode(salt), iterations: 120000, hash: "SHA-256"
  }, key, 256);
  return toHex(result);
}
function newRecoveryCode() { return randomHex(8).toUpperCase().match(/.{4}/g).join("-"); }
const cleanCode = code => code.toUpperCase().replace(/[\s-]/g, "");
const cleanEmail = email => email.trim().toLowerCase();

function formError(message) {
  const el = $("#form-error");
  el.hidden = !message;
  el.textContent = message;
  if (message) el.focus();
}
function showKey(code) {
  $("#access-form").hidden = true;
  $("#access-result").hidden = false;
  $("#recovery-key").textContent = code;
  $("#result-title").focus();
}
function openSession(credentials) {
  try {
    sessionStorage.setItem(prefix + "sesion", JSON.stringify({
      email: credentials.email, revision: credentials.revision
    }));
  } catch {
    return formError(storageError);
  }
  location.replace("cuenta.html");
}
async function processAccess(form) {
  formError("");
  if (!crypto.subtle) {
    return formError("Para usar las cuentas de prueba, abre el proyecto en localhost con Live Server o con servidor.py.");
  }
  const values = new FormData(form);
  const email = cleanEmail(values.get("correo"));
  const secret = values.get("clave");
  const key = accountKey(email);
  if (page === "registro" && !values.get("nombre").trim()) return formError("Escribe un nombre para tu perfil.");
  if (values.has("confirmar") && values.get("confirmar") !== secret) return formError("Las contraseñas deben coincidir.");
  await withLock(key, async () => {
    const stored = readLocal(key, null);
    if (page === "ingresar") {
      if (!stored || await fingerprint(secret, stored.salt) !== stored.passwordHash) {
        return formError("El correo o la contraseña son incorrectos.");
      }
      return openSession(stored);
    }
    if (page === "registro" && stored) return formError("Ese correo ya tiene una cuenta en este navegador.");
    if (page === "recuperar") {
      if (!stored || await fingerprint(cleanCode(values.get("codigo")), stored.salt + ".recuperacion") !== stored.recoveryHash) {
        return formError("Revisa el correo y el código que guardaste al registrarte.");
      }
    }
    const salt = randomHex(16);
    const recovery = newRecoveryCode();
    const [passwordHash, recoveryHash] = await Promise.all([
      fingerprint(secret, salt), fingerprint(cleanCode(recovery), salt + ".recuperacion")
    ]);
    const record = { email, name: stored?.name ?? values.get("nombre").trim(), salt, passwordHash,
      recoveryHash, revision: (stored?.revision || 0) + 1 };
    if (!writeLocal(key, record)) return formError(storageError);
    form.reset();
    showKey(recovery);
  });
}
function setupAccess() {
  const form = $("#access-form");
  form.addEventListener("submit", async event => {
    event.preventDefault();
    const button = form.querySelector("[type=submit]");
    if (button.disabled) return;
    button.disabled = true;
    try { await processAccess(form); }
    catch { formError("No se pudo completar este paso. Abre el proyecto con Live Server e inténtalo de nuevo."); }
    finally { button.disabled = false; }
  });
  $("#copy-key")?.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText($("#recovery-key").textContent);
      toast("Código copiado");
    } catch {
      const range = document.createRange();
      range.selectNodeContents($("#recovery-key"));
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      toast("Código seleccionado. Puedes copiarlo.");
    }
  });
  form.addEventListener("input", () => formError(""));
  $$("[data-show-password]").forEach(button => button.addEventListener("click", () => {
    const field = document.getElementById(button.dataset.showPassword);
    const show = field.type === "password";
    field.type = show ? "text" : "password";
    button.setAttribute("aria-pressed", String(show));
    button.innerHTML = icon(show ? "eyeOff" : "eye");
  }));
}

function renderAccount() {
  const profile = getProfile();
  $("#profile-greeting").textContent = profile ? "Hola, " + profile.name + "." : "Tu espacio en Los Gatos.";
  $("#profile-description").textContent = account ? account.email : "Estás navegando como invitado en este dispositivo.";
  $("#profile-initial").textContent = profile ? Array.from(profile.name)[0].toUpperCase() : "";
  if (!profile) $("#profile-initial").innerHTML = icon("user");
  const preferred = $("#preferred-category");
  preferred.hidden = !profile?.category;
  if (profile?.category) {
    preferred.href = categoryUrl(profile.category);
    preferred.textContent = "Ver mi categoría favorita · " + profile.category;
  }
  $("#login-actions").hidden = !!account;
  $("#logout").hidden = !account;
  $("#favorite-count").textContent = getFavorites().size;
  $("#lists-count").textContent = getLists().length;
  $("#orders-count").textContent = getOrders().length;
}
function setupProfile() {
  const profile = getProfile();
  $("#profile-name").value = profile?.name || "";
  $("#profile-category").insertAdjacentHTML("beforeend", categorias.map(c => `<option>${c.name}</option>`).join(""));
  $("#profile-category").value = profile?.category || "";
  $("#profile-form").addEventListener("submit", event => {
    event.preventDefault();
    const name = $("#profile-name").value.trim();
    if (!name) return formError("Escribe un nombre para guardar los cambios.");
    if (!save("perfil", { name, category: $("#profile-category").value })) return formError(storageError);
    location.href = "cuenta.html";
  });
}
function showPreferences() {
  const pref = preferences();
  $("#compact").checked = pref.compact;
  $("#motion-off").checked = pref.motionOff;
}
function setupPreferences() {
  showPreferences();
  $("#settings-form").addEventListener("submit", event => {
    event.preventDefault();
    const pref = { compact: $("#compact").checked, motionOff: $("#motion-off").checked };
    if (!save("ajustes", pref)) return formError(storageError);
    applyPreferences();
    $("#settings-result").hidden = false;
    toast("Preferencias guardadas");
  });
  $("#settings-form").addEventListener("change", () => { $("#settings-result").hidden = true; });
}
if ($("#access-form")) setupAccess();
if (page === "cuenta") {
  // Los marcadores del catálogo original siguen abriendo su contenido.
  const oldTabs = { "#favoritos": "favoritos.html", "#listas": "listas.html" };
  if (oldTabs[location.hash]) location.replace(oldTabs[location.hash]);
  renderAccount();
  $("#logout").addEventListener("click", () => {
    sessionStorage.removeItem(prefix + "sesion");
    location.replace("ingresar.html");
  });
}
if (page === "editar-perfil") setupProfile();
if (page === "configuracion") setupPreferences();
document.addEventListener("datos:actualizados", () => {
  if (page === "cuenta") renderAccount();
  if (page === "configuracion") showPreferences();
});
