'use strict';
const env = require('../config/env');
const sesion = require('../services/sesion.service');

function estado(req, res) {
  res.json({activa: sesion.sesionValida(req), requiere: !!env.password, demo: env.demo});
}

function login(req, res) {
  if (!sesion.passwordCorrecta(req.body?.password)) {
    req.registrarFallo();
    return res.status(401).json({error: 'Contraseña incorrecta'});
  }
  req.limpiarIntentos();
  res.setHeader('Set-Cookie', sesion.crearCookie(req));
  res.json({ok: true});
}

function logout(req, res) {
  res.setHeader('Set-Cookie', sesion.borrarCookie());
  res.json({ok: true});
}

module.exports = {estado, login, logout};
