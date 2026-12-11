'use strict';
const Negocio = require('../models/negocio.model');

async function obtener(req, res) {
  res.json(await Negocio.obtener());
}

async function guardar(req, res) {
  if (!Negocio.validar(req.body)) return res.status(400).json({error: 'Datos incompletos'});
  try {
    const rev = await Negocio.guardar(req.body);
    res.json({rev});
  } catch (e) {
    if (e instanceof Negocio.ConflictoError) return res.status(409).json({error: e.message, datos: e.actual});
    throw e;
  }
}

module.exports = {obtener, guardar};
