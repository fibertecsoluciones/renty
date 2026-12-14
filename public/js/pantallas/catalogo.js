'use strict';
/* Renty · Catálogo: inventario, paquetes y servicios en pestañas */

let catTab = 'inv', catBus = '', pqEd = null;
const MODELOS = ['Plegable', 'Venecia', 'Crossback', 'Tiffany', 'Redonda', 'Tablón', 'Infantil', 'Cubremantel', 'Cinturón y moño'];
const UNIDADES = ['persona', 'mesa', 'tablón', 'mesero', 'servicio'];
// Atajos para agregar lo que no es de bodega (el dueño solo pone el número)
const EXTRAS = [
  {k: 'Meseros', n: 'Meseros', u: 'meseros', precio: 450, tipo: 'personal'},
  {k: 'Refresco', n: 'Refresco', u: 'litros', tipo: 'bebida'},
  {k: 'Hielo', n: 'Hielo', u: 'bolsas', tipo: 'bebida'},
  {k: 'Comida', n: '', u: 'kg', tipo: 'comida'},
  {k: 'Otra cosa', n: '', u: 'piezas', tipo: 'otro'}
];
const esServicio = pq => !pq.piezas.length;

/* ---------- Pantalla ---------- */
function vCatalogo() {
  const paqs = Store.paquetes.filter(x => !esServicio(x)), servs = Store.paquetes.filter(esServicio);
  const tabs = [['inv', 'Inventario', Store.items.length], ['paq', 'Paquetes', paqs.length], ['srv', 'Servicios', servs.length]];
  const nuevo = {inv: ['item-nuevo', 'Nueva pieza'], paq: ['pe-nuevo', 'Nuevo paquete'], srv: ['pe-nuevo-srv', 'Nuevo servicio']}[catTab];
  view.innerHTML = `
  <div class="row" style="justify-content:space-between;margin-top:6px"><h2 style="margin:0">Catálogo</h2><button class="btn pri" data-act="${nuevo[0]}">+ ${nuevo[1]}</button></div>
  <div class="ctabs" role="tablist">${tabs.map(([k, l, n]) => `<button role="tab" aria-selected="${catTab === k}" class="${catTab === k ? 'on' : ''}" data-act="cat-tab" data-t="${k}">${l} <span>${n}</span></button>`).join('')}</div>
  ${catTab === 'inv' ? tablaInventario() : tablaPaquetes(catTab === 'paq' ? paqs : servs)}`;
}

// Inventario: una sola lista con buscador y lo libre hoy al lado
function tablaInventario() {
  const r = rentadoEl(today()), cats = [...new Set(Store.items.map(i => i.cat))];
  const fila = it => { const lib = it.stock - (r[it.id] || 0); return `<tr data-act="item" data-id="${it.id}" data-q="${esc(norm([it.nombre, it.cat, it.modelo, it.color].join(' ')))}" data-g="${esc(it.cat)}" tabindex="0">
    <td><b>${esc(it.nombre)}</b></td>
    <td class="n">${it.stock}</td><td class="n"><span class="lib ${nivel(lib, it.stock)}">${lib}</span></td><td class="n">${money(it.precio)}</td></tr>`; };
  const grupos = cats.map(c => `<tr class="grp" data-g="${esc(c)}"><td colspan="4">${esc(c)}</td></tr>${Store.items.filter(i => i.cat === c).map(fila).join('')}`).join('');
  setTimeout(() => filtrarInv(catBus), 0);
  return `<input id="cBus" type="search" class="bus" value="${esc(catBus)}" placeholder="Buscar: mantel dorado, tiffany, tablón…" aria-label="Buscar en el inventario" autocomplete="off">
  <div class="tblw"><table class="tbl" id="invT"><thead><tr><th>Pieza</th><th class="n">Tienes</th><th class="n">Libres hoy</th><th class="n">Precio</th></tr></thead><tbody>${grupos}</tbody></table></div>
  <p class="sub" id="invVacio" hidden>No hay nada con ese nombre. <button class="chip sm" data-act="item-nuevo">+ Agregarlo</button></p>`;
}
function filtrarInv(q) {
  catBus = q || '';
  const t = document.getElementById('invT'); if (!t) return;
  const ws = norm(catBus).split(/\s+/).filter(Boolean), vis = new Set();
  t.querySelectorAll('tr[data-q]').forEach(tr => { const ok = ws.every(w => tr.dataset.q.includes(w)); tr.hidden = !ok; if (ok) vis.add(tr.dataset.g); });
  t.querySelectorAll('tr.grp').forEach(tr => { tr.hidden = !vis.has(tr.dataset.g); });
  const v = document.getElementById('invVacio'); if (v) v.hidden = vis.size > 0;
}

function tablaPaquetes(lista) {
  if (!lista.length) return `<div class="empty">${catTab === 'paq' ? 'Aún no tienes paquetes' : 'Aún no tienes servicios'}</div>`;
  return `<div class="tblw"><table class="tbl"><thead><tr><th>${catTab === 'paq' ? 'Paquete' : 'Servicio'}</th><th class="n">Precio</th></tr></thead><tbody>
  ${lista.map(pq => `<tr data-act="pe-abrir" data-id="${pq.id}" tabindex="0"><td><b>${esc(pq.nombre)}</b><small class="clamp">${esc((detallePaq(pq) || pq.desc || '').replace(/^Incluye: /, ''))}</small></td>
    <td class="n"><b>${money(pq.precio)}</b><small>${pq.unidad === 'paquete' ? 'precio fijo' : 'por ' + esc(pq.unidad)}</small></td></tr>`).join('')}</tbody></table></div>
  <p class="sub" style="margin-top:10px">${catTab === 'paq' ? 'Cada paquete tiene un precio fijo y aparta de tu bodega lo que incluye.' : 'Los servicios no apartan piezas de bodega (meseros, coffee break).'}</p>`;
}

/* ---------- Pieza de inventario: todo con botones ---------- */
const QUE = [['silla', 'Silla', 'Sillas'], ['mesa', 'Mesa', 'Mesas'], ['mantel', 'Mantel', 'Mantelería'], ['cubre', 'Cubremantel', 'Mantelería'], ['moño', 'Moño', 'Moños'], ['otro', 'Otra cosa', '']];
const TIPOS = {silla: ['Plegable', 'Venecia', 'Tiffany', 'Crossback', 'Infantil'], mesa: ['Redonda', 'Tablón', 'Infantil'], mantel: ['Redonda', 'Tablón', 'Infantil']};
const COLORES = ['Blanco', 'Dorado', 'Rosa', 'Negro', 'Plata'];
let itEd = null;
// "Dorado" → "dorada" para silla y mesa
const colorDe = (c, fem) => { const t = (c || '').toLowerCase(); return fem && /o$/.test(t) ? t.slice(0, -1) + 'a' : t; };
function nombreAuto(e) {
  const c = e.color, t = e.modelo;
  const n = {
    silla: `Silla ${(t || '').toLowerCase() === 'tiffany' ? 'Tiffany' : (t || '').toLowerCase()} ${colorDe(c, true)}`,
    mesa: t === 'Tablón' ? 'Tablón' : `Mesa ${(t || '').toLowerCase()} ${colorDe(c, true)}`,
    mantel: `Mantel ${t === 'Tablón' ? 'para tablón' : t === 'Redonda' ? 'redondo' : (t || '').toLowerCase()} ${colorDe(c)}`,
    cubre: `Cubremantel ${colorDe(c)}`, 'moño': `Moño ${colorDe(c)}`
  }[e.que];
  return n ? n.replace(/\s+/g, ' ').trim() : e.nombre;
}
const queDe = it => { const t = tipoPieza(it); return t || (/cubremantel/i.test(`${it.modelo} ${it.nombre}`) ? 'cubre' : 'otro'); };
function formItem(id) {
  const it = id ? Store.item(id) : null;
  itEd = it ? {id: it.id, nombre: it.nombre, cat: it.cat, modelo: it.modelo || '', color: it.color || '', stock: it.stock, precio: it.precio, repo: it.repo || 0, que: queDe(it)}
    : {id: '', nombre: '', cat: 'Mantelería', modelo: 'Redonda', color: 'Blanco', stock: 10, precio: 50, repo: 0, que: 'mantel'};
  itEd._nom = !!it && itEd.que !== 'otro' && nombreAuto(itEd) !== it.nombre;   // nombre escrito a mano: no se lo cambiamos
  openSheet(id ? 'Editar pieza' : 'Nueva pieza', '<div id="iBody"></div>',
    `<div class="row" style="flex-wrap:nowrap">${id ? `<button class="btn ghost" data-act="item-borrar" data-id="${esc(itEd.id)}">Borrar</button>` : ''}<button class="btn pri" style="flex:1" data-act="item-guardar" data-id="${esc(itEd.id)}">${id ? 'Guardar' : 'Agregar al inventario'}</button></div>`);
  pintarItem();
}
function leerItem() {
  const e = itEd, v = id => document.getElementById(id)?.value;
  if (v('iNom') != null) e.nombre = v('iNom').trim();
  if (v('iTipo') != null) e.modelo = v('iTipo').trim();
  if (v('iCol') != null) e.color = v('iCol').trim();
  if (v('iCat') != null) e.cat = v('iCat').trim();
  if (v('iStock') != null) e.stock = Math.max(0, parseInt(v('iStock'), 10) || 0);
  if (v('iPre') != null) e.precio = Math.max(0, Number(v('iPre')) || 0);
  if (v('iRepo') != null) e.repo = Math.max(0, Number(v('iRepo')) || 0);
}
function pintarItem() {
  const e = itEd, tipos = TIPOS[e.que], otro = e.que === 'otro';
  if (!otro && !e._nom) e.nombre = nombreAuto(e);
  const colores = [...new Set([...COLORES, ...Store.items.filter(i => queDe(i) === e.que).map(i => i.color).filter(Boolean)])];
  const chip = (act, val, on, txt) => `<button class="chip ${on ? 'on' : ''}" data-act="${act}" data-v="${esc(val)}">${esc(txt || val)}</button>`;
  const otrasCats = [...new Set(Store.items.filter(i => queDe(i) === 'otro').map(i => i.cat))];
  $('#iBody').innerHTML = `
    <label>¿Qué es?</label><div class="chips wrap">${QUE.map(([k, l]) => chip('it-que', k, e.que === k, l)).join('')}</div>
    ${tipos ? `<label>${e.que === 'mantel' ? '¿Para qué mesa?' : e.que === 'mesa' ? '¿Qué mesa?' : '¿Qué silla?'}</label><div class="chips wrap">${tipos.map(t => chip('it-tipo', t, e.modelo === t, e.que === 'mantel' && t === 'Redonda' ? 'Redonda' : t)).join('')}${e.que === 'silla' ? `${!tipos.includes(e.modelo) || e._otroT ? `<input id="iTipo" value="${esc(tipos.includes(e.modelo) ? '' : e.modelo)}" placeholder="Otro tipo" style="width:140px;min-height:40px">` : chip('it-otro-t', '', false, '+ Otro')}` : ''}</div>` : ''}
    ${otro ? `<label for="iNom">Nombre</label><input id="iNom" value="${esc(e.nombre)}" placeholder="Ej. Nevera grande">
      <label>¿En qué grupo va?</label><div class="chips wrap">${otrasCats.map(c => chip('it-cat', c, e.cat === c)).join('')}<input id="iCat" value="${esc(otrasCats.includes(e.cat) ? '' : e.cat)}" placeholder="Otro grupo" style="width:140px;min-height:40px"></div>` : ''}
    ${e.que === 'mesa' && e.modelo !== 'Infantil' ? '' : `<label>Color</label><div class="chips wrap">${colores.map(c => chip('it-col', c, e.color === c)).join('')}${!colores.includes(e.color) || e._otroC ? `<input id="iCol" value="${esc(colores.includes(e.color) ? '' : e.color)}" placeholder="Otro color" style="width:130px;min-height:40px">` : chip('it-otro-c', '', false, '+ Otro')}</div>`}
    <div class="g2"><div><label for="iStock">¿Cuántos tienes?</label><div class="step"><button data-act="it-cant" data-d="-1" aria-label="Menos">−</button><input id="iStock" type="number" inputmode="numeric" min="0" value="${e.stock}"><button data-act="it-cant" data-d="1" aria-label="Más">+</button></div></div>
      <div><label for="iPre">Precio por evento</label><input id="iPre" type="number" inputmode="decimal" min="0" value="${e.precio}"></div></div>
    <details class="hrs"><summary>Precio si se daña o se pierde: ${money(e.repo || e.precio * 10)} <span>Cambiar</span></summary><input id="iRepo" type="number" inputmode="decimal" min="0" value="${e.repo || e.precio * 10}"></details>
    ${otro ? '' : `<div class="iprev" id="iPrev">Se guarda como: <b id="iPrevB">${esc(e.nombre || '…')}</b> · <span id="iPrevN">${e.stock}</span> <button class="chip sm" data-act="it-nom">Cambiar nombre</button>${e._nomEd ? `<input id="iNom" value="${esc(e.nombre)}" style="margin-top:8px">` : ''}</div>`}`;
}
function actItem(a, b) {
  if (!itEd || !a.startsWith('it-')) return false;
  leerItem();
  const e = itEd, v = b.dataset.v;
  switch (a) {
    case 'it-que': {
      e.que = v; e._nom = false; e._otroT = e._otroC = false;
      const q = QUE.find(x => x[0] === v);
      e.cat = q[2] || (e.que === 'otro' ? '' : e.cat);
      e.modelo = TIPOS[v] ? TIPOS[v][0] : v === 'cubre' ? 'Cubremantel' : v === 'moño' ? 'Cinturón y moño' : '';
      if (v === 'otro') { e.nombre = ''; e.color = ''; }
      if (v === 'mesa') e.color = '';
      else if (!e.color && v !== 'otro') e.color = 'Blanco';
      break; }
    case 'it-tipo': e.modelo = v; e._otroT = false; if (e.que === 'mesa') e.color = v === 'Infantil' ? 'Colores' : ''; break;
    case 'it-otro-t': e._otroT = true; e.modelo = ''; break;
    case 'it-col': e.color = v; e._otroC = false; break;
    case 'it-otro-c': e._otroC = true; e.color = ''; break;
    case 'it-cat': e.cat = v; break;
    case 'it-cant': e.stock = Math.max(0, e.stock + Number(b.dataset.d) * (e.stock >= 20 ? 10 : 1)); break;
    case 'it-nom': e._nomEd = true; e._nom = true; break;
    default: return false;
  }
  pintarItem();
  if (a === 'it-otro-t') document.getElementById('iTipo')?.focus();
  if (a === 'it-otro-c') document.getElementById('iCol')?.focus();
  if (a === 'it-nom') document.getElementById('iNom')?.focus();
  return true;
}
// Al escribir: el nombre que se guardará se actualiza solo
function onItemInput(e) {
  if (!itEd || !document.getElementById('iBody')) return;
  const id = e.target.id;
  if (id === 'iNom') { itEd._nom = true; return; }
  leerItem();
  if (itEd.que !== 'otro' && !itEd._nom) itEd.nombre = nombreAuto(itEd);
  const pb = document.getElementById('iPrevB'), pn = document.getElementById('iPrevN');
  if (pb) pb.textContent = itEd.nombre || '…';
  if (pn) pn.textContent = itEd.stock;
}
function datosItem() {
  leerItem();
  const e = itEd;
  if (e.que !== 'otro' && !e._nom) e.nombre = nombreAuto(e);
  return {id: e.id || null, nombre: e.nombre, cat: e.cat || 'Otros', modelo: e.modelo, color: e.color, stock: e.stock, precio: e.precio, repo: e.repo || e.precio * 10};
}

/* ---------- Armar un paquete: como un pedido de ejemplo ---------- */
// Se guarda por unidad (por persona), pero el dueño lo ve y lo escribe "para 100 personas"
const baseDe = u => (u === 'persona' && pqEd?._servicio ? 100 : 1);
const ejemploDe = u => (u === 'persona' ? 100 : 10);
const eligeSolo = it => /silla|mesa|mantel|moño/i.test(it?.cat || '');   // tipo de mesa y su mantel, tipo de silla y su moño se escogen al cotizar
function abrirPaquete(id, servicio) {
  const pq = id ? Store.paquete(id) : null;
  const e = pq ? JSON.parse(JSON.stringify(pq)) : {id: '', nombre: '', cat: servicio ? 'Servicios' : 'Paquetes', unidad: servicio ? 'servicio' : 'persona', precio: 0, desc: '', opciones: [], incluye: [], piezas: [], extras: []};
  e._servicio = servicio || (pq && !pq.piezas.length && catTab === 'srv');
  if (!e._servicio) e.unidad = 'paquete';   // paquete = un precio fijo por todo lo que incluye
  // Renglones: piezas de bodega y extras, con su cantidad por unidad (c)
  e.rows = [...e.piezas.map(p => ({item: p.item, c: p.cant})), ...e.extras.map(x => ({n: x.n, u: x.u, c: x.a / x.b, precio: x.precio, tipo: x.tipo}))];
  pqEd = e;
  pintarPaquete();
}
function pintarPaquete() {
  const e = pqEd, u = e.unidad, N = baseDe(u);
  const usados = new Set(e.rows.filter(r => r.item).map(r => r.item));
  const cats = [...new Set(Store.items.map(i => i.cat))];
  const fila = (r, k) => {
    const it = r.item ? Store.item(r.item) : null, v = Math.round(r.c * N * 100) / 100;
    const nombre = it ? `<b>${esc(it.nombre)}</b>` : (r.tipo === 'comida' || r.tipo === 'otro') ? `<input id="rn-${k}" value="${esc(r.n)}" placeholder="${r.tipo === 'comida' ? 'Platillo, ej. Barbacoa de res' : '¿Qué? Ej. Servilletas'}">` : `<b>${esc(r.n)}</b>`;
    return `<div class="lr"><div class="ln">${nombre}<small>${it ? (eligeSolo(it) ? ({silla: 'De bodega · el tipo de silla se escoge al cotizar', mesa: 'De bodega · el tipo de mesa se escoge al cotizar'}[tipoPieza(it)] || 'De bodega · el color se escoge al cotizar') : 'De bodega') : esc(r.u)}</small></div>
      <div class="step"><button data-act="pe-menos" data-k="${k}" aria-label="Menos">−</button><input id="rc-${k}" type="number" inputmode="decimal" min="0" step="any" value="${v || ''}" placeholder="0" aria-label="Cantidad"><button data-act="pe-mas" data-k="${k}" aria-label="Más">+</button></div>
      <button class="icon-btn sm" data-act="pe-quitar" data-k="${k}" aria-label="Quitar">✕</button></div>`;
  };
  openSheet(e.id ? 'Editar ' + esc(e.nombre) : e._servicio ? 'Nuevo servicio' : 'Nuevo paquete', `
    <label for="pe-nom">Nombre</label><input id="pe-nom" value="${esc(e.nombre)}" placeholder="${e._servicio ? 'Ej. Mesero independiente' : 'Ej. Banquete de un tiempo'}">
    <label for="pe-pre">Precio</label><div class="frs"><input id="pe-pre" type="number" inputmode="decimal" min="0" value="${e.precio || ''}" placeholder="0" style="width:120px">${e._servicio ? '<span>por</span>' : ''}
      ${e._servicio ? ['persona', 'mesero', 'servicio', 'hora'].map(x => `<button class="chip sm ${u === x ? 'on' : ''}" data-act="pe-uni" data-u="${x}">${x}</button>`).join('') : '<span>por todo el paquete</span>'}</div>
    ${e._servicio ? '<div class="ej" id="pe-ej"></div>' : ''}
    ${e._servicio ? '' : `
    <h3 class="sec" style="margin-top:22px">¿Qué incluye?</h3>
    <div class="lrs">${e.rows.map(fila).join('') || '<p class="sub" style="padding:8px 0">Agrega lo que lleva este paquete.</p>'}</div>
    <select id="pe-add" aria-label="Agregar de tu bodega" style="margin-top:10px"><option value="">+ Agregar de mi bodega…</option>${cats.map(c => `<optgroup label="${esc(c)}">${Store.items.filter(i => i.cat === c && !usados.has(i.id)).map(i => `<option value="${i.id}">${esc(i.nombre)}</option>`).join('')}</optgroup>`).join('')}</select>
    <div class="chips wrap" style="margin-top:8px">${EXTRAS.map(x => `<button class="chip sm" data-act="pe-extra" data-k="${x.k}">+ ${x.k}</button>`).join('')}</div>
    <p class="sub" style="margin-top:12px">Al cotizar se aparta esto de tu bodega. El precio y las cantidades se pueden cambiar en cada pedido.</p>`}`,
    `<div class="row" style="flex-wrap:nowrap">${e.id ? `<button class="btn ghost" data-act="pe-borrar" data-id="${e.id}">Borrar</button>` : ''}<button class="btn pri" style="flex:1" data-act="pe-guardar">Guardar</button></div>`);
  vistaPrevia();
}
function leerPaquete() {
  const e = pqEd, v = id => document.getElementById(id)?.value;
  if (v('pe-nom') == null) return;
  e.nombre = v('pe-nom').trim(); e.precio = Math.max(0, Number(v('pe-pre')) || 0);
  const N = baseDe(e.unidad);
  e.rows.forEach((r, k) => {
    if (v('rc-' + k) != null) r.c = Math.max(0, Number(v('rc-' + k)) || 0) / N;
    if (v('rn-' + k) != null) r.n = v('rn-' + k).trim();
  });
}
// "Ejemplo: 100 personas × $260 = $26,000"
function vistaPrevia() {
  const e = pqEd, el = document.getElementById('pe-ej'); if (!el) return;
  const n = ejemploDe(e.unidad);
  el.innerHTML = e.precio ? `Ejemplo: si son <b>${n} ${esc(plural(e.unidad))}</b>, cobras ${n} × ${money(e.precio)} = <b>${money(n * e.precio)}</b>` : `Escribe cuánto cobras por cada ${esc(e.unidad)}.`;
}
function actCatalogo(a, b, id) {
  if (actItem(a, b)) return true;
  const k = Number(b.dataset.k);
  switch (a) {
    case 'cat-tab': catTab = b.dataset.t; render(); return true;
    case 'pe-abrir': abrirPaquete(id, catTab === 'srv'); return true;
    case 'pe-nuevo': abrirPaquete('', false); return true;
    case 'pe-nuevo-srv': abrirPaquete('', true); return true;
  }
  if (!pqEd || !a.startsWith('pe-')) return false;
  leerPaquete();
  const e = pqEd, N = baseDe(e.unidad);
  switch (a) {
    case 'pe-uni': e.unidad = b.dataset.u; break;
    case 'pe-mas': case 'pe-menos': { const r = e.rows[k], v = Math.round(r.c * N * 100) / 100; r.c = Math.max(0, v + (a === 'pe-mas' ? 1 : -1)) / N; const el = document.getElementById('rc-' + k); if (el) el.value = Math.round(r.c * N * 100) / 100 || ''; return true; }
    case 'pe-quitar': e.rows.splice(k, 1); break;
    case 'pe-extra': {
      const x = EXTRAS.find(y => y.k === b.dataset.k);
      if (x.n && e.rows.some(r => r.n === x.n)) { toast(`${x.n} ya está en la lista`); return true; }
      e.rows.push({n: x.n, u: x.u, c: 0, precio: x.precio || 0, tipo: x.tipo});
      pintarPaquete(); document.getElementById('rc-' + (e.rows.length - 1))?.focus(); return true;
    }
    case 'pe-borrar': ask('Borrar del catálogo', 'Deja de aparecer al cotizar. Los pedidos que ya lo tienen no cambian.', 'Borrar', () => Store.borrarPaquete(id).then(() => { toast('Borrado del catálogo'); pqEd = null; closeSheet(); }).catch(err => toast(err.message))); return true;
    case 'pe-guardar': guardarPaqueteEd(b); return true;
    default: return false;
  }
  pintarPaquete();
  return true;
}
async function guardarPaqueteEd(btn) {
  const e = pqEd, N = baseDe(e.unidad);
  if (!e.nombre) { toast('Escribe el nombre'); document.getElementById('pe-nom')?.focus(); return; }
  if (!e.precio) { toast('Escribe el precio'); document.getElementById('pe-pre')?.focus(); return; }
  const piezas = e.rows.filter(r => r.item && r.c > 0).map(r => ({item: r.item, cant: Math.round(r.c * 10000) / 10000, elegible: eligeSolo(Store.item(r.item))}));
  const extras = e.rows.filter(r => !r.item && r.n && r.c > 0).map(r => ({n: r.n, u: r.u, a: Math.round(r.c * N * 100) / 100, b: N, precio: r.precio || 0, tipo: r.tipo || 'otro'}));
  const cat = e.cat === 'Paquetes' || e.cat === 'Servicios' ? (piezas.length ? 'Paquetes' : 'Servicios') : e.cat;
  btn.disabled = true;
  try {
    await Store.savePaquete({id: e.id || null, nombre: e.nombre, cat, unidad: e.unidad, precio: e.precio, desc: e.desc, opciones: e.opciones, incluye: e.incluye, extras, piezas});
    toast(e._servicio ? 'Servicio guardado' : 'Paquete guardado'); pqEd = null; closeSheet();
  } catch (err) { btn.disabled = false; toast(err.message); }
}
// Escribir el precio actualiza el ejemplo; elegir algo de bodega lo agrega a la lista
$('#sheetBox').addEventListener('input', ev => { if (pqEd && /^(pe-|rc-|rn-)/.test(ev.target.id || '')) { leerPaquete(); vistaPrevia(); } });
$('#sheetBox').addEventListener('change', ev => {
  if (!pqEd || ev.target.id !== 'pe-add' || !ev.target.value) return;
  leerPaquete();
  const it = Store.item(ev.target.value), N = baseDe(pqEd.unidad);
  pqEd.rows.push({item: it.id, c: (pqEd.unidad !== 'persona' ? 1 : /silla|loza|cristal|moño|funda/i.test(it.cat + it.nombre) ? N : /mesa|mantel/i.test(it.cat) ? 10 : 1) / N});
  pintarPaquete();
});
