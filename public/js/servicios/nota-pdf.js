'use strict';
/* Renty · Nota de remisión en PDF */

let dl = null;
const getDl = () => { try { return Promise.resolve(window.claude?.use?.('downloads') ?? null).catch(() => null); } catch (e) { return Promise.resolve(null); } };
getDl().then(x => { dl = x; });

// ---- Contrato de servicio (vista y PDF con el mismo contenido) ----
const sinAcento = t => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const SINONIMOS = {tenedor: ['cubierto'], cuchillo: ['cubierto'], cuchara: ['cubierto'], plato: ['loza'], mesero: ['mesero']};
// Casillas de "Incluye": se marcan solas si el pedido lleva algo con ese nombre (ej. "Juego de loza (plato, cubiertos y vaso)")
function casillasDe(p) {
  const n = Store.negocio, textos = [
    ...piezasDe(p).map(l => Store.item(l.item)?.nombre),
    ...renglones(p).flatMap(l => [l.nombre, l.det]),
    ...(p.paquetes || []).flatMap(x => extrasDe(x).filter(e => e.cant > 0).map(e => e.n))
  ].map(sinAcento).join(' | ');
  return (n.casillas || '').split('\n').map(c => c.trim()).filter(Boolean).map(c => {
    const k = sinAcento(c).replace(/e?s$/, '');
    return {c, ok: [k, ...(SINONIMOS[k] || [])].some(w => textos.includes(w))};
  });
}
const condiciones = n => (n.clausulas || '').split('\n').map(c => c.trim()).filter(Boolean).map(c => { const m = c.match(/^([^.:]{3,40})[.:]\s+(.*)$/); return m ? {t: m[1], x: m[2]} : {t: '', x: c}; });
function filasContrato(p) {
  return [
    ...renglones(p).map(l => ({cant: `${l.cant}${unidadTxt(l.cant, l.unidad)}`, desc: l.nombre, det: l.det || '', imp: l.cant * l.precio})),
    ...(Number(p.flete) ? [{cant: '', desc: 'Flete / envío', det: '', imp: Number(p.flete)}] : []),
    ...(p.cargos || []).map(c => ({cant: String(c.cant), desc: 'Daño o faltante: ' + c.n, det: '', imp: c.monto}))
  ];
}
function notaHtml(p) {
  const n = Store.negocio, t = totales(p), col = n.color || '#4f46e5';
  return `<div class="nota ct" style="--ct:${esc(col)}">
    <div class="ct-h"><div class="lg">${n.logo ? `<img alt="" src="${esc(n.logo)}">` : logoSvg()}</div>
      <div style="flex:1;min-width:0"><h4>${esc(n.nombre)}</h4><div>${esc(n.giro)}</div>${n.tel ? `<div><b>Tel. ${esc(n.tel)}</b></div>` : ''}</div>
      <div class="ct-t"><b>CONTRATO DE SERVICIO</b><small>RENTA DE MOBILIARIO PARA EVENTOS</small><span>Folio ${esc(p.folio)} · Fecha ${esc(fmtD(today()))}</span></div></div>
    <div class="ct-f"><div><span>Cliente:</span>${esc(p.cliente.nombre)}</div><div><span>Teléfono:</span>${esc(p.cliente.tel)}</div>
      <div class="w"><span>Dirección:</span>${esc(p.cliente.dir)}${p.cliente.ref ? ' (' + esc(p.cliente.ref) + ')' : ''}</div>
      <div><span>Tipo de servicio:</span>${esc(p.evento || '')}</div><div><span>Entrega:</span>${esc(fmtD(p.ent.d))} ${esc(fmtH(p.ent.h))} · Recoge ${esc(fmtD(p.rec.d))}</div></div>
    <table class="ct-tb"><tr><th>Cantidad</th><th>Descripción</th><th class="n">$</th></tr>
      ${filasContrato(p).map(r => `<tr><td>${esc(r.cant)}</td><td>${esc(r.desc)}${r.det ? `<div class="dt">${esc(r.det)}</div>` : ''}</td><td class="n">${money(r.imp)}</td></tr>`).join('')}</table>
    <div class="ct-tot"><div><span>Total:</span><b>${money(t.total)}</b></div><div><span>Abono:</span><b>${money(t.pagado)}</b></div><div><span>Saldo:</span><b>${money(t.saldo)}</b></div></div>
    ${casillasDe(p).length ? `<div class="ct-bar">Incluye:</div><div class="ct-inc">${casillasDe(p).map(x => `<span><i class="${x.ok ? 'ok' : ''}">${x.ok ? '✓' : ''}</i>${esc(x.c)}</span>`).join('')}</div>` : ''}
    <div class="ct-nota"><span>Nota:</span>${esc(p.notas || '')}</div>
    ${n.leyenda ? `<p class="ct-ley">${esc(n.leyenda)}</p>` : ''}
    <div class="ct-bar sm">CONDICIONES DEL SERVICIO</div>
    <ol class="ct-c">${condiciones(n).map(c => `<li>${c.t ? `<b>${esc(c.t)}.</b> ` : ''}${esc(c.x)}</li>`).join('')}</ol>
    <div class="fir"><div>Firma del cliente<br><small>${esc(p.cliente.nombre)}</small></div><div>${esc(n.nombre)}<br><small>Nombre y firma</small></div></div>
    <div class="ct-gr">¡GRACIAS POR CONFIAR EN NOSOTROS!</div>
  </div>`;
}
function verNota(id) {
  const p = Store.pedido(id);
  openSheet('Contrato ' + esc(p.folio), `${notaHtml(p)}<p class="demo" id="notaMsg"></p>`,
    `<div class="acts" style="margin:0"><button class="btn ghost" data-act="ver" data-id="${p.id}">Volver</button><button class="btn pri" data-act="pdf" data-id="${p.id}">Descargar PDF</button></div>`);
}
let jspdfP = null;
function loadJsPDF() {
  if (window.jspdf) return Promise.resolve();
  if (!jspdfP) jspdfP = new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js'; s.onload = ok; s.onerror = () => { jspdfP = null; no(); }; document.head.appendChild(s); });
  return jspdfP;
}
function hexRGB(h) { return [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); }
async function pdfPedido(id) {
  const p = Store.pedido(id), n = Store.negocio, t = totales(p);
  try { await loadJsPDF(); } catch (e) { toast('No se pudo cargar el generador de PDF'); return null; }
  const doc = new window.jspdf.jsPDF({unit: 'mm', format: 'letter'});
  const W = 215.9, H = 279.4, M = 14, C = hexRGB(/^#[0-9a-f]{6}$/i.test(n.color || '') ? n.color : '#4f46e5'), oscuro = [43, 43, 43];
  const txt = (s, x, y, o) => doc.text(Array.isArray(s) ? s : String(s ?? ''), x, y, o);
  const fuente = (b, size, rgb = [25, 25, 25]) => { doc.setFont('helvetica', b ? 'bold' : 'normal'); doc.setFontSize(size); doc.setTextColor(...rgb); };
  let y = 14;
  // Encabezado: logo, negocio y título
  if (n.logo) { try { const ip = doc.getImageProperties(n.logo), r = ip.width / ip.height, w = r >= 1 ? 30 : 30 * r, h = r >= 1 ? 30 / r : 30; doc.addImage(n.logo, 'PNG', M, y + (30 - h) / 2, w, h); } catch (e) {} }
  else { doc.setFillColor(...C); doc.roundedRect(M, y, 26, 26, 4, 4, 'F'); fuente(1, 16, [255, 255, 255]); txt((n.nombre || 'R')[0], M + 13, y + 17, {align: 'center'}); }
  fuente(1, 17, C); txt(n.nombre, M + 34, y + 9);
  fuente(0, 9.5, [60, 60, 60]); txt(n.giro, M + 34, y + 15);
  if (n.tel) { fuente(1, 12); txt(`Tel. ${n.tel}`, M + 34, y + 22); }
  fuente(1, 15, oscuro); txt('CONTRATO DE SERVICIO', W - M, y + 8, {align: 'right'});
  fuente(0, 8.5, [80, 80, 80]); txt('RENTA DE MOBILIARIO PARA EVENTOS', W - M, y + 13, {align: 'right'});
  doc.setDrawColor(...C); doc.setLineWidth(0.8); doc.line(W - M - 78, y + 16, W - M, y + 16);
  fuente(0, 9.5); txt(`Folio: ${p.folio}`, W - M - 78, y + 23);
  doc.setDrawColor(150, 150, 150); doc.setLineWidth(0.3); doc.roundedRect(W - M - 48, y + 18.5, 48, 7, 1.5, 1.5);
  fuente(1, 9.5); txt('Fecha:', W - M - 46, y + 23.3); fuente(0, 9.5); txt(fmtD(today()), W - M - 33, y + 23.3);
  y += 33;
  // Datos del cliente en renglones
  const campo = (k, v, x, w) => { fuente(1, 9.5); txt(k, x, y); const kx = x + doc.getTextWidth(k) + 2; fuente(0, 10); const L = doc.splitTextToSize(v || '', w - (kx - x)); txt(L[0] || '', kx, y - 0.6); doc.setDrawColor(170, 170, 170); doc.setLineWidth(0.2); doc.line(kx, y + 1, x + w, y + 1); };
  campo('Cliente:', p.cliente.nombre, M, 120); campo('Teléfono:', p.cliente.tel, M + 126, W - 2 * M - 126); y += 7.5;
  campo('Dirección:', p.cliente.dir + (p.cliente.ref ? ` (${p.cliente.ref})` : ''), M, W - 2 * M); y += 7.5;
  campo('Tipo de servicio:', p.evento, M, 92); campo('Entrega:', `${fmtD(p.ent.d)} ${fmtH(p.ent.h)} · Recoge ${fmtD(p.rec.d)} ${fmtH(p.rec.h)}`, M + 98, W - 2 * M - 98); y += 8;
  // Tabla Cantidad | Descripción | $
  const x1 = M + 30, x2 = W - M - 30;
  doc.setFillColor(...oscuro); doc.rect(M, y, W - 2 * M, 8, 'F'); fuente(1, 10, [255, 255, 255]);
  txt('Cantidad', M + 15, y + 5.5, {align: 'center'}); txt('Descripción', (x1 + x2) / 2, y + 5.5, {align: 'center'}); txt('$', W - M - 15, y + 5.5, {align: 'center'});
  y += 8; const yT = y;
  const filas = filasContrato(p);
  doc.setDrawColor(120, 120, 120); doc.setLineWidth(0.25);
  for (const r of filas) {
    fuente(0, 8); const D = r.det ? doc.splitTextToSize(r.det, x2 - x1 - 4) : [];
    fuente(0, 10); const L = doc.splitTextToSize(r.desc, x2 - x1 - 4);
    const h = Math.max(8, 5 + L.length * 4.4 + D.length * 3.6);
    txt(r.cant, M + 15, y + 5.5, {align: 'center'}); txt(L, x1 + 2, y + 5.5); txt(money(r.imp), W - M - 2, y + 5.5, {align: 'right'});
    if (D.length) { fuente(0, 8, [95, 95, 95]); txt(D, x1 + 2, y + 5.5 + L.length * 4.4); }
    y += h; doc.line(M, y, W - M, y);
    if (y > 200) { doc.rect(M, yT, W - 2 * M, y - yT); doc.addPage(); y = 20; }
  }
  for (let k = filas.length; k < 3; k++) { y += 8; doc.line(M, y, W - M, y); }
  doc.rect(M, yT, W - 2 * M, y - yT); doc.line(x1, yT, x1, y); doc.line(x2, yT, x2, y);
  y += 6;
  // Total, abono y saldo en cajas
  const caja = (k, v, x, w, color) => { fuente(1, 10.5); txt(k, x, y + 5.5); const kx = x + doc.getTextWidth(k) + 3; doc.setDrawColor(120, 120, 120); doc.rect(kx, y, w - (kx - x), 8); fuente(1, 12, color || [25, 25, 25]); txt(money(v), kx + 3, y + 5.8); };
  const cw = (W - 2 * M - 12) / 3;
  y -= 2;
  caja('Total:', t.total, M, cw); caja('Abono:', t.pagado, M + cw + 6, cw); caja('Saldo:', t.saldo, M + 2 * (cw + 6), cw, t.saldo > 0 ? [190, 18, 60] : null);
  y += 14;
  // Incluye con casillas
  const cas = casillasDe(p);
  if (cas.length) {
    doc.setFillColor(...C); doc.roundedRect(M, y, W - 2 * M, 7, 1.5, 1.5, 'F'); fuente(1, 10.5, [255, 255, 255]); txt('Incluye:', M + 3, y + 5); y += 11.5;
    let x = M + 1; fuente(0, 9.5);
    for (const c of cas) {
      const w = doc.getTextWidth(c.c) + 9.5;
      if (x + w > W - M) { x = M + 1; y += 8; }
      doc.setDrawColor(60, 60, 60); doc.setLineWidth(0.3); doc.rect(x, y - 3.6, 4.2, 4.2);
      if (c.ok) { doc.setDrawColor(...C); doc.setLineWidth(0.8); doc.lines([[1.2, 1.6], [2.4, -3.4]], x + 0.6, y - 1.6); }
      fuente(0, 9.5, [40, 40, 40]); txt(c.c, x + 5.8, y); x += w;
    }
    y += 5;
  }
  // Nota y leyenda
  fuente(1, 10.5); txt('Nota:', M, y + 5); doc.setDrawColor(120, 120, 120); doc.setLineWidth(0.25); doc.roundedRect(M + 13, y, W - 2 * M - 13, 9, 1.5, 1.5);
  fuente(0, 10); txt(doc.splitTextToSize(p.notas || '', W - 2 * M - 18)[0] || '', M + 16, y + 6); y += 13;
  if (n.leyenda) { doc.setFont('helvetica', 'italic'); doc.setFontSize(8.5); doc.setTextColor(60, 60, 60); const L = doc.splitTextToSize(n.leyenda, W - 2 * M - 10); txt(L, W / 2, y, {align: 'center'}); y += L.length * 3.8 + 2; }
  // Condiciones del servicio
  const conds = condiciones(n);
  if (y + 8 + conds.reduce((s, c) => s + (c.x.length > 120 ? 8.8 : 5.1), 0) + 28 > H - 6) { doc.addPage(); y = 20; }
  doc.setFillColor(...C); fuente(1, 9); const tw = doc.getTextWidth('CONDICIONES DEL SERVICIO') + 10; doc.rect(M, y, tw, 6, 'F'); doc.setTextColor(255, 255, 255); txt('CONDICIONES DEL SERVICIO', M + 5, y + 4.2); y += 10;
  const ancho = W - 2 * M - 2;
  conds.forEach((c, k) => {
    const pre = `${k + 1}. ${c.t ? c.t + '. ' : ''}`;
    fuente(1, 8.5); txt(pre, M + 1, y); const pw = doc.getTextWidth(pre);
    fuente(0, 8.5, [40, 40, 40]);
    const primera = doc.splitTextToSize(c.x, ancho - pw)[0] || '', resto = c.x.slice(primera.length).trim();
    txt(primera, M + 1 + pw, y);
    const L = resto ? doc.splitTextToSize(resto, ancho) : [];
    if (L.length) txt(L, M + 1, y + 3.7);
    y += (1 + L.length) * 3.7 + 1.4;
  });
  // Firmas
  y += 16; if (y > H - 26) { doc.addPage(); y = 60; }
  doc.setDrawColor(60, 60, 60); doc.setLineWidth(0.3); doc.line(M + 10, y, M + 85, y); doc.line(W - M - 85, y, W - M - 10, y);
  fuente(1, 10); txt('Firma del cliente', M + 47.5, y + 5, {align: 'center'}); txt(n.nombre, W - M - 47.5, y + 5, {align: 'center'});
  fuente(0, 8.5, [90, 90, 90]); txt('Nombre y firma', M + 47.5, y + 9, {align: 'center'}); txt('Nombre y firma', W - M - 47.5, y + 9, {align: 'center'});
  y += 18; doc.setDrawColor(...C); doc.setLineWidth(0.8); doc.line(M, y, M + 45, y); doc.line(W - M - 45, y, W - M, y);
  fuente(1, 10, [60, 60, 60]); txt('¡GRACIAS POR CONFIAR EN NOSOTROS!', W / 2, y + 1.3, {align: 'center'});
  return doc.output('blob');
}
