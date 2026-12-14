'use strict';
/* Renty · Navegación y manejo de toques */

function render() {
  header();
  document.querySelectorAll('nav.bot [data-go]').forEach(b => b.classList.toggle('on', b.dataset.go === tab));
  ({hoy: vHoy, pedidos: vPedidos, agenda: vAgenda, catalogo: vCatalogo})[tab]();
  const cf = $('#cargaFold'); if (cf) cf.addEventListener('toggle', () => { cargaOpen = cf.open; });
}
function go(t) { tab = t; try { if (location.hash !== '#' + t) history.replaceState(null, '', '#' + t); } catch (e) {} render(); window.scrollTo(0, 0); }

document.addEventListener('click', async e => {
  const g = e.target.closest('[data-go]'); if (g) { go(g.dataset.go); return; }
  if (e.target.closest('a')) return;
  const b = e.target.closest('[data-act]'); if (!b) return;
  const a = b.dataset.act, id = b.dataset.id;

  switch (a) {
    case 'cerrar': draft = null; closeSheet(); break;
    case 'nuevo': nuevoPedido(b.dataset.d); break;
    case 'ver': verPedido(id); break;
    case 'carga-dia': cargaDia = b.dataset.d; render(); break;
    case 'carga-modo': cargaModo = b.dataset.m; render(); break;
    case 'carga-chk': Store.toggleCarga(b.dataset.k); render(); break;
    case 'semdia': semDia = b.dataset.d; render(); break;
    case 'filtro': filtro = b.dataset.f; render(); break;
    case 'mes': { const [y, m] = calMes.split('-').map(Number); const d = new Date(y, m - 1 + Number(b.dataset.n), 1); calMes = ymd(d).slice(0, 7); render(); break; }
    case 'calsel': calSel = b.dataset.d; if (calSel.slice(0, 7) !== calMes) calMes = calSel.slice(0, 7); render(); break;
    case 'item': formItem(id); break;
    case 'item-nuevo': formItem(''); break;
    case 'item-guardar': {
      const it = datosItem();
      if (!it.nombre) { toast('Escribe el nombre'); break; }
      b.disabled = true;
      try { await Store.saveItem(it); toast(`${it.nombre} · ${it.stock} guardado`); itEd = null; closeSheet(); }
      catch (e) { b.disabled = false; toast(e.message); }
      break;
    }
    case 'mas': case 'menos': { const c = (draft.lineas.find(l => String(l.item) === b.dataset.i) || {}).cant || 0; setCant(b.dataset.i, Math.max(0, c + (a === 'mas' ? 1 : -1)), true); break; }
    case 'antpct': { readForm(); const t = totales({...draft, pagos: []}).total; draft._ant = Math.round(t * Number(b.dataset.p) / 100 / 10) * 10; if (b.dataset.p === '100') draft._ant = t; $('#fAn').value = draft._ant; syncForm(false); break; }
    case 'ped-guardar': guardarPedido(); break;
    case 'editar': editarPedido(id); break;
    case 'avanzar': { const p = Store.pedido(id), sig = ESTADOS[ESTADOS.indexOf(p.estado) + 1];
      cambiar(id, x => { x.estado = sig; x.hist.push({e: sig, f: today()}); }, `${p.cliente.nombre}: ${estadoTxt(sig).toLowerCase()}`); break; }
    case 'liquidar': { const p = Store.pedido(id), s = totales(p).saldo;
      cambiar(id, x => { x.pagos.push({m: s, f: today(), n: 'Liquidación'}); x.estado = 'Liquidado'; x.hist.push({e: 'Liquidado', f: today()}); }, `Cobrado ${money(s)}. Pedido liquidado`); break; }
    case 'deshacer': { const f = undoFn; undoFn = null; $('#toast').classList.remove('on'); f && f(); break; }
    case 'f-dia': { readForm(); const dias = diasRenta(draft); draft.ent.d = b.dataset.d; draft.rec.d = addDays(draft.ent.d, dias); formPedido(); break; }
    case 'f-dias': readForm(); draft.rec.d = addDays(draft.ent.d, Number(b.dataset.n)); formPedido(); break;
    case 'f-ev': readForm(); draft.evento = b.dataset.e; document.querySelectorAll('[data-act=f-ev]').forEach(c => c.classList.toggle('on', c === b)); break;
    case 'f-ant': readForm(); draft._ant = Number(b.dataset.v); $('#fAn').value = draft._ant; document.querySelectorAll('[data-act=f-ant]').forEach(c => c.classList.toggle('on', c === b)); syncForm(false); break;
    case 'cotizar': {
      readForm(); b.disabled = true;
      try { const c = await Store.crearPedido({...draft, estado: 'Cotización', _ant: 0}); draft = null; verPedido(c.id); exito('Cotización lista', 'Mándala por WhatsApp. Si el cliente acepta, toca Apartar y queda reservado.', c); }
      catch (e) { b.disabled = false; $('#fErr').innerHTML = `<div class="warnbox">${esc(e.message)}</div>`; }
      break; }
    case 'convertir': { draft = JSON.parse(JSON.stringify(Store.pedido(id))); draft._conv = true; prepDraft(draft); draft._ant = 0; formPedido(); break; }
    case 'item-borrar': { const it = Store.item(id);
      ask('Borrar pieza', `${esc(it.nombre)} se quita del inventario. Los pedidos que ya la tienen no cambian.`, 'Borrar', () => Store.borrarItem(id).then(() => { toast('Pieza borrada'); itEd = null; closeSheet(); }).catch(e => toast(e.message))); break; }
    case 'borrar-ped': { const p = Store.pedido(id);
      ask('Borrar pedido', `El pedido ${esc(p.folio)} de ${esc(p.cliente.nombre)} se borra para siempre, con sus pagos. Esto no se puede deshacer.`, 'Borrar', () => Store.borrarPedido(id).then(() => { toast('Pedido borrado'); closeSheet(); }).catch(e => toast(e.message))); break; }
    case 'borrar-cot': ask('Borrar cotización', 'La cotización se elimina de la lista.', 'Borrar', () => Store.borrarPedido(id).then(() => { toast('Cotización borrada'); closeSheet(); }).catch(e => toast(e.message))); break;
    case 'danos': verDanos(id); break;
    case 'd-mas': case 'd-menos': { const el = document.getElementById('d-' + b.dataset.i); el.value = Math.min(Number(el.dataset.max), Math.max(0, (parseInt(el.value, 10) || 0) + (a === 'd-mas' ? 1 : -1))); sumDanos(); break; }
    case 'danos-guardar': {
      const p = Store.pedido(id), cargos = [];
      document.querySelectorAll('#dBody input').forEach(el => { const cant = Math.min(Number(el.dataset.max), Math.max(0, parseInt(el.value, 10) || 0)); if (cant) { const it = Number(el.id.slice(2)); cargos.push({item: it, cant, monto: cant * Number(el.dataset.repo), n: Store.item(it)?.nombre || it}); } });
      cambiar(id, x => { x.cargos = cargos; if (x.estado === 'Liquidado' && totales(x).saldo > 0) { x.estado = 'Recolectado'; x.hist.push({e: 'Recolectado', f: today()}); } }, cargos.length ? `Se sumaron ${money(cargos.reduce((s, c) => s + c.monto, 0))} al saldo` : 'Sin daños ni faltantes'); break; }
    case 'mas10': { const c = (draft.lineas.find(l => String(l.item) === b.dataset.i) || {}).cant || 0; setCant(b.dataset.i, c + 10, true); break; }
    case 'abono': { const p = Store.pedido(id), s = totales(p).saldo;
      ask('Registrar abono', `Saldo actual ${money(s)}.`, 'Guardar abono', () => { const m = Math.min(s, Math.max(0, Number($('#mAbono').value) || 0)); if (!m) return; p.pagos.push({m, f: today(), n: 'Abono'}); Store.savePedido(p); toast(`Abono de ${money(m)} registrado`); verPedido(id); },
        `<input id="mAbono" type="number" inputmode="decimal" min="0" value="${s}" aria-label="Monto del abono" style="margin-bottom:6px">`); break; }
    case 'regresar': { const p = Store.pedido(id); const prev = ESTADOS[ESTADOS.indexOf(p.estado) - 1];
      ask('Regresar estado', `El pedido vuelve a "${estadoTxt(prev)}". Úsalo si marcaste un paso por error.`, 'Regresar', () => { setEstado(p, prev); verPedido(id); }); break; }
    case 'cancelar': { const p = Store.pedido(id);
      ask('Cancelar pedido', `El pedido ${esc(p.folio)} deja de apartar mobiliario. Puedes reactivarlo después.`, 'Cancelar pedido', () => { setEstado(p, 'Cancelado'); toast('Pedido cancelado'); verPedido(id); }); break; }
    case 'reactivar': { const p = Store.pedido(id); setEstado(p, 'Apartado'); verPedido(id); break; }
    case 'nota': verNota(id); break;
    case 'pdf': {
      const p = Store.pedido(id); b.disabled = true; b.textContent = 'Generando…';
      try {
        if (!dl) dl = await getDl();
        const blob = await pdfPedido(id);
        if (blob && dl) { await dl.save({filename: `Contrato ${p.folio} ${p.cliente.nombre}.pdf`, data: blob}); toast('PDF descargado'); }
        else if (blob) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `Contrato ${p.folio} ${p.cliente.nombre}.pdf`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); toast('PDF descargado'); }
      } catch (err) { if (err?.code !== 'declined') toast('No se pudo descargar el PDF'); }
      b.disabled = false; b.textContent = 'Descargar PDF'; break;
    }
    case 'aj-guardar': {
      const n = Store.negocio;
      b.disabled = true;
      try { await Store.saveNegocio({...n, nombre: $('#aNom').value.trim() || n.nombre, giro: $('#aGiro').value.trim(), tel: $('#aTel').value.trim(), dir: $('#aDir').value.trim(), clausulas: $('#aCla').value.trim() || CLAUSULAS, color: $('#aCol').value, casillas: $('#aCas').value.trim(), leyenda: $('#aLey').value.trim()}); toast('Ajustes guardados'); closeSheet(); }
      catch (e) { b.disabled = false; toast(e.message); }
      break;
    }
    case 'cla-ej': $('#aCla').value = CLAUSULAS; break;
    case 'nota-ej': { const p = Store.pedidos.find(x => x.estado !== 'Cotización' && x.estado !== 'Cancelado'); if (!p) { toast('Crea un pedido para ver el contrato'); break; }
      const n = Store.negocio; Store.data.negocio = {...n, color: $('#aCol').value, casillas: $('#aCas').value, leyenda: $('#aLey').value, clausulas: $('#aCla').value || n.clausulas}; verNota(p.id); Store.data.negocio = n; break; }
    case 'sinlogo': Store.saveNegocio({...Store.negocio, logo: ''}).then(() => { header(); verAjustes(); }).catch(e => toast(e.message)); break;
    case 'salir': fetch('/api/logout', {method: 'POST', credentials: 'same-origin'}).finally(() => location.reload()); break;
    case 'reset': ask('Reiniciar demo', 'Se borran tus cambios y se cargan otra vez los pedidos de ejemplo con fechas de hoy.', 'Reiniciar', async () => { try { await Store.reset(); } catch (e) { toast(e.message); return; } semDia = today(); calSel = today(); calMes = today().slice(0, 7); filtro = 'Pendientes'; busca = ''; toast('Demo reiniciada'); closeSheet(); }); break;
    case 'm-no': closeModal(); break;
    case 'tour-sig': if (tourI < TOUR.length - 1) showTour(tourI + 1); else finTour(); break;
    case 'tour-fin': finTour(); break;
    case 'tour': closeSheet(); showTour(0); break;
    default: if (!actForm(a, b)) actCatalogo(a, b, id); break;
    case 'm-si': { const fn = modalFn; fn && fn(); closeModal(); break; }
  }
});
$('#btnAjustes').addEventListener('click', verAjustes);
$('#btnBuscar').addEventListener('click', () => { busca = ''; go('pedidos'); const el = $('#busca'); if (el) el.focus(); });
$('#sheetBox').addEventListener('input', e => { if (e.target.id && e.target.id.startsWith('d-')) sumDanos(); });
$('#sheetBox').addEventListener('input', onFormInput);
$('#sheetBox').addEventListener('input', onItemInput);
view.addEventListener('input', e => { if (e.target.id === 'cBus') filtrarInv(e.target.value); });
document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.card[role=button]')) { e.preventDefault(); e.target.click(); } });
$('#modal').addEventListener('click', e => { if (e.target.id === 'modal') closeModal(); });
window.addEventListener('hashchange', () => { const h = location.hash.slice(1); if (['hoy', 'pedidos', 'agenda', 'catalogo'].includes(h) && h !== tab) { tab = h; render(); } });
