'use strict';
// Modelo del negocio: un documento con negocio, catálogo (items) y pedidos.
// "rev" sube en cada guardado para detectar cambios de otro dispositivo.
const db = require('../config/database');

const ID = 'principal';

class ConflictoError extends Error {
  constructor(actual) { super('Hay cambios más nuevos'); this.actual = actual; }
}

function validar(doc) {
  return !!doc && typeof doc === 'object' && !!doc.negocio && Array.isArray(doc.items) && Array.isArray(doc.pedidos);
}

async function obtener() {
  return db.leer(ID);
}

async function guardar(doc) {
  const actual = await db.leer(ID);
  const rev = Number(actual?.rev || 0);
  if (actual && Number(doc.rev || 0) !== rev) throw new ConflictoError(actual);
  const nuevo = {...doc, rev: rev + 1};
  await db.guardar(ID, nuevo);
  return nuevo.rev;
}

module.exports = {obtener, guardar, validar, ConflictoError};
