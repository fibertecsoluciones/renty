'use strict';
// Limita los intentos de contraseña: 10 por IP cada 15 minutos.
const VENTANA = 15 * 60 * 1000;
const MAX = 10;
const intentos = new Map();

function limiteLogin(req, res, next) {
  const ip = req.ip || 'x';
  const ahora = Date.now();
  const lista = (intentos.get(ip) || []).filter(t => ahora - t < VENTANA);
  intentos.set(ip, lista);
  if (lista.length >= MAX) return res.status(429).json({error: 'Demasiados intentos. Espera 15 minutos.'});
  req.registrarFallo = () => lista.push(ahora);
  req.limpiarIntentos = () => intentos.delete(ip);
  next();
}

module.exports = limiteLogin;
