'use strict';
// Punto de entrada: aplica migraciones, crea el primer negocio si hace falta y arranca el servidor.
const env = require('./src/config/env');
const db = require('./src/config/database');
const Negocio = require('./src/models/negocio.model');
const {crearNegocio} = require('./src/services/alta.service');
const app = require('./src/app');

async function primerNegocio() {
  if (await Negocio.contar()) return;
  if (!env.adminPassword) {
    console.error('[renty] La base está vacía. Pon ADMIN_PASSWORD (y opcionalmente ADMIN_USUARIO y NEGOCIO_NOMBRE) para crear el primer negocio.');
    process.exit(1);
  }
  await crearNegocio({nombre: env.demo ? 'Rentas Festeja' : env.negocioNombre, usuario: env.adminUsuario, password: env.adminPassword, conEjemplos: env.demo});
  console.log(`[renty] Negocio creado. Entra con el usuario "${env.adminUsuario}".`);
}

db.migrar()
  .then(primerNegocio)
  .then(() => app.listen(env.port, () => console.log(`[renty] Listo en http://localhost:${env.port}${env.demo ? ' (modo demo)' : ''}`)))
  .catch(err => { console.error('[renty] No se pudo iniciar', err); process.exit(1); });
