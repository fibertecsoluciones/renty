'use strict';
const Paquete = require('../models/paquete.model');
const validar = require('../utils/validar');
const {HttpError} = require('../utils/errores');

async function listar(req, res) {
  res.json(await Paquete.listar(req.negocioId));
}

async function obtener(req, res) {
  res.json(await Paquete.obtener(req.negocioId, validar.entero(req.params.id)));
}

async function crear(req, res) {
  res.status(201).json(await Paquete.crear(req.negocioId, validar.paquete(req.body)));
}

async function actualizar(req, res) {
  res.json(await Paquete.actualizar(req.negocioId, validar.entero(req.params.id), validar.paquete(req.body)));
}

async function borrar(req, res) {
  if (!await Paquete.desactivar(req.negocioId, validar.entero(req.params.id))) throw new HttpError(404, 'Paquete no encontrado');
  res.status(204).end();
}

module.exports = {listar, obtener, crear, actualizar, borrar};
