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

// Extras de un paquete del pedido; si es un borrador sin extras guardados, se calculan con los invitados
function extrasDe(x) {
  const pq = Store.paquete(x.paquete);
  if (!pq) return x.extras || [];
  // Paquete fijo: los extras siguen a las personas (sillas) de este pedido
  const sp = pq.unidad === 'paquete' && sillaDe(pq), f = sp ? personasDe(x, pq) / sp.cant : x.cant;
  return pq.extras.map(e => {
    const base = redondeaExtra(f * e.a / e.b, e.u), g = (x.extras || []).find(y => y.n === e.n);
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
  if (pq.unidad === 'paquete' && x) {   // paquete de precio fijo: con cantidades
    const ps = pq.piezas.map(c => ({it: Store.item(x.elige?.[c.item] || c.item), n: cantPieza(x, c)})).filter(z => z.it && z.n);
    const usado = new Set();
    // "10 mesa redonda con mantel blanco", "100 silla Tiffany dorada con moño rosa"
    for (const [base, acc, txt] of [['mesa', 'mantel', 'mantel'], ['silla', 'moño', 'moño']]) {
      const m = ps.find(z => tipoPieza(z.it) === base), a2 = ps.find(z => tipoPieza(z.it) === acc);
      if (m && a2 && m.n === a2.n) { inc.push(`${m.n} ${m.it.nombre.toLowerCase()} con ${txt} ${norm(a2.it.color) ? a2.it.color.toLowerCase() : a2.it.nombre.toLowerCase()}`); usado.add(m); usado.add(a2); }
    }
    for (const z of ps) if (!usado.has(z)) inc.push(`${z.n} ${z.it.nombre.toLowerCase()}`);
    for (const e of extrasDe(x)) if (e.tipo !== 'comida' && e.cant) inc.push(`${num(e.cant)} ${medida(e.cant, e.u)}${e.n.toLowerCase() === e.u.toLowerCase() ? '' : ' de ' + e.n.toLowerCase()}`);
    inc.push(...(pq.incluye || []));
    const menu = extrasDe(x).filter(e => e.tipo === 'comida' && e.cant).map(e => e.n);
    return [inc.length ? 'Incluye: ' + inc.join(', ') : '', menu.length ? 'Menú: ' + menu.join(', ') : ''].filter(Boolean).join(' · ');
  }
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
// Al cotizar: MESA (tipo y color de mantel que le queda) y SILLA (tipo y color de moño). Las mesas no tienen color.
const norm = t => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
const esSilla = it => /silla/i.test(it?.cat || '');
const tipoPieza = it => !it ? '' : esSilla(it) ? 'silla' : /mesa/i.test(it.cat) ? 'mesa' : /moño|mono/i.test(it.cat) ? 'moño'
  : /mantel/i.test(it.cat) && !/cubremantel|funda/i.test(`${it.modelo} ${it.nombre}`) ? 'mantel' : '';
// Mesa elegida en un paquete del pedido (para saber qué manteles le quedan)
function mesaDe(x, pq) { const c = pq?.piezas.find(z => tipoPieza(Store.item(z.item)) === 'mesa'); return c ? (x?.elige?.[c.item] || c.item) : null; }
function opcionesPieza(id, mesa) {
  const b = Store.item(id); if (!b) return [];
  const t = tipoPieza(b);
  if (t === 'silla' || t === 'mesa' || t === 'moño') return Store.items.filter(o => o.cat === b.cat);
  if (t === 'mantel') { const mod = norm(Store.item(mesa)?.modelo || b.modelo); return Store.items.filter(o => tipoPieza(o) === 'mantel' && norm(o.modelo) === mod); }
  return Store.items.filter(o => o.cat === b.cat && o.modelo === b.modelo);   // cubremantel, funda: solo cambia el color
}
function preguntaPieza(id) {
  const b = Store.item(id) || {};
  return {silla: 'Tipo de silla', mesa: 'Tipo de mesa', mantel: 'Color de mantel', 'moño': 'Color de moño'}[tipoPieza(b)] || 'Color de ' + (b.modelo || b.cat || '').toLowerCase();
}
function etiquetaOpcion(o, b, todas) {
  const t = tipoPieza(b);
  if (t === 'silla' || t === 'mesa') return o.nombre.replace(/^silla\s+/i, '').replace(/^./, c => c.toUpperCase());
  const rep = (todas || []).filter(z => norm(z.color) === norm(o.color)).length > 1;
  return o.color && !rep ? o.color : o.nombre.replace(/^(mantel|moño|cubremantel)\s+/i, '').replace(/^./, c => c.toUpperCase());
}
// La silla del paquete marca cuántas personas son
const sillaDe = pq => pq?.piezas.find(c => tipoPieza(Store.item(c.item)) === 'silla') || null;
const personasDe = (x, pq) => { const sp = sillaDe(pq); return sp ? cantPieza(x, sp) : 0; };
// Cuántas de una pieza lleva un paquete del pedido: la ajustada a mano o la del paquete
const cantPieza = (x, c) => (x.ajustes?.[c.item] != null ? Number(x.ajustes[c.item]) : Math.ceil(x.cant * c.cant - 1e-9));
// Todas las piezas que aparta (sueltas + las de cada paquete, con la silla o color que eligió el cliente)
function expandir(p) {
  const m = {};
  for (const l of p.lineas) m[l.item] = (m[l.item] || 0) + l.cant;
  for (const x of p.paquetes || []) for (const c of Store.paquete(x.paquete)?.piezas || []) {
    const it = (c.elegible && x.elige?.[c.item]) || c.item;
    m[it] = (m[it] || 0) + cantPieza(x, c);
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
