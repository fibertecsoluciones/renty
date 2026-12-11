'use strict';
const Pedido = require('../models/pedido.model');
const validar = require('../utils/validar');
const {HttpError} = require('../utils/errores');
const {esFecha} = require('../utils/fechas');

const idDe = req => { const id = validar.entero(req.params.id); if (!(id > 0)) throw new HttpError(404, 'Pedido no encontrado'); return id; };

async function listar(req, res) {
  const {desde, hasta, estado, q} = req.query;
  if ((desde && !esFecha(desde)) || (hasta && !esFecha(hasta))) throw new HttpError(400, 'Fecha no válida');
  res.json(await Pedido.listar(req.negocioId, {desde, hasta, estado, q: q ? String(q).slice(0, 80) : ''}));
}

async function obtener(req, res) {
  res.json(await Pedido.obtener(req.negocioId, idDe(req)));
}

async function crear(req, res) {
  const cot = req.body?.tipo === 'cotizacion';
  res.status(201).json(await Pedido.crear(req.negocioId, validar.pedido(req.body, {cotizacion: cot})));
}

async function actualizar(req, res) {
  const id = idDe(req);
  const actual = await Pedido.obtener(req.negocioId, id);
  res.json(await Pedido.actualizar(req.negocioId, id, validar.pedido(req.body, {cotizacion: actual.tipo === 'cotizacion'})));
}

async function cambiarEstado(req, res) {
  res.json(await Pedido.cambiarEstado(req.negocioId, idDe(req), String(req.body?.estado || '')));
}

async function convertir(req, res) {
  res.json(await Pedido.convertir(req.negocioId, idDe(req), validar.pedido(req.body)));
}

async function agregarPago(req, res) {
  const monto = validar.monto(req.body?.monto);
  if (!(monto > 0)) throw new HttpError(400, 'El monto debe ser mayor a cero');
  res.status(201).json(await Pedido.agregarPago(req.negocioId, idDe(req), {monto, concepto: validar.texto(req.body?.concepto, 40)}));
}

async function borrarPago(req, res) {
  res.json(await Pedido.borrarPago(req.negocioId, idDe(req), validar.entero(req.params.pagoId)));
}

async function guardarDanos(req, res) {
  const lista = Array.isArray(req.body?.danos) ? req.body.danos : null;
  if (!lista) throw new HttpError(400, 'Falta la lista de daños');
  const danos = lista.map(d => ({item: validar.entero(d.item), cant: validar.entero(d.cant)}));
  if (danos.some(d => !(d.item > 0) || !(d.cant >= 0))) throw new HttpError(400, 'Revisa las cantidades');
  res.json(await Pedido.guardarDanos(req.negocioId, idDe(req), danos));
}

async function borrar(req, res) {
  await Pedido.borrar(req.negocioId, idDe(req));
  res.status(204).end();
}

module.exports = {listar, obtener, crear, actualizar, cambiarEstado, convertir, agregarPago, borrarPago, guardarDanos, borrar};
