'use strict';
// Conexión a Postgres, transacciones y migraciones.
const fs = require('fs');
const path = require('path');
const {Pool, types} = require('pg');
const env = require('./env');

// Fechas (date) como texto 'AAAA-MM-DD' y montos (numeric) como número
types.setTypeParser(1082, v => v);
types.setTypeParser(1700, v => parseFloat(v));

const local = /localhost|127\.0\.0\.1|\.railway\.internal/.test(env.databaseUrl);
const pool = new Pool({connectionString: env.databaseUrl, ssl: local ? false : {rejectUnauthorized: false}});

const query = (text, params) => pool.query(text, params);

async function transaccion(fn) {
  const client = await pool.connect();
  try {
    await client.query('begin');
    const r = await fn(client);
    await client.query('commit');
    return r;
  } catch (e) {
    await client.query('rollback').catch(() => {});
    throw e;
  } finally {
    client.release();
  }
}

// Aplica en orden los archivos de /migrations que aún no se han corrido.
async function migrar() {
  await query('create table if not exists schema_migrations (nombre text primary key, aplicada_en timestamptz not null default now())');
  const dir = path.join(__dirname, '..', '..', 'migrations');
  const archivos = fs.readdirSync(dir).filter(f => f.endsWith('.sql')).sort();
  const hechas = new Set((await query('select nombre from schema_migrations')).rows.map(r => r.nombre));
  for (const f of archivos) {
    if (hechas.has(f)) continue;
    await transaccion(async c => {
      await c.query(fs.readFileSync(path.join(dir, f), 'utf8'));
      await c.query('insert into schema_migrations (nombre) values ($1)', [f]);
    });
    console.log(`[renty] Migración aplicada: ${f}`);
  }
}

module.exports = {pool, query, transaccion, migrar};
