'use strict';
const env = require('../config/env');
const Usuario = require('../models/usuario.model');
const {verificar} = require('../services/password.service');
const sesion = require('../services/sesion.service');

async function estado(req, res) {
  const s = sesion.leerSesion(req);
  const u = s && await Usuario.obtener(s.usuarioId);
  res.json({activa: !!(u && u.negocio_id === s.negocioId), usuario: u ? u.usuario : null, demo: env.demo});
}

async function login(req, res) {
  const u = await Usuario.buscarPorUsuario(req.body?.usuario);
  if (!u || !verificar(req.body?.password || '', u.pass_hash)) {
    req.registrarFallo();
    return res.status(401).json({error: 'Usuario o contraseña incorrectos'});
  }
  req.limpiarIntentos();
  res.setHeader('Set-Cookie', sesion.crearCookie(req, u.id, u.negocio_id));
  res.json({ok: true});
}

function logout(req, res) {
  res.setHeader('Set-Cookie', sesion.borrarCookie());
  res.json({ok: true});
}

module.exports = {estado, login, logout};
