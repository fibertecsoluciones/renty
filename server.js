'use strict';
// Punto de entrada: conecta la base de datos y arranca el servidor.
const env = require('./src/config/env');
const db = require('./src/config/database');
const app = require('./src/app');

db.init()
  .then(() => app.listen(env.port, () => console.log(`[renty] Listo en http://localhost:${env.port} (${db.tipo}${env.demo ? ', modo demo' : ''})`)))
  .catch(err => { console.error('[renty] No se pudo conectar a la base de datos', err); process.exit(1); });
