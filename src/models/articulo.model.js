'use strict';
const {query} = require('../config/database');

const aJson = r => ({id: r.id, nombre: r.nombre, cat: r.categoria, stock: r.stock, precio: r.precio, repo: r.precio_reposicion});

const BASE = [
  ['Silla plegable blanca', 'Sillas', 200, 15, 350],
  ['Silla Tiffany chocolate', 'Sillas', 80, 45, 900],
  ['Silla infantil', 'Sillas', 60, 10, 200],
  ['Mesa redonda 10 personas', 'Mesas', 20, 120, 1800],
  ['Tablón rectangular 2.40 m', 'Mesas', 25, 90, 1500],
  ['Mesa infantil', 'Mesas', 10, 60, 700],
  ['Mantel redondo blanco', 'Mantelería', 30, 50, 400],
  ['Mantel rectangular blanco', 'Mantelería', 30, 45, 350],
  ['Cubremantel de color', 'Mantelería', 40, 30, 200],
  ['Lona 6 x 8 m', 'Lonas', 3, 1200, 6000]
];

async function listar(negocioId) {
  const r = await query('select * from articulos where negocio_id = $1 and activo order by id', [negocioId]);
  return r.rows.map(aJson);
}

async function obtener(negocioId, id) {
  const r = await query('select * from articulos where negocio_id = $1 and id = $2', [negocioId, id]);
  return r.rows[0] ? aJson(r.rows[0]) : null;
}

async function crear(db, negocioId, a) {
  const r = await db.query(
    'insert into articulos (negocio_id, nombre, categoria, stock, precio, precio_reposicion) values ($1, $2, $3, $4, $5, $6) returning *',
    [negocioId, a.nombre, a.cat || 'Otros', a.stock, a.precio, a.repo]
  );
  return aJson(r.rows[0]);
}

async function actualizar(negocioId, id, a) {
  const r = await query(
    `update articulos set nombre = $3, categoria = $4, stock = $5, precio = $6, precio_reposicion = $7
     where negocio_id = $1 and id = $2 and activo returning *`,
    [negocioId, id, a.nombre, a.cat || 'Otros', a.stock, a.precio, a.repo]
  );
  return r.rows[0] ? aJson(r.rows[0]) : null;
}

// Se da de baja sin borrar, para no romper pedidos anteriores
async function desactivar(negocioId, id) {
  const r = await query('update articulos set activo = false where negocio_id = $1 and id = $2 returning id', [negocioId, id]);
  return r.rowCount > 0;
}

async function crearCatalogoBase(db, negocioId) {
  const ids = {};
  for (const [nombre, cat, stock, precio, repo] of BASE) ids[nombre] = (await crear(db, negocioId, {nombre, cat, stock, precio, repo})).id;
  return ids;
}

module.exports = {listar, obtener, crear, actualizar, desactivar, crearCatalogoBase};
