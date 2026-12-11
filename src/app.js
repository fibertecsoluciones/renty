'use strict';
// Configuración de Express: API en /api y la app web en /public.
const path = require('path');
const express = require('express');
const rutas = require('./routes');
const {noEncontrado, manejarError} = require('./middlewares/error.middleware');

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(express.json({limit: '5mb'}));

app.use('/api', rutas);
app.use('/api', noEncontrado);

app.use(express.static(path.join(__dirname, '..', 'public'), {
  maxAge: '1h',
  setHeaders(res, file) { if (file.endsWith('.html')) res.setHeader('Cache-Control', 'no-cache'); }
}));

app.use(manejarError);

module.exports = app;
