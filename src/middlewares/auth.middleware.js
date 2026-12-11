'use strict';
// Solo deja pasar peticiones con sesión. Deja en req.negocioId el negocio de la sesión:
// todas las consultas se filtran por él.
const {leerSesion} = require('../services/sesion.service');

module.exports = function requiereSesion(req, res, next) {
  const s = leerSesion(req);
  if (!s) return res.status(401).json({error: 'Inicia sesión'});
  req.usuarioId = s.usuarioId;
  req.negocioId = s.negocioId;
  next();
};
