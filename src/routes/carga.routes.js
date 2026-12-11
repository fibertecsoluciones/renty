'use strict';
const {Router} = require('express');
const ctrl = require('../controllers/carga.controller');

const router = Router();
router.get('/', ctrl.listar);
router.put('/', ctrl.marcar);

module.exports = router;
