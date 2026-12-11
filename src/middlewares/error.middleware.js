'use strict';
// Rutas no encontradas y errores no controlados.
function noEncontrado(req, res) {
  res.status(404).json({error: 'No encontrado'});
}

// eslint-disable-next-line no-unused-vars
function manejarError(err, req, res, next) {
  if (err.type === 'entity.parse.failed') return res.status(400).json({error: 'JSON no válido'});
  if (!err.status) console.error('[renty]', err);
  res.status(err.status || 500).json({error: err.status ? err.message : 'Error del servidor', ...(err.detalle ? {detalle: err.detalle} : {})});
}

module.exports = {noEncontrado, manejarError};
