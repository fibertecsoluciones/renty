'use strict';
// Inventario: cada artículo es un tipo de pieza con su modelo y color (control por unidad).
const {query} = require('../config/database');

const aJson = r => ({id: r.id, nombre: r.nombre, cat: r.categoria, modelo: r.modelo, color: r.color, stock: r.stock, precio: r.precio, repo: r.precio_reposicion});

// Catálogo base de un negocio nuevo: [código, nombre, categoría, modelo, color, stock, precio, reposición]
const BASE = [
  ['sp', 'Silla plegable blanca', 'Sillas', 'Plegable', 'Blanco', 400, 15, 350],
  ['sv', 'Silla Venecia blanca', 'Sillas', 'Venecia', 'Blanco', 100, 25, 600],
  ['sc', 'Silla crossback madera', 'Sillas', 'Crossback', 'Madera natural', 60, 45, 1200],
  ['st', 'Silla Tiffany chocolate', 'Sillas', 'Tiffany', 'Chocolate', 80, 45, 900],
  ['sd', 'Silla Tiffany dorada', 'Sillas', 'Tiffany', 'Dorado', 40, 50, 950],
  ['si', 'Silla infantil', 'Sillas', 'Infantil', 'Colores', 60, 10, 200],
  ['mr', 'Mesa redonda 10 personas', 'Mesas', 'Redonda', '', 45, 120, 1800],
  ['mt', 'Tablón rectangular 2.40 m', 'Mesas', 'Tablón', '', 25, 90, 1500],
  ['mi', 'Mesa infantil', 'Mesas', 'Infantil', 'Colores', 10, 60, 700],
  ['xr', 'Mantel redondo blanco', 'Mantelería', 'Redonda', 'Blanco', 30, 50, 400],
  ['xl', 'Mantel largo redondo blanco', 'Mantelería', 'Redonda', 'Blanco', 45, 80, 600],
  ['xt', 'Mantel para tablón blanco', 'Mantelería', 'Tablón', 'Blanco', 30, 45, 350],
  ['xc', 'Cubremantel rosa', 'Mantelería', 'Cubremantel', 'Rosa', 40, 30, 200],
  ['fs', 'Funda para silla blanca', 'Mantelería', 'Funda', 'Blanco', 400, 12, 150],
  ['lz', 'Juego de loza (plato, cubiertos y vaso)', 'Loza', 'Juego', 'Blanco', 300, 12, 120],
  ['ln', 'Toldo 6 x 8 m', 'Toldos', '6 x 8 m', 'Blanco', 3, 1200, 6000],
  ['nv', 'Nevera grande', 'Neveras', 'Grande', '', 6, 350, 2500],
  ['cm', 'Moño rosa para silla', 'Moños', 'Cinturón y moño', 'Rosa', 200, 10, 80],
  ['cd', 'Moño dorado para silla', 'Moños', 'Cinturón y moño', 'Dorado', 150, 10, 80],
  ['cr', 'Vaso de cristal', 'Cristalería', 'Vaso', 'Transparente', 300, 5, 40],
  ['lg', 'Toldo 10 x 20 m', 'Toldos', '10 x 20 m', 'Blanco', 2, 2800, 15000],
  ['xd', 'Mantel largo redondo dorado', 'Mantelería', 'Redonda', 'Dorado', 20, 80, 600],
  ['xn', 'Mantel largo redondo negro', 'Mantelería', 'Redonda', 'Negro', 20, 80, 600],
  ['xo', 'Cubremantel dorado', 'Mantelería', 'Cubremantel', 'Dorado', 30, 30, 200],
  ['xb', 'Cubremantel blanco', 'Mantelería', 'Cubremantel', 'Blanco', 30, 30, 200],
  ['cb', 'Moño blanco para silla', 'Moños', 'Cinturón y moño', 'Blanco', 400, 10, 80],
  ['xu', 'Mantel para tablón dorado', 'Mantelería', 'Tablón', 'Dorado', 15, 45, 350],
  ['xi', 'Mantel infantil de colores', 'Mantelería', 'Infantil', 'Colores', 10, 30, 200]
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
    'insert into articulos (negocio_id, nombre, categoria, modelo, color, stock, precio, precio_reposicion) values ($1, $2, $3, $4, $5, $6, $7, $8) returning *',
    [negocioId, a.nombre, a.cat || 'Otros', a.modelo || '', a.color || '', a.stock, a.precio, a.repo]
  );
  return aJson(r.rows[0]);
}

async function actualizar(negocioId, id, a) {
  const r = await query(
    `update articulos set nombre = $3, categoria = $4, modelo = $5, color = $6, stock = $7, precio = $8, precio_reposicion = $9
     where negocio_id = $1 and id = $2 and activo returning *`,
    [negocioId, id, a.nombre, a.cat || 'Otros', a.modelo || '', a.color || '', a.stock, a.precio, a.repo]
  );
  return r.rows[0] ? aJson(r.rows[0]) : null;
}

// Se da de baja sin borrar, para no romper pedidos anteriores
async function desactivar(negocioId, id) {
  const r = await query('update articulos set activo = false where negocio_id = $1 and id = $2 returning id', [negocioId, id]);
  return r.rowCount > 0;
}

// Crea el catálogo base y devuelve {código: id}
async function crearCatalogoBase(db, negocioId) {
  const ids = {};
  for (const [cod, nombre, cat, modelo, color, stock, precio, repo] of BASE) ids[cod] = (await crear(db, negocioId, {nombre, cat, modelo, color, stock, precio, repo})).id;
  return ids;
}

module.exports = {listar, obtener, crear, actualizar, desactivar, crearCatalogoBase};
