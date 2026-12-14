'use strict';
/* Renty · Catálogo: inventario, paquetes y servicios en pestañas */

let catTab = 'inv', catCat = '', pqEd = null;
const MODELOS = ['Plegable', 'Venecia', 'Crossback', 'Tiffany', 'Redonda', 'Tablón', 'Infantil'];
const UNIDADES = ['persona', 'mesa', 'tablón', 'mesero', 'servicio'];
// Extras listos para prender con un toque (el encargado solo ajusta números)
const EXTRAS = [
  {k: 'Meseros', n: 'Meseros', u: 'meseros', a: 1, b: 25, precio: 450, tipo: 'personal'},
  {k: 'Refresco', n: 'Refresco', u: 'litros', a: 1, b: 2, precio: 0, tipo: 'bebida'},
  {k: 'Hielo', n: 'Hielo', u: 'bolsas', a: 1, b: 10, precio: 0, tipo: 'bebida'},
  {k: 'Comida', tipo: 'comida'},
  {k: 'Montaje', inc: 'Montaje y atención durante el evento'},
  {k: 'Otro', n: '', u: 'piezas', a: 1, b: 1, precio: 0, tipo: 'otro'}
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
    <td class="n"><b>${money(pq.precio)}</b><small>por ${esc(pq.unidad)}</small></td></tr>`).join('')}</tbody></table></div>
  <p class="sub" style="margin-top:10px">${catTab === 'paq' ? 'Un paquete aparta sus piezas de bodega solo, según cuántas personas sean.' : 'Los servicios no apartan piezas de bodega (meseros, coffee break).'}</p>`;
}

/* ---------- Pieza de inventario ---------- */
function formItem(id) {
  const it = id ? Store.item(id) : {id: '', nombre: '', cat: catCat || 'Sillas', modelo: '', color: '', stock: 0, precio: 0, repo: 0};
  const cats = [...new Set(Store.items.map(i => i.cat))];
  const colores = [...new Set(Store.items.map(i => i.color).filter(Boolean))];
  openSheet(id ? 'Editar pieza' : 'Nueva pieza', `
    <label for="iNom">Nombre</label><input id="iNom" value="${esc(it.nombre)}" placeholder="Ej. Silla Tiffany dorada">
    <label for="iCat">Categoría</label><input id="iCat" list="catList" value="${esc(it.cat)}"><datalist id="catList">${cats.map(c => `<option value="${esc(c)}">`).join('')}</datalist>
    <div class="g2"><div><label for="iMod">Tipo o modelo</label><input id="iMod" list="modList" value="${esc(it.modelo || '')}" placeholder="Ej. Tiffany"><datalist id="modList">${MODELOS.map(c => `<option value="${esc(c)}">`).join('')}</datalist></div>
    <div><label for="iCol">Color</label><input id="iCol" list="colList" value="${esc(it.color || '')}" placeholder="Ej. Dorado"><datalist id="colList">${colores.map(c => `<option value="${esc(c)}">`).join('')}</datalist></div></div>
    <div class="g2"><div><label for="iStock">Cuántas tienes</label><input id="iStock" type="number" inputmode="numeric" min="0" value="${it.stock}"></div>
    <div><label for="iPre">Precio por evento</label><input id="iPre" type="number" inputmode="decimal" min="0" step="0.5" value="${it.precio}"></div></div>
    <label for="iRepo">Precio de reposición (si se daña o se pierde)</label><input id="iRepo" type="number" inputmode="decimal" min="0" value="${it.repo || it.precio * 10}">`,
    `<button class="btn pri full" data-act="item-guardar" data-id="${esc(it.id)}">Guardar pieza</button>`);
}

/* ---------- Armar un paquete en 3 pasos ---------- */
function abrirPaquete(id, servicio, copia) {
  const pq = id ? Store.paquete(id) : null;
  pqEd = pq ? JSON.parse(JSON.stringify(pq)) : {id: '', nombre: '', cat: servicio ? 'Servicios' : 'Paquetes', unidad: servicio ? 'servicio' : 'persona', precio: 0, desc: '', opciones: [], incluye: [], piezas: [], extras: []};
  if (copia) { pqEd.id = ''; pqEd.nombre += ' (copia)'; }
  pintarPaquete();
}
const modoFrase = c => (c._otra ? 'otra' : c.cant === 1 ? 'u1' : c.cant === 0.1 ? 'c10' : c.cant === 0.04 ? 'c25' : 'otra');
function pintarPaquete() {
  const e = pqEd, u = e.unidad, U = plural(u), persona = u === 'persona';
  const cats = [...new Set(Store.items.map(i => i.cat))];
  const usados = new Set(e.piezas.map(c => c.item));
  const comida = e.extras.filter(x => x.tipo === 'comida');
  const on = k => (k === 'Comida' ? comida.length > 0 : k === 'Montaje' ? e.incluye.includes(EXTRAS[4].inc) : k === 'Otro' ? e.extras.some(x => x.tipo === 'otro') : e.extras.some(x => x.n === k));
  const frases = persona ? [['u1', `1 por persona`], ['c10', '1 cada 10'], ['c25', '1 cada 25'], ['otra', 'Otra']] : [['u1', `1 por ${u}`], ['otra', 'Otra']];
  const extraFila = (x, k) => x.tipo === 'comida' ? '' : `<div class="exr">
      ${x.tipo === 'otro' ? `<input id="ex-n-${k}" value="${esc(x.n)}" placeholder="¿Qué? Ej. Servilletas" style="margin-bottom:6px">` : `<b>${esc(x.n)}</b>`}
      <div class="frs"><input id="ex-a-${k}" type="number" inputmode="decimal" min="0" step="any" value="${num(x.a)}" aria-label="Cantidad"><input id="ex-u-${k}" value="${esc(x.u)}" aria-label="Medida" style="width:96px"><span>cada</span><input id="ex-b-${k}" type="number" inputmode="decimal" min="1" step="any" value="${num(x.b)}" aria-label="Cada cuántas"><span>${esc(U)}</span></div>
      ${x.tipo === 'personal' || x.precio > 0 ? `<div class="frs"><span>Si piden más, cada uno cuesta</span><input id="ex-p-${k}" type="number" inputmode="decimal" min="0" value="${x.precio || 0}" aria-label="Precio de cada uno de más" style="width:96px"></div>` : ''}
    </div>`;
  openSheet(e.id ? 'Editar ' + esc(e.nombre) : esServicio(e) && u === 'servicio' ? 'Nuevo servicio' : 'Nuevo paquete', `
    <div class="secn"><i>1</i><b>Nombre y precio</b></div>
    <label for="pe-nom">Nombre</label><input id="pe-nom" value="${esc(e.nombre)}" placeholder="Ej. Banquete completo">
    <label for="pe-pre">Precio</label><div class="frs"><input id="pe-pre" type="number" inputmode="decimal" min="0" value="${e.precio || ''}" placeholder="0" style="width:120px"><span>por</span>
      ${UNIDADES.map(x => `<button class="chip ${u === x ? 'on' : ''}" data-act="pe-uni" data-u="${x}">${x}</button>`).join('')}</div>

    <div class="secn"><i>2</i><b>¿Qué lleva de tu bodega?</b><small>Se aparta solo al cotizar</small></div>
    ${e.piezas.map((c, k) => { const it = Store.item(c.item) || {}, m = modoFrase(c), hay = Store.items.filter(x => x.cat === it.cat).length > 1;
      return `<div class="pzr"><div class="row" style="justify-content:space-between;flex-wrap:nowrap"><b>${esc(it.nombre || 'Pieza')}</b><button class="icon-btn sm" data-act="pe-pz-quitar" data-k="${k}" aria-label="Quitar ${esc(it.nombre)}">✕</button></div>
        <div class="chips wrap">${frases.map(([f, l]) => `<button class="chip sm ${m === f ? 'on' : ''}" data-act="pe-frase" data-k="${k}" data-f="${f}">${l}</button>`).join('')}</div>
        ${m === 'otra' ? `<div class="frs"><input id="pz-a-${k}" type="number" inputmode="decimal" min="0" step="any" value="${c.cant >= 1 ? num(c.cant) : 1}" aria-label="Cuántas"><span>cada</span><input id="pz-b-${k}" type="number" inputmode="decimal" min="1" step="any" value="${c.cant >= 1 ? 1 : Math.round(1 / c.cant)}" aria-label="Cada cuántas"><span>${esc(U)}</span></div>` : ''}
        ${hay ? `<label class="tog"><input type="checkbox" data-act="pe-eleg" data-k="${k}" ${c.elegible ? 'checked' : ''}> Al cotizar se escoge modelo y color</label>` : ''}</div>`; }).join('') || `<p class="sub">${u === 'servicio' || u === 'mesero' ? 'Nada. Un servicio no aparta piezas.' : 'Todavía no lleva nada.'}</p>`}
    <select id="pe-add" aria-label="Agregar pieza de tu bodega"><option value="">+ Agregar pieza de tu bodega…</option>${cats.map(c => `<optgroup label="${esc(c)}">${Store.items.filter(i => i.cat === c && !usados.has(i.id)).map(i => `<option value="${i.id}">${esc(i.nombre)}</option>`).join('')}</optgroup>`).join('')}</select>

    <div class="secn"><i>3</i><b>¿Qué más incluye?</b><small>Prende lo que lleva y ajusta la cantidad</small></div>
    <div class="tgs">${EXTRAS.map(x => `<button class="tg ${on(x.k) ? 'on' : ''}" data-act="pe-ex" data-k="${x.k}" aria-pressed="${on(x.k)}">${on(x.k) ? '✓ ' : ''}${x.k}</button>`).join('')}</div>
    ${e.extras.map(extraFila).join('')}
    ${comida.length ? `<div class="exr"><b>Comida</b><small class="sub" style="display:block">Lo que se sirve y cuánto por ${esc(u)}</small>
      ${e.extras.map((x, k) => x.tipo !== 'comida' ? '' : `<div class="frs"><input id="ex-n-${k}" value="${esc(x.n)}" placeholder="Platillo, ej. Barbacoa de res" style="flex:1;min-width:140px">${x.u === 'kg' ? `<input id="ex-g-${k}" type="number" inputmode="numeric" min="0" value="${Math.round(x.a / x.b * 1000)}" aria-label="Gramos" style="width:84px"><span>g</span>` : `<input id="ex-a-${k}" type="number" inputmode="decimal" min="0" step="any" value="${num(x.a / x.b)}" style="width:84px"><span>${esc(x.u)}</span>`}<button class="icon-btn sm" data-act="pe-ex-quitar" data-k="${k}" aria-label="Quitar platillo">✕</button></div>`).join('')}
      <button class="btn ghost" data-act="pe-platillo" style="margin-top:8px">+ Agregar platillo</button></div>` : ''}

    <div class="prev" id="pe-prev"></div>
    <details class="hrs"><summary>Más opciones <span>Categoría, frase y opciones a elegir</span></summary>
      <label for="pe-cat">Categoría</label><input id="pe-cat" list="pcatList" value="${esc(e.cat)}"><datalist id="pcatList">${[...new Set(Store.paquetes.map(x => x.cat))].map(c => `<option value="${esc(c)}">`).join('')}</datalist>
      <label for="pe-des">Frase corta para la nota</label><input id="pe-des" value="${esc(e.desc || '')}" placeholder="Ej. Tú disfruta tu evento, nosotros nos encargamos del resto">
      <label for="pe-op">El cliente elige una (una por renglón, opcional)</label><textarea id="pe-op" rows="2" style="min-height:70px">${esc(e.opciones.join('\n'))}</textarea></details>`,
    `<div class="row" style="flex-wrap:nowrap">${e.id ? `<button class="btn ghost" data-act="pe-copiar">Copiar</button><button class="btn ghost" data-act="pe-borrar" data-id="${e.id}">Quitar</button>` : ''}<button class="btn pri" style="flex:1" data-act="pe-guardar">Guardar</button></div>`);
  vistaPrevia();
}
// Lee lo que el encargado escribió sin volver a pintar
function leerPaquete() {
  const e = pqEd, v = id => document.getElementById(id)?.value;
  if (v('pe-nom') == null) return;
  e.nombre = v('pe-nom').trim(); e.precio = Math.max(0, Number(v('pe-pre')) || 0);
  e.cat = (v('pe-cat') || '').trim() || e.cat; e.desc = (v('pe-des') || '').trim();
  e.opciones = (v('pe-op') || '').split('\n').map(x => x.trim()).filter(Boolean);
  e.piezas.forEach((c, k) => { if (v('pz-a-' + k) != null) { const a = Number(v('pz-a-' + k)) || 0, b = Number(v('pz-b-' + k)) || 1; c.cant = Math.round(a / b * 10000) / 10000; } });
  e.extras.forEach((x, k) => {
    if (v('ex-n-' + k) != null) x.n = v('ex-n-' + k).trim();
    if (v('ex-g-' + k) != null) { x.a = (Number(v('ex-g-' + k)) || 0) / 1000; x.b = 1; }
    if (v('ex-a-' + k) != null) x.a = Number(v('ex-a-' + k)) || 0;
    if (v('ex-b-' + k) != null) x.b = Number(v('ex-b-' + k)) || 1;
    if (v('ex-u-' + k) != null) x.u = v('ex-u-' + k).trim();
    if (v('ex-p-' + k) != null) x.precio = Math.max(0, Number(v('ex-p-' + k)) || 0);
  });
}
// "Ejemplo para 100 personas": lo que apartaría y lo que cobraría
function vistaPrevia() {
  const e = pqEd, el = document.getElementById('pe-prev'); if (!el) return;
  const N = e.unidad === 'persona' ? 100 : 10;
  const pz = e.piezas.map(c => `${Math.ceil(N * c.cant - 1e-9)} ${Store.item(c.item)?.nombre || ''}`);
  const ex = e.extras.filter(x => x.n && x.a > 0).map(x => { const c = redondeaExtra(N * x.a / x.b, x.u); return `${num(c)} ${medida(c, x.u)} de ${x.n.toLowerCase()}`.replace(/^(\d+) meseros? de meseros$/, (m, n) => `${n} mesero${n === '1' ? '' : 's'}`); });
  el.innerHTML = `<b>Así queda para ${N} ${esc(plural(e.unidad))}</b>${pz.length ? `<div><span>Se aparta</span>${esc(pz.join(', '))}</div>` : ''}${ex.length ? `<div><span>Incluye</span>${esc(ex.join(', '))}</div>` : ''}<div class="big"><span>Cobras</span>${money(N * e.precio)}</div>`;
}
function actCatalogo(a, b, id) {
  const k = Number(b.dataset.k);
  switch (a) {
    case 'cat-tab': catTab = b.dataset.t; render(); return true;
    case 'cat-cat': catCat = b.dataset.c; render(); return true;
    case 'pe-abrir': abrirPaquete(id); return true;
    case 'pe-nuevo': abrirPaquete('', false); return true;
    case 'pe-nuevo-srv': abrirPaquete('', true); return true;
  }
  if (!pqEd || !a.startsWith('pe-')) return false;
  leerPaquete();
  const e = pqEd;
  switch (a) {
    case 'pe-uni': e.unidad = b.dataset.u; break;
    case 'pe-pz-quitar': e.piezas.splice(k, 1); break;
    case 'pe-frase': { const c = e.piezas[k], f = b.dataset.f; c._otra = f === 'otra'; if (f !== 'otra') c.cant = {u1: 1, c10: 0.1, c25: 0.04}[f]; break; }
    case 'pe-eleg': e.piezas[k].elegible = b.checked; return true;
    case 'pe-ex': {
      const x = EXTRAS.find(y => y.k === b.dataset.k);
      if (x.k === 'Montaje') e.incluye = e.incluye.includes(x.inc) ? e.incluye.filter(y => y !== x.inc) : [...e.incluye, x.inc];
      else if (x.k === 'Comida') e.extras = e.extras.some(y => y.tipo === 'comida') ? e.extras.filter(y => y.tipo !== 'comida') : [...e.extras, {n: '', u: 'kg', a: 0.25, b: 1, precio: 0, tipo: 'comida'}];
      else if (x.k === 'Otro') e.extras.push({n: x.n, u: x.u, a: x.a, b: x.b, precio: 0, tipo: 'otro'});
      else e.extras = e.extras.some(y => y.n === x.n) ? e.extras.filter(y => y.n !== x.n) : [...e.extras, {n: x.n, u: x.u, a: x.a, b: x.b, precio: x.precio, tipo: x.tipo}];
      break;
    }
    case 'pe-platillo': e.extras.push({n: '', u: 'kg', a: 0.15, b: 1, precio: 0, tipo: 'comida'}); break;
    case 'pe-ex-quitar': e.extras.splice(k, 1); break;
    case 'pe-copiar': e.id = ''; e.nombre += ' (copia)'; toast('Copia lista: cámbiale lo que quieras y guarda'); break;
    case 'pe-borrar': ask('Quitar paquete', 'Deja de aparecer al cotizar. Los pedidos que ya lo tienen no cambian.', 'Quitar', () => Store.borrarPaquete(id).then(() => { toast('Quitado del catálogo'); pqEd = null; closeSheet(); }).catch(err => toast(err.message))); return true;
    case 'pe-guardar': guardarPaqueteEd(b); return true;
    default: return false;
  }
  pintarPaquete();
  return true;
}
async function guardarPaqueteEd(btn) {
  const e = pqEd;
  if (!e.nombre) { toast('Escribe el nombre'); document.getElementById('pe-nom')?.focus(); return; }
  if (!e.precio) { toast('Escribe el precio'); document.getElementById('pe-pre')?.focus(); return; }
  const extras = e.extras.filter(x => x.n && x.a > 0).map(x => ({n: x.n, u: x.u, a: x.a, b: x.b, precio: x.precio || 0, tipo: x.tipo}));
  const piezas = e.piezas.filter(c => c.cant > 0).map(c => ({item: c.item, cant: c.cant, elegible: !!c.elegible}));
  const cat = e.cat === 'Paquetes' || e.cat === 'Servicios' ? (piezas.length ? 'Paquetes' : 'Servicios') : e.cat;
  btn.disabled = true;
  try {
    await Store.savePaquete({id: e.id || null, nombre: e.nombre, cat, unidad: e.unidad, precio: e.precio, desc: e.desc, opciones: e.opciones, incluye: e.incluye, extras, piezas});
    toast(piezas.length ? 'Paquete guardado' : 'Servicio guardado'); pqEd = null; closeSheet();
  } catch (err) { btn.disabled = false; toast(err.message); }
}
// Escribir números actualiza la vista previa; elegir una pieza la agrega
$('#sheetBox').addEventListener('input', ev => { if (pqEd && /^(pe-|pz-|ex-)/.test(ev.target.id || '')) { leerPaquete(); vistaPrevia(); } });
$('#sheetBox').addEventListener('change', ev => {
  if (!pqEd || ev.target.id !== 'pe-add' || !ev.target.value) return;
  leerPaquete();
  const it = Store.item(ev.target.value), otras = Store.items.filter(x => x.cat === it.cat).length > 1;
  pqEd.piezas.push({item: it.id, cant: pqEd.unidad === 'persona' && /mesa|mantel/i.test(it.cat) ? 0.1 : 1, elegible: otras && /silla|moño/i.test(it.cat)});
  pintarPaquete();
});
