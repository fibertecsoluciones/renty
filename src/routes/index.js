'use strict';
const {Router} = require('express');
const requiereSesion = require('../middlewares/auth.middleware');

const router = Router();
router.get('/salud', (req, res) => res.json({ok: true}));
router.use('/', require('./auth.routes'));

// Todo lo de abajo requiere sesión y se filtra por el negocio de la sesión
router.use(requiereSesion);
router.use('/negocio', require('./negocio.routes'));
router.use('/articulos', require('./articulos.routes'));
router.use('/paquetes', require('./paquetes.routes'));
router.use('/clientes', require('./clientes.routes'));
router.use('/pedidos', require('./pedidos.routes'));
router.get('/disponibilidad', require('../controllers/disponibilidad.controller').consultar);
router.use('/carga', require('./carga.routes'));
router.post('/demo/reiniciar', require('../controllers/demo.controller').reiniciar);

module.exports = router;
