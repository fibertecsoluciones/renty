'use strict';
/* Renty · Cláusulas por defecto y clave local (los datos de ejemplo viven en el servidor, modo DEMO) */

// Clave para preferencias locales de este dispositivo (por ejemplo, si ya vio el recorrido)
const KEY = 'renty';

const CLAUSULAS = [
  'El cliente recibe el mobiliario en buen estado y se compromete a devolverlo limpio y en las mismas condiciones.',
  'Cualquier artículo dañado, manchado o faltante se cobrará a precio de reposición.',
  'El apartado queda confirmado con el anticipo. Si el cliente cancela con menos de 48 horas de anticipación, el anticipo no es reembolsable.',
  'El saldo pendiente se liquida al momento de la entrega del mobiliario.',
  'La renta cubre hasta la fecha y hora de recolección indicadas. Cada día adicional se cobra al 50% del total.',
  'El mobiliario no debe exponerse a la lluvia sin lona ni usarse para fines distintos a los del evento.'
].join('\n');
