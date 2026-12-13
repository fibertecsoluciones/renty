'use strict';
// Paquetes y servicios: lo que se cotiza al cliente. Las piezas de un paquete se apartan del inventario.
const {query, transaccion} = require('../config/database');
const {HttpError} = require('../utils/errores');

// Paquetes base de un negocio nuevo (precios de ejemplo, el dueño los ajusta).
// [nombre, categoría, unidad, precio, descripción, opciones, piezas {código: cantidad por unidad}]
const BASE = [
  ['Banquete de un tiempo', 'Banquetes', 'persona', 220, 'Platillo de un tiempo servido, con mesa, silla, mantel y loza.', 'Barbacoa\nSpaghetti y salsa', {sp: 1, mr: 0.1, xr: 0.1, lz: 1}],
  ['Medio banquete', 'Banquetes', 'persona', 95, 'Mesa, silla, mantel, cubremantel y loza. Sin comida.', '', {sp: 1, mr: 0.1, xr: 0.1, xc: 0.1, lz: 1}],
  ['Mesa con sillas forradas', 'Mesas y sillas', 'mesa de 10', 380, 'Mesa redonda con mantel hasta el piso, cubremantel y 10 sillas con funda.', '', {mr: 1, xl: 1, xc: 1, sp: 10, fs: 10}],
  ['Mesa con sillas sencillas', 'Mesas y sillas', 'mesa de 10', 220, 'Mesa redonda con mantel y 10 sillas plegables.', '', {mr: 1, xr: 1, sp: 10}],
  ['Tablón con mantel', 'Mesas y sillas', 'tablón', 120, 'Tablón de 2.40 m con mantel, sin sillas.', '', {mt: 1, xt: 1}],
  ['Mesa infantil con sillas', 'Mesas y sillas', 'mesa de 6', 110, 'Mesa infantil con 6 sillas infantiles.', '', {mi: 1, si: 6}],
  ['Coffee break', 'Servicios', 'persona', 65, 'Café, agua, galletas y pan dulce.', '', {}],
  ['Mesero independiente', 'Servicios', 'mesero', 450, 'Mesero por 5 horas.', '', {}]
];

async function listar(negocioId, db) {
  const c = db || {query};
  const p = await c.query('select * from paquetes where negocio_id = $1 and activo order by id', [negocioId]);
  const comp = await c.query(
    'select pa.paquete_id, pa.articulo_id, pa.cantidad from paquete_articulos pa join paquetes p on p.id = pa.paquete_id where p.negocio_id = $1 order by pa.articulo_id',
    [negocioId]
  );
  return p.rows.map(r => ({
    id: r.id, nombre: r.nombre, cat: r.categoria, unidad: r.unidad, precio: r.precio, desc: r.descripcion,
    opciones: r.opciones ? r.opciones.split('\n').map(s => s.trim()).filter(Boolean) : [],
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
      'insert into paquetes (negocio_id, nombre, categoria, unidad, precio, descripcion, opciones) values ($1, $2, $3, $4, $5, $6, $7) returning id',
      [negocioId, d.nombre, d.cat, d.unidad, d.precio, d.desc, d.opciones.join('\n')]
    );
    await guardarPiezas(c, negocioId, r.rows[0].id, d.piezas);
    return obtener(negocioId, r.rows[0].id, c);
  };
  return db ? run(db) : transaccion(run);
}

async function actualizar(negocioId, id, d) {
  return transaccion(async c => {
    const r = await c.query(
      'update paquetes set nombre = $3, categoria = $4, unidad = $5, precio = $6, descripcion = $7, opciones = $8 where negocio_id = $1 and id = $2 and activo returning id',
      [negocioId, id, d.nombre, d.cat, d.unidad, d.precio, d.desc, d.opciones.join('\n')]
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
  for (const [nombre, cat, unidad, precio, desc, opciones, piezas] of BASE) {
    await crear(negocioId, {nombre, cat, unidad, precio, desc, opciones: opciones ? opciones.split('\n') : [],
      piezas: Object.entries(piezas).filter(([c]) => ids[c]).map(([c, cant]) => ({item: ids[c], cant}))}, db);
  }
}

module.exports = {listar, obtener, crear, actualizar, desactivar, crearBase};
