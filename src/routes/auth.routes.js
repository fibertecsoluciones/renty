'use strict';
const {Router} = require('express');
const ctrl = require('../controllers/auth.controller');
const limiteLogin = require('../middlewares/limiteLogin.middleware');

const router = Router();
router.get('/sesion', ctrl.estado);
router.post('/login', limiteLogin, ctrl.login);
router.post('/logout', ctrl.logout);

module.exports = router;
