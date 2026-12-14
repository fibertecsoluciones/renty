'use strict';
/* Renty · Utilidades de fechas, dinero y estados */

const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money = n => '$' + Number(n || 0).toLocaleString('es-MX', {maximumFractionDigits: 2});
const pad = n => String(n).padStart(2, '0');
const ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const parseD = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (s, n) => { const d = parseD(s); d.setDate(d.getDate() + n); return ymd(d); };
const today = () => ymd(new Date());
const DIAS = ['domingo','lunes','martes','miércoles','jueves','viernes','sábado'];
const MESES = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
const fmtD = s => { const d = parseD(s); return DIAS[d.getDay()].slice(0, 3) + ' ' + d.getDate() + ' ' + MESES[d.getMonth()].slice(0, 3); };
const fmtDL = s => { const d = parseD(s); return DIAS[d.getDay()] + ' ' + d.getDate() + ' de ' + MESES[d.getMonth()]; };
const fmtH = h => { if (!h) return ''; let [H, M] = h.split(':').map(Number); const ap = H >= 12 ? 'p. m.' : 'a. m.'; H = H % 12 || 12; return H + ':' + pad(M) + ' ' + ap; };
const rel = s => { const t = today(); if (s === t) return 'Hoy'; if (s === addDays(t, 1)) return 'Mañana'; if (s === addDays(t, -1)) return 'Ayer'; return fmtD(s); };
const uid = () => Math.random().toString(36).slice(2, 9);

const ESTADOS = ['Apartado', 'Entregado', 'Recolectado', 'Liquidado'];
const COLOR = {Apartado: '#d99800', Entregado: '#2f6fed', Recolectado: '#8a4dd6', Liquidado: '#15975a', Cancelado: '#8a9593', 'Cotización': '#3a7ca5'};
const vivo = p => p.estado !== 'Cancelado' && p.estado !== 'Cotización';
// Palabras simples para los estados (en la base se guarda 'Recolectado')
const estadoTxt = e => (e === 'Recolectado' ? 'Recogido' : e);
const pill = e => `<span class="pill" style="--c:${COLOR[e]}">${esc(estadoTxt(e))}</span>`;
