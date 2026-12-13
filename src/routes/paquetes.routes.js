'use strict';
const {Router} = require('express');
const ctrl = require('../controllers/paquetes.controller');

const router = Router();
router.get('/', ctrl.listar);
router.get('/:id', ctrl.obtener);
router.post('/', ctrl.crear);
router.put('/:id', ctrl.actualizar);
router.delete('/:id', ctrl.borrar);

module.exports = router;
