'use strict';
const {query} = require('../config/database');

async function listar(negocioId, desde) {
  const r = await query('select fecha, modo, articulo_id from carga_checks where negocio_id = $1 and fecha >= $2', [negocioId, desde]);
  return r.rows.map(x => ({fecha: x.fecha, modo: x.modo, articulo: x.articulo_id}));
}

async function marcar(negocioId, {fecha, modo, articulo, hecho}) {
  if (hecho) {
    await query(
      `insert into carga_checks (negocio_id, fecha, modo, articulo_id)
       select $1, $2, $3, id from articulos where id = $4 and negocio_id = $1
       on conflict do nothing`,
      [negocioId, fecha, modo, articulo]
    );
  } else {
    await query('delete from carga_checks where negocio_id = $1 and fecha = $2 and modo = $3 and articulo_id = $4', [negocioId, fecha, modo, articulo]);
  }
}

module.exports = {listar, marcar};
