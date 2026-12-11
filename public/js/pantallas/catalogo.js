'use strict';
/* Renty · Pantalla Catálogo e inventario */

function vCatalogo() {
  const T = today();
  const r = rentadoEl(T);
  const cats = [...new Set(Store.items.map(i => i.cat))];
  view.innerHTML = `
  <div class="row" style="justify-content:space-between"><h2>Catálogo e inventario</h2><button class="btn pri" data-act="item-nuevo">Agregar</button></div>
  ${cats.map(c => `<h2 style="font-size:16px;color:var(--mut)">${esc(c)}</h2><div class="gc">${Store.items.filter(i => i.cat === c).map(it => `
    <button class="card" data-act="item" data-id="${esc(it.id)}">
      <div class="t"><b>${esc(it.nombre)}</b><span>${money(it.precio)}</span></div>
      <div class="f"><span class="sub">Stock ${it.stock} · Reposición ${money(it.repo || it.precio * 10)}</span><span class="sub">${r[it.id] || 0} rentados hoy</span></div>
    </button>`).join('')}</div>`).join('')}
  <p class="demo">Toca un artículo para editar su precio o stock.</p>`;
}

function formItem(id) {
  const it = id ? Store.item(id) : {id: '', nombre: '', cat: 'Sillas', stock: 0, precio: 0, repo: 0};
  const cats = [...new Set(Store.items.map(i => i.cat))];
  openSheet(id ? 'Editar artículo' : 'Nuevo artículo', `
    <label for="iNom">Nombre</label><input id="iNom" value="${esc(it.nombre)}" placeholder="Ej. Silla Tiffany dorada">
    <label for="iCat">Categoría</label><input id="iCat" list="catList" value="${esc(it.cat)}"><datalist id="catList">${cats.map(c => `<option value="${esc(c)}">`).join('')}</datalist>
    <div class="g2"><div><label for="iStock">Stock total</label><input id="iStock" type="number" inputmode="numeric" min="0" value="${it.stock}"></div>
    <div><label for="iPre">Precio por evento</label><input id="iPre" type="number" inputmode="decimal" min="0" step="0.5" value="${it.precio}"></div></div>
    <label for="iRepo">Precio de reposición (si se daña o se pierde)</label><input id="iRepo" type="number" inputmode="decimal" min="0" value="${it.repo || it.precio * 10}">`,
    `<button class="btn pri full" data-act="item-guardar" data-id="${esc(it.id)}">Guardar artículo</button>`);
}
