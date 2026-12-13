'use strict';
/* Renty · Nota de remisión en PDF */

let dl = null;
const getDl = () => { try { return Promise.resolve(window.claude?.use?.('downloads') ?? null).catch(() => null); } catch (e) { return Promise.resolve(null); } };
getDl().then(x => { dl = x; });

function notaHtml(p) {
  const n = Store.negocio, t = totales(p);
  return `<div class="nota">
    <div class="nh"><div class="lg">${n.logo ? `<img alt="" src="${esc(n.logo)}">` : logoSvg()}</div>
      <div style="flex:1"><h4>${esc(n.nombre)}</h4><div>${esc(n.giro)} · Tel. ${esc(n.tel)} · ${esc(n.dir)}</div></div>
      <div style="text-align:right"><b>NOTA DE REMISIÓN</b><br>Folio ${esc(p.folio)}<br>${fmtD(today())}</div></div>
    <div><b>Cliente:</b> ${esc(p.cliente.nombre)} · Tel. ${esc(p.cliente.tel)}<br><b>Evento:</b> ${esc(p.evento)} · ${esc(p.cliente.dir)}${p.cliente.ref ? ' (' + esc(p.cliente.ref) + ')' : ''}<br>
    <b>Entrega:</b> ${fmtDL(p.ent.d)}, ${fmtH(p.ent.h)} · <b>Recolección:</b> ${fmtDL(p.rec.d)}, ${fmtH(p.rec.h)}</div>
    <table style="margin-top:8px"><tr><th>Cant.</th><th>Artículo</th><th class="n">P. unit.</th><th class="n">Importe</th></tr>
    ${renglones(p).map(l => `<tr><td>${l.cant}${esc(unidadTxt(l.cant, l.unidad))}</td><td>${esc(l.nombre)}${l.det ? `<div style="font-size:10.5px;color:#6b6b8a">${esc(l.det)}</div>` : ''}</td><td class="n">${money(l.precio)}</td><td class="n">${money(l.cant * l.precio)}</td></tr>`).join('')}
    <tr><td></td><td>Flete</td><td></td><td class="n">${money(p.flete)}</td></tr>${(p.cargos || []).map(c => `<tr><td>${c.cant}</td><td>Daño o faltante: ${esc(c.n)}</td><td class="n">${money(c.monto / c.cant)}</td><td class="n">${money(c.monto)}</td></tr>`).join('')}</table>
    <div style="text-align:right;margin-top:6px">Total <b>${money(t.total)}</b> · Pagado ${money(t.pagado)} · <b>Saldo ${money(t.saldo)}</b></div>
    <div style="margin-top:8px"><b>Cláusulas</b><ol>${n.clausulas.split('\n').filter(Boolean).map(c => `<li>${esc(c)}</li>`).join('')}</ol></div>
    <div class="fir"><div>${esc(n.nombre)}</div><div>${esc(p.cliente.nombre)}<br>Acepto las condiciones</div></div>
    <div style="text-align:center;color:#8c8caf;font-size:10.5px;margin-top:18px">Hecho con Renty · Sistema para rentas de mobiliario</div>
  </div>`;
}
function verNota(id) {
  const p = Store.pedido(id);
  openSheet('Nota ' + esc(p.folio), `${notaHtml(p)}<p class="demo" id="notaMsg"></p>`,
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
  const W = 215.9, M = 16;
  const teal = hexRGB('#4f46e5'), coral = hexRGB('#e11d48');
  let y = 16;
  if (n.logo) { try { const ip = doc.getImageProperties(n.logo), r = ip.width / ip.height, w = r >= 1 ? 22 : 22 * r, h = r >= 1 ? 22 / r : 22; doc.addImage(n.logo, 'PNG', M, y + (22 - h) / 2, w, h); } catch (e) {} }
  else { doc.setFillColor(...teal); doc.roundedRect(M, y, 22, 22, 3, 3, 'F'); doc.setFillColor(255, 255, 255); doc.rect(M + 4, y + 9, 14, 2.4, 'F'); doc.rect(M + 5.5, y + 11, 1.8, 7, 'F'); doc.rect(M + 14.7, y + 11, 1.8, 7, 'F'); doc.setDrawColor(167, 139, 250); doc.setLineWidth(1.4); doc.lines([[0, -5], [7, 0], [0, 5]], M + 7.5, y + 9); }
  doc.setTextColor(20, 20, 20); doc.setFont('helvetica', 'bold'); doc.setFontSize(16); doc.text(n.nombre, M + 27, y + 7);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5); doc.text([n.giro, `Tel. ${n.tel} · ${n.dir}`], M + 27, y + 13);
  doc.setFont('helvetica', 'bold'); doc.setFontSize(12); doc.setTextColor(...teal); doc.text('NOTA DE REMISIÓN', W - M, y + 5, {align: 'right'});
  doc.setFontSize(9.5); doc.setTextColor(20, 20, 20); doc.setFont('helvetica', 'normal'); doc.text(['Contrato de arrendamiento', `Folio: ${p.folio}`, `Fecha: ${fmtDL(today())}`], W - M, y + 11, {align: 'right'});
  y += 28; doc.setDrawColor(...teal); doc.setLineWidth(0.8); doc.line(M, y, W - M, y); y += 7;
  const kv = (k, v, x, yy, w) => { doc.setFont('helvetica', 'bold'); doc.text(k, x, yy); doc.setFont('helvetica', 'normal'); const lines = doc.splitTextToSize(v || '-', w); doc.text(lines, x + 24, yy); return lines.length; };
  doc.setFontSize(10);
  kv('Cliente:', p.cliente.nombre, M, y, 70); kv('Teléfono:', p.cliente.tel, 118, y, 60); y += 6;
  kv('Evento:', p.evento, M, y, 70); y += 6;
  const dl2 = kv('Dirección:', p.cliente.dir + (p.cliente.ref ? ` (${p.cliente.ref})` : ''), M, y, 150); y += 5 * dl2 + 1;
  kv('Entrega:', `${fmtDL(p.ent.d)}, ${fmtH(p.ent.h)}`, M, y, 70); kv('Recolección:', `${fmtDL(p.rec.d)}, ${fmtH(p.rec.h)}`, 118, y, 60); y += 9;
  doc.setFillColor(...teal); doc.rect(M, y - 5, W - 2 * M, 7.5, 'F'); doc.setTextColor(255, 255, 255); doc.setFont('helvetica', 'bold');
  doc.text('Cant.', M + 2, y); doc.text('Artículo', M + 20, y); doc.text('P. unitario', W - M - 38, y, {align: 'right'}); doc.text('Importe', W - M - 2, y, {align: 'right'});
  doc.setTextColor(20, 20, 20); doc.setFont('helvetica', 'normal'); y += 8;
  const rows = renglones(p).map(l => [String(l.cant), l.nombre + (l.unidad === 'pieza' ? '' : ` (por ${l.unidad})`), money(l.precio), money(l.cant * l.precio), l.det || '']).concat([['', 'Flete / envío', '', money(p.flete)]], (p.cargos || []).map(c => [String(c.cant), 'Daño o faltante: ' + c.n, money(c.monto / c.cant), money(c.monto)]));
  doc.setDrawColor(220, 220, 220); doc.setLineWidth(0.2);
  rows.forEach(r => {
    doc.text(r[0], M + 2, y); doc.text(r[1], M + 20, y); doc.text(r[2], W - M - 38, y, {align: 'right'}); doc.text(r[3], W - M - 2, y, {align: 'right'});
    if (r[4]) { const L = doc.splitTextToSize(r[4], W - 2 * M - 70); doc.setFontSize(8.5); doc.setTextColor(100, 100, 130); doc.text(L, M + 20, y + 4.5); doc.setFontSize(10); doc.setTextColor(20, 20, 20); y += L.length * 3.8; }
    doc.line(M, y + 2.5, W - M, y + 2.5); y += 7;
    if (y > 240) { doc.addPage(); y = 20; }
  });
  y += 2;
  [['Total', t.total, true], ['Pagado', t.pagado, false], ['Saldo pendiente', t.saldo, true]].forEach(([k, v, b]) => { doc.setFont('helvetica', b ? 'bold' : 'normal'); doc.setFontSize(b ? 11.5 : 10); if (k === 'Saldo pendiente') doc.setTextColor(...coral); doc.text(k, W - M - 45, y, {align: 'right'}); doc.text(money(v), W - M - 2, y, {align: 'right'}); doc.setTextColor(20, 20, 20); y += 6.5; });
  y += 4; doc.setFont('helvetica', 'bold'); doc.setFontSize(10.5); doc.setTextColor(...teal); doc.text('Cláusulas', M, y); y += 6;
  doc.setTextColor(40, 40, 40); doc.setFont('helvetica', 'normal'); doc.setFontSize(9);
  n.clausulas.split('\n').filter(Boolean).forEach((c, k) => { const L = doc.splitTextToSize(`${k + 1}. ${c}`, W - 2 * M); if (y + L.length * 4.2 > 245) { doc.addPage(); y = 20; } doc.text(L, M, y); y += L.length * 4.2 + 1.5; });
  y = Math.max(y + 22, 250); if (y > 262) { doc.addPage(); y = 50; }
  doc.setDrawColor(60, 60, 60); doc.setLineWidth(0.3); doc.line(M + 5, y, M + 80, y); doc.line(W - M - 80, y, W - M - 5, y);
  doc.setFontSize(9.5); doc.text(n.nombre, M + 42.5, y + 5, {align: 'center'}); doc.text(`${p.cliente.nombre} (acepto las condiciones)`, W - M - 42.5, y + 5, {align: 'center'});
  doc.setPage(doc.getNumberOfPages()); doc.setFontSize(8); doc.setTextColor(140, 140, 175); doc.text('Hecho con Renty · Sistema para rentas de mobiliario', W / 2, 273, {align: 'center'});
  return doc.output('blob');
}
