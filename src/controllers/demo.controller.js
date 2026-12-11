'use strict';
const env = require('../config/env');
const Demo = require('../services/demo.service');
const {HttpError} = require('../utils/errores');

async function reiniciar(req, res) {
  if (!env.demo) throw new HttpError(403, 'Solo disponible en modo demo');
  await Demo.reiniciar(req.negocioId);
  res.json({ok: true});
}

module.exports = {reiniciar};
