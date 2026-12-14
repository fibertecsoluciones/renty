'use strict';
/* Renty · Reglas de negocio: totales y disponibilidad por fecha */

const ocupa = p => p.estado === 'Apartado' || p.estado === 'Entregado';
// Plural sencillo: persona → personas, tablón → tablones, mesa de 10 → mesas de 10
function plural(u) {
  const [w, ...r] = String(u || '').split(' ');
  const p = /[aeiouáéí]$/.test(w) ? w + 's' : /ón$/.test(w) ? w.replace(/ón$/, 'ones') : /s$/.test(w) ? w : w + 'es';
  return [p, ...r].join(' ');
}
const unidadTxt = (n, u) => (u === 'pieza' ? '' : ' ' + (n === 1 ? u : plural(u)));
// "1 bolsas" → "1 bolsa"
const medida = (n, u) => (n === 1 && /[^s]s$/.test(u) && !/^(kg|lts?)$/i.test(u) ? u.replace(/es$/, '').replace(/s$/, '') : u);
const MEDIDA = /^(kg|kilos?|l|litros?|lts?)$/i;
const redondeaExtra = (v, u) => (MEDIDA.test(u) ? Math.ceil(v * 2 - 1e-9) / 2 : Math.ceil(v - 1e-9));
const num = v => String(Math.round(v * 100) / 100);
// Frase de una pieza: 1 → "1 por persona", 0.1 → "1 cada 10 personas"
const frase = (cant, u) => (cant >= 1 ? `${num(cant)} por ${u}` : `1 cada ${Math.round(1 / cant)} ${plural(u)}`);
// Frase de un extra: {a: 1, b: 25, u: meseros} → "1 mesero cada 25 personas"
const fraseExtra = (e, u) => (e.u === 'kg' && e.a < 1 && e.b === 1 ? `${Math.round(e.a * 1000)} g por ${u}` : `${num(e.a)} ${medida(e.a, e.u)} ${e.b === 1 ? 'por ' + u : `cada ${num(e.b)} ${plural(u)}`}`);

// Extras de un paquete del pedido; si es un borrador sin extras guardados, se calculan con los invitados
function extrasDe(x) {
  const pq = Store.paquete(x.paquete);
  if (!pq) return x.extras || [];
  return pq.extras.map(e => {
    const base = redondeaExtra(x.cant * e.a / e.b, e.u), g = (x.extras || []).find(y => y.n === e.n);
    return {n: e.n, u: e.u, tipo: e.tipo, precio: e.precio, base, cant: g && g.manual !== false ? g.cant : base}; // manual false: sigue a los invitados
  });
}
// Lo que se cobra: paquetes, extras de más y piezas sueltas
function renglones(p) {
  const out = [];
  for (const x of p.paquetes || []) {
    out.push({cant: x.cant, nombre: x.nombre + (x.opcion ? ` (${x.opcion})` : ''), unidad: x.unidad, precio: x.precio, det: detallePaq(Store.paquete(x.paquete), x)});
    for (const e of extrasDe(x)) if (e.precio > 0 && e.cant > e.base) out.push({cant: e.cant - e.base, nombre: `${e.n} adicionales`, unidad: 'pieza', precio: e.precio});
  }
  for (const l of p.lineas) out.push({cant: l.cant, nombre: Store.item(l.item)?.nombre || 'Artículo', unidad: 'pieza', precio: l.precio});
  return out;
}
// "Incluye: Sillas Tiffany dorada, Mesas, Mantelería, Meseros… · Menú: Barbacoa de res, Spaghetti"
function detallePaq(pq, x) {
  if (!pq) return '';
  const inc = [];
  for (const c of pq.piezas) {
    const it = Store.item(x?.elige?.[c.item] || c.item); if (!it) continue;
    const t = c.elegible && x ? it.nombre : it.cat;
    if (!inc.includes(t)) inc.push(t);
  }
  for (const e of pq.extras) if (e.tipo !== 'comida') inc.push(e.n);
  inc.push(...(pq.incluye || []));
  const menu = pq.extras.filter(e => e.tipo === 'comida').map(e => e.n);
  return [inc.length ? 'Incluye: ' + inc.join(', ') : '', menu.length ? 'Menú: ' + menu.join(', ') : ''].filter(Boolean).join(' · ');
}
// Lista de compras del evento: los extras de cada paquete con su cantidad final
function insumosDe(p) {
  const m = new Map();
  for (const x of p.paquetes || []) for (const e of extrasDe(x)) {
    if (!e.cant) continue;
    const k = e.n + '|' + e.u, r = m.get(k) || {n: e.n, u: e.u, cant: 0};
    r.cant += e.cant; m.set(k, r);
  }
  return [...m.values()];
}
// Todas las piezas que aparta (sueltas + las de cada paquete, con la silla o color que eligió el cliente)
function expandir(p) {
  const m = {};
  for (const l of p.lineas) m[l.item] = (m[l.item] || 0) + l.cant;
  for (const x of p.paquetes || []) for (const c of Store.paquete(x.paquete)?.piezas || []) {
    const it = (c.elegible && x.elige?.[c.item]) || c.item;
    m[it] = (m[it] || 0) + Math.ceil(x.cant * c.cant - 1e-9);
  }
  return Object.entries(m).map(([item, cant]) => ({item: Number(item), cant}));
}
// Para pedidos guardados se usa lo que apartó el servidor; para un borrador se calcula
const piezasDe = p => (p.reservas && !p._draft ? p.reservas : expandir(p));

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
