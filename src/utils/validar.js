'use strict';
// Limpia y valida lo que llega del cliente antes de tocar la base de datos.
const {HttpError} = require('./errores');
const {esFecha, esHora} = require('./fechas');

const texto = (v, max = 300) => String(v ?? '').trim().slice(0, max);
const monto = v => { const n = Number(v); return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : NaN; };
const entero = v => { const n = Number(v); return Number.isInteger(n) ? n : NaN; };

function pedido(b, {cotizacion = false} = {}) {
  if (!b || typeof b !== 'object') throw new HttpError(400, 'Datos incompletos');
  const cliente = {
    nombre: texto(b.cliente?.nombre, 120),
    tel: texto(b.cliente?.tel, 20).replace(/\D/g, ''),
    dir: texto(b.cliente?.dir, 300),
    ref: texto(b.cliente?.ref, 300)
  };
  if (!cotizacion) {
    if (!cliente.nombre) throw new HttpError(400, 'Falta el nombre del cliente');
    if (cliente.tel.length < 10) throw new HttpError(400, 'El teléfono debe tener 10 dígitos');
  }
  const ent = {d: b.ent?.d, h: b.ent?.h || '10:00'};
  const rec = {d: b.rec?.d, h: b.rec?.h || '12:00'};
  if (!esFecha(ent.d) || !esFecha(rec.d) || !esHora(ent.h) || !esHora(rec.h)) throw new HttpError(400, 'Revisa las fechas y horas');
  if (rec.d < ent.d) throw new HttpError(400, 'La recolección no puede ser antes de la entrega');
  if (!Array.isArray(b.lineas) || !b.lineas.length) throw new HttpError(400, 'Agrega al menos un artículo');
  const vistos = new Set();
  const lineas = b.lineas.map(l => {
    const item = entero(l.item), cant = entero(l.cant), precio = l.precio == null ? null : monto(l.precio);
    if (!(item > 0) || !(cant > 0) || Number.isNaN(precio)) throw new HttpError(400, 'Revisa las cantidades del mobiliario');
    if (vistos.has(item)) throw new HttpError(400, 'Un artículo viene repetido');
    vistos.add(item);
    return {item, cant, precio};
  });
  const flete = monto(b.flete || 0), anticipo = monto(b.anticipo || 0);
  if (Number.isNaN(flete) || Number.isNaN(anticipo)) throw new HttpError(400, 'Revisa el flete y el anticipo');
  return {tipo: cotizacion ? 'cotizacion' : 'pedido', cliente, evento: texto(b.evento, 80), ent, rec, lineas, flete, anticipo, notas: texto(b.notas, 500)};
}

function articulo(b) {
  const a = {nombre: texto(b?.nombre, 120), cat: texto(b?.cat, 60) || 'Otros', stock: entero(b?.stock), precio: monto(b?.precio), repo: monto(b?.repo || 0)};
  if (!a.nombre) throw new HttpError(400, 'Escribe el nombre del artículo');
  if (!(a.stock >= 0) || Number.isNaN(a.precio) || Number.isNaN(a.repo)) throw new HttpError(400, 'Revisa el stock y los precios');
  return a;
}

function negocio(b) {
  const logo = String(b?.logo || '');
  if (logo && (!logo.startsWith('data:image/') || logo.length > 400000)) throw new HttpError(400, 'El logo debe ser una imagen de menos de 300 KB');
  const n = {nombre: texto(b?.nombre, 120), giro: texto(b?.giro, 120), tel: texto(b?.tel, 30), dir: texto(b?.dir, 200), logo, clausulas: texto(b?.clausulas, 5000)};
  if (!n.nombre) throw new HttpError(400, 'Escribe el nombre del negocio');
  return n;
}

module.exports = {pedido, articulo, negocio, texto, monto, entero};
