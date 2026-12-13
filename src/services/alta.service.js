'use strict';
// Alta de un negocio nuevo con su usuario dueño y el catálogo base.
const {transaccion} = require('../config/database');
const Negocio = require('../models/negocio.model');
const Usuario = require('../models/usuario.model');
const Articulo = require('../models/articulo.model');
const Paquete = require('../models/paquete.model');
const Demo = require('./demo.service');
const {HttpError} = require('../utils/errores');

async function crearNegocio({nombre, usuario, password, conEjemplos = false}) {
  if (!nombre || !usuario || !password) throw new HttpError(400, 'Faltan nombre, usuario o contraseña');
  if (String(password).length < 4) throw new HttpError(400, 'La contraseña debe tener al menos 4 caracteres');
  if (await Usuario.buscarPorUsuario(usuario)) throw new HttpError(409, `El usuario "${usuario}" ya existe`);
  return transaccion(async db => {
    const n = await Negocio.crear(db, {nombre});
    const u = await Usuario.crear(db, {negocioId: n.id, usuario, password, rol: 'dueno'});
    if (conEjemplos) await Demo.cargarEjemplos(db, n.id);
    else await Paquete.crearBase(db, n.id, await Articulo.crearCatalogoBase(db, n.id));
    return {negocio: n, usuario: u};
  });
}

module.exports = {crearNegocio};
