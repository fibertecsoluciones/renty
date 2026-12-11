'use strict';
// Conexión a datos: Postgres si hay DATABASE_URL (Railway); si no, un archivo JSON local.
const fs = require('fs');
const path = require('path');
const env = require('./env');

function archivoLocal() {
  const file = env.dataFile || path.join(__dirname, '..', '..', 'data', 'renty.json');
  fs.mkdirSync(path.dirname(file), {recursive: true});
  let docs = {};
  try { docs = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { docs = {}; }
  return {
    tipo: 'archivo local',
    async init() {},
    async leer(id) { return docs[id] || null; },
    async guardar(id, data) {
      docs[id] = data;
      const tmp = file + '.tmp';
      fs.writeFileSync(tmp, JSON.stringify(docs));
      fs.renameSync(tmp, file);
    }
  };
}

function postgres(url) {
  const {Pool} = require('pg');
  const local = /localhost|127\.0\.0\.1|\.railway\.internal/.test(url);
  const pool = new Pool({connectionString: url, ssl: local ? false : {rejectUnauthorized: false}});
  return {
    tipo: 'Postgres',
    async init() {
      await pool.query(`create table if not exists renty_docs (
        id text primary key,
        data jsonb not null,
        updated_at timestamptz not null default now()
      )`);
    },
    async leer(id) {
      const r = await pool.query('select data from renty_docs where id = $1', [id]);
      return r.rows[0] ? r.rows[0].data : null;
    },
    async guardar(id, data) {
      await pool.query(
        `insert into renty_docs (id, data, updated_at) values ($1, $2, now())
         on conflict (id) do update set data = excluded.data, updated_at = now()`,
        [id, data]
      );
    }
  };
}

module.exports = env.databaseUrl ? postgres(env.databaseUrl) : archivoLocal();
