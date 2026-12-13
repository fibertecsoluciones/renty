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
  const vistos = new Set();
  const lineas = (Array.isArray(b.lineas) ? b.lineas : []).map(l => {
    const item = entero(l.item), cant = entero(l.cant), precio = l.precio == null ? null : monto(l.precio);
    if (!(item > 0) || !(cant > 0) || Number.isNaN(precio)) throw new HttpError(400, 'Revisa las cantidades del mobiliario');
    if (vistos.has(item)) throw new HttpError(400, 'Un artículo viene repetido');
    vistos.add(item);
    return {item, cant, precio};
  });
  const paquetes = (Array.isArray(b.paquetes) ? b.paquetes : []).map(x => {
    const paquete = entero(x.paquete), cant = entero(x.cant), precio = x.precio == null ? null : monto(x.precio);
    if (!(paquete > 0) || !(cant > 0) || Number.isNaN(precio)) throw new HttpError(400, 'Revisa las cantidades de los paquetes');
    return {paquete, cant, precio, opcion: texto(x.opcion, 80)};
  });
  if (!lineas.length && !paquetes.length) throw new HttpError(400, 'Agrega al menos un paquete o artículo');
  const flete = monto(b.flete || 0), anticipo = monto(b.anticipo || 0);
  if (Number.isNaN(flete) || Number.isNaN(anticipo)) throw new HttpError(400, 'Revisa el flete y el anticipo');
  return {tipo: cotizacion ? 'cotizacion' : 'pedido', cliente, evento: texto(b.evento, 80), ent, rec, lineas, paquetes, flete, anticipo, notas: texto(b.notas, 500)};
}

function articulo(b) {
  const a = {nombre: texto(b?.nombre, 120), cat: texto(b?.cat, 60) || 'Otros', modelo: texto(b?.modelo, 60), color: texto(b?.color, 60),
    stock: entero(b?.stock), precio: monto(b?.precio), repo: monto(b?.repo || 0)};
  if (!a.nombre) throw new HttpError(400, 'Escribe el nombre del artículo');
  if (!(a.stock >= 0) || Number.isNaN(a.precio) || Number.isNaN(a.repo)) throw new HttpError(400, 'Revisa el stock y los precios');
  return a;
}

const lista = a => (Array.isArray(a) ? a : []).map(o => texto(o, 80)).filter(Boolean).slice(0, 20);

function paquete(b) {
  const p = {nombre: texto(b?.nombre, 120), cat: texto(b?.cat, 60) || 'Paquetes', unidad: texto(b?.unidad, 30) || 'paquete', precio: monto(b?.precio),
    desc: texto(b?.desc, 500), opciones: lista(b?.opciones), incluye: lista(b?.incluye), menu: lista(b?.menu)};
  p.insumos = (Array.isArray(b?.insumos) ? b.insumos : []).slice(0, 30).map(x => {
    const n = texto(x?.n, 80), cant = Math.round(Number(x?.cant) * 1000) / 1000, u = texto(x?.u, 30);
    if (!n || !(cant > 0)) throw new HttpError(400, 'Revisa la lista de compras del paquete');
    return {n, cant, u};
  });
  if (!p.nombre) throw new HttpError(400, 'Escribe el nombre del paquete');
  if (Number.isNaN(p.precio)) throw new HttpError(400, 'Revisa el precio');
  const vistos = new Set();
  p.piezas = (Array.isArray(b?.piezas) ? b.piezas : []).map(x => {
    const item = entero(x.item), cant = Math.round(Number(x.cant) * 100) / 100;
    if (!(item > 0) || !(cant > 0) || vistos.has(item)) throw new HttpError(400, 'Revisa las piezas del paquete');
    vistos.add(item);
    return {item, cant};
  });
  return p;
}

function negocio(b) {
  const logo = String(b?.logo || '');
  if (logo && (!logo.startsWith('data:image/') || logo.length > 400000)) throw new HttpError(400, 'El logo debe ser una imagen de menos de 300 KB');
  const n = {nombre: texto(b?.nombre, 120), giro: texto(b?.giro, 120), tel: texto(b?.tel, 30), dir: texto(b?.dir, 200), logo, clausulas: texto(b?.clausulas, 5000)};
  if (!n.nombre) throw new HttpError(400, 'Escribe el nombre del negocio');
  return n;
}

module.exports = {pedido, articulo, paquete, negocio, texto, monto, entero};
