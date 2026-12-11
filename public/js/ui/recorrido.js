'use strict';
/* Renty · Marca Renty y recorrido de bienvenida */

const RMARK = `<svg viewBox="0 0 40 40"><defs><linearGradient id="rg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4f46e5"/><stop offset="1" stop-color="#7c3aed"/></linearGradient></defs><rect width="40" height="40" rx="11" fill="url(#rg)"/><path d="M14 29V11h7.5a5.5 5.5 0 0 1 0 11H14M21 22l7 7" fill="none" stroke="#fff" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="29" cy="11.5" r="2.6" fill="#a5f3fc"/></svg>`;
const TOUR = [
  ['renty', 'Bienvenido a Renty', 'La app para manejar tu negocio de renta de mobiliario: pedidos, inventario, cobros y entregas, todo desde tu celular.'],
  ['home', 'Tu día en una sola pantalla', 'En Hoy ves qué entregar, qué recoger y cuánto te deben. Cada pedido trae su botón grande: Ya entregué, Ya recogí o Cobrar.'],
  ['plus', 'Aparta un pedido en 3 pasos', 'Toca el botón naranja +. Eliges las piezas y la fecha, el cliente y el anticipo. Si no te alcanzan las sillas, la app te avisa antes de guardar.'],
  ['wa', 'Cotiza y manda por WhatsApp', 'Puedes mandar una cotización sin apartar nada. Si el cliente dice que sí, la conviertes en pedido con un toque.'],
  ['doc', 'Nota en PDF y carga de la camioneta', 'Cada pedido genera su nota de remisión con tu logo y cláusulas. El checklist de carga te dice qué subir a la camioneta.']
];
const TICON = {home: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>', plus: '<path d="M12 5v14M5 12h14"/>', wa: '<path d="M21 12a9 9 0 0 1-13.5 7.8L3 21l1.3-4.4A9 9 0 1 1 21 12z"/>', doc: '<path d="M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>'};
let tourI = 0;
function showTour(i) {
  tourI = i; const [ic, t, d] = TOUR[i], last = i === TOUR.length - 1;
  $('#tourBox').innerHTML = `<div class="okc">${ic === 'renty' ? `<span class="rhero">${RMARK}<b>Renty</b></span>` : `<span class="okic tic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${TICON[ic]}</svg></span>`}
    <h3>${t}</h3><p>${d}</p><div class="tdots">${TOUR.map((_, k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('')}</div>
    <button class="btn acc full" data-act="tour-sig">${last ? 'Empezar' : 'Siguiente'}</button>
    ${last ? '' : '<button class="btn ghost full" data-act="tour-fin" style="margin-top:8px">Saltar</button>'}</div>`;
  $('#tour').classList.add('open');
}
function finTour() { $('#tour').classList.remove('open'); try { localStorage.setItem(KEY + '-tour', '1'); } catch (e) {} }
