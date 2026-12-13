'use strict';
/* Renty · Reglas de negocio: totales y disponibilidad por fecha */

const ocupa = p => p.estado === 'Apartado' || p.estado === 'Entregado';
// Lo que se cobra: paquetes y piezas sueltas, cada uno con su cantidad y precio
function renglones(p) {
  return [
    ...(p.paquetes || []).map(x => ({cant: x.cant, nombre: x.nombre + (x.opcion ? ` (${x.opcion})` : ''), unidad: x.unidad, precio: x.precio, det: detallePaq(Store.paquete(x.paquete))})),
    ...p.lineas.map(l => ({cant: l.cant, nombre: Store.item(l.item)?.nombre || 'Artículo', unidad: 'pieza', precio: l.precio}))
  ];
}
// "Incluye: … · Menú: …" de un paquete, para la nota y el WhatsApp
function detallePaq(pq) {
  if (!pq) return '';
  return [pq.incluye?.length ? 'Incluye: ' + pq.incluye.join(', ') : '', pq.menu?.length ? 'Menú: ' + pq.menu.join(', ') : ''].filter(Boolean).join(' · ');
}
// Lo que hay que comprar para el evento (insumos por unidad × cantidad, redondeado hacia arriba)
// "1 bolsas" → "1 bolsa"
const medida = (n, u) => (n === 1 && /[^s]s$/.test(u) && !/^(kg|lts?)$/i.test(u) ? u.replace(/es$/, '').replace(/s$/, '') : u);
const MEDIDA = /^(kg|kilos?|l|litros?|lts?)$/i;
function insumosDe(p) {
  const m = new Map();
  for (const x of p.paquetes || []) for (const i of Store.paquete(x.paquete)?.insumos || []) {
    const k = i.n + '|' + i.u, r = m.get(k) || {n: i.n, u: i.u, cant: 0};
    r.cant += x.cant * i.cant; m.set(k, r);
  }
  return [...m.values()].map(r => ({...r, cant: MEDIDA.test(r.u) ? Math.ceil(r.cant * 2 - 1e-9) / 2 : Math.ceil(r.cant - 1e-9)}));
}
// Todas las piezas que aparta (sueltas + las de cada paquete; 0.1 mesa por persona se redondea hacia arriba)
function expandir(p) {
  const m = {};
  for (const l of p.lineas) m[l.item] = (m[l.item] || 0) + l.cant;
  for (const x of p.paquetes || []) for (const c of Store.paquete(x.paquete)?.piezas || []) m[c.item] = (m[c.item] || 0) + Math.ceil(x.cant * c.cant - 1e-9);
  return Object.entries(m).map(([item, cant]) => ({item: Number(item), cant}));
}
// Para pedidos guardados se usa lo que apartó el servidor; para un borrador se calcula
const piezasDe = p => (p.reservas && !p._draft ? p.reservas : expandir(p));
const unidadTxt = (n, u) => (u === 'pieza' ? '' : ` ${u}${n === 1 || /\d/.test(u) ? '' : (/[aeiouáéíóú]$/.test(u) ? 's' : 'es')}`);

const totales = p => {
  const sub = renglones(p).reduce((s, l) => s + l.cant * l.precio, 0);
  const cargos = (p.cargos || []).reduce((s, c) => s + c.monto, 0);
  const total = sub + Number(p.flete || 0) + cargos;
  const pagado = p.pagos.reduce((s, x) => s + Number(x.m), 0);
  return {sub, cargos, total, pagado, saldo: Math.max(0, total - pagado)};
};
function rentadoEl(dia, excl) {
  const r = {};
  for (const p of Store.pedidos) if (ocupa(p) && p.id !== excl && p.ent.d <= dia && dia <= p.rec.d)
    for (const l of piezasDe(p)) r[l.item] = (r[l.item] || 0) + l.cant;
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
