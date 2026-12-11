'use strict';
/* Renty · Pantalla Pedidos y buscador */

function vPedidos() {
  const T = today();
  const F = ['Pendientes', 'Cotizaciones', 'Por cobrar', 'Liquidados', 'Todos', 'Cancelados'];
  const q = busca.trim().toLowerCase(), qd = q.replace(/\D/g, '');
  let L = Store.pedidos.filter(p => {
    if (q) return (p.cliente.nombre + ' ' + p.folio + ' ' + p.evento).toLowerCase().includes(q) || (qd.length >= 3 && p.cliente.tel.includes(qd));
    if (filtro === 'Cotizaciones' && p.estado !== 'Cotización') return false;
    if (filtro === 'Pendientes' && !['Apartado', 'Entregado', 'Recolectado'].includes(p.estado)) return false;
    if (filtro === 'Por cobrar' && (totales(p).saldo <= 0 || !vivo(p))) return false;
    if (filtro === 'Liquidados' && p.estado !== 'Liquidado') return false;
    if (filtro === 'Cancelados' && p.estado !== 'Cancelado') return false;
    if (q && !(p.cliente.nombre + ' ' + p.folio + ' ' + p.evento + ' ' + p.cliente.tel).toLowerCase().includes(q)) return false;
    return true;
  });
  const prox = L.filter(p => p.rec.d >= T).sort((a, b) => (a.ent.d + a.ent.h).localeCompare(b.ent.d + b.ent.h));
  const ant = L.filter(p => p.rec.d < T).sort((a, b) => b.ent.d.localeCompare(a.ent.d));
  view.innerHTML = `
  <h2>Pedidos</h2>
  <input type="search" id="busca" placeholder="Buscar por nombre o teléfono" value="${esc(busca)}">
  ${q ? `<p class="sub" style="margin:8px 0">${L.length} resultado${L.length === 1 ? '' : 's'} para "${esc(busca.trim())}" en todos los pedidos</p>` : `<div class="chips" style="margin:10px 0 6px">${F.map(f => `<button class="chip ${filtro === f ? 'on' : ''}" data-act="filtro" data-f="${f}">${f}</button>`).join('')}</div>`}
  ${prox.length ? `<h3 class="sec">Próximos y en curso</h3><div class="gc">${prox.map(p => cardPedido(p, 'auto')).join('')}</div>` : ''}
  ${ant.length ? `<h3 class="sec">Anteriores</h3><div class="gc">${ant.map(p => cardPedido(p, 'auto')).join('')}</div>` : ''}
  ${!L.length ? `<div class="empty">${q ? '<b>Sin resultados</b>Revisa cómo se escribe el nombre o prueba con los últimos números del teléfono.' : '<b>Nada por aquí</b>Prueba con otro filtro o aparta un pedido nuevo con el botón +.'}</div>` : ''}`;
  $('#busca').addEventListener('input', e => { busca = e.target.value; const pos = e.target.selectionStart; vPedidos(); const nb = $('#busca'); nb.focus(); try { nb.setSelectionRange(pos, pos); } catch (x) {} });
}
