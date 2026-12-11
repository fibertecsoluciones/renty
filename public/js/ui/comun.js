'use strict';
/* Renty · Estado de la interfaz, hojas, avisos y encabezado */

const view = $('#view');
let tab = 'hoy';
let semDia = today();
let calMes = today().slice(0, 7);
let calSel = today();
let filtro = 'Pendientes';
let busca = '';
let sheetDe = null; // id del pedido abierto en la hoja de detalle
let cargaDia = today();
let cargaModo = 'sube';
let cargaOpen = false;
let semOpen = false;

let undoFn = null;
function toast(t, undo) {
  const el = $('#toast'); undoFn = undo || null;
  el.innerHTML = `<span>${esc(t)}</span>${undo ? '<button data-act="deshacer">Deshacer</button>' : ''}`;
  el.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => { el.classList.remove('on'); undoFn = null; }, undo ? 5000 : 2600);
}
function cambiar(id, fn, msg) {
  const p = Store.pedido(id), antes = JSON.stringify(p);
  fn(p); Store.savePedido(p);
  toast(msg, () => { Store.savePedido(JSON.parse(antes)); if ($('#sheet').classList.contains('open')) verPedido(id); else render(); toast('Listo, se deshizo'); });
  if ($('#sheet').classList.contains('open')) verPedido(id); else render();
}

function openSheet(title, body, foot) {
  sheetDe = null;
  $('#sheetBox').innerHTML = `<div class="hd"><button class="icon-btn" data-act="cerrar" aria-label="Cerrar"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M15 5l-7 7 7 7"/></svg></button><h3>${title}</h3></div><div class="bd">${body}</div>${foot ? `<div class="ft">${foot}</div>` : ''}`;
  $('#sheet').classList.add('open');
  $('#sheetBox').scrollTop = 0;
  document.body.style.overflow = 'hidden';
}
function closeSheet() { $('#sheet').classList.remove('open'); document.body.style.overflow = ''; render(); }

let modalFn = null;
function ask(title, text, ok, fn, extra = '') {
  modalFn = fn;
  $('#modalBox').innerHTML = `<h3>${title}</h3><p>${text}</p>${extra}<div class="acts"><button class="btn ghost" data-act="m-no">Cancelar</button><button class="btn pri" data-act="m-si">${ok}</button></div>`;
  $('#modal').classList.add('open');
}
function exito(t, d, p) {
  modalFn = null;
  $('#modalBox').innerHTML = `<div class="okc"><span class="okic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7"/></svg></span><h3>${esc(t)}</h3><p>${esc(d)}</p>
    <a class="btn wa full" href="${esc(waLink(p))}" target="_blank" rel="noopener">${WA_ICON}Mandar por WhatsApp</a>
    <button class="btn ghost full" data-act="m-no" style="margin-top:8px">Ahora no</button></div>`;
  $('#modal').classList.add('open');
}
function closeModal() { $('#modal').classList.remove('open'); modalFn = null; }

function header() {
  const n = Store.negocio;
  $('#hdName').textContent = n.nombre;
  $('#hdSub').textContent = n.giro;
  const lg = $('#hdLogo');
  lg.innerHTML = n.logo ? `<img alt="" src="${esc(n.logo)}">` : logoSvg();
}
const logoSvg = () => `<svg viewBox="0 0 40 40" width="34" height="34"><rect x="7" y="15" width="26" height="4" rx="1" fill="#4f46e5"/><rect x="10" y="19" width="3" height="13" fill="#4f46e5"/><rect x="27" y="19" width="3" height="13" fill="#4f46e5"/><path d="M14 15V6h12v9" fill="none" stroke="#a78bfa" stroke-width="3"/></svg>`;
