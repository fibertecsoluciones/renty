'use strict';
const Carga = require('../models/carga.model');
const {HttpError} = require('../utils/errores');
const {esFecha, hoy, sumarDias} = require('../utils/fechas');

async function listar(req, res) {
  const desde = esFecha(req.query.desde) ? req.query.desde : sumarDias(hoy(), -1);
  res.json(await Carga.listar(req.negocioId, desde));
}

async function marcar(req, res) {
  const {fecha, modo, articulo, hecho} = req.body || {};
  if (!esFecha(fecha) || !['sube', 'regresa'].includes(modo) || !(Number(articulo) > 0)) throw new HttpError(400, 'Datos no válidos');
  await Carga.marcar(req.negocioId, {fecha, modo, articulo: Number(articulo), hecho: !!hecho});
  res.json({ok: true});
}

module.exports = {listar, marcar};
