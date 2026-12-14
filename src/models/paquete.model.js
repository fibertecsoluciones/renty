'use strict';
// Paquetes y servicios: lo que se cotiza al cliente. Las piezas de un paquete se apartan del inventario.
const {query, transaccion} = require('../config/database');
const {HttpError} = require('../utils/errores');

// Paquetes base de un negocio nuevo (precios y cantidades de ejemplo, el dueño los ajusta).
// Paquete con precio fijo: piezas {código del catálogo base: cantidad}; con * se escoge modelo y color al cotizar.
// extras: [nombre, medida, cantidad, 1, precio si piden más, tipo].
const BASE = [
  {nombre: 'Banquete de un tiempo (100 personas)', cat: 'Banquetes', unidad: 'paquete', precio: 26000,
    desc: 'Tú disfruta tu evento, nosotros nos encargamos del resto.', incluye: ['Montaje y atención durante el evento'],
    piezas: {'sp*': 100, 'cm*': 100, mr: 10, xl: 10, xc: 10, lz: 100, cr: 100},
    extras: [['Meseros', 'meseros', 4, 1, 450, 'personal'], ['Refresco', 'litros', 50, 1, 0, 'bebida'], ['Hielo', 'bolsas', 10, 1, 0, 'bebida'],
      ['Barbacoa de res', 'kg', 25, 1, 0, 'comida'], ['Spaghetti', 'kg', 8, 1, 0, 'comida'], ['Salsa verde', 'litros', 5, 1, 0, 'comida']]},
  {nombre: 'Medio banquete (100 personas)', cat: 'Banquetes', unidad: 'paquete', precio: 12000,
    desc: 'Todo el montaje y servicio, la comida la pone el cliente.', incluye: ['Montaje y atención durante el evento'],
    piezas: {'sp*': 100, 'cm*': 100, mr: 10, xl: 10, xc: 10, lz: 100, cr: 100}, extras: [['Meseros', 'meseros', 4, 1, 450, 'personal']]},
  {nombre: '30 mesas y 300 sillas forradas con moño', cat: 'Mesas y sillas', unidad: 'paquete', precio: 7500,
    desc: '30 mesas redondas con mantel, 300 sillas forradas con moño y 2 tablones con mantel.', piezas: {mr: 30, 'xl*': 30, sp: 300, fs: 300, 'cb*': 300, mt: 2, xt: 2}},
  {nombre: 'Mesa con sillas forradas', cat: 'Mesas y sillas', unidad: 'paquete', precio: 380,
    desc: 'Mesa redonda de 10 con mantel hasta el piso, cubremantel y sillas con funda y moño.', piezas: {mr: 1, xl: 1, xc: 1, sp: 10, fs: 10, 'cb*': 10}},
  {nombre: 'Mesa con sillas sencillas', cat: 'Mesas y sillas', unidad: 'paquete', precio: 220, desc: 'Mesa redonda de 10 con mantel y 10 sillas.', piezas: {mr: 1, xr: 1, 'sp*': 10}},
  {nombre: 'Tablón con mantel', cat: 'Mesas y sillas', unidad: 'paquete', precio: 120, desc: 'Tablón de 2.40 m con mantel, sin sillas.', piezas: {mt: 1, xt: 1}},
  {nombre: 'Mesa infantil con sillas', cat: 'Mesas y sillas', unidad: 'paquete', precio: 110, desc: 'Mesa infantil con 6 sillas infantiles.', piezas: {mi: 1, si: 6}},
  {nombre: 'Coffee break', cat: 'Servicios', unidad: 'persona', precio: 65, desc: 'Café, agua, galletas y pan dulce.',
    extras: [['Café', 'kg', 1, 60, 0, 'bebida'], ['Agua', 'litros', 1, 2, 0, 'bebida'], ['Pan dulce', 'piezas', 1, 1, 0, 'comida']]},
  {nombre: 'Mesero independiente', cat: 'Servicios', unidad: 'mesero', precio: 450, desc: 'Mesero por 5 horas.'}
];

// Extras: {n, u, a, b, precio, tipo}. Los de la versión anterior ({n, cant, u}) se leen como "cant por unidad".
const extra = x => ({n: x.n, u: x.u || '', a: Number(x.a ?? x.cant) || 0, b: Number(x.b) || 1, precio: Number(x.precio) || 0, tipo: x.tipo || 'otro'});

const renglones = t => (t ? t.split('\n').map(s => s.trim()).filter(Boolean) : []);

async function listar(negocioId, db) {
  const c = db || {query};
  const p = await c.query('select * from paquetes where negocio_id = $1 and activo order by id', [negocioId]);
  const comp = await c.query(
    // Al cotizar se escoge tipo de mesa y su mantel, y tipo de silla y su moño
    `select pa.paquete_id, pa.articulo_id, pa.cantidad, (pa.elegible or a.categoria ~* '(silla|mesa|mantel|moño|mono)') as elegible
       from paquete_articulos pa join paquetes p on p.id = pa.paquete_id join articulos a on a.id = pa.articulo_id
      where p.negocio_id = $1 order by pa.articulo_id`,
    [negocioId]
  );
  return p.rows.map(r => ({
    id: r.id, nombre: r.nombre, cat: r.categoria, unidad: r.unidad, precio: r.precio, desc: r.descripcion,
    opciones: renglones(r.opciones), incluye: renglones(r.incluye), extras: (r.insumos || []).map(extra),
    piezas: comp.rows.filter(x => x.paquete_id === r.id).map(x => ({item: x.articulo_id, cant: x.cantidad, elegible: x.elegible}))
  }));
}

async function obtener(negocioId, id, db) {
  const p = (await listar(negocioId, db)).find(x => x.id === id);
  if (!p) throw new HttpError(404, 'Paquete no encontrado');
  return p;
}

async function guardarPiezas(db, negocioId, id, piezas) {
  if (piezas.length) {
    const ok = await db.query('select count(*)::int as n from articulos where negocio_id = $1 and id = any($2)', [negocioId, piezas.map(x => x.item)]);
    if (ok.rows[0].n !== piezas.length) throw new HttpError(400, 'Hay una pieza que no existe en tu inventario');
  }
  await db.query('delete from paquete_articulos where paquete_id = $1', [id]);
  for (const x of piezas) await db.query('insert into paquete_articulos (paquete_id, articulo_id, cantidad, elegible) values ($1, $2, $3, $4)', [id, x.item, x.cant, x.elegible]);
}

async function crear(negocioId, d, db) {
  const run = async c => {
    const r = await c.query(
      'insert into paquetes (negocio_id, nombre, categoria, unidad, precio, descripcion, opciones, incluye, menu, insumos) values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) returning id',
      [negocioId, d.nombre, d.cat, d.unidad, d.precio, d.desc, d.opciones.join('\n'), d.incluye.join('\n'), '', JSON.stringify(d.extras)]
    );
    await guardarPiezas(c, negocioId, r.rows[0].id, d.piezas);
    return obtener(negocioId, r.rows[0].id, c);
  };
  return db ? run(db) : transaccion(run);
}

async function actualizar(negocioId, id, d) {
  return transaccion(async c => {
    const r = await c.query(
      'update paquetes set nombre = $3, categoria = $4, unidad = $5, precio = $6, descripcion = $7, opciones = $8, incluye = $9, menu = $10, insumos = $11 where negocio_id = $1 and id = $2 and activo returning id',
      [negocioId, id, d.nombre, d.cat, d.unidad, d.precio, d.desc, d.opciones.join('\n'), d.incluye.join('\n'), '', JSON.stringify(d.extras)]
    );
    if (!r.rowCount) throw new HttpError(404, 'Paquete no encontrado');
    await guardarPiezas(c, negocioId, id, d.piezas);
    return obtener(negocioId, id, c);
  });
}

async function desactivar(negocioId, id) {
  const r = await query('update paquetes set activo = false where negocio_id = $1 and id = $2', [negocioId, id]);
  return r.rowCount > 0;
}

// Crea los paquetes base usando los ids del catálogo base {código: id}
async function crearBase(db, negocioId, ids) {
  for (const b of BASE) {
    const piezas = Object.entries(b.piezas || {}).map(([c, cant]) => ({cod: c.replace('*', ''), elegible: c.endsWith('*'), cant}))
      .filter(x => ids[x.cod]).map(x => ({item: ids[x.cod], cant: x.cant, elegible: x.elegible}));
    await crear(negocioId, {nombre: b.nombre, cat: b.cat, unidad: b.unidad, precio: b.precio, desc: b.desc, opciones: b.opciones || [], incluye: b.incluye || [],
      extras: (b.extras || []).map(([n, u, a, bb, precio, tipo]) => ({n, u, a, b: bb, precio, tipo})), piezas}, db);
  }
}

module.exports = {listar, obtener, crear, actualizar, desactivar, crearBase};
