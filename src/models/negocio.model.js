'use strict';
const {query} = require('../config/database');

const CLAUSULAS = [
  'El cliente recibe el mobiliario en buen estado y se compromete a devolverlo limpio y en las mismas condiciones.',
  'Cualquier artículo dañado, manchado o faltante se cobrará a precio de reposición.',
  'El apartado queda confirmado con el anticipo. Si el cliente cancela con menos de 48 horas de anticipación, el anticipo no es reembolsable.',
  'El saldo pendiente se liquida al momento de la entrega del mobiliario.',
  'La renta cubre hasta la fecha y hora de recolección indicadas. Cada día adicional se cobra al 50% del total.',
  'El mobiliario no debe exponerse a la lluvia sin lona ni usarse para fines distintos a los del evento.'
].join('\n');

const aJson = r => r && {id: r.id, nombre: r.nombre, giro: r.giro, tel: r.telefono, dir: r.direccion, logo: r.logo, clausulas: r.clausulas, plan: r.plan};

async function obtener(id) {
  const r = await query('select * from negocios where id = $1', [id]);
  return aJson(r.rows[0]);
}

async function crear(db, {nombre, giro, tel, dir}) {
  const r = await db.query(
    'insert into negocios (nombre, giro, telefono, direccion, clausulas) values ($1, coalesce($2, \'Mobiliario para eventos\'), $3, $4, $5) returning *',
    [nombre, giro || null, tel || '', dir || '', CLAUSULAS]
  );
  return aJson(r.rows[0]);
}

async function actualizar(id, d) {
  const r = await query(
    `update negocios set nombre = $2, giro = $3, telefono = $4, direccion = $5, logo = $6, clausulas = $7
     where id = $1 returning *`,
    [id, d.nombre, d.giro, d.tel, d.dir, d.logo, d.clausulas || CLAUSULAS]
  );
  return aJson(r.rows[0]);
}

// Siguiente folio (F-0001 para pedidos, C-0001 para cotizaciones). Usar dentro de una transacción.
async function siguienteFolio(db, negocioId, tipo) {
  const col = tipo === 'cotizacion' ? 'folio_cotizacion' : 'folio_pedido';
  const r = await db.query(`update negocios set ${col} = ${col} + 1 where id = $1 returning ${col} as n`, [negocioId]);
  return (tipo === 'cotizacion' ? 'C-' : 'F-') + String(r.rows[0].n).padStart(4, '0');
}

async function contar() {
  return (await query('select count(*)::int as n from negocios')).rows[0].n;
}

module.exports = {obtener, crear, actualizar, siguienteFolio, contar, CLAUSULAS};
