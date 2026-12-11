'use strict';
/* Renty · Reglas de negocio: totales y disponibilidad por fecha */

const ocupa = p => p.estado === 'Apartado' || p.estado === 'Entregado';
const totales = p => {
  const sub = p.lineas.reduce((s, l) => s + l.cant * l.precio, 0);
  const cargos = (p.cargos || []).reduce((s, c) => s + c.monto, 0);
  const total = sub + Number(p.flete || 0) + cargos;
  const pagado = p.pagos.reduce((s, x) => s + Number(x.m), 0);
  return {sub, cargos, total, pagado, saldo: Math.max(0, total - pagado)};
};
function rentadoEl(dia, excl) {
  const r = {};
  for (const p of Store.pedidos) if (ocupa(p) && p.id !== excl && p.ent.d <= dia && dia <= p.rec.d)
    for (const l of p.lineas) r[l.item] = (r[l.item] || 0) + l.cant;
  return r;
}
function libresRango(a, b, excl) {
  const out = {};
  for (const it of Store.items) out[it.id] = it.stock;
  if (!a) return out;
  if (!b || b < a) b = a;
  let d = a, g = 0;
  while (d <= b && g++ < 62) {
    const r = rentadoEl(d, excl);
    for (const it of Store.items) out[it.id] = Math.min(out[it.id], it.stock - (r[it.id] || 0));
    d = addDays(d, 1);
  }
  return out;
}
const nivel = (lib, stock) => { const f = stock ? lib / stock : 0; return lib <= 0 ? 'bad' : f < 0.2 ? 'warn' : 'ok'; };
const NIVCOL = {ok: 'var(--ok)', warn: 'var(--warn)', bad: 'var(--bad)'};
