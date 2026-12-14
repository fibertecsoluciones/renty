'use strict';
const {query} = require('../config/database');

const CLAUSULAS = [
  'Aceptación del servicio. Al firmar este documento, el cliente confirma la contratación del servicio de acuerdo con los detalles aquí descritos.',
  'Condiciones de pago. Se requiere un abono para apartar la fecha. El saldo restante se liquida el día del evento, antes de iniciar el servicio.',
  'Daños o faltantes. El cliente se hace responsable por daños, pérdidas o faltantes del mobiliario y equipo, los cuales serán cobrados según su valor de reposición.',
  'Cancelación o reprogramación. En caso de cancelación o cambio de fecha, se deberá notificar con anticipación. El abono no es reembolsable, pero podrá tomarse como crédito para una nueva fecha, sujeta a disponibilidad.',
  'Aceptación. Al firmar, el cliente manifiesta que ha leído, entendido y aceptado las presentes condiciones.'
].join('\n');

const aJson = r => r && {id: r.id, nombre: r.nombre, giro: r.giro, tel: r.telefono, dir: r.direccion, logo: r.logo, clausulas: r.clausulas, plan: r.plan, color: r.color || '#4f46e5', casillas: r.casillas || '', leyenda: r.leyenda || '', saludo: r.wa_saludo || '', anticipoPct: r.anticipo_pct ?? 50, vigencia: r.vigencia ?? 7};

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
    `update negocios set nombre = $2, giro = $3, telefono = $4, direccion = $5, logo = $6, clausulas = $7, color = $8, casillas = $9, leyenda = $10, wa_saludo = $11, anticipo_pct = $12, vigencia = $13
     where id = $1 returning *`,
    [id, d.nombre, d.giro, d.tel, d.dir, d.logo, d.clausulas || CLAUSULAS, d.color, d.casillas, d.leyenda, d.saludo, d.anticipoPct, d.vigencia]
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
