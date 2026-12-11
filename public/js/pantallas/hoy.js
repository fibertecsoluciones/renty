'use strict';
/* Renty · Pantalla Hoy */

function vHoy() {
  const T = today();
  const P = Store.pedidos.filter(vivo);
  const entregas = P.filter(p => p.ent.d <= T && p.estado === 'Apartado');
  const recoger = P.filter(p => p.rec.d <= T && p.estado === 'Entregado');
  const cobrar = P.filter(p => p.estado === 'Recolectado');
  const tareas = [...entregas.map(p => [p.ent.h, p]), ...recoger.map(p => [p.rec.h, p]), ...cobrar.map(p => ['99', p])].sort((a, b) => a[0].localeCompare(b[0])).map(x => x[1]);
  const porCobrar = P.reduce((s, p) => s + totales(p).saldo, 0);
  const prox = P.filter(p => p.ent.d > T && p.ent.d <= addDays(T, 7) && p.estado === 'Apartado').sort((a, b) => (a.ent.d + a.ent.h).localeCompare(b.ent.d + b.ent.h));
  const chipsD = [['Hoy', T], ['Mañana', addDays(T, 1)], [fmtD(addDays(T, 2)), addDays(T, 2)], [fmtD(addDays(T, 5)), addDays(T, 5)]];
  const H = new Date().getHours(), saludo = H < 12 ? 'Buenos días' : H < 19 ? 'Buenas tardes' : 'Buenas noches';
  const pl = (n, a, b) => `${n} ${n === 1 ? a : b}`;
  const frase = tareas.length ? `Hoy te toca ${[entregas.length && pl(entregas.length, 'entrega', 'entregas'), recoger.length && pl(recoger.length, 'recolección', 'recolecciones'), cobrar.length && pl(cobrar.length, 'cobro', 'cobros')].filter(Boolean).join(', ').replace(/, ([^,]*)$/, ' y $1')}.` : 'Hoy no tienes pendientes.';
  const libT = libresRango(semDia, semDia);
  const orden = Store.items.map(it => ({it, f: libT[it.id] / it.stock})).sort((a, b) => a.f - b.f);
  view.innerHTML = `
  <div class="stats">
    <div class="stat"><b>${entregas.length}</b><span>Por entregar</span></div>
    <div class="stat"><b>${recoger.length}</b><span>Por recoger</span></div>
    <div class="stat hot"><b>${money(porCobrar)}</b><span>Te deben</span></div>
  </div>
  <div class="hello"><h2>${saludo}</h2><p>${fmtDL(T).replace(/^./, c => c.toUpperCase())}. ${frase}</p></div>
  <div class="cols"><div>
  <h2>Lo que toca hoy</h2>
  ${tareas.length ? tareas.map(p => cardPedido(p, 'auto')).join('') : `<div class="empty"><b>Todo al día</b>No hay entregas ni recolecciones pendientes. Cuando apartes un pedido para hoy, aparecerá aquí con su botón.<button class="btn acc" data-act="nuevo">Apartar un pedido</button></div>`}
  ${cargaHtml()}
  </div><div>
  <details class="fold" ${semOpen ? 'open' : ''} id="semFold"><summary><span><b>¿Qué tengo libre?</b><small>${orden[0] && orden[0].f < 0.2 ? `Ojo con ${esc(orden[0].it.nombre.toLowerCase())}: quedan ${Math.max(0, libT[orden[0].it.id])} el ${fmtD(semDia)}` : `Hay suficiente mobiliario el ${fmtD(semDia)}`}</small></span></summary>
  <div class="panel">
    <div class="chips">${chipsD.map(([l, d]) => `<button class="chip ${semDia === d ? 'on' : ''}" data-act="semdia" data-d="${d}">${l}</button>`).join('')}
      <input type="date" id="semFecha" value="${semDia}" aria-label="Otra fecha" style="width:auto;min-height:44px;padding:6px 12px;border-radius:999px;font-size:15px"></div>
    ${semaforo(semDia)}
    <button class="btn acc full" data-act="nuevo" data-d="${semDia}" style="margin-top:14px">Apartar para el ${fmtD(semDia)}</button>
  </div></details>
  <h2>Esta semana</h2>
  ${prox.length ? prox.map(p => cardPedido(p)).join('') : '<div class="empty"><b>Semana libre</b>Aún no hay eventos apartados para los próximos 7 días.</div>'}
  </div></div>
  <p class="demo" id="sync"></p>`;
  syncUI();
  $('#semFold').addEventListener('toggle', e => { semOpen = e.target.open; });
  $('#semFecha').addEventListener('change', e => { if (e.target.value) { semDia = e.target.value; render(); } });
}
