'use strict';
const Articulo = require('../models/articulo.model');
const {query} = require('../config/database');
const validar = require('../utils/validar');
const {HttpError} = require('../utils/errores');

async function listar(req, res) {
  res.json(await Articulo.listar(req.negocioId));
}

async function crear(req, res) {
  res.status(201).json(await Articulo.crear({query}, req.negocioId, validar.articulo(req.body)));
}

async function actualizar(req, res) {
  const a = await Articulo.actualizar(req.negocioId, validar.entero(req.params.id), validar.articulo(req.body));
  if (!a) throw new HttpError(404, 'Artículo no encontrado');
  res.json(a);
}

async function borrar(req, res) {
  if (!await Articulo.desactivar(req.negocioId, validar.entero(req.params.id))) throw new HttpError(404, 'Artículo no encontrado');
  res.status(204).end();
}

module.exports = {listar, crear, actualizar, borrar};
