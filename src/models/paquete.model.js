'use strict';
// Paquetes y servicios: lo que se cotiza al cliente. Las piezas de un paquete se apartan del inventario.
const {query, transaccion} = require('../config/database');
const {HttpError} = require('../utils/errores');

// Paquetes base de un negocio nuevo (precios y cantidades de ejemplo, el dueño los ajusta).
// piezas: {código del catálogo base: cantidad por unidad}. insumos: lo que hay que comprar por unidad.
const BASE = [
  {nombre: 'Banquete completo (un tiempo)', cat: 'Banquetes', unidad: 'persona', precio: 260,
    desc: 'Tú disfruta tu evento, nosotros nos encargamos del resto.',
    incluye: ['Mesas', 'Sillas con cinturón y moño', 'Mantelería', 'Loza', 'Cristalería', 'Meseros', 'Refrescos', 'Hielo', 'Montaje y atención durante el evento'],
    menu: ['Barbacoa de res', 'Spaghetti', 'Salsa verde'],
    piezas: {sp: 1, fs: 1, cm: 1, mr: 0.1, xl: 0.1, xc: 0.1, lz: 1, cr: 1},
    insumos: [['Barbacoa de res', 0.25, 'kg'], ['Spaghetti', 0.08, 'kg'], ['Salsa verde', 0.05, 'litros'], ['Tortillas', 0.15, 'kg'], ['Refresco', 0.6, 'litros'], ['Hielo (bolsa de 5 kg)', 0.1, 'bolsas'], ['Meseros', 0.04, 'meseros']]},
  {nombre: 'Medio banquete', cat: 'Banquetes', unidad: 'persona', precio: 120,
    desc: 'Todo el montaje y servicio, la comida la pone el cliente.',
    incluye: ['Mesas', 'Sillas con funda', 'Mantelería', 'Loza', 'Cristalería', 'Meseros', 'Montaje y atención durante el evento'],
    piezas: {sp: 1, fs: 1, mr: 0.1, xl: 0.1, xc: 0.1, lz: 1, cr: 1}, insumos: [['Meseros', 0.04, 'meseros']]},
  {nombre: 'Mesa con sillas forradas', cat: 'Mesas y sillas', unidad: 'mesa de 10', precio: 380,
    desc: 'Mesa redonda con mantel hasta el piso, cubremantel y 10 sillas con funda.', incluye: ['Mesa redonda', '10 sillas con funda', 'Mantel hasta el piso', 'Cubremantel'],
    piezas: {mr: 1, xl: 1, xc: 1, sp: 10, fs: 10}},
  {nombre: 'Mesa con sillas sencillas', cat: 'Mesas y sillas', unidad: 'mesa de 10', precio: 220,
    desc: 'Mesa redonda con mantel y 10 sillas plegables.', incluye: ['Mesa redonda', '10 sillas plegables', 'Mantel'], piezas: {mr: 1, xr: 1, sp: 10}},
  {nombre: 'Tablón con mantel', cat: 'Mesas y sillas', unidad: 'tablón', precio: 120, desc: 'Tablón de 2.40 m con mantel, sin sillas.', incluye: ['Tablón 2.40 m', 'Mantel'], piezas: {mt: 1, xt: 1}},
  {nombre: 'Mesa infantil con sillas', cat: 'Mesas y sillas', unidad: 'mesa de 6', precio: 110, desc: 'Mesa infantil con 6 sillas infantiles.', incluye: ['Mesa infantil', '6 sillas infantiles'], piezas: {mi: 1, si: 6}},
  {nombre: 'Coffee break', cat: 'Servicios', unidad: 'persona', precio: 65, desc: 'Servicio de café para tu evento.', incluye: ['Café', 'Agua', 'Galletas y pan dulce', 'Desechables'],
    insumos: [['Café', 0.015, 'kg'], ['Agua', 0.5, 'litros'], ['Pan dulce', 1, 'piezas'], ['Galletas', 3, 'piezas']]},
  {nombre: 'Mesero independiente', cat: 'Servicios', unidad: 'mesero', precio: 450, desc: 'Mesero por 5 horas.', incluye: ['5 horas de servicio']}
];

const renglones = t => (t ? t.split('\n').map(s => s.trim()).filter(Boolean) : []);

async function listar(negocioId, db) {
  const c = db || {query};
  const p = await c.query('select * from paquetes where negocio_id = $1 and activo order by id', [negocioId]);
  const comp = await c.query(
    'select pa.paquete_id, pa.articulo_id, pa.cantidad from paquete_articulos pa join paquetes p on p.id = pa.paquete_id where p.negocio_id = $1 order by pa.articulo_id',
    [negocioId]
  );
  return p.rows.map(r => ({
    id: r.id, nombre: r.nombre, cat: r.categoria, unidad: r.unidad, precio: r.precio, desc: r.descripcion,
    opciones: renglones(r.opciones), incluye: renglones(r.incluye), menu: renglones(r.menu), insumos: r.insumos || [],
    piezas: comp.rows.filter(x => x.paquete_id === r.id).map(x => ({item: x.articulo_id, cant: x.cantidad}))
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
  for (const x of piezas) await db.query('insert into paquete_articulos (paquete_id, articulo_id, cantidad) values ($1, $2, $3)', [id, x.item, x.cant]);
}

async function crear(negocioId, d, db) {
  const run = async c => {
    const r = await c.query(
      'insert into paquetes (negocio_id, nombre, categoria, unidad, precio, descripcion, opciones, incluye, menu, insumos) values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) returning id',
      [negocioId, d.nombre, d.cat, d.unidad, d.precio, d.desc, d.opciones.join('\n'), d.incluye.join('\n'), d.menu.join('\n'), JSON.stringify(d.insumos)]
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
      [negocioId, id, d.nombre, d.cat, d.unidad, d.precio, d.desc, d.opciones.join('\n'), d.incluye.join('\n'), d.menu.join('\n'), JSON.stringify(d.insumos)]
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
    await crear(negocioId, {nombre: b.nombre, cat: b.cat, unidad: b.unidad, precio: b.precio, desc: b.desc, opciones: b.opciones || [], incluye: b.incluye || [], menu: b.menu || [],
      insumos: (b.insumos || []).map(([n, cant, u]) => ({n, cant, u})),
      piezas: Object.entries(b.piezas || {}).filter(([c]) => ids[c]).map(([c, cant]) => ({item: ids[c], cant}))}, db);
  }
}

module.exports = {listar, obtener, crear, actualizar, desactivar, crearBase};
