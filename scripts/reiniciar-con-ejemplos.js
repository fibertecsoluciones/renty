'use strict';
// Borra TODO lo del negocio (pedidos, cotizaciones, clientes, inventario y paquetes) y carga ejemplos.
// El negocio, sus usuarios, logo, colores y condiciones del contrato se quedan igual.
// Uso: npm run reiniciar-con-ejemplos            (pregunta antes de borrar)
//      npm run reiniciar-con-ejemplos -- 2       (si tienes varios negocios: el número del negocio)
const readline = require('readline');
const db = require('../src/config/database');
const Demo = require('../src/services/demo.service');

const pregunta = t => new Promise(r => { const rl = readline.createInterface({input: process.stdin, output: process.stdout}); rl.question(t, a => { rl.close(); r(a); }); });

(async () => {
  await db.migrar();
  const negocios = (await db.query('select id, nombre from negocios order by id')).rows;
  if (!negocios.length) throw new Error('No hay ningún negocio en esta base');
  const id = Number(process.argv[2]) || (negocios.length === 1 ? negocios[0].id : 0);
  const n = negocios.find(x => x.id === id);
  if (!n) {
    console.log('Tienes varios negocios. Escribe cuál después del comando:');
    for (const x of negocios) console.log(`  ${x.id}  ${x.nombre}`);
    process.exit(1);
  }
  const c = (await db.query(`select (select count(*) from pedidos where negocio_id = $1)::int as pedidos, (select count(*) from articulos where negocio_id = $1)::int as piezas,
    (select count(*) from paquetes where negocio_id = $1)::int as paquetes, (select count(*) from clientes where negocio_id = $1)::int as clientes`, [n.id])).rows[0];
  console.log(`\nNegocio: ${n.nombre}`);
  console.log(`Se va a BORRAR: ${c.pedidos} pedidos y cotizaciones, ${c.clientes} clientes, ${c.piezas} piezas de inventario y ${c.paquetes} paquetes.`);
  console.log('Luego se cargan ejemplos (inventario, paquetes y pedidos). Esto NO se puede deshacer.\n');
  const r = await pregunta('Para seguir escribe BORRAR y da Enter: ');
  if (r.trim().toUpperCase() !== 'BORRAR') { console.log('No se borró nada.'); return db.pool.end(); }
  await Demo.reiniciar(n.id);
  const d = (await db.query('select (select count(*) from pedidos where negocio_id = $1)::int as pedidos, (select count(*) from articulos where negocio_id = $1)::int as piezas, (select count(*) from paquetes where negocio_id = $1)::int as paquetes', [n.id])).rows[0];
  console.log(`\nListo. Ahora tienes ${d.piezas} piezas, ${d.paquetes} paquetes y ${d.pedidos} pedidos de ejemplo. Recarga la página.`);
  await db.pool.end();
})().catch(e => { console.error('No se pudo:', e.message); process.exit(1); });
