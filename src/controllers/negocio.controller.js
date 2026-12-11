'use strict';
const Negocio = require('../models/negocio.model');
const validar = require('../utils/validar');

async function obtener(req, res) {
  res.json(await Negocio.obtener(req.negocioId));
}

async function actualizar(req, res) {
  res.json(await Negocio.actualizar(req.negocioId, validar.negocio(req.body)));
}

module.exports = {obtener, actualizar};
