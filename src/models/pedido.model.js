'use strict';
// Pedidos y cotizaciones con sus artículos, pagos, daños e historial.
const {query, transaccion} = require('../config/database');
const Negocio = require('./negocio.model');
const Cliente = require('./cliente.model');
const Paquete = require('./paquete.model');
const Disponibilidad = require('../services/disponibilidad.service');
const {HttpError} = require('../utils/errores');
const {hoy} = require('../utils/fechas');

const ESTADOS = ['Cotización', 'Apartado', 'Entregado', 'Recolectado', 'Liquidado', 'Cancelado'];
const hhmm = t => String(t || '').slice(0, 5);

// Arma la respuesta de varios pedidos con 5 consultas en total
async function armar(db, filas) {
  if (!filas.length) return [];
  const ids = filas.map(f => f.id);
  // En orden (no en paralelo) porque dentro de una transacción se usa una sola conexión
  const lin = await db.query('select pedido_id, articulo_id, cantidad, precio, paquete_linea_id from pedido_articulos where pedido_id = any($1) order by id', [ids]);
  const paq = await db.query('select id, pedido_id, paquete_id, nombre, unidad, cantidad, precio, opcion, elecciones, extras, ajustes from pedido_paquetes where pedido_id = any($1) order by id', [ids]);
  const pag = await db.query('select id, pedido_id, monto, fecha, concepto from pagos where pedido_id = any($1) order by fecha, id', [ids]);
  const dan = await db.query('select d.pedido_id, d.articulo_id, d.cantidad, d.monto, a.nombre from danos d join articulos a on a.id = d.articulo_id where d.pedido_id = any($1) order by d.id', [ids]);
  const his = await db.query('select pedido_id, estado, fecha from pedido_historial where pedido_id = any($1) order by creado_en, id', [ids]);
  const por = (rows, id) => rows.filter(r => r.pedido_id === id);
  return filas.map(f => ({
    id: f.id,
    tipo: f.tipo,
    folio: f.folio,
    evento: f.evento,
    estado: f.estado,
    cliente: {id: f.cliente_id, nombre: f.cli_nombre || '', tel: f.cli_tel || '', dir: f.cli_dir || '', ref: f.cli_ref || ''},
    ent: {d: f.entrega_fecha, h: hhmm(f.entrega_hora)},
    rec: {d: f.recoleccion_fecha, h: hhmm(f.recoleccion_hora)},
    flete: f.flete,
    notas: f.notas,
    lineas: por(lin.rows, f.id).filter(l => l.paquete_linea_id == null).map(l => ({item: l.articulo_id, cant: l.cantidad, precio: l.precio})),
    paquetes: por(paq.rows, f.id).map(x => ({paquete: x.paquete_id, nombre: x.nombre, unidad: x.unidad, cant: x.cantidad, precio: x.precio, opcion: x.opcion, elige: x.elecciones || {}, extras: x.extras || [], ajustes: x.ajustes || {}})),
    // Todas las piezas que aparta el pedido (sueltas + las de sus paquetes)
    reservas: Object.values(por(lin.rows, f.id).reduce((m, l) => { (m[l.articulo_id] ||= {item: l.articulo_id, cant: 0}).cant += l.cantidad; return m; }, {})),
    pagos: por(pag.rows, f.id).map(p => ({id: p.id, m: p.monto, f: p.fecha, n: p.concepto})),
    cargos: por(dan.rows, f.id).map(d => ({item: d.articulo_id, cant: d.cantidad, monto: d.monto, n: d.nombre})),
    hist: por(his.rows, f.id).map(h => ({e: h.estado, f: h.fecha}))
  }));
}

const SELECT = `select p.*, c.nombre as cli_nombre, c.telefono as cli_tel, c.direccion as cli_dir, c.referencia as cli_ref
  from pedidos p left join clientes c on c.id = p.cliente_id`;

async function listar(negocioId, {desde, hasta, estado, q} = {}) {
  const r = await query(
    `${SELECT} where p.negocio_id = $1
       and ($2::date is null or p.recoleccion_fecha >= $2)
       and ($3::date is null or p.entrega_fecha <= $3)
       and ($4::text is null or p.estado = $4)
       and ($5::text is null or lower(c.nombre) like '%' || lower($5) || '%' or p.folio ilike '%' || $5 || '%'
            or (length(regexp_replace($5, '\\D', '', 'g')) >= 3 and c.telefono like '%' || regexp_replace($5, '\\D', '', 'g') || '%'))
     order by p.entrega_fecha, p.entrega_hora, p.id`,
    [negocioId, desde || null, hasta || null, estado || null, q || null]
  );
  return armar({query}, r.rows);
}

async function obtener(negocioId, id, db) {
  const c = db || {query};
  const r = await c.query(`${SELECT} where p.negocio_id = $1 and p.id = $2`, [negocioId, id]);
  if (!r.rows[0]) throw new HttpError(404, 'Pedido no encontrado');
  return (await armar(c, r.rows))[0];
}

// Bloquea el negocio para que dos guardados al mismo tiempo no aparten las mismas sillas
const bloquear = (db, negocioId) => db.query('select id from negocios where id = $1 for update', [negocioId]);

async function fila(db, negocioId, id) {
  const r = await db.query('select * from pedidos where negocio_id = $1 and id = $2', [negocioId, id]);
  if (!r.rows[0]) throw new HttpError(404, 'Pedido no encontrado');
  return r.rows[0];
}

async function validarArticulos(db, negocioId, lineas) {
  if (!lineas.length) return;
  const ids = lineas.map(l => l.item);
  const r = await db.query('select id, precio from articulos where negocio_id = $1 and id = any($2)', [negocioId, ids]);
  const precios = new Map(r.rows.map(a => [a.id, a.precio]));
  for (const l of lineas) {
    if (!precios.has(l.item)) throw new HttpError(400, 'Hay un artículo que no existe en tu catálogo');
    if (l.precio == null) l.precio = precios.get(l.item);
  }
}

// Completa los paquetes con su nombre, unidad y precio, y calcula todas las piezas que aparta el pedido.
// Una pieza con cantidad fraccionaria (0.1 mesa por persona) se redondea hacia arriba.
async function preparar(db, negocioId, d) {
  await validarArticulos(db, negocioId, d.lineas);
  const catalogo = d.paquetes.length ? await Paquete.listar(negocioId, db) : [];
  const total = {};
  for (const l of d.lineas) total[l.item] = (total[l.item] || 0) + l.cant;
  for (const x of d.paquetes) {
    const pq = catalogo.find(c => c.id === x.paquete);
    if (!pq) throw new HttpError(400, 'Hay un paquete que no existe en tu catálogo');
    x.nombre = pq.nombre; x.unidad = pq.unidad;
    if (x.precio == null) x.precio = pq.precio;
    if (pq.opciones.length && !pq.opciones.includes(x.opcion)) x.opcion = pq.opciones[0];
    if (!pq.opciones.length) x.opcion = '';
    // Pieza elegida por el cliente: otra de la misma categoría (ej. silla Tiffany dorada en vez de plegable)
    const elige = {};
    for (const c of pq.piezas) {
      const otra = c.elegible ? Number(x.elige?.[c.item]) : 0;
      if (otra && otra !== c.item) {
        if (!await mismaCategoria(db, negocioId, c.item, otra)) throw new HttpError(400, 'La pieza elegida no es del mismo tipo');
        elige[c.item] = otra;
      }
    }
    x.elige = elige;
    // Cantidad ajustada a mano para este pedido, o la del paquete
    const ajustes = {};
    for (const c of pq.piezas) if (x.ajustes?.[c.item] != null) ajustes[c.item] = x.ajustes[c.item];
    x.ajustes = ajustes;
    x.piezas = pq.piezas.map(c => ({item: elige[c.item] || c.item, cant: ajustes[c.item] ?? Math.ceil(x.cant * c.cant - 1e-9)}));
    // Extras (meseros, refresco…): lo calculado por invitados es lo incluido; si piden más, se cobra aparte
    x.extras = pq.extras.map(e => {
      const base = cantidadExtra(x.cant * e.a / e.b, e.u), pedida = x.extras?.find(y => y.n === e.n);
      return {n: e.n, u: e.u, tipo: e.tipo, base, cant: pedida ? pedida.cant : base, precio: e.precio};
    });
    for (const c of x.piezas) total[c.item] = (total[c.item] || 0) + c.cant;
  }
  return Object.entries(total).map(([item, cant]) => ({item: Number(item), cant}));
}

const MEDIDA = /^(kg|kilos?|l|litros?|lts?)$/i;
// Redondea hacia arriba: medio kilo o medio litro en medidas, piezas completas en lo demás
const cantidadExtra = (v, u) => (MEDIDA.test(u) ? Math.ceil(v * 2 - 1e-9) / 2 : Math.ceil(v - 1e-9));

async function mismaCategoria(db, negocioId, a, b) {
  const r = await db.query('select count(distinct categoria)::int as c, count(*)::int as n from articulos where negocio_id = $1 and id = any($2) and activo', [negocioId, [a, b]]);
  return r.rows[0].n === 2 && r.rows[0].c === 1;
}

async function guardarLineas(db, pedidoId, d) {
  await db.query('delete from pedido_paquetes where pedido_id = $1', [pedidoId]);
  await db.query('delete from pedido_articulos where pedido_id = $1', [pedidoId]);
  for (const l of d.lineas) {
    await db.query('insert into pedido_articulos (pedido_id, articulo_id, cantidad, precio) values ($1, $2, $3, $4)', [pedidoId, l.item, l.cant, l.precio]);
  }
  for (const x of d.paquetes) {
    const r = await db.query(
      'insert into pedido_paquetes (pedido_id, paquete_id, nombre, unidad, cantidad, precio, opcion, elecciones, extras, ajustes) values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) returning id',
      [pedidoId, x.paquete, x.nombre, x.unidad, x.cant, x.precio, x.opcion, JSON.stringify(x.elige), JSON.stringify(x.extras), JSON.stringify(x.ajustes)]
    );
    for (const c of x.piezas) {
      if (c.cant > 0) await db.query('insert into pedido_articulos (pedido_id, articulo_id, cantidad, precio, paquete_linea_id) values ($1, $2, $3, 0, $4)', [pedidoId, c.item, c.cant, r.rows[0].id]);
    }
  }
}

// Piezas que aparta un pedido ya guardado, sumadas por artículo
const reservasDe = async (db, pedidoId) => (await db.query(
  'select articulo_id as item, sum(cantidad)::int as cant from pedido_articulos where pedido_id = $1 group by articulo_id', [pedidoId]
)).rows;

const historial = (db, pedidoId, estado) => db.query('insert into pedido_historial (pedido_id, estado, fecha) values ($1, $2, $3)', [pedidoId, estado, hoy()]);

async function crear(negocioId, d) {
  return transaccion(async db => {
    await bloquear(db, negocioId);
    const reservas = await preparar(db, negocioId, d);
    const tipo = d.tipo === 'cotizacion' ? 'cotizacion' : 'pedido';
    if (tipo === 'pedido') await Disponibilidad.verificar(db, negocioId, reservas, d.ent.d, d.rec.d, null);
    const clienteId = d.cliente.nombre || d.cliente.tel ? await Cliente.guardar(db, negocioId, d.cliente) : null;
    const folio = await Negocio.siguienteFolio(db, negocioId, tipo);
    const estado = tipo === 'cotizacion' ? 'Cotización' : 'Apartado';
    const r = await db.query(
      `insert into pedidos (negocio_id, tipo, folio, cliente_id, evento, entrega_fecha, entrega_hora, recoleccion_fecha, recoleccion_hora, estado, flete, notas)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12) returning id`,
      [negocioId, tipo, folio, clienteId, d.evento, d.ent.d, d.ent.h, d.rec.d, d.rec.h, estado, d.flete, d.notas]
    );
    const id = r.rows[0].id;
    await guardarLineas(db, id, d);
    if (tipo === 'pedido' && d.anticipo > 0) await db.query('insert into pagos (pedido_id, monto, fecha, concepto) values ($1, $2, $3, $4)', [id, d.anticipo, hoy(), 'Anticipo']);
    await historial(db, id, estado);
    return obtener(negocioId, id, db);
  });
}

async function actualizar(negocioId, id, d) {
  return transaccion(async db => {
    await bloquear(db, negocioId);
    const p = await fila(db, negocioId, id);
    const reservas = await preparar(db, negocioId, d);
    if (p.tipo === 'pedido' && Disponibilidad.OCUPAN.includes(p.estado)) await Disponibilidad.verificar(db, negocioId, reservas, d.ent.d, d.rec.d, id);
    const clienteId = d.cliente.nombre || d.cliente.tel ? await Cliente.guardar(db, negocioId, d.cliente) : null;
    await db.query(
      `update pedidos set cliente_id = $3, evento = $4, entrega_fecha = $5, entrega_hora = $6, recoleccion_fecha = $7, recoleccion_hora = $8,
         flete = $9, notas = $10, actualizado_en = now() where negocio_id = $1 and id = $2`,
      [negocioId, id, clienteId, d.evento, d.ent.d, d.ent.h, d.rec.d, d.rec.h, d.flete, d.notas]
    );
    await guardarLineas(db, id, d);
    return obtener(negocioId, id, db);
  });
}

async function cambiarEstado(negocioId, id, estado) {
  if (!ESTADOS.includes(estado) || estado === 'Cotización') throw new HttpError(400, 'Estado no válido');
  return transaccion(async db => {
    await bloquear(db, negocioId);
    const p = await fila(db, negocioId, id);
    if (p.tipo === 'cotizacion') throw new HttpError(400, 'Primero convierte la cotización en pedido');
    if (p.estado === estado) return obtener(negocioId, id, db);
    const yaOcupaba = Disponibilidad.OCUPAN.includes(p.estado);
    if (!yaOcupaba && Disponibilidad.OCUPAN.includes(estado)) {
      await Disponibilidad.verificar(db, negocioId, await reservasDe(db, id), p.entrega_fecha, p.recoleccion_fecha, id);
    }
    await db.query('update pedidos set estado = $3, actualizado_en = now() where negocio_id = $1 and id = $2', [negocioId, id, estado]);
    await historial(db, id, estado);
    return obtener(negocioId, id, db);
  });
}

async function convertir(negocioId, id, d) {
  return transaccion(async db => {
    await bloquear(db, negocioId);
    const p = await fila(db, negocioId, id);
    if (p.tipo !== 'cotizacion') throw new HttpError(400, 'Este pedido ya no es cotización');
    const reservas = await preparar(db, negocioId, d);
    await Disponibilidad.verificar(db, negocioId, reservas, d.ent.d, d.rec.d, id);
    const clienteId = await Cliente.guardar(db, negocioId, d.cliente);
    const folio = await Negocio.siguienteFolio(db, negocioId, 'pedido');
    await db.query(
      `update pedidos set tipo = 'pedido', estado = 'Apartado', folio = $3, cliente_id = $4, evento = $5, entrega_fecha = $6, entrega_hora = $7,
         recoleccion_fecha = $8, recoleccion_hora = $9, flete = $10, notas = $11, actualizado_en = now()
       where negocio_id = $1 and id = $2`,
      [negocioId, id, folio, clienteId, d.evento, d.ent.d, d.ent.h, d.rec.d, d.rec.h, d.flete, d.notas]
    );
    await guardarLineas(db, id, d);
    if (d.anticipo > 0) await db.query('insert into pagos (pedido_id, monto, fecha, concepto) values ($1, $2, $3, $4)', [id, d.anticipo, hoy(), 'Anticipo']);
    await historial(db, id, 'Apartado');
    return obtener(negocioId, id, db);
  });
}

async function agregarPago(negocioId, id, {monto, concepto}) {
  return transaccion(async db => {
    const p = await fila(db, negocioId, id);
    if (p.tipo === 'cotizacion' || p.estado === 'Cancelado') throw new HttpError(400, 'Este pedido no acepta pagos');
    await db.query('insert into pagos (pedido_id, monto, fecha, concepto) values ($1, $2, $3, $4)', [id, monto, hoy(), concepto || 'Abono']);
    return obtener(negocioId, id, db);
  });
}

async function borrarPago(negocioId, id, pagoId) {
  return transaccion(async db => {
    await fila(db, negocioId, id);
    const r = await db.query('delete from pagos where id = $1 and pedido_id = $2', [pagoId, id]);
    if (!r.rowCount) throw new HttpError(404, 'Pago no encontrado');
    return obtener(negocioId, id, db);
  });
}

// Reemplaza la lista de daños y faltantes. El monto se calcula con el precio de reposición.
async function guardarDanos(negocioId, id, danos) {
  return transaccion(async db => {
    const p = await fila(db, negocioId, id);
    if (p.tipo === 'cotizacion') throw new HttpError(400, 'Una cotización no tiene daños');
    const lin = (await db.query(
      `select pa.articulo_id, sum(pa.cantidad)::int as cantidad, max(pa.precio) as precio, a.precio_reposicion
       from pedido_articulos pa join articulos a on a.id = pa.articulo_id where pa.pedido_id = $1 group by pa.articulo_id, a.precio_reposicion`, [id]
    )).rows;
    await db.query('delete from danos where pedido_id = $1', [id]);
    for (const dn of danos) {
      const l = lin.find(x => x.articulo_id === dn.item);
      if (!l) throw new HttpError(400, 'Ese artículo no está en el pedido');
      const cant = Math.min(dn.cant, l.cantidad);
      if (cant <= 0) continue;
      const unit = l.precio_reposicion || l.precio * 10;
      await db.query('insert into danos (pedido_id, articulo_id, cantidad, monto) values ($1, $2, $3, $4)', [id, dn.item, cant, cant * unit]);
    }
    return obtener(negocioId, id, db);
  });
}

async function borrar(negocioId, id) {
  return transaccion(async db => {
    const p = await fila(db, negocioId, id);
    if (p.tipo !== 'cotizacion') throw new HttpError(400, 'Solo se pueden borrar cotizaciones. Un pedido se cancela.');
    await db.query('delete from pedidos where id = $1', [id]);
  });
}

module.exports = {listar, obtener, crear, actualizar, cambiarEstado, convertir, agregarPago, borrarPago, guardarDanos, borrar, ESTADOS};
