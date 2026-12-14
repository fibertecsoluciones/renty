'use strict';
/* Renty · Cláusulas por defecto y clave local (los datos de ejemplo viven en el servidor, modo DEMO) */

// Clave para preferencias locales de este dispositivo (por ejemplo, si ya vio el recorrido)
const KEY = 'renty';

const CLAUSULAS = [
  'Aceptación del servicio. Al firmar este documento, el cliente confirma la contratación del servicio de acuerdo con los detalles aquí descritos.',
  'Condiciones de pago. Se requiere un abono para apartar la fecha. El saldo restante se liquida el día del evento, antes de iniciar el servicio.',
  'Daños o faltantes. El cliente se hace responsable por daños, pérdidas o faltantes del mobiliario y equipo, los cuales serán cobrados según su valor de reposición.',
  'Cancelación o reprogramación. En caso de cancelación o cambio de fecha, se deberá notificar con anticipación. El abono no es reembolsable, pero podrá tomarse como crédito para una nueva fecha, sujeta a disponibilidad.',
  'Aceptación. Al firmar, el cliente manifiesta que ha leído, entendido y aceptado las presentes condiciones.'
].join('\n');
