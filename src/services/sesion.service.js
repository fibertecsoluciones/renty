'use strict';
// Firma y verificación de la cookie de sesión (sin dependencias externas).
const crypto = require('crypto');
const env = require('../config/env');

const COOKIE = 'renty_sesion';
const firmar = v => crypto.createHmac('sha256', env.sessionSecret).update(v).digest('hex');

function iguales(a, b) {
  const ha = crypto.createHash('sha256').update(String(a)).digest();
  const hb = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(ha, hb);
}

function passwordCorrecta(intento) {
  return !env.password || iguales(intento || '', env.password);
}

function leerCookie(req) {
  const c = (req.headers.cookie || '').split(';').map(x => x.trim()).find(x => x.startsWith(COOKIE + '='));
  return c ? decodeURIComponent(c.slice(COOKIE.length + 1)) : '';
}

function sesionValida(req) {
  if (!env.password) return true;
  const [exp, sig] = leerCookie(req).split('.');
  if (!exp || !sig || Number(exp) < Date.now()) return false;
  const ok = firmar(exp);
  return sig.length === ok.length && crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(ok));
}

function crearCookie(req) {
  const exp = String(Date.now() + env.diasSesion * 864e5);
  const seguro = req.secure ? '; Secure' : '';
  return `${COOKIE}=${encodeURIComponent(exp + '.' + firmar(exp))}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${env.diasSesion * 86400}${seguro}`;
}

const borrarCookie = () => `${COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`;

module.exports = {passwordCorrecta, sesionValida, crearCookie, borrarCookie};
