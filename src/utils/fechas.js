'use strict';
// Fechas como texto 'AAAA-MM-DD' en la zona horaria del negocio.
const env = require('../config/env');

function hoy() {
  return new Intl.DateTimeFormat('en-CA', {timeZone: env.zonaHoraria, year: 'numeric', month: '2-digit', day: '2-digit'}).format(new Date());
}

function sumarDias(fecha, n) {
  const [y, m, d] = fecha.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + n));
  return dt.toISOString().slice(0, 10);
}

const esFecha = v => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !isNaN(Date.parse(v + 'T00:00:00Z'));
const esHora = v => typeof v === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v);

module.exports = {hoy, sumarDias, esFecha, esHora};
