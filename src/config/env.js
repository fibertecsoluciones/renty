'use strict';
// Variables de entorno en un solo lugar.
const crypto = require('crypto');

const env = {
  port: Number(process.env.PORT) || 3000,
  password: process.env.ADMIN_PASSWORD || '',
  sessionSecret: process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex'),
  databaseUrl: process.env.DATABASE_URL || '',
  dataFile: process.env.DATA_FILE || '',
  demo: process.env.DEMO === '1',
  diasSesion: 30
};

if (!env.password) console.warn('[renty] Falta ADMIN_PASSWORD: la app queda abierta sin contraseña. Úsalo solo en tu compu.');
if (!process.env.SESSION_SECRET) console.warn('[renty] Falta SESSION_SECRET: las sesiones se cierran cada vez que reinicia el servidor.');

module.exports = env;
