"use strict";

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];

function el(etiqueta, props = {}, ...hijos) {
  const n = document.createElement(etiqueta);
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === "class") n.className = v;
    else if (k === "text") n.textContent = v;
    else if (k.startsWith("on")) n.addEventListener(k.slice(2), v);
    else n.setAttribute(k, v === true ? "" : v);
  }
  for (const h of hijos.flat()) if (h !== null && h !== undefined && h !== false) n.append(h);
  return n;
}

async function api(ruta, datos) {
  const opciones = { headers: {  } };
  if (datos !== undefined) {
    opciones.method = "POST";
    opciones.headers["Content-Type"] = "application/json";
    opciones.body = JSON.stringify(datos);
  }
  const r = await fetch(ruta, opciones);
  const json = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(json.error ? tm(json.error) : t("errorInesperado"));
  return json;
}

let aviso_t;
function avisar(texto, esError) {
  const el = $("#aviso");
  el.textContent = texto;
  el.classList.toggle("error", !!esError);
  el.hidden = false;
  clearTimeout(aviso_t);
  aviso_t = setTimeout(() => (el.hidden = true), esError ? 7000 : 4000);
}

/* ---------------- Enlaces y vista previa ---------------- */

const vistas = new Map(); // url -> {estado: cargando|ok|error, datos, error}

// Un solo enlace por descarga: el campo es de una línea.
function urlsDelTexto() {
  const p = $("#enlaces").value.trim().split(/\s+/)[0] || "";
  return /^https?:\/\/\S+\.\S+/i.test(p) ? [p] : [];
}

function duracion(seg) {
  if (!seg) return "";
  seg = Math.round(seg);
  const h = Math.floor(seg / 3600), m = Math.floor((seg % 3600) / 60), s = seg % 60;
  const dd = (n) => String(n).padStart(2, "0");
  return h ? `${h}:${dd(m)}:${dd(s)}` : `${m}:${dd(s)}`;
}

function describirVista(v) {
  const partes = [];
  if (v.lista) partes.push(t("vistaLista", { n: v.lista }));
  if (v.canal) partes.push(v.canal);
  if (v.duracion) partes.push(duracion(v.duracion));
  if (v.altura) partes.push(t("vistaAltura", { altura: v.altura }));
  return partes.join(", ");
}

function pintarVistas() {
  const urls = urlsDelTexto();
  const cont = $("#vistas");
  cont.replaceChildren();
  const mostrar = urls.slice(0, 3);
  for (const u of mostrar) {
    const v = vistas.get(u);
    const caja = document.createElement("div");
    caja.className = "vista";
    if (!v || v.estado === "cargando") {
      caja.classList.add("cargando");
      caja.textContent = t("consultando");
    } else if (v.estado === "error") {
      caja.classList.add("error");
      const t = document.createElement("p");
      t.className = "t";
      t.textContent = v.error;
      caja.append(t);
    } else {
      const img = document.createElement("img");
      img.alt = "";
      if (v.datos.miniatura) img.src = v.datos.miniatura;
      const txt = document.createElement("div");
      const t = document.createElement("p");
      t.className = "t";
      t.textContent = v.datos.titulo || u;
      const s = document.createElement("p");
      s.className = "s";
      s.textContent = describirVista(v.datos);
      txt.append(t, s);
      caja.append(img, txt);
    }
    cont.append(caja);
  }
  if (urls.length > mostrar.length) {
    const mas = document.createElement("p");
    mas.className = "mas";
    const n = urls.length - mostrar.length;
    mas.textContent = n === 1 ? t("masEnlace") : t("masEnlaces", { n });
    cont.append(mas);
  }
  const listos = urls.filter((u) => vistas.get(u)?.estado !== "error");
  const btn = $("#btn-agregar");
  btn.disabled = listos.length === 0;
  actualizarClip();
}

async function consultar(url) {
  if (vistas.has(url)) return;
  vistas.set(url, { estado: "cargando" });
  pintarVistas();
  try {
    const datos = await api("/api/vista", { url });
    vistas.set(url, { estado: "ok", datos });
  } catch (e) {
    vistas.set(url, { estado: "error", error: e.message });
  }
  pintarVistas();
}

let enlaces_t;
$("#enlaces").addEventListener("input", () => {
  pintarVistas();
  clearTimeout(enlaces_t);
  enlaces_t = setTimeout(() => urlsDelTexto().slice(0, 12).forEach(consultar), 450);
});

$("#enlaces").addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    agregar();
  }
});

$("#btn-pegar").addEventListener("click", async () => {
  try {
    const t = await navigator.clipboard.readText();
    if (!t) return;
    const campo = $("#enlaces");
    campo.value = t.trim();
    campo.dispatchEvent(new Event("input"));
  } catch {
    avisar(t("portapapeles"), true);
    $("#enlaces").focus();
  }
});

function tipoElegido() {
  return document.querySelector('input[name="tipo"]:checked').value;
}

// Con «solo audio» la calidad no aplica: se apaga en su lugar (nada se mueve).
function actualizarCalidad() {
  const audio = tipoElegido() === "audio";
  $("#calidad-caja").classList.toggle("apagada", audio);
  if ($("#calidad")._boton) { $("#calidad")._boton.disabled = audio; actualizarSelector($("#calidad")); }
}
document.querySelectorAll('input[name="tipo"]').forEach((r) => r.addEventListener("change", actualizarCalidad));

async function agregar() {
  const urls = urlsDelTexto().filter((u) => vistas.get(u)?.estado !== "error");
  if (!urls.length) return;
  const datosVistas = {};
  for (const u of urls) {
    const v = vistas.get(u);
    if (v?.estado === "ok") datosVistas[u] = v.datos;
  }
  try {
    const r = await api("/api/agregar", {
      urls, tipo: tipoElegido(), calidad: $("#calidad").value, vistas: datosVistas,
      clip: clip.activo ? { desde: clip.desde, hasta: clip.hasta } : null,
    });
    clip.activo = false;
    $("#enlaces").value = "";
    pintarVistas();
    avisar(t("anadido"));
    $("#enlaces").focus();
    refrescar();
  } catch (e) {
    avisar(e.message, true);
  }
}
$("#btn-agregar").addEventListener("click", agregar);

/* ---------------- Clip: tramo del video ---------------- */

// La línea de tiempo usa la duración del video pegado (de su vista previa).
const clip = { url: "", dur: 0, desde: 0, hasta: 0, activo: false };

function tiempo(seg) {
  seg = Math.max(0, Math.round(seg));
  const h = Math.floor(seg / 3600), m = Math.floor((seg % 3600) / 60), s = seg % 60;
  const dd = (n) => String(n).padStart(2, "0");
  return h ? `${h}:${dd(m)}:${dd(s)}` : `${m}:${dd(s)}`;
}

// Acepta 90, 1:30 o 1:02:15. Devuelve NaN si no es un tiempo.
function leerTiempo(txt) {
  const partes = txt.trim().split(":");
  if (!partes.length || partes.length > 3 || partes.some((p) => !/^\d+$/.test(p))) return NaN;
  return partes.reduce((total, p) => total * 60 + Number(p), 0);
}

function actualizarClip() {
  const url = urlsDelTexto()[0] || "";
  const v = vistas.get(url);
  const dur = v?.estado === "ok" && !v.datos.lista ? Math.floor(v.datos.duracion || 0) : 0;
  if (url !== clip.url || dur !== clip.dur) {
    Object.assign(clip, { url, dur, desde: 0, hasta: dur, activo: false });
  }
  const btn = $("#btn-clip");
  btn.disabled = dur < 2;
  btn.title = t(dur >= 2 ? "clipCon" : v?.datos?.lista ? "clipLista" : "clipSin");
  if (btn.disabled) clip.activo = false;
  pintarClip();
}

function pintarClip() {
  const activo = clip.activo && clip.dur > 0;
  $("#btn-clip").setAttribute("aria-pressed", String(activo));
  $("#clip-panel").hidden = !activo;
  $("#btn-agregar").textContent = t(activo ? "descargarClip" : "descargar");
  if (!activo) return;
  const pct = (s) => `${(s / clip.dur) * 100}%`;
  $("#clip-sel").style.left = pct(clip.desde);
  $("#clip-sel").style.width = pct(clip.hasta - clip.desde);
  for (const [id, valor, min, max] of [["#clip-asa-desde", clip.desde, 0, clip.hasta - 1], ["#clip-asa-hasta", clip.hasta, clip.desde + 1, clip.dur]]) {
    const asa = $(id);
    asa.style.left = pct(valor);
    asa.setAttribute("aria-valuemin", min);
    asa.setAttribute("aria-valuemax", max);
    asa.setAttribute("aria-valuenow", Math.round(valor));
    asa.setAttribute("aria-valuetext", tiempo(valor));
  }
  const marcas = $("#clip-marcas");
  if (marcas.dataset.dur !== String(clip.dur)) {
    marcas.dataset.dur = clip.dur;
    marcas.replaceChildren(...[0, .25, .5, .75, 1].map((f) => {
      const m = document.createElement("span");
      m.style.left = `${f * 100}%`;
      m.textContent = tiempo(clip.dur * f);
      return m;
    }));
  }
  for (const [id, valor] of [["#clip-desde", clip.desde], ["#clip-hasta", clip.hasta]]) {
    if (document.activeElement !== $(id)) $(id).value = tiempo(valor);
  }
  $("#clip-dur").textContent = t("clipSeleccion", { tiempo: tiempo(clip.hasta - clip.desde) });
}

function moverClip(cual, seg) {
  seg = Math.round(seg);
  if (cual === "desde") clip.desde = Math.min(Math.max(0, seg), clip.hasta - 1);
  else clip.hasta = Math.max(Math.min(clip.dur, seg), clip.desde + 1);
  pintarClip();
}

$("#btn-clip").addEventListener("click", () => {
  clip.activo = !clip.activo;
  pintarClip();
});
$("#clip-quitar").addEventListener("click", () => {
  Object.assign(clip, { activo: false, desde: 0, hasta: clip.dur });
  pintarClip();
  $("#btn-clip").focus();
});

// Arrastrar los marcadores (o hacer clic en la barra para mover el más cercano)
function segundosEn(ev) {
  const r = $("#clip-pista").getBoundingClientRect();
  return Math.min(1, Math.max(0, (ev.clientX - r.left) / r.width)) * clip.dur;
}
let arrastrando = null;
$("#clip-pista").addEventListener("pointerdown", (ev) => {
  if (ev.button !== 0) return;
  const seg = segundosEn(ev);
  arrastrando = ev.target.id === "clip-asa-desde" ? "desde" : ev.target.id === "clip-asa-hasta" ? "hasta"
    : Math.abs(seg - clip.desde) <= Math.abs(seg - clip.hasta) ? "desde" : "hasta";
  $("#clip-pista").setPointerCapture(ev.pointerId);
  $(arrastrando === "desde" ? "#clip-asa-desde" : "#clip-asa-hasta").focus();
  moverClip(arrastrando, seg);
  ev.preventDefault();
});
$("#clip-pista").addEventListener("pointermove", (ev) => { if (arrastrando) moverClip(arrastrando, segundosEn(ev)); });
const soltar = () => { arrastrando = null; };
$("#clip-pista").addEventListener("pointerup", soltar);
$("#clip-pista").addEventListener("pointercancel", soltar);

// Teclado: flechas ±1 s, Shift ±10 s, RePág/AvPág ±1 min, Inicio/Fin
for (const [id, cual] of [["#clip-asa-desde", "desde"], ["#clip-asa-hasta", "hasta"]]) {
  $(id).addEventListener("keydown", (ev) => {
    const paso = ev.shiftKey ? 10 : 1;
    const actual = clip[cual];
    const nuevo = { ArrowLeft: actual - paso, ArrowDown: actual - paso, ArrowRight: actual + paso, ArrowUp: actual + paso,
      PageDown: actual - 60, PageUp: actual + 60, Home: 0, End: clip.dur }[ev.key];
    if (nuevo === undefined) return;
    ev.preventDefault();
    moverClip(cual, nuevo);
  });
}

// Campos Desde / Hasta
for (const [id, cual] of [["#clip-desde", "desde"], ["#clip-hasta", "hasta"]]) {
  const campo = $(id);
  const aplicar = () => {
    const seg = leerTiempo(campo.value);
    if (Number.isNaN(seg)) avisar(t("formatoTiempo"), true);
    else moverClip(cual, seg);
    campo.value = tiempo(clip[cual]);
  };
  campo.addEventListener("change", aplicar);
  campo.addEventListener("keydown", (ev) => { if (ev.key === "Enter") { ev.preventDefault(); aplicar(); campo.blur(); } });
}

/* ---------------- Cola ---------------- */

const etiquetaCalidad = (c) => ({ max: t("calCorta"), 1080: "1080p", 720: "720p", 480: "480p", compat: "H.264" })[c] || "";

function detalleItem(it) {
  const tramo = it.clipHasta ? `, ${t("itemClip", { desde: tiempo(it.clipDesde), hasta: tiempo(it.clipHasta) })}` : "";
  return detalleBase(it) + (["cola", "descargando", "listo"].includes(it.estado) ? tramo : "");
}

function detalleBase(it) {
  const tipo = it.tipo === "audio" ? "MP3" : `MP4 ${etiquetaCalidad(it.calidad)}`.trim();
  switch (it.estado) {
    case "cola": return `${tipo}, ${t("itemEspera")}`;
    case "descargando": {
      const p = [t("fase." + it.fase)];
      if (it.lista && it.indice) p.push(t("itemVideo", { i: it.indice, n: it.lista }));
      if (it.progreso) p.push(`${Math.floor(it.progreso * 100)} %`);
      if (it.tamano) p.push(it.tamano);
      if (it.velocidad) p.push(it.velocidad);
      if (it.restante) p.push(t("itemQuedan", { t: it.restante }));
      return p.join(", ");
    }
    case "procesando": return `${t("fase." + it.fase)}…`;
    case "listo": return `${tipo}, ${t("itemCompletado")}`;
    case "cancelado": return t("itemCancelada");
    case "error": return it.error ? tm(it.error) : t("descargaFallo");
  }
  return "";
}

function boton(texto, fn) {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "btn btn-chico";
  b.textContent = texto;
  b.addEventListener("click", fn);
  return b;
}

const filas = new Map(); // id -> li
const ESTADO_CLAVE = { cola: "estCola", descargando: "estDescargando", procesando: "estProcesando", listo: "estListo", cancelado: "estCancelado", error: "estError" };

function pintarCola(cola) {
  const lista = $("#lista");
  const vivos = new Set();
  cola.forEach((it, i) => {
    vivos.add(it.id);
    let li = filas.get(it.id);
    if (!li) {
      li = $("#tpl-item").content.firstElementChild.cloneNode(true);
      filas.set(it.id, li);
    }
    if (lista.children[i] !== li) lista.insertBefore(li, lista.children[i] || null);

    li.className = `item ${it.estado}`;
    const img = li.querySelector(".mini img");
    const src = it.miniatura || "";
    if ((img.getAttribute("src") || "") !== src) {
      if (src) img.src = src;
      else img.removeAttribute("src");
    }
    li.querySelector(".nombre").textContent = it.titulo || it.url;
    li.querySelector(".nombre").title = it.titulo || it.url;
    li.querySelector(".detalle").textContent = detalleItem(it);
    li.querySelector(".medidor span").style.width = `${Math.round((it.progreso || 0) * 100)}%`;
    const est = li.querySelector(".est");
    est.className = `est ${it.estado}`;
    est.textContent = it.estado === "descargando" && it.progreso ? `${Math.floor(it.progreso * 100)} %` : (ESTADO_CLAVE[it.estado] ? t(ESTADO_CLAVE[it.estado]) : "");

    const firma = `${it.estado}|${it.archivo ? 1 : 0}|${idiomaActual}`;
    const acc = li.querySelector(".acciones");
    if (acc.dataset.firma !== firma) {
      acc.dataset.firma = firma;
      acc.replaceChildren();
      if (["cola", "descargando", "procesando"].includes(it.estado)) {
        acc.append(boton(t("cancelar"), () => api("/api/cancelar", { id: it.id }).then(refrescar)));
      } else if (it.estado === "error" || it.estado === "cancelado") {
        acc.append(boton(t("reintentar"), () => api("/api/reintentar", { id: it.id }).then(refrescar)));
      } else if (it.estado === "listo") {
        acc.append(boton(t(it.archivo ? "mostrarArchivo" : "abrirCarpetaBtn"),
          () => api("/api/carpeta/abrir", { archivo: it.archivo || "" })));
      }
    }
  });
  for (const [id, li] of filas) {
    if (!vivos.has(id)) { li.remove(); filas.delete(id); }
  }
  $("#vacio").hidden = cola.length > 0;
  $("#cuenta").textContent = !cola.length ? "" : cola.length === 1 ? t("descarga1") : t("descargas", { n: cola.length });
  $("#btn-limpiar").hidden = !cola.some((it) => ["listo", "error", "cancelado"].includes(it.estado));
  const pendientes = cola.filter((it) => ["cola", "descargando", "procesando"].includes(it.estado)).length;
  document.title = pendientes ? `ClipVault (${pendientes})` : "ClipVault";
}

$("#btn-limpiar").addEventListener("click", () => api("/api/limpiar", {}).then(refrescar));

/* ---------------- Componentes y carpeta ---------------- */

let ultimoMensaje = "";

function pintarComponentes(c) {
  const vy = $("#ver-ytdlp"), vf = $("#ver-ffmpeg");
  vy.textContent = c.ytdlp ? (c.versionYtdlp || t("instalado")) : t("noEncontrado");
  vy.classList.toggle("falta", !c.ytdlp);
  vy.title = c.ytdlp || "";
  vf.textContent = c.ffmpeg ? t("instalado") : t("noEncontrado");
  vf.classList.toggle("falta", !c.ffmpeg);
  vf.title = c.ffmpeg || "";

  const ocupado = !!c.tarea;
  $("#tarea").hidden = !ocupado;
  if (ocupado) {
    $("#tarea-texto").textContent = t("tarea." + c.tareaTexto) + "…";
    $("#tarea-barra").style.width = `${Math.round(c.tareaProgreso * 100)}%`;
  }
  $("#motor-faltan").hidden = c.listo || ocupado;
  if (!c.listo) {
    const peso = t("pesoMb", { mb: c.ffmpeg ? 20 : 100 });
    $("#faltan-texto").textContent = !c.ytdlp && !c.ffmpeg ? t("faltanDos", { peso })
      : t("faltaUno", { que: t(c.ytdlp ? "queFfmpeg" : "queMotor"), peso });
  }
  $("#motor-listo").hidden = !c.ytdlp || ocupado;

  const mensaje = JSON.stringify(c.mensaje || "");
  if (c.mensaje && mensaje !== ultimoMensaje) avisar(tm(c.mensaje), c.mensajeError);
  ultimoMensaje = mensaje;
}

function pintarConfig(cfg, primera) {
  const r = $("#ruta-destino");
  r.textContent = cfg.carpeta;
  r.title = cfg.carpeta;
  if (primera) {
    const radio = document.querySelector(`input[name="tipo"][value="${cfg.tipo}"]`);
    if (radio) radio.checked = true;
    if (cfg.calidad && [...$("#calidad").options].some((o) => o.value === cfg.calidad)) {
      $("#calidad").value = cfg.calidad;
    }
    actualizarCalidad();
  }
}

$("#btn-cambiar-carpeta").addEventListener("click", async (e) => {
  e.currentTarget.disabled = true;
  try {
    const r = await api("/api/carpeta/elegir", {});
    $("#ruta-destino").textContent = r.carpeta;
    if (r.cambiada) avisar(t("carpetaNueva"));
  } finally {
    e.currentTarget.disabled = false;
  }
});
$("#btn-abrir-carpeta").addEventListener("click", () => api("/api/carpeta/abrir", {}));
$("#btn-instalar").addEventListener("click", () => api("/api/componentes/instalar", {}).then(refrescar));
$("#btn-actualizar").addEventListener("click", () => api("/api/componentes/actualizar", {}).then(refrescar));

/* ---------------- Selector al estilo macOS ----------------
   La lista que despliega un <select> la dibuja Windows. El <select> queda en la página (guarda
   el valor y avisa con «change»), pero se ve un botón propio que abre un menú como los de macOS,
   con ✓ en la opción elegida. Teclado: flechas, Enter, Espacio, Escape, Inicio y Fin. */

let selectorAbierto = null; // { select, boton, lista, activo }

function mejorarSelector(select) {
  const caja = select.closest(".selector");
  caja.classList.add("mejorado");
  select.tabIndex = -1;
  select.setAttribute("aria-hidden", "true");
  const boton = el("button", { type: "button", class: "selector-boton", "aria-haspopup": "listbox", "aria-expanded": "false" },
    el("span", { class: "selector-texto" }),
    el("span", { class: "selector-flechas", "aria-hidden": "true" }));
  boton.addEventListener("click", () => (selectorAbierto?.select === select ? cerrarSelector(true) : abrirSelector(select, boton)));
  boton.addEventListener("keydown", (ev) => {
    if (["ArrowDown", "ArrowUp", "Enter", " "].includes(ev.key) && !selectorAbierto) { ev.preventDefault(); abrirSelector(select, boton); }
  });
  caja.append(boton);
  select._boton = boton;
  select.addEventListener("change", () => actualizarSelector(select));
  actualizarSelector(select);
}

function actualizarSelector(select) {
  const b = select._boton;
  if (!b) return;
  const texto = select.selectedOptions[0]?.textContent || "";
  b.querySelector(".selector-texto").textContent = texto;
  b.setAttribute("aria-label", `${select.getAttribute("aria-label") || ""}: ${texto}`);
}
const actualizarSelectores = () => $$(".selector.mejorado select").forEach(actualizarSelector);

function abrirSelector(select, boton) {
  cerrarSelector(false);
  const lista = el("div", { class: "lista-selector", role: "listbox", "aria-label": select.getAttribute("aria-label") || "" },
    [...select.options].map((o, i) => el("button", {
      type: "button", role: "option", class: "opcion" + (o.selected ? " elegida" : ""), "aria-selected": String(o.selected), tabindex: "-1",
      onclick: () => elegirOpcion(i), onmousemove: () => marcarOpcion(i),
    }, el("span", { class: "marca-opcion", "aria-hidden": "true" }), el("span", { text: o.textContent }))));
  document.body.append(lista);
  // Debajo del botón, alineada a su derecha; si no cabe abajo, se abre hacia arriba.
  const r = boton.getBoundingClientRect();
  lista.style.minWidth = `${Math.round(r.width)}px`;
  const ancho = lista.offsetWidth, alto = lista.offsetHeight;
  lista.style.left = `${Math.round(Math.max(8, Math.min(r.right - ancho, innerWidth - ancho - 8)))}px`;
  lista.style.top = `${Math.round(r.bottom + 6 + alto > innerHeight - 8 ? r.top - alto - 6 : r.bottom + 6)}px`;
  boton.setAttribute("aria-expanded", "true");
  boton.classList.add("abierto");
  selectorAbierto = { select, boton, lista, activo: -1 };
  marcarOpcion(Math.max(0, select.selectedIndex));
}

function marcarOpcion(i) {
  if (!selectorAbierto) return;
  const opciones = selectorAbierto.lista.querySelectorAll(".opcion");
  opciones.forEach((o, j) => o.classList.toggle("activa", j === i));
  selectorAbierto.activo = i;
  opciones[i]?.focus({ preventScroll: true });
}

function elegirOpcion(i) {
  const { select } = selectorAbierto;
  cerrarSelector(true);
  if (select.selectedIndex !== i) {
    select.selectedIndex = i;
    select.dispatchEvent(new Event("change", { bubbles: true }));
  }
}

function cerrarSelector(devolverFoco) {
  if (!selectorAbierto) return;
  const { boton, lista } = selectorAbierto;
  selectorAbierto = null;
  lista.remove();
  boton.setAttribute("aria-expanded", "false");
  boton.classList.remove("abierto");
  if (devolverFoco) boton.focus();
}

document.addEventListener("keydown", (ev) => {
  if (!selectorAbierto) return;
  const n = selectorAbierto.select.options.length;
  const i = selectorAbierto.activo;
  const teclas = {
    ArrowDown: () => marcarOpcion((i + 1) % n),
    ArrowUp: () => marcarOpcion((i - 1 + n) % n),
    Home: () => marcarOpcion(0),
    End: () => marcarOpcion(n - 1),
    Enter: () => elegirOpcion(i),
    " ": () => elegirOpcion(i),
    Escape: () => cerrarSelector(true),
    Tab: () => cerrarSelector(false),
  };
  if (teclas[ev.key]) {
    if (ev.key !== "Tab") ev.preventDefault();
    ev.stopImmediatePropagation();
    teclas[ev.key]();
  }
}, true);
document.addEventListener("mousedown", (ev) => {
  if (selectorAbierto && !ev.target.closest?.(".lista-selector, .selector-boton")) cerrarSelector(false);
}, true);
addEventListener("resize", () => cerrarSelector(false));
addEventListener("blur", () => cerrarSelector(false));
document.addEventListener("scroll", (ev) => { if (!ev.target.closest?.(".lista-selector")) cerrarSelector(false); }, true);

$$(".selector select").forEach(mejorarSelector);

/* ---------------- Barras de desplazamiento al estilo macOS ----------------
   Se ven mientras algo se desplaza o con el mouse junto a su borde derecho. */

const DESPLAZABLES = ".panel.nueva, .lista, .lista-selector";
const ocultarBarra = new WeakMap();
function mostrarBarra(n) {
  n.classList.add("desplazando");
  clearTimeout(ocultarBarra.get(n));
  ocultarBarra.set(n, setTimeout(() => n.classList.remove("desplazando"), 900));
}
document.addEventListener("scroll", (ev) => {
  if (ev.target instanceof Element && ev.target.matches(DESPLAZABLES)) mostrarBarra(ev.target);
}, true);
document.addEventListener("mousemove", (ev) => {
  const n = ev.target.closest?.(DESPLAZABLES);
  if (!n || n.scrollHeight <= n.clientHeight) return;
  if (ev.clientX >= n.getBoundingClientRect().right - 16) mostrarBarra(n);
}, { passive: true });

/* ---------------- Modo claro / oscuro ----------------
   Oscuro por defecto (tema.js lo aplica antes de pintar). Al cambiar, el modo nuevo se abre en un
   círculo desde el botón; la página anterior se queda quieta y solo se apaga un poco cuando llega
   la noche. El sol y la luna se cambian al terminar. */

const temaActual = () => (document.documentElement.dataset.tema === "oscuro" ? "oscuro" : "claro");

function textoBotonTema() {
  const b = $("#btn-tema");
  const texto = t(temaActual() === "oscuro" ? "tema.aClaro" : "tema.aOscuro");
  b.title = texto;
  b.setAttribute("aria-label", texto);
}

function ponerTema(tema) {
  document.documentElement.dataset.tema = tema;
  try { localStorage.setItem("cv.tema", tema); } catch { /* sin almacenamiento */ }
  textoBotonTema();
}
const iconoTema = () => { $("#btn-tema").dataset.icono = temaActual() === "oscuro" ? "sol" : "luna"; };
iconoTema();
textoBotonTema();

let temaEnCurso = false;
$("#btn-tema").addEventListener("click", () => {
  // Un clic durante el cambio se ignora: si no, el anterior se corta a medias.
  if (temaEnCurso) return;
  const nuevo = temaActual() === "oscuro" ? "claro" : "oscuro";
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || !document.startViewTransition) {
    ponerTema(nuevo);
    iconoTema();
    return;
  }
  const r = $("#btn-tema").getBoundingClientRect();
  const x = r.left + r.width / 2, y = r.top + r.height / 2;
  // El círculo termina un 10 % más allá de la esquina más lejana, para cubrirla antes del final.
  const radio = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) * 1.1;
  temaEnCurso = true;
  const transicion = document.startViewTransition(() => ponerTema(nuevo));
  transicion.ready.then(() => {
    const opciones = { duration: 460, easing: "cubic-bezier(.6, 0, .3, 1)" };
    document.documentElement.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radio}px at ${x}px ${y}px)`] },
      { ...opciones, pseudoElement: "::view-transition-new(root)" });
    if (nuevo === "oscuro") {
      document.documentElement.animate({ filter: ["brightness(1)", "brightness(.72)"] }, { ...opciones, pseudoElement: "::view-transition-old(root)" });
    }
  }).catch(() => {});
  transicion.finished.then(iconoTema, iconoTema).finally(() => { temaEnCurso = false; });
});

/* ---------------- Ciclo ---------------- */

let primera = true;
async function refrescar() {
  try {
    const e = await api("/api/estado");
    // Idioma: el que esté elegido en Codex (si cambia allí, la app cambia sola).
    if (e.idioma !== idiomaActual || primera) {
      aplicarIdioma(e.idioma);
      actualizarSelectores();
      textoBotonTema();
      $("#version").textContent = t("version", { version: e.version });
      pintarVistas();
      document.body.classList.remove("cargando");
    }
    pintarConfig(e.config, primera);
    pintarComponentes(e.componentes);
    pintarCola(e.cola);
    primera = false;
  } catch {
    /* el servidor puede estar cerrándose */
  }
}

refrescar();
setInterval(refrescar, 700);
const latir = () => api("/api/ping").catch(() => {});
latir();
setInterval(latir, 5000);
$("#enlaces").focus();

/* ---------------- Ventana (solo dentro de la app, no en un navegador) ---------------- */

if (typeof window.caArrastrar === "function") {
  $("#controles").hidden = false;
  const barra = $("#barra");
  const interactivo = "button, a, input, select, textarea";
  barra.addEventListener("mousedown", (ev) => {
    if (ev.button !== 0 || ev.detail > 1 || ev.target.closest(interactivo)) return;
    window.caArrastrar();
  });
  const actualizarMaximizada = async () => {
    const max = await window.caMaximizada();
    document.body.classList.toggle("maximizada", max);
    $("#btn-max").setAttribute("aria-label", t(max ? "restaurar" : "maximizar"));
    $("#btn-max").title = t(max ? "restaurar" : "maximizar");
  };
  barra.addEventListener("dblclick", (ev) => {
    if (!ev.target.closest(interactivo)) window.caMaximizar().then(actualizarMaximizada);
  });
  document.querySelectorAll(".redim").forEach((r) => r.addEventListener("mousedown", (ev) => {
    if (ev.button === 0) window.caRedimensionar(r.dataset.borde);
  }));
  $("#btn-min").addEventListener("click", () => window.caMinimizar());
  $("#btn-max").addEventListener("click", () => window.caMaximizar().then(actualizarMaximizada));
  $("#btn-cerrar").addEventListener("click", () => window.caCerrar());
  window.addEventListener("resize", actualizarMaximizada);
  actualizarMaximizada();
  // Como en macOS: con la ventana en segundo plano, el semáforo se pone gris.
  const actualizarActiva = () => document.body.classList.toggle("inactiva", !document.hasFocus());
  window.addEventListener("focus", actualizarActiva);
  window.addEventListener("blur", actualizarActiva);
  actualizarActiva();
} else {
  document.querySelectorAll(".redim").forEach((r) => r.remove());
}

// Si el servidor no responde, la interfaz se muestra igual (en español).
setTimeout(() => document.body.classList.remove("cargando"), 2000);
