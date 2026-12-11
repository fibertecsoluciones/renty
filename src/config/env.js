'use strict';
// Variables de entorno en un solo lugar.
const crypto = require('crypto');

const env = {
  port: Number(process.env.PORT) || 3000,
  databaseUrl: process.env.DATABASE_URL || '',
  sessionSecret: process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex'),
  demo: process.env.DEMO === '1',
  // Primer negocio que se crea si la base está vacía
  negocioNombre: process.env.NEGOCIO_NOMBRE || 'Mi negocio',
  adminUsuario: (process.env.ADMIN_USUARIO || 'admin').toLowerCase(),
  adminPassword: process.env.ADMIN_PASSWORD || (process.env.DEMO === '1' ? 'demo' : ''),
  zonaHoraria: process.env.ZONA_HORARIA || 'America/Mexico_City',
  diasSesion: 30
};

if (!env.databaseUrl) {
  console.error('[renty] Falta DATABASE_URL. En Railway agrega una base Postgres; en tu compu mira el README.');
  process.exit(1);
}
if (!process.env.SESSION_SECRET) console.warn('[renty] Falta SESSION_SECRET: las sesiones se cierran cada vez que reinicia el servidor.');

module.exports = env;
