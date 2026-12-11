'use strict';
const {Router} = require('express');
const ctrl = require('../controllers/pedidos.controller');

const router = Router();
router.get('/', ctrl.listar);
router.post('/', ctrl.crear);
router.get('/:id', ctrl.obtener);
router.put('/:id', ctrl.actualizar);
router.delete('/:id', ctrl.borrar);
router.post('/:id/estado', ctrl.cambiarEstado);
router.post('/:id/convertir', ctrl.convertir);
router.post('/:id/pagos', ctrl.agregarPago);
router.delete('/:id/pagos/:pagoId', ctrl.borrarPago);
router.put('/:id/danos', ctrl.guardarDanos);

module.exports = router;
