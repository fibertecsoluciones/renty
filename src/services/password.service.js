'use strict';
// Hash de contraseñas con scrypt (incluido en Node, sin dependencias).
const crypto = require('crypto');

function hashear(password) {
  const sal = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(password), sal, 64).toString('hex');
  return `scrypt$${sal}$${hash}`;
}

function verificar(password, guardado) {
  const [alg, sal, hash] = String(guardado || '').split('$');
  if (alg !== 'scrypt' || !sal || !hash) return false;
  const calc = crypto.scryptSync(String(password), sal, 64);
  const esperado = Buffer.from(hash, 'hex');
  return esperado.length === calc.length && crypto.timingSafeEqual(calc, esperado);
}

module.exports = {hashear, verificar};
