'use strict';
/* Renty · Módulos del Plan Pro (con candado) */

const LOCK = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>`;
const proHtml = () => `<div class="pro">
  <div>${LOCK}<b>Fletes, choferes y gastos <em>Plan Pro</em></b><span>Asigna chofer y camioneta a cada entrega y registra gasolina y gastos por evento.</span></div>
  <div>${LOCK}<b>Recordatorios automáticos <em>Plan Pro</em></b><span>Avisos por WhatsApp un día antes de la entrega y de la recolección.</span></div>
  <div>${LOCK}<b>Reportes y clientes morosos <em>Plan Pro</em></b><span>Ingresos por mes, artículos más rentados e historial de quién debe.</span></div>
</div>`;
