'use strict';
// Cookie de sesión firmada: usuario, negocio y vencimiento.
const crypto = require('crypto');
const env = require('../config/env');

const COOKIE = 'renty_sesion';
const firmar = v => crypto.createHmac('sha256', env.sessionSecret).update(v).digest('hex');

function leerCookie(req) {
  const c = (req.headers.cookie || '').split(';').map(x => x.trim()).find(x => x.startsWith(COOKIE + '='));
  return c ? decodeURIComponent(c.slice(COOKIE.length + 1)) : '';
}

// Devuelve {usuarioId, negocioId} o null
function leerSesion(req) {
  const partes = leerCookie(req).split('.');
  if (partes.length !== 4) return null;
  const [uid, nid, exp, sig] = partes;
  if (Number(exp) < Date.now()) return null;
  const ok = firmar(`${uid}.${nid}.${exp}`);
  if (sig.length !== ok.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(ok))) return null;
  return {usuarioId: Number(uid), negocioId: Number(nid)};
}

function crearCookie(req, usuarioId, negocioId) {
  const exp = String(Date.now() + env.diasSesion * 864e5);
  const base = `${usuarioId}.${negocioId}.${exp}`;
  const seguro = req.secure ? '; Secure' : '';
  return `${COOKIE}=${encodeURIComponent(base + '.' + firmar(base))}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${env.diasSesion * 86400}${seguro}`;
}

const borrarCookie = () => `${COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`;

module.exports = {leerSesion, crearCookie, borrarCookie};
