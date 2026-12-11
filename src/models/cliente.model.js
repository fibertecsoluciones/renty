'use strict';
const {query} = require('../config/database');

const aJson = r => ({id: r.id, nombre: r.nombre, tel: r.telefono, dir: r.direccion, ref: r.referencia});

async function listar(negocioId, q) {
  const texto = String(q || '').trim().toLowerCase();
  const digitos = texto.replace(/\D/g, '');
  const r = await query(
    `select * from clientes where negocio_id = $1
       and ($2 = '' or lower(nombre) like '%' || $2 || '%' or (length($3) >= 3 and telefono like '%' || $3 || '%'))
     order by nombre limit 200`,
    [negocioId, texto, digitos]
  );
  return r.rows.map(aJson);
}

// Busca al cliente por teléfono; si existe actualiza sus datos, si no lo crea.
async function guardar(db, negocioId, c) {
  const tel = String(c.tel || '').replace(/\D/g, '');
  if (tel) {
    const ex = await db.query('select id from clientes where negocio_id = $1 and telefono = $2', [negocioId, tel]);
    if (ex.rows[0]) {
      await db.query('update clientes set nombre = $2, direccion = $3, referencia = $4 where id = $1', [ex.rows[0].id, c.nombre, c.dir || '', c.ref || '']);
      return ex.rows[0].id;
    }
  }
  const r = await db.query(
    'insert into clientes (negocio_id, nombre, telefono, direccion, referencia) values ($1, $2, $3, $4, $5) returning id',
    [negocioId, c.nombre || '', tel, c.dir || '', c.ref || '']
  );
  return r.rows[0].id;
}

module.exports = {listar, guardar};
