'use strict';
/* Renty · Detalle de pedido, cotización y daños */

// api.whatsapp.com/send en lugar de wa.me: la redirección de wa.me rompe los emojis (salen como �) y los saltos de línea
function waUrl(tel, texto) {
  const t = String(tel || '').replace(/\D/g, '');
  return `https://api.whatsapp.com/send?${t.length >= 10 ? `phone=52${t.slice(-10)}&` : ''}text=${encodeURIComponent(texto.normalize('NFC'))}`;
}
function waLink(p) {
  const n = Store.negocio, t = totales(p);
  if (p.estado === 'Cotización') {
    const mc = mensajeCotizacion(p);
    return waUrl(p.cliente.tel, mc);
  }
  const lin = renglones(p).map(l => `• ${l.cant}${unidadTxt(l.cant, l.unidad)} ${l.nombre} – ${money(l.cant * l.precio)}${l.det ? '\n   _' + l.det + '_' : ''}`).join('\n');
  const msg = `*${n.nombre}*\nHola ${p.cliente.nombre}, te compartimos el resumen de tu pedido *${p.folio}* (${p.evento || 'evento'}):\n\n` +
    `*Entrega:* ${fmtDL(p.ent.d)}, ${fmtH(p.ent.h)}\n*Recolección:* ${fmtDL(p.rec.d)}, ${fmtH(p.rec.h)}\n*Dirección:* ${p.cliente.dir}${p.cliente.ref ? ' (' + p.cliente.ref + ')' : ''}\n\n` +
    `${lin}${t.cargos ? '\nDaños y faltantes: ' + money(t.cargos) : ''}\n\n*Total:* ${money(t.total)}\n*Pagado:* ${money(t.pagado)}\n*Saldo pendiente:* ${money(t.saldo)}\n\nEstado: ${p.estado}. ¡Gracias por tu preferencia!`;
  return waUrl(p.cliente.tel, msg);
}
// Mensaje de la cotización: saludo, fecha, lugar, personas, qué incluye, total y anticipo. Las líneas sin dato no salen.
function mensajeCotizacion(p) {
  const n = Store.negocio, t = totales(p), L = [];
  const nom = (p.cliente.nombre || '').split(' ')[0];
  const saludo = (n.saludo || 'Te comparto tu cotización de {negocio}').replace(/\{negocio\}/gi, `*${n.nombre}*`).replace(/\{cliente\}/gi, nom);
  L.push(`¡Hola${nom ? ' ' + nom : ''}! 👋 ${saludo} 🎉`, '');
  L.push(`📅 ${fmtDL(p.ent.d)}, ${fmtH(p.ent.h)}`);
  if (p.cliente.dir) L.push(`📍 ${p.cliente.dir}${p.cliente.ref ? ' (' + p.cliente.ref + ')' : ''}`);
  let per = 0;
  for (const x of p.paquetes || []) { const pq = Store.paquete(x.paquete); per += x.unidad === 'paquete' ? personasDe(x, pq) : x.unidad === 'persona' ? x.cant : 0; }
  if (per) L.push(`👥 ${per} personas`);
  const menu = [];
  for (const x of p.paquetes || []) {
    const pq = Store.paquete(x.paquete); if (!pq) continue;
    if (x.unidad === 'paquete' || pq.piezas.length) {
      L.push('', `🍽 *${x.nombre}*${x.cant > 1 && x.unidad === 'paquete' ? ' × ' + x.cant : ''}`);
      const det = detallePaq(pq, x) || '';
      for (const parte of det.split(' · ')) {
        if (parte.startsWith('Menú: ')) menu.push(parte.slice(6)); else if (parte) for (const r of parte.replace(/^Incluye: /, '').split(/, (?![^(]*\))/)) L.push(`• ${r}`);
      }
    } else L.push(`• ${num(x.cant)} ${x.cant === 1 ? x.unidad : plural(x.unidad)} de ${x.nombre.toLowerCase()}`);
  }
  for (const l of p.lineas) L.push(`• ${l.cant} ${(Store.item(l.item)?.nombre || 'pieza').toLowerCase()}`);
  if (menu.length) L.push(`🍴 Menú: ${menu.join(', ')}`);
  L.push('', `💰 *Total: ${money(t.total)}*`);
  const pct = n.anticipoPct ?? 50;
  if (pct > 0) L.push(`Para apartar tu fecha: anticipo de ${money(Math.round(t.total * pct / 100 / 10) * 10)}`);
  L.push('✅ Incluye entrega, montaje y recolección');
  if (n.vigencia) L.push(`⏳ Cotización válida por ${n.vigencia} día${n.vigencia === 1 ? '' : 's'}`);
  L.push('', '¿Te la aparto? Responde a este mensaje 😊');
  return L.join('\n');
}
function comprasHtml(p) {
  const L = insumosDe(p);
  return L.length ? `<details class="fold" style="margin-top:12px"><summary><span><b>Lista de compras</b><small>Comida, bebidas y personal para ${esc(p.cliente.nombre.split(' ')[0] || 'el evento')}</small></span></summary><div style="padding:4px 14px 12px">${L.map(r => `<div class="row" style="justify-content:space-between;padding:4px 0"><span>${esc(r.n)}</span><b>${r.cant} ${esc(medida(r.cant, r.u))}</b></div>`).join('')}<p class="sub" style="margin:6px 0 0">Sale de lo que incluye cada paquete y lo que ajustaste en este pedido.</p></div></details>` : '';
}
function verPedido(id) {
  const p = Store.pedido(id); if (!p) return;
  if (p.estado === 'Cotización') return verCotizacion(p);
  const t = totales(p), i = ESTADOS.indexOf(p.estado), sig = ESTADOS[i + 1];
  let accion = '';
  if (p.estado === 'Cancelado') accion = `<button class="btn ghost full" data-act="reactivar" data-id="${p.id}">Reactivar como apartado</button>`;
  else if (sig) { const na = nextAction(p); accion = `<button class="btn full" style="background:${na.c};color:#fff;min-height:54px;font-size:17px" data-act="${na.act}" data-id="${p.id}">${na.label}</button>`; }
  else accion = `<div class="inc"><b>Pedido liquidado.</b> Todo entregado, recogido y pagado.</div>`;
  openSheet(esc(p.folio), `
    <div class="t row" style="justify-content:space-between"><div><div style="font-size:22px;font-weight:700;line-height:1.15">${esc(p.cliente.nombre)}</div><div class="sub">${esc(p.evento)}</div></div>${pill(p.estado)}</div>
    ${p.estado !== 'Cancelado' ? `<div class="steps">${ESTADOS.map((e, k) => `<div class="${k <= i ? 'on' : ''}" style="--c:${COLOR[e]}"><i></i>${estadoTxt(e)}</div>`).join('')}</div>` : '<p class="warnbox" style="margin-top:12px">Pedido cancelado. No ocupa inventario.</p>'}
    ${accion}
    <div class="acts">
      <a class="btn wa" href="${esc(waLink(p))}" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.3 14.2c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.1-4.5-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.9s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.4 0 .5l-.3.5-.4.4c-.1.1-.3.3-.1.6.2.3.8 1.3 1.6 2.1 1.1 1 2 1.3 2.3 1.4.3.1.5.1.6-.1l.9-1c.2-.3.4-.2.6-.1l1.9.9c.3.1.5.2.5.3.1.2.1.7-.1 1.2z"/></svg>WhatsApp</a>
      <button class="btn pri" data-act="nota" data-id="${p.id}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/></svg>Contrato PDF</button>
    </div>
    ${p.estado !== 'Cancelado' ? `<button class="btn ghost full" data-act="editar" data-id="${p.id}" style="margin-top:8px">Editar pedido</button>` : ''}
    <h2>Cuándo y dónde</h2>
    <dl class="kv">
      <dt>Entrega</dt><dd>${fmtDL(p.ent.d)}, ${fmtH(p.ent.h)}</dd>
      <dt>Recolección</dt><dd>${fmtDL(p.rec.d)}, ${fmtH(p.rec.h)}</dd>
      <dt>Dirección</dt><dd>${esc(p.cliente.dir)}${p.cliente.ref ? `<br><span class="sub">${esc(p.cliente.ref)}</span>` : ''}</dd>
      <dt>Teléfono</dt><dd><a href="tel:${esc(p.cliente.tel)}" style="color:var(--brandT);font-weight:600">${esc(p.cliente.tel.replace(/(\d{3})(\d{3})(\d{4})/, '$1 $2 $3'))}</a></dd>
      ${p.notas ? `<dt>Notas</dt><dd>${esc(p.notas)}</dd>` : ''}
    </dl>
    <h2>Cuentas</h2>
    <div class="panel tot">
      <div><span>Renta del mobiliario</span><span>${money(t.sub)}</span></div><div><span>Flete <small class="sub">(solo tú lo ves)</small></span><span>${money(p.flete)}</span></div>
      ${t.cargos ? `<div style="color:var(--bad)"><span>Daños y faltantes</span><span>${money(t.cargos)}</span></div>` : ''}
      <div class="big"><span>Total</span><span>${money(t.total)}</span></div>
      <div><span>Ya pagó</span><span>${money(t.pagado)}</span></div>
      <div class="big"><span>${t.saldo > 0 ? 'Le falta pagar' : 'Pagado completo'}</span><span class="${t.saldo > 0 ? 'saldo' : ''}">${money(t.saldo)}</span></div>
    </div>
    ${t.saldo > 0 && p.estado !== 'Cancelado' ? `<button class="btn ghost full" style="margin-top:10px" data-act="abono" data-id="${p.id}">Registrar un abono</button>` : ''}
    ${['Entregado', 'Recolectado'].includes(p.estado) || (p.cargos || []).length ? `<button class="btn bad full" style="margin-top:8px" data-act="danos" data-id="${p.id}">${(p.cargos || []).length ? `Daños y faltantes: ${p.cargos.map(c => c.cant + ' ' + esc(c.n.split(' ')[0].toLowerCase())).join(', ')}` : '¿Algo regresó roto o faltó?'}</button>` : ''}
    <h2>Lo que se rentó</h2>
    <table>${renglones(p).map(l => `<tr><td style="font-weight:700;width:5.5em">${l.cant}${esc(unidadTxt(l.cant, l.unidad))}</td><td>${esc(l.nombre)}${l.det ? `<div class="sub" style="font-size:13px">${esc(l.det)}</div>` : ''}</td><td class="n">${money(l.cant * l.precio)}</td></tr>`).join('')}</table>
    ${comprasHtml(p)}
    ${(p.paquetes || []).some(x => Store.paquete(x.paquete)?.piezas.length) ? `<details class="fold" style="margin-top:12px"><summary><span><b>Piezas que se apartan</b><small>Lo que sale de bodega para este pedido</small></span></summary><div style="padding:4px 14px 12px">${piezasDe(p).map(r => `<div class="row" style="justify-content:space-between;padding:4px 0"><span>${esc(Store.item(r.item)?.nombre || 'Artículo')}</span><b>${r.cant}</b></div>`).join('')}</div></details>` : ''}
    <details class="fold" style="margin-top:22px"><summary><span><b>Más opciones</b><small>Editar, corregir estado, pagos e historial</small></span></summary>
    <div style="padding:6px 2px">
    <div class="acts" style="margin-top:0">
      ${i > 0 ? `<button class="btn ghost" data-act="regresar" data-id="${p.id}">Regresar un paso</button>` : p.estado !== 'Cancelado' ? `<button class="btn bad" data-act="cancelar" data-id="${p.id}">Cancelar pedido</button>` : '<span></span>'}
    </div>
    <button class="btn ghost full" style="margin-top:8px;color:var(--bad)" data-act="borrar-ped" data-id="${p.id}">Borrar pedido</button>
    ${p.pagos.length ? `<h3 class="sec">Pagos</h3><table>${p.pagos.map(x => `<tr><td>${esc(x.n)}</td><td>${fmtD(x.f)}</td><td class="n">${money(x.m)}</td></tr>`).join('')}</table>` : ''}
    <h3 class="sec">Historial</h3>
    ${p.hist.map(h => `<div class="row" style="margin-bottom:6px"><span class="dot" style="background:${COLOR[h.e]}"></span><span>${esc(estadoTxt(h.e))}</span><span class="sub">${fmtD(h.f)}</span></div>`).join('')}
    </div></details>
`);
  sheetDe = p.id;
}
function verCotizacion(p) {
  const t = totales(p);
  openSheet('Cotización ' + esc(p.folio), `
    <div class="row" style="justify-content:space-between"><div><div style="font-size:22px;font-weight:700;line-height:1.15">${esc(p.cliente.nombre || 'Sin nombre todavía')}</div><div class="sub">Para el ${fmtDL(p.ent.d)} · no aparta mobiliario</div></div>${pill(p.estado)}</div>
    <div class="panel" style="margin-top:14px;text-align:center"><div class="sub">Total cotizado</div><div style="font-size:40px;font-weight:800;line-height:1.1">${money(t.total)}</div><div class="sub">Anticipo sugerido ${money(Math.round(t.total * (Store.negocio.anticipoPct ?? 50) / 100 / 10) * 10)}</div></div>
    <button class="btn full" style="background:var(--brand);color:#fff;min-height:54px;font-size:17px;margin-top:12px" data-act="convertir" data-id="${p.id}">El cliente aceptó: convertir en pedido</button>
    <a class="btn wa full" style="margin-top:8px" href="${esc(waLink(p))}" target="_blank" rel="noopener">${WA_ICON}Mandar cotización por WhatsApp</a>
    <button class="btn ghost full" style="margin-top:8px" data-act="editar" data-id="${p.id}">Editar cotización</button>
    <h2>Qué incluye</h2>
    <table>${renglones(p).map(l => `<tr><td>${l.cant}${esc(unidadTxt(l.cant, l.unidad))}</td><td>${esc(l.nombre)}${l.det ? `<div class="sub" style="font-size:13px">${esc(l.det)}</div>` : ''}</td><td class="n">${money(l.cant * l.precio)}</td></tr>`).join('')}<tr><td></td><td>Flete <small class="sub">(solo tú lo ves)</small></td><td class="n">${money(p.flete)}</td></tr></table>
    <button class="btn bad full" style="margin-top:18px" data-act="borrar-cot" data-id="${p.id}">Borrar cotización</button>
    <p class="demo">Si no hay número, WhatsApp te deja elegir el contacto.</p>`);
  sheetDe = p.id;
}
function verDanos(id) {
  const p = Store.pedido(id), prev = id => (p.cargos || []).find(c => c.item === id)?.cant || 0;
  openSheet('Daños o faltantes', `
    <p class="sub" style="margin-top:0">Marca las piezas que regresaron dañadas o no regresaron. Se cobran a precio de reposición y se suman solas al saldo de ${esc(p.cliente.nombre)}.</p>
    <div id="dBody">${piezasDe(p).map(l => { const it = Store.item(l.item) || {}; const repo = it.repo || (it.precio || 0) * 10; return `<div class="line"><div><div class="nm">${esc(it.nombre)}</div><div class="av">De ${l.cant} rentadas · ${money(repo)} c/u</div></div>
      <div class="step"><button data-act="d-menos" data-i="${esc(l.item)}" aria-label="Menos">−</button><input id="d-${esc(l.item)}" data-max="${l.cant}" data-repo="${repo}" type="number" inputmode="numeric" min="0" value="${prev(l.item)}" aria-label="Dañadas o faltantes de ${esc(it.nombre)}"><button data-act="d-mas" data-i="${esc(l.item)}" aria-label="Más">+</button></div></div>`; }).join('')}</div>`,
    `<div class="row" style="flex-wrap:nowrap"><div style="flex:1"><div class="sub" style="font-size:13px">Se agrega al saldo</div><div id="dTot" style="font-size:22px;font-weight:700;color:var(--bad)"></div></div><button class="btn acc" data-act="danos-guardar" data-id="${p.id}" style="min-width:150px">Guardar</button></div>`);
  sumDanos();
}
function sumDanos() {
  let t = 0;
  document.querySelectorAll('#dBody input').forEach(el => { const v = Math.min(Number(el.dataset.max), Math.max(0, parseInt(el.value, 10) || 0)); t += v * Number(el.dataset.repo); });
  const el = $('#dTot'); if (el) el.textContent = money(t);
}
function setEstado(p, e) { p.estado = e; p.hist.push({e, f: today()}); Store.savePedido(p); }
