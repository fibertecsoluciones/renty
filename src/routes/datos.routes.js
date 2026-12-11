'use strict';
const {Router} = require('express');
const ctrl = require('../controllers/datos.controller');
const requiereSesion = require('../middlewares/auth.middleware');

const router = Router();
router.use(requiereSesion);
router.get('/', ctrl.obtener);
router.put('/', ctrl.guardar);

module.exports = router;
