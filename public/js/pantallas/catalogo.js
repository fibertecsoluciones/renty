'use strict';
/* Renty · Pantalla Catálogo: inventario (modelo y color) y paquetes/servicios */

let catTab = 'inv';
const MODELOS = ['Plegable', 'Venecia', 'Crossback', 'Tiffany', 'Redonda', 'Tablón', 'Infantil'];
const UNIDADES = ['persona', 'mesa de 10', 'tablón', 'mesa de 6', 'mesero', 'servicio', 'pieza'];

function vCatalogo() {
  const tabs = `<div class="seg" role="tablist">${[['inv', 'Inventario'], ['paq', 'Paquetes y servicios']].map(([k, l]) => `<button role="tab" class="${catTab === k ? 'on' : ''}" data-act="cat-tab" data-t="${k}">${l}</button>`).join('')}</div>`;
  view.innerHTML = catTab === 'paq' ? vPaquetes(tabs) : vInventario(tabs);
}

function vInventario(tabs) {
  const r = rentadoEl(today());
  const cats = [...new Set(Store.items.map(i => i.cat))];
  return `
  <div class="row" style="justify-content:space-between"><h2>Catálogo</h2><button class="btn pri" data-act="item-nuevo">Agregar pieza</button></div>
  ${tabs}
  ${cats.map(c => `<h2 style="font-size:16px;color:var(--mut)">${esc(c)}</h2><div class="gc">${Store.items.filter(i => i.cat === c).map(it => `
    <button class="card" data-act="item" data-id="${esc(it.id)}">
      <div class="t"><b>${esc(it.nombre)}</b><span>${money(it.precio)}</span></div>
      ${it.modelo || it.color ? `<div class="sub">${esc([it.modelo, it.color].filter(Boolean).join(' · '))}</div>` : ''}
      <div class="f"><span class="sub">${it.stock} en total · Reposición ${money(it.repo || it.precio * 10)}</span><span class="sub">${r[it.id] || 0} rentados hoy</span></div>
    </button>`).join('')}</div>`).join('')}
  <p class="demo">Registra cada tipo y color por separado (ej. Tiffany dorada y Tiffany blanca) para saber cuántas tienes libres de cada una.</p>`;
}

function vPaquetes(tabs) {
  const cats = [...new Set(Store.paquetes.map(x => x.cat))];
  const pz = pq => pq.piezas.map(c => `${c.cant} ${Store.item(c.item)?.nombre || '?'}`).join(', ');
  return `
  <div class="row" style="justify-content:space-between"><h2>Catálogo</h2><button class="btn pri" data-act="paq-nuevo">Agregar paquete</button></div>
  ${tabs}
  ${cats.map(c => `<h2 style="font-size:16px;color:var(--mut)">${esc(c)}</h2><div class="gc">${Store.paquetes.filter(x => x.cat === c).map(pq => `
    <button class="card" data-act="paq" data-id="${pq.id}">
      <div class="t"><b>${esc(pq.nombre)}</b><span>${money(pq.precio)} <small class="sub">por ${esc(pq.unidad)}</small></span></div>
      ${detallePaq(pq) ? `<div class="sub">${esc(detallePaq(pq))}</div>` : ''}
      ${pq.opciones.length ? `<div class="sub">A elegir: ${esc(pq.opciones.join(', '))}</div>` : ''}
      <div class="f"><span class="sub">${pq.piezas.length ? 'Aparta: ' + esc(pz(pq)) : 'Servicio, no aparta inventario'}</span></div>
    </button>`).join('')}</div>`).join('') || '<p class="sub">Aún no tienes paquetes.</p>'}
  <p class="demo">Un paquete aparta sus piezas del inventario por cada unidad vendida. Por ejemplo, 0.1 mesa por persona son 10 personas por mesa.</p>`;
}

function formItem(id) {
  const it = id ? Store.item(id) : {id: '', nombre: '', cat: 'Sillas', modelo: '', color: '', stock: 0, precio: 0, repo: 0};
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

function formPaquete(id) {
  const pq = id ? Store.paquete(id) : {id: '', nombre: '', cat: 'Paquetes', unidad: 'persona', precio: 0, desc: '', opciones: [], incluye: [], menu: [], insumos: [], piezas: []};
  const cats = [...new Set(Store.paquetes.map(x => x.cat))];
  const cant = it => (pq.piezas.find(c => c.item === it) || {}).cant || '';
  openSheet(id ? 'Editar paquete' : 'Nuevo paquete o servicio', `
    <label for="qNom">Nombre</label><input id="qNom" value="${esc(pq.nombre)}" placeholder="Ej. Banquete de un tiempo">
    <div class="g2"><div><label for="qCat">Categoría</label><input id="qCat" list="pcatList" value="${esc(pq.cat)}"><datalist id="pcatList">${cats.map(c => `<option value="${esc(c)}">`).join('')}</datalist></div>
    <div><label for="qUni">Se cobra por</label><input id="qUni" list="uniList" value="${esc(pq.unidad)}"><datalist id="uniList">${UNIDADES.map(c => `<option value="${esc(c)}">`).join('')}</datalist></div></div>
    <label for="qPre">Precio por unidad</label><input id="qPre" type="number" inputmode="decimal" min="0" value="${pq.precio}">
    <label for="qDes">Frase corta (opcional)</label><input id="qDes" value="${esc(pq.desc || '')}" placeholder="Ej. Tú disfruta tu evento, nosotros nos encargamos del resto">
    <div class="g2"><div><label for="qInc">Incluye, uno por renglón</label><textarea id="qInc" rows="5" placeholder="Mesas&#10;Loza&#10;Meseros">${esc((pq.incluye || []).join('\n'))}</textarea></div>
    <div><label for="qMenu">Menú, un platillo por renglón</label><textarea id="qMenu" rows="5" placeholder="Barbacoa de res&#10;Spaghetti">${esc((pq.menu || []).join('\n'))}</textarea></div></div>
    <label for="qOp">Opciones a elegir al cotizar (opcional, una por renglón)</label><textarea id="qOp" rows="2" style="min-height:70px">${esc(pq.opciones.join('\n'))}</textarea>
    <label for="qIns">Lista de compras por cada ${esc(pq.unidad)}: cantidad, medida y qué</label><textarea id="qIns" rows="4" placeholder="0.25 kg Barbacoa de res&#10;0.6 litros Refresco">${esc((pq.insumos || []).map(i => `${i.cant} ${i.u} ${i.n}`).join('\n'))}</textarea>
    <p class="sub" style="margin-top:4px">Con esto Renty te dice cuánto comprar para cada evento. Ej. 0.04 meseros = 1 mesero cada 25 personas.</p>
    <h2 style="font-size:16px">Piezas que aparta por cada ${esc(pq.unidad)}</h2>
    <p class="sub" style="margin-top:-6px">Déjalo vacío si es un servicio (meseros, coffee break). Usa decimales para compartir: 0.1 mesa = 1 mesa cada 10.</p>
    <div id="qPz">${Store.items.map(it => `<div class="pz"><label for="pz-${it.id}" style="margin:0">${esc(it.nombre)}</label><input id="pz-${it.id}" type="number" inputmode="decimal" min="0" step="0.1" value="${cant(it.id)}"></div>`).join('')}</div>`,
    `<div class="row" style="flex-wrap:nowrap">${id ? `<button class="btn ghost" data-act="paq-borrar" data-id="${pq.id}">Quitar</button>` : ''}<button class="btn pri" style="flex:1" data-act="paq-guardar" data-id="${esc(pq.id)}">Guardar</button></div>`);
}
