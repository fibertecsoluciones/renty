'use strict';
const {query} = require('../config/database');
const {hashear} = require('../services/password.service');

async function buscarPorUsuario(usuario) {
  const r = await query('select * from usuarios where usuario = $1', [String(usuario || '').trim().toLowerCase()]);
  return r.rows[0] || null;
}

async function obtener(id) {
  const r = await query('select id, negocio_id, usuario, nombre, rol from usuarios where id = $1', [id]);
  return r.rows[0] || null;
}

async function crear(db, {negocioId, usuario, password, nombre, rol}) {
  const r = await db.query(
    'insert into usuarios (negocio_id, usuario, nombre, pass_hash, rol) values ($1, $2, $3, $4, $5) returning id, negocio_id, usuario, nombre, rol',
    [negocioId, String(usuario).trim().toLowerCase(), nombre || '', hashear(password), rol || 'dueno']
  );
  return r.rows[0];
}

module.exports = {buscarPorUsuario, obtener, crear};
