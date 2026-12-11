'use strict';
const {Router} = require('express');

const router = Router();
router.get('/salud', (req, res) => res.json({ok: true}));
router.use('/', require('./auth.routes'));
router.use('/datos', require('./datos.routes'));

module.exports = router;
