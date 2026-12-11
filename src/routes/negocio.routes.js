'use strict';
const {Router} = require('express');
const ctrl = require('../controllers/negocio.controller');

const router = Router();
router.get('/', ctrl.obtener);
router.put('/', ctrl.actualizar);

module.exports = router;
