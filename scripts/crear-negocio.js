'use strict';
// Da de alta un negocio nuevo (cliente de Renty) con su usuario.
// Uso: npm run crear-negocio -- "Rentas El Sol" usuario contraseña
const db = require('../src/config/database');
const {crearNegocio} = require('../src/services/alta.service');

const [nombre, usuario, password] = process.argv.slice(2);
if (!nombre || !usuario || !password) {
  console.log('Uso: npm run crear-negocio -- "Nombre del negocio" usuario contraseña');
  process.exit(1);
}

db.migrar()
  .then(() => crearNegocio({nombre, usuario, password}))
  .then(({negocio, usuario: u}) => { console.log(`Listo: negocio #${negocio.id} "${negocio.nombre}", usuario "${u.usuario}".`); return db.pool.end(); })
  .catch(e => { console.error('No se pudo crear:', e.message); process.exit(1); });
