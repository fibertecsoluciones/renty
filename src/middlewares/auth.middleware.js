'use strict';
// Solo deja pasar peticiones con sesión iniciada.
const {sesionValida} = require('../services/sesion.service');

module.exports = function requiereSesion(req, res, next) {
  if (sesionValida(req)) return next();
  res.status(401).json({error: 'Inicia sesión'});
};
