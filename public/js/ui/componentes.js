'use strict';
/* Renty · Componentes: tarjeta de pedido y semáforo de inventario */

const WA_ICON = `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.3 14.2c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.1-4.5-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.9s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.4 0 .5l-.3.5-.4.4c-.1.1-.3.3-.1.6.2.3.8 1.3 1.6 2.1 1.1 1 2 1.3 2.3 1.4.3.1.5.1.6-.1l.9-1c.2-.3.4-.2.6-.1l1.9.9c.3.1.5.2.5.3.1.2.1.7-.1 1.2z"/></svg>`;
function nextAction(p) {
  const t = totales(p), sig = ESTADOS[ESTADOS.indexOf(p.estado) + 1];
  if (p.estado === 'Cotización') return {act: 'convertir', label: 'Convertir en pedido', c: 'var(--brand)'};
  if (p.estado === 'Cancelado' || !sig) return null;
  if (sig === 'Liquidado' && t.saldo > 0) return {act: 'liquidar', label: 'Cobrar ' + money(t.saldo), c: COLOR.Liquidado};
  return {act: 'avanzar', label: {Entregado: 'Ya entregué', Recolectado: 'Ya recogí', Liquidado: 'Marcar pagado'}[sig], c: COLOR[sig]};
}
function cardPedido(p, ctx) {
  const t = totales(p), na = nextAction(p);
  const rec = ctx === 'rec' || (ctx === 'auto' && p.estado === 'Entregado');
  const when = p.estado === 'Cotización' ? `Cotización para el ${fmtD(p.ent.d)} · ${money(t.total)}` : p.estado === 'Recolectado' ? `Ya se recogió, falta cobrar` : p.estado === 'Liquidado' ? `Evento del ${fmtD(p.ent.d)}` : rec ? `Recoger ${rel(p.rec.d)}, ${fmtH(p.rec.h)}` : `Entregar ${rel(p.ent.d)}, ${fmtH(p.ent.h)}`;
  const piezas = renglones(p).map(r => `${r.cant} ${r.nombre.replace(/ \(.*\)$/, '').toLowerCase()}`).slice(0, 2).join(', ') + (renglones(p).length > 2 ? '…' : '');
  return `<div class="card" data-act="ver" data-id="${p.id}" role="button" tabindex="0">
    <div class="t"><b>${esc(p.cliente.nombre || 'Cotización sin nombre')}</b>${pill(p.estado)}</div>
    <div class="when">${when}</div>
    <div class="m">${esc(p.evento)} · ${esc(piezas)}</div>
    ${t.saldo > 0 && vivo(p) ? `<div class="m">Debe <span class="saldo">${money(t.saldo)}</span> de ${money(t.total)}</div>` : ''}
    ${p.estado !== 'Cancelado' ? `<div class="qa">
      ${na ? `<button class="btn" style="background:${na.c};color:#fff" data-act="${na.act}" data-id="${p.id}" data-q="1">${na.label}</button>` : '<span class="sub" style="align-self:center">Completado</span>'}
      <a class="btn wa sq" href="${esc(waLink(p))}" target="_blank" rel="noopener" aria-label="Enviar por WhatsApp">${WA_ICON}</a>
    </div>` : ''}
  </div>`;
}

function semaforo(dia, limit) {
  const lib = libresRango(dia, dia);
  let list = Store.items.map(it => ({it, lib: lib[it.id]}));
  if (limit) list = list.sort((a, b) => a.lib / a.it.stock - b.lib / b.it.stock).slice(0, limit);
  return `<div class="sem">${list.map(({it, lib}) => {
    const nv = nivel(lib, it.stock), pct = Math.max(0, Math.min(100, lib / it.stock * 100));
    return `<div class="it"><span><span class="dot" style="background:${NIVCOL[nv]}"></span>${esc(it.nombre)}</span><small><b>${Math.max(0, lib)}</b> de ${it.stock}</small><div class="bar"><i style="width:${pct}%;background:${NIVCOL[nv]}"></i></div></div>`;
  }).join('')}</div>`;
}
