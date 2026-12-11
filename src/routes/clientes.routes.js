'use strict';
const {Router} = require('express');
const ctrl = require('../controllers/clientes.controller');

const router = Router();
router.get('/', ctrl.listar);

module.exports = router;
