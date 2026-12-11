'use strict';
const Disponibilidad = require('../services/disponibilidad.service');
const {HttpError} = require('../utils/errores');
const {esFecha} = require('../utils/fechas');

// GET /api/disponibilidad?desde=AAAA-MM-DD&hasta=AAAA-MM-DD&excluir=ID
async function consultar(req, res) {
  const {desde, hasta = desde, excluir} = req.query;
  if (!esFecha(desde) || !esFecha(hasta) || hasta < desde) throw new HttpError(400, 'Fechas no válidas');
  const lib = await Disponibilidad.libres(null, req.negocioId, desde, hasta, Number(excluir) || null);
  res.json(Object.entries(lib).map(([id, a]) => ({articulo: Number(id), nombre: a.nombre, stock: a.stock, libres: Math.max(0, a.libres)})));
}

module.exports = {consultar};
