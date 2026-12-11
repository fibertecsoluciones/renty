'use strict';
// Inventario libre por fecha: stock menos lo que ocupan los pedidos Apartados o Entregados
// cuyo periodo (entrega a recolección) se cruza con el rango pedido. Se toma el día más ocupado.
const {query} = require('../config/database');
const {HttpError} = require('../utils/errores');

const OCUPAN = ['Apartado', 'Entregado'];

async function libres(db, negocioId, desde, hasta, excluirPedidoId) {
  const r = await (db || {query}).query(
    `with dias as (select generate_series($2::date, $3::date, interval '1 day')::date as dia),
     uso as (
       select pa.articulo_id, d.dia, sum(pa.cantidad) as usado
       from pedidos p
       join pedido_articulos pa on pa.pedido_id = p.id
       join dias d on d.dia between p.entrega_fecha and p.recoleccion_fecha
       where p.negocio_id = $1 and p.tipo = 'pedido' and p.estado = any($5) and p.id <> coalesce($4, 0)
       group by pa.articulo_id, d.dia
     )
     select a.id, a.nombre, a.stock, a.stock - coalesce(max(u.usado), 0) as libres
     from articulos a left join uso u on u.articulo_id = a.id
     where a.negocio_id = $1
     group by a.id`,
    [negocioId, desde, hasta, excluirPedidoId || null, OCUPAN]
  );
  const out = {};
  for (const row of r.rows) out[row.id] = {nombre: row.nombre, stock: row.stock, libres: Number(row.libres)};
  return out;
}

// Lanza 409 si alguna línea pide más de lo libre en esas fechas.
async function verificar(db, negocioId, lineas, desde, hasta, excluirPedidoId) {
  const lib = await libres(db, negocioId, desde, hasta, excluirPedidoId);
  const faltan = [];
  for (const l of lineas) {
    const a = lib[l.item];
    const disponibles = a ? Math.max(0, a.libres) : 0;
    if (l.cant > disponibles) faltan.push({articulo: l.item, nombre: a ? a.nombre : 'Artículo', pedidas: l.cant, libres: disponibles});
  }
  if (faltan.length) {
    throw new HttpError(409, 'Sin stock suficiente: ' + faltan.map(f => `${f.nombre}, pides ${f.pedidas} y hay ${f.libres} libres`).join('; '), {faltan});
  }
}

module.exports = {libres, verificar, OCUPAN};
