'use strict';
/* Renty · Checklist de carga de la camioneta */

function cargaLista(dia, modo) {
  const P = Store.pedidos.filter(p => vivo(p) && (modo === 'sube' ? p.ent.d === dia : p.rec.d === dia && p.estado !== 'Apartado'));
  const m = new Map();
  for (const p of P) for (const l of piezasDe(p)) {
    const r = m.get(l.item) || {cant: 0, de: []};
    r.cant += l.cant; r.de.push(`${p.cliente.nombre.split(' ')[0]} ${l.cant}`); m.set(l.item, r);
  }
  const rows = Store.items.filter(it => m.has(it.id)).map(it => ({it, ...m.get(it.id), k: `${dia}|${modo}|${it.id}`}));
  return {P, rows};
}
// Compras del día: insumos de todos los pedidos que salen ese día (barbacoa, refrescos, hielo…)
function comprasDia(P) {
  const m = new Map();
  for (const p of P) for (const r of insumosDe(p)) { const k = r.n + '|' + r.u, x = m.get(k) || {...r, cant: 0}; x.cant += r.cant; m.set(k, x); }
  return m.size ? `<div class="panel" style="margin-top:10px;background:var(--bg)"><b>Compras para estos eventos</b>${[...m.values()].map(r => `<div class="row" style="justify-content:space-between;padding:3px 0"><span>${esc(r.n)}</span><b>${Math.round(r.cant * 10) / 10} ${esc(medida(Math.round(r.cant * 10) / 10, r.u))}</b></div>`).join('')}</div>` : '';
}
function cargaHtml() {
  const T = today();
  const {P, rows} = cargaLista(cargaDia, cargaModo);
  const hechos = rows.filter(r => Store.carga(r.k)).length;
  const sube = cargaLista(cargaDia, 'sube').rows.length, reg = cargaLista(cargaDia, 'regresa').rows.length;
  const sTot = cargaLista(cargaDia, 'sube'), sOk = sTot.rows.filter(r => Store.carga(r.k)).length;
  return `<details class="fold" ${cargaOpen ? 'open' : ''} id="cargaFold"><summary><span><b>Checklist de carga</b><small>${sTot.rows.length ? (sOk === sTot.rows.length ? 'Camioneta lista' : `${sOk} de ${sTot.rows.length} artículos subidos`) : 'Nada que cargar'} ${cargaDia === T ? 'hoy' : 'mañana'}</small></span></summary>
  <div class="panel">
    <div class="row" style="justify-content:space-between">
      <div class="chips">${[['Hoy', T], ['Mañana', addDays(T, 1)]].map(([l, d]) => `<button class="chip ${cargaDia === d ? 'on' : ''}" data-act="carga-dia" data-d="${d}">${l}</button>`).join('')}</div>
      <span class="sub">${rows.length ? `${hechos} de ${rows.length} listos` : ''}</span>
    </div>
    <div class="seg">${[['sube', `Sube a la camioneta (${sube})`], ['regresa', `Regresa a bodega (${reg})`]].map(([m, l]) => `<button class="${cargaModo === m ? 'on' : ''}" data-act="carga-modo" data-m="${m}">${l}</button>`).join('')}</div>
    ${rows.length ? `<div class="bar" style="margin:4px 0 8px"><i style="width:${hechos / rows.length * 100}%;background:var(--ok)"></i></div>
    ${rows.map(r => { const ok = Store.carga(r.k); return `<button class="chk ${ok ? 'ok' : ''}" data-act="carga-chk" data-k="${esc(r.k)}" aria-pressed="${ok}">
      <span class="box">${ok ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7"/></svg>' : ''}</span>
      <span class="q">${r.cant}</span><span class="nm">${esc(r.it.nombre)}<small>${esc(r.de.join(' · '))}</small></span></button>`; }).join('')}
    ${hechos === rows.length ? `<div class="inc" style="margin-top:8px"><b>Todo listo.</b> ${cargaModo === 'sube' ? 'La camioneta va completa' : 'Todo regresó a bodega'}.</div>` : ''}
    ${cargaModo === 'sube' ? comprasDia(P) : ''}
    <p class="sub" style="margin:8px 0 0">${P.length} pedido${P.length === 1 ? '' : 's'}: ${P.map(p => esc(p.cliente.nombre.split(' ')[0])).join(', ')}</p>`
    : `<div class="empty" style="margin-top:8px">${cargaModo === 'sube' ? 'No hay entregas' : 'No hay recolecciones'} ${cargaDia === T ? 'hoy' : 'mañana'}</div>`}
  </div></details>`;
}
