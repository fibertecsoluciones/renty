'use strict';
const Cliente = require('../models/cliente.model');

async function listar(req, res) {
  res.json(await Cliente.listar(req.negocioId, req.query.q));
}

module.exports = {listar};
