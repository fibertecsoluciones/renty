'use strict';
// Datos de ejemplo para enseñar la app (modo DEMO). Las fechas se calculan a partir de hoy.
const {transaccion} = require('../config/database');
const Articulo = require('../models/articulo.model');
const Paquete = require('../models/paquete.model');
const {hoy, sumarDias} = require('../utils/fechas');

const ESTADOS = ['Apartado', 'Entregado', 'Recolectado', 'Liquidado'];
const PQ = {ban: 'Banquete de un tiempo (100 personas)', med: 'Medio banquete (100 personas)', for: 'Mesa con sillas forradas', sen: 'Mesa con sillas sencillas', tab: 'Tablón con mantel', g30: '30 mesas y 300 sillas forradas con moño', inf: 'Mesa infantil con sillas', cof: 'Coffee break', mes: 'Mesero independiente'};

// [días a la entrega, días a la recolección, hora entrega, hora recolección, evento, cliente, tel, dirección, referencia,
//  paquetes [[código, cantidad, opción]], piezas sueltas [[código, cantidad]], flete, estado, % de anticipo, daños]
const EJEMPLOS = [
  [-6, -5, '10:00', '12:00', 'Boda civil', 'Claudia Méndez', '5551234501', 'Av. Juárez 145, Col. Centro', 'Salón Los Arcos', [['for', 6]], [], 200, 'Liquidado', 0.5],
  [-3, -2, '09:00', '18:00', 'Cumpleaños 50', 'Roberto Salinas', '5551234502', 'Calle Pino 32, Col. Las Flores', 'Casa verde, portón negro', [['tab', 6]], [['sp', 60]], 150, 'Recolectado', 0.5, [['sp', 2]]],
  [-1, 0, '11:00', '10:00', 'Comida familiar', 'Javier Ortega', '5551234503', 'Privada Encinos 8, Fracc. Real del Valle', 'Frente al parque', [['tab', 4]], [['sp', 40]], 100, 'Entregado', 0.5],
  [0, 1, '09:00', '12:00', 'XV años', 'Martha Hernández', '5551234504', 'Jardín Las Palmas, Carretera a San Pedro km 3', 'Entrada por el estacionamiento', [['ban', 1], ['mes', 4]], [['ln', 1]], 300, 'Entregado', 0.5],
  [0, 1, '16:00', '11:00', 'Bautizo', 'Lupita Ramírez', '5551234505', 'Calle Morelos 210, Col. Hidalgo', 'Junto a la tienda Don Pepe', [['sen', 3]], [['nv', 1]], 100, 'Apartado', 0.3],
  [1, 2, '10:00', '13:00', 'Posada de oficina', 'Luis Sánchez', '5551234506', 'Ferretería Sánchez, Blvd. Industrial 500', 'Bodega trasera', [['tab', 6], ['cof', 40]], [['sv', 40]], 150, 'Apartado', 0.5],
  [2, 3, '08:00', '12:00', 'Primera comunión', 'Ana Gutiérrez', '5551234507', 'Calle Rosales 77, Col. Jardines', 'Casa de dos pisos color crema', [['for', 6]], [], 200, 'Apartado', 0.5],
  [5, 6, '09:00', '12:00', 'Graduación de kínder', 'Patricia Luna', '5551234508', 'Jardín de niños Benito Juárez, Calle 5 de Mayo 40', 'Patio principal', [['med', 1]], [['sp', 50]], 300, 'Apartado', 0.5],
  [5, 6, '12:00', '10:00', 'Cumpleaños infantil', 'Diego Torres', '5551234509', 'Calle Nogal 15, Col. Arboledas', 'Portón azul', [['inf', 6]], [['sp', 40], ['ln', 1]], 150, 'Apartado', 0.3],
  [9, 10, '15:00', '11:00', 'Posada vecinal', 'Carmen Ruiz', '5551234510', 'Calle Olivos esquina con Fresnos', 'Cerrada de la calle', [['tab', 12]], [['sp', 100], ['ln', 2], ['nv', 2]], 300, 'Apartado', 0.5],
  [14, 15, '10:00', '12:00', 'Boda religiosa', 'Sofía Castillo', '5551234511', 'Quinta San Gabriel, Camino Real 900', 'Preguntar por el encargado', [['ban', 1], ['mes', 5]], [['ln', 2]], 400, 'Apartado', 0.5],
  [21, 22, '12:00', '11:00', 'Boda', 'Karla y Andrés', '5551234513', 'Hacienda Los Laureles, Carretera Federal km 12', 'Salón principal', [['g30', 1], ['mes', 8]], [['lg', 1]], 500, 'Apartado', 0.4],
  [7, 8, '13:00', '11:00', 'Cumpleaños', 'Fernanda López', '5551234512', 'Calle Cedro 21, Col. Bosques', '', [['sen', 5], ['cof', 50]], [], 150, 'Cotización', 0]
];

async function cargarEjemplos(db, negocioId) {
  const T = hoy();
  const ids = await Articulo.crearCatalogoBase(db, negocioId);
  await Paquete.crearBase(db, negocioId, ids);
  const paquetes = await Paquete.listar(negocioId, db);
  const art = (await db.query('select id, precio, precio_reposicion from articulos where negocio_id = $1', [negocioId])).rows;
  const artDe = c => art.find(a => a.id === ids[c]);
  let nPed = 0, nCot = 0;
  for (const [dE, dR, hE, hR, evento, nombre, tel, dir, ref, paqs, sueltas, flete, estado, frac, danos] of EJEMPLOS) {
    const cot = estado === 'Cotización';
    const folio = cot ? 'C-' + String(++nCot).padStart(4, '0') : 'F-' + String(++nPed).padStart(4, '0');
    const cli = (await db.query('insert into clientes (negocio_id, nombre, telefono, direccion, referencia) values ($1, $2, $3, $4, $5) returning id', [negocioId, nombre, tel, dir, ref])).rows[0].id;
    const ent = sumarDias(T, dE);
    const p = (await db.query(
      `insert into pedidos (negocio_id, tipo, folio, cliente_id, evento, entrega_fecha, entrega_hora, recoleccion_fecha, recoleccion_hora, estado, flete)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) returning id`,
      [negocioId, cot ? 'cotizacion' : 'pedido', folio, cli, evento, ent, hE, sumarDias(T, dR), hR, estado, flete]
    )).rows[0].id;
    let total = flete;
    for (const [c, cant, opcion] of paqs) {
      const pq = paquetes.find(x => x.nombre === PQ[c]);
      total += cant * pq.precio;
      const linea = (await db.query(
        'insert into pedido_paquetes (pedido_id, paquete_id, nombre, unidad, cantidad, precio, opcion, extras) values ($1, $2, $3, $4, $5, $6, $7, $8) returning id',
        [p, pq.id, pq.nombre, pq.unidad, cant, pq.precio, opcion || '', JSON.stringify(pq.extras.map(e => {
          const base = /^(kg|litros)$/.test(e.u) ? Math.ceil(cant * e.a / e.b * 2 - 1e-9) / 2 : Math.ceil(cant * e.a / e.b - 1e-9);
          return {n: e.n, u: e.u, tipo: e.tipo, base, cant: base, precio: e.precio};
        }))]
      )).rows[0].id;
      for (const pz of pq.piezas) await db.query('insert into pedido_articulos (pedido_id, articulo_id, cantidad, precio, paquete_linea_id) values ($1, $2, $3, 0, $4)', [p, pz.item, Math.ceil(cant * pz.cant - 1e-9), linea]);
    }
    for (const [c, cant] of sueltas) {
      const a = artDe(c);
      total += cant * a.precio;
      await db.query('insert into pedido_articulos (pedido_id, articulo_id, cantidad, precio) values ($1, $2, $3, $4)', [p, a.id, cant, a.precio]);
    }
    const ant = Math.round(total * frac / 50) * 50;
    if (estado === 'Liquidado') {
      await db.query('insert into pagos (pedido_id, monto, fecha, concepto) values ($1, $2, $3, $4), ($1, $5, $6, $7)', [p, ant, sumarDias(T, dE - 7), 'Anticipo', total - ant, ent, 'Liquidación']);
    } else if (ant > 0) {
      await db.query('insert into pagos (pedido_id, monto, fecha, concepto) values ($1, $2, $3, $4)', [p, ant, sumarDias(T, Math.min(dE, 0) - 5), 'Anticipo']);
    }
    await db.query('insert into pedido_historial (pedido_id, estado, fecha) values ($1, $2, $3)', [p, cot ? 'Cotización' : 'Apartado', cot ? T : sumarDias(T, Math.min(dE, 0) - 5)]);
    if (!cot) {
      const pasos = ESTADOS.slice(1, ESTADOS.indexOf(estado) + 1);
      for (let i = 0; i < pasos.length; i++) await db.query('insert into pedido_historial (pedido_id, estado, fecha) values ($1, $2, $3)', [p, pasos[i], sumarDias(T, i === 0 ? dE : dR)]);
    }
    for (const [c, cant] of danos || []) {
      const a = artDe(c);
      await db.query('insert into danos (pedido_id, articulo_id, cantidad, monto) values ($1, $2, $3, $4)', [p, a.id, cant, cant * a.precio_reposicion]);
    }
  }
  await db.query('update negocios set folio_pedido = $2, folio_cotizacion = $3 where id = $1', [negocioId, nPed, nCot]);
}

// Borra todo lo del negocio y vuelve a cargar los ejemplos
async function reiniciar(negocioId) {
  await transaccion(async db => {
    await db.query('select id from negocios where id = $1 for update', [negocioId]);
    await db.query('delete from pedidos where negocio_id = $1', [negocioId]);
    await db.query('delete from carga_checks where negocio_id = $1', [negocioId]);
    await db.query('delete from clientes where negocio_id = $1', [negocioId]);
    await db.query('delete from paquetes where negocio_id = $1', [negocioId]);
    await db.query('delete from articulos where negocio_id = $1', [negocioId]);
    await cargarEjemplos(db, negocioId);
  });
}

module.exports = {cargarEjemplos, reiniciar};
