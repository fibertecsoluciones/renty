'use strict';
/* Renty · Catálogo: inventario, paquetes y servicios en pestañas */

let catTab = 'inv', catCat = '', pqEd = null;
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

function tablaInventario() {
  const r = rentadoEl(today()), cats = [...new Set(Store.items.map(i => i.cat))];
  if (catCat && !cats.includes(catCat)) catCat = '';
  const fila = it => { const lib = it.stock - (r[it.id] || 0); return `<tr data-act="item" data-id="${it.id}" tabindex="0">
    <td><b>${esc(it.nombre)}</b>${it.modelo || it.color ? `<small>${esc([it.modelo, it.color].filter(Boolean).join(' · '))}</small>` : ''}</td>
    <td class="n">${it.stock}</td><td class="n"><span class="lib ${nivel(lib, it.stock)}">${lib}</span></td><td class="n">${money(it.precio)}</td></tr>`; };
  const grupos = (catCat ? [catCat] : cats).map(c => `${catCat ? '' : `<tr class="grp"><td colspan="4">${esc(c)}</td></tr>`}${Store.items.filter(i => i.cat === c).map(fila).join('')}`).join('');
  return `<div class="pills">${['', ...cats].map(c => `<button class="${catCat === c ? 'on' : ''}" data-act="cat-cat" data-c="${esc(c)}">${c ? esc(c) : 'Todo'}</button>`).join('')}</div>
  <div class="tblw"><table class="tbl"><thead><tr><th>Pieza</th><th class="n">Tienes</th><th class="n">Libres hoy</th><th class="n">Precio</th></tr></thead><tbody>${grupos}</tbody></table></div>
  <p class="sub" style="margin-top:10px">Registra cada tipo y color por separado (Tiffany dorada, Tiffany blanca) para saber cuántas te quedan libres de cada una.</p>`;
}

function tablaPaquetes(lista) {
  if (!lista.length) return `<div class="empty">${catTab === 'paq' ? 'Aún no tienes paquetes' : 'Aún no tienes servicios'}</div>`;
  return `<div class="tblw"><table class="tbl"><thead><tr><th>${catTab === 'paq' ? 'Paquete' : 'Servicio'}</th><th class="n">Precio</th></tr></thead><tbody>
  ${lista.map(pq => `<tr data-act="pe-abrir" data-id="${pq.id}" tabindex="0"><td><b>${esc(pq.nombre)}</b><small class="clamp">${esc((detallePaq(pq) || pq.desc || '').replace(/^Incluye: /, ''))}</small></td>
    <td class="n"><b>${money(pq.precio)}</b><small>${pq.unidad === 'paquete' ? 'precio fijo' : 'por ' + esc(pq.unidad)}</small></td></tr>`).join('')}</tbody></table></div>
  <p class="sub" style="margin-top:10px">${catTab === 'paq' ? 'Cada paquete tiene un precio fijo y aparta de tu bodega lo que incluye.' : 'Los servicios no apartan piezas de bodega (meseros, coffee break).'}</p>`;
}

/* ---------- Pieza de inventario ---------- */
function formItem(id) {
  const it = id ? Store.item(id) : {id: '', nombre: '', cat: catCat || 'Sillas', modelo: '', color: '', stock: 0, precio: 0, repo: 0};
  const cats = [...new Set(Store.items.map(i => i.cat))];
  const colores = [...new Set(Store.items.map(i => i.color).filter(Boolean))];
  openSheet(id ? 'Editar pieza' : 'Nueva pieza', `
    <label for="iNom">Nombre</label><input id="iNom" value="${esc(it.nombre)}" placeholder="Ej. Silla Tiffany dorada">
    <label for="iCat">Categoría</label><input id="iCat" list="catList" value="${esc(it.cat)}"><datalist id="catList">${cats.map(c => `<option value="${esc(c)}">`).join('')}</datalist>
    <div class="g2"><div><label for="iMod">${/mantel/i.test(it.cat) ? '¿Para qué mesa?' : 'Tipo o modelo'}</label><input id="iMod" list="modList" value="${esc(it.modelo || '')}" placeholder="Ej. Tiffany"><datalist id="modList">${MODELOS.map(c => `<option value="${esc(c)}">`).join('')}</datalist></div>
    <div><label for="iCol">Color</label><input id="iCol" list="colList" value="${esc(it.color || '')}" placeholder="Ej. Dorado"><datalist id="colList">${colores.map(c => `<option value="${esc(c)}">`).join('')}</datalist></div></div>
    <div class="g2"><div><label for="iStock">Cuántas tienes</label><input id="iStock" type="number" inputmode="numeric" min="0" value="${it.stock}"></div>
    <div><label for="iPre">Precio por evento</label><input id="iPre" type="number" inputmode="decimal" min="0" step="0.5" value="${it.precio}"></div></div>
    <label for="iRepo">Precio de reposición (si se daña o se pierde)</label><input id="iRepo" type="number" inputmode="decimal" min="0" value="${it.repo || it.precio * 10}">`,
    `<button class="btn pri full" data-act="item-guardar" data-id="${esc(it.id)}">Guardar pieza</button>`);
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
    `<div class="row" style="flex-wrap:nowrap">${e.id ? `<button class="btn ghost" data-act="pe-borrar" data-id="${e.id}">Quitar</button>` : ''}<button class="btn pri" style="flex:1" data-act="pe-guardar">Guardar</button></div>`);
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
  const k = Number(b.dataset.k);
  switch (a) {
    case 'cat-tab': catTab = b.dataset.t; render(); return true;
    case 'cat-cat': catCat = b.dataset.c; render(); return true;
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
    case 'pe-borrar': ask('Quitar del catálogo', 'Deja de aparecer al cotizar. Los pedidos que ya lo tienen no cambian.', 'Quitar', () => Store.borrarPaquete(id).then(() => { toast('Quitado del catálogo'); pqEd = null; closeSheet(); }).catch(err => toast(err.message))); return true;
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
