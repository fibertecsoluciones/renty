'use strict';
const Articulo = require('../models/articulo.model');
const {query} = require('../config/database');
const validar = require('../utils/validar');
const {HttpError} = require('../utils/errores');

async function listar(req, res) {
  res.json(await Articulo.listar(req.negocioId));
}

async function crear(req, res) {
  res.status(201).json(await Articulo.crear({query}, req.negocioId, validar.articulo(req.body)));
}

async function actualizar(req, res) {
  const a = await Articulo.actualizar(req.negocioId, validar.entero(req.params.id), validar.articulo(req.body));
  if (!a) throw new HttpError(404, 'Artículo no encontrado');
  res.json(a);
}

async function borrar(req, res) {
  const id = validar.entero(req.params.id);
  // Si un paquete la usa, primero hay que quitarla del paquete
  const enPaq = await query('select p.nombre from paquete_articulos pa join paquetes p on p.id = pa.paquete_id where p.negocio_id = $1 and p.activo and pa.articulo_id = $2 limit 1', [req.negocioId, id]);
  if (enPaq.rows.length) throw new HttpError(400, `Esta pieza va en el paquete "${enPaq.rows[0].nombre}". Quítala de ese paquete o borra el paquete primero.`);
  if (!await Articulo.desactivar(req.negocioId, validar.entero(req.params.id))) throw new HttpError(404, 'Artículo no encontrado');
  res.status(204).end();
}

module.exports = {listar, crear, actualizar, borrar};
