'use strict';
/* Renty · Nuevo pedido / editar en 3 pasos */

let draft = null;
const EVENTOS = ['Cumpleaños', 'XV años', 'Boda', 'Bautizo', 'Primera comunión', 'Posada', 'Graduación'];
const sabado = () => { const d = parseD(today()); d.setDate(d.getDate() + ((6 - d.getDay() + 7) % 7 || 7)); return ymd(d); };
function nuevoPedido(dia) {
  const d = dia && dia >= today() ? dia : today();
  draft = {id: '', folio: '', evento: '', cliente: {nombre: '', tel: '', dir: '', ref: ''}, ent: {d, h: '10:00'}, rec: {d: addDays(d, 1), h: '12:00'}, lineas: [], flete: 150, pagos: [], estado: 'Apartado', notas: '', hist: [], _ant: 0, _step: 1};
  formPedido();
}
function editarPedido(id) {
  draft = JSON.parse(JSON.stringify(Store.pedido(id)));
  draft._step = 1;
  formPedido();
}
const diasRenta = p => Math.max(1, Math.round((parseD(p.rec.d) - parseD(p.ent.d)) / 864e5));
function clientesPrevios() {
  const m = new Map();
  for (const p of Store.pedidos) m.set(p.cliente.nombre, p.cliente);
  return m;
}
function formPedido() {
  const p = draft, nuevo = !p.id || p._conv;
  const pasos = ['Qué y cuándo', 'Para quién', 'Cobro'];
  openSheet(p._conv ? 'Convertir ' + esc(p.folio) : nuevo ? 'Nuevo pedido' : 'Editar ' + esc(p.folio),
    `<div class="wz">${pasos.map((s, k) => `<button class="${p._step === k + 1 ? 'on' : p._step > k + 1 ? 'ok' : ''}" data-act="paso" data-n="${k + 1}"><i>${k + 1}</i>${s}</button>`).join('')}</div><div id="wBody"></div>`,
    `<div id="fErr"></div><div class="row" style="flex-wrap:nowrap"><div style="flex:1"><div class="sub" style="font-size:13px">Total</div><div id="fTotal" style="font-size:22px;font-weight:700;line-height:1.1"></div></div>
     ${!p.id && p._step === 1 ? '<button class="btn ghost" data-act="cotizar" id="fCot">Solo cotizar</button>' : ''}
     <button class="btn acc" id="fSave" data-act="${p._step < 3 ? 'paso-sig' : 'ped-guardar'}" style="min-width:170px">${p._step < 3 ? 'Siguiente' : nuevo ? 'Guardar apartado' : 'Guardar cambios'}</button></div>`);
  const b = $('#wBody');
  if (p._step === 1) {
    const T = today(), chips = [['Hoy', T], ['Mañana', addDays(T, 1)], ['Sábado', sabado()]];
    const dias = diasRenta(p);
    b.innerHTML = `
      <b>¿Para cuándo?</b>
      <div class="chips" style="margin-top:8px">${chips.map(([l, d]) => `<button class="chip ${p.ent.d === d ? 'on' : ''}" data-act="f-dia" data-d="${d}">${l}</button>`).join('')}
        <input type="date" id="fEd" value="${p.ent.d}" aria-label="Otra fecha" style="width:auto;min-height:40px;padding:6px 10px;border-radius:999px;font-size:15px"></div>
      <div class="row" style="margin-top:10px"><span class="sub">Días de renta</span>${[1, 2, 3].map(n => `<button class="chip ${dias === n ? 'on' : ''}" data-act="f-dias" data-n="${n}">${n}</button>`).join('')}</div>
      <details class="hrs"><summary>Entrega ${fmtH(p.ent.h)} · Recoge ${fmtD(p.rec.d)} ${fmtH(p.rec.h)} <span>Cambiar</span></summary>
        <div class="g2"><div><label for="fEh">Hora de entrega</label><input id="fEh" type="time" value="${p.ent.h}"></div><div><label for="fRh">Hora de recolección</label><input id="fRh" type="time" value="${p.rec.h}"></div></div>
        <label for="fRd">Fecha de recolección</label><input id="fRd" type="date" value="${p.rec.d}"></details>
      <h2>¿Qué va a rentar?</h2>
      <div id="fLin"></div>`;
  } else if (p._step === 2) {
    const prev = clientesPrevios();
    b.innerHTML = `
      <label for="fNom">Nombre</label><input id="fNom" list="cliList" autocomplete="off" value="${esc(p.cliente.nombre)}" placeholder="Escribe o elige un cliente"><datalist id="cliList">${[...prev.keys()].map(n => `<option value="${esc(n)}">`).join('')}</datalist>
      <label for="fTel">WhatsApp</label><input id="fTel" type="tel" inputmode="tel" value="${esc(p.cliente.tel)}" placeholder="10 dígitos">
      <label for="fDir">Dirección del evento</label><input id="fDir" value="${esc(p.cliente.dir)}" placeholder="Calle, número y colonia">
      <label for="fRef">Referencia (opcional)</label><input id="fRef" value="${esc(p.cliente.ref)}" placeholder="Ej. casa blanca junto a la tienda">
      <label>Tipo de evento</label>
      <div class="chips wrap">${EVENTOS.map(e => `<button class="chip ${p.evento === e ? 'on' : ''}" data-act="f-ev" data-e="${esc(e)}">${esc(e)}</button>`).join('')}</div>`;
  } else {
    const t = totales({...p, pagos: []});
    const ants = [['Sin anticipo', 0], ['50%', Math.round(t.total / 2 / 10) * 10], ['Todo', t.total]];
    b.innerHTML = `
      <div class="panel">
        <b>${esc(p.cliente.nombre)}</b> · ${esc(p.evento || 'Evento')}<div class="sub">Entrega ${fmtDL(p.ent.d)}, ${fmtH(p.ent.h)}</div>
        <table style="margin-top:8px">${p.lineas.map(l => `<tr><td>${l.cant}</td><td>${esc(Store.item(l.item)?.nombre)}</td><td class="n">${money(l.cant * l.precio)}</td></tr>`).join('')}</table>
      </div>
      <label for="fFl">Flete / envío</label><input id="fFl" type="number" inputmode="decimal" min="0" value="${p.flete}">
      ${nuevo ? `<label>¿Cuánto deja de anticipo?</label>
      <div class="chips wrap">${ants.map(([l, v]) => `<button class="chip ${(p._ant || 0) === v ? 'on' : ''}" data-act="f-ant" data-v="${v}">${l}${v ? ' · ' + money(v) : ''}</button>`).join('')}</div>
      <input id="fAn" type="number" inputmode="decimal" min="0" value="${p._ant || 0}" aria-label="Anticipo" style="margin-top:8px">` : ''}
      <div class="panel tot" id="fTot" style="margin-top:16px"></div>
      <label for="fNo">Notas (opcional)</label><input id="fNo" value="${esc(p.notas)}">`;
  }
  syncForm(true);
}
function readForm() {
  const p = draft, el = id => document.getElementById(id), v = id => el(id) ? el(id).value : null;
  if (v('fNom') !== null) {
    const nom = v('fNom').trim();
    const prev = clientesPrevios().get(nom);
    if (prev && nom !== p.cliente.nombre && !el('fTel').value) { el('fTel').value = prev.tel; el('fDir').value = prev.dir; el('fRef').value = prev.ref || ''; }
    p.cliente = {nombre: nom, tel: v('fTel').replace(/\D/g, ''), dir: v('fDir').trim(), ref: v('fRef').trim()};
  }
  if (v('fEd')) p.ent.d = v('fEd');
  if (v('fEh')) p.ent.h = v('fEh');
  if (v('fRd')) p.rec.d = v('fRd');
  if (v('fRh')) p.rec.h = v('fRh');
  if (v('fFl') !== null) p.flete = Number(v('fFl')) || 0;
  if (v('fNo') !== null) p.notas = v('fNo').trim();
  if (v('fAn') !== null) p._ant = Number(v('fAn')) || 0;
}
function onFormInput(e) {
  const id = e.target.id;
  if (!draft || !document.getElementById('wBody')) return;
  if (id && id.startsWith('q-')) { setCant(id.slice(2), Math.max(0, parseInt(e.target.value, 10) || 0), false); return; }
  if (id === 'fEd') { const dias = diasRenta(draft); readForm(); draft.rec.d = addDays(draft.ent.d, dias); formPedido(); return; }
  readForm();
  syncForm(id === 'fRd');
}
function setCant(item, cant, rewrite) {
  item = Number(item);
  const l = draft.lineas.find(x => x.item === item);
  if (l) l.cant = cant; else if (cant > 0) draft.lineas.push({item, cant, precio: Store.item(item).precio});
  draft.lineas = draft.lineas.filter(x => x.cant > 0);
  if (rewrite) { const el = document.getElementById('q-' + item); if (el) el.value = cant; }
  syncForm(false);
}
function erroresPaso(n) {
  const p = draft, e = [];
  if (n === 1) {
    const lib = libresRango(p.ent.d, p.rec.d, p.id);
    for (const l of p.lineas) { const L = Math.max(0, lib[l.item]); if (l.cant > L) e.push(`${Store.item(l.item).nombre}: solo hay ${L} libres`); }
    if (!p.lineas.length) e.push('Agrega al menos un artículo');
    if (p.rec.d < p.ent.d) e.push('La recolección no puede ser antes de la entrega');
  }
  if (n === 2) {
    if (!p.cliente.nombre) e.push('Escribe el nombre del cliente');
    else if (p.cliente.tel.length < 10) e.push('El WhatsApp debe tener 10 dígitos');
  }
  if (n === 3 && (!p.id || p._conv) && (p._ant || 0) > totales({...p, pagos: []}).total) e.push('El anticipo es mayor que el total');
  return e;
}
function syncForm(rebuild) {
  const p = draft;
  const cant = id => (p.lineas.find(l => l.item === id) || {}).cant || 0;
  if (p._step === 1) {
    const lib = libresRango(p.ent.d, p.rec.d, p.id);
    if (rebuild && $('#fLin')) {
      $('#fLin').innerHTML = Store.items.map(it => `<div class="line" id="ln-${esc(it.id)}"><div><div class="nm">${esc(it.nombre)}</div><div class="av" id="av-${esc(it.id)}"></div></div>
        <div class="row" style="gap:6px;flex-wrap:nowrap">${it.stock >= 50 ? `<button class="chip" data-act="mas10" data-i="${esc(it.id)}" aria-label="Diez más">+10</button>` : ''}
        <div class="step"><button data-act="menos" data-i="${esc(it.id)}" aria-label="Menos">−</button><input id="q-${esc(it.id)}" type="number" inputmode="numeric" min="0" value="${cant(it.id)}" aria-label="Cantidad de ${esc(it.nombre)}"><button data-act="mas" data-i="${esc(it.id)}" aria-label="Más">+</button></div></div></div>`).join('');
    }
    for (const it of Store.items) {
      const c = cant(it.id), L = Math.max(0, lib[it.id]), over = c > L;
      const av = document.getElementById('av-' + it.id), ln = document.getElementById('ln-' + it.id);
      if (av) { av.textContent = over ? `Solo hay ${L} libres` : `${L} libres · ${money(it.precio)} c/u`; av.className = 'av' + (over || L === 0 ? ' bad' : ''); }
      if (ln) { ln.classList.toggle('err', over); ln.classList.toggle('has', c > 0 && !over); }
    }
  }
  const t = totales({...p, pagos: p.id && !p._conv ? p.pagos : [{m: p._ant || 0}]});
  if ($('#fCot')) $('#fCot').disabled = !p.lineas.length;
  $('#fTotal').textContent = money(t.total);
  if ($('#fTot')) $('#fTot').innerHTML = `<div><span>Mobiliario</span><span>${money(t.sub)}</span></div><div><span>Flete</span><span>${money(p.flete)}</span></div>
    <div class="big"><span>Total</span><span>${money(t.total)}</span></div>
    <div><span>${p.id ? 'Pagado' : 'Anticipo'}</span><span>${money(t.pagado)}</span></div>
    <div class="big"><span>Saldo pendiente</span><span class="saldo">${money(Math.max(0, t.total - t.pagado))}</span></div>`;
  const errs = erroresPaso(p._step);
  const stock = errs.some(e => e.includes('libres'));
  $('#fErr').innerHTML = errs.length ? (stock ? `<div class="warnbox">Sin stock suficiente. ${errs.filter(e => e.includes('libres')).map(esc).join('. ')}.</div>` : `<p class="sub" style="margin:0 0 8px">${esc(errs[0])}</p>`) : '';
  $('#fSave').disabled = errs.length > 0;
}
function irPaso(n) {
  readForm();
  for (let k = 1; k < n; k++) if (erroresPaso(k).length) { draft._step = k; formPedido(); return; }
  draft._step = n; formPedido();
}
async function guardarPedido() {
  readForm();
  for (let k = 1; k <= 3; k++) if (erroresPaso(k).length) { draft._step = k; formPedido(); return; }
  const p = draft, nuevo = !p.id || p._conv, btn = $('#fSave'), txt = btn.textContent;
  btn.disabled = true; btn.textContent = 'Guardando…';
  try {
    const r = p._conv ? await Store.convertir(p) : !p.id ? await Store.crearPedido(p) : await Store.actualizarPedido(p);
    draft = null;
    verPedido(r.id);
    if (nuevo) exito(`¡Listo! Pedido ${r.folio} apartado`, `El mobiliario quedó reservado para el ${fmtDL(r.ent.d)}. Mándale a ${r.cliente.nombre.split(' ')[0]} su resumen para que tenga todo por escrito.`, r);
    else toast('Cambios guardados');
  } catch (e) {
    btn.disabled = false; btn.textContent = txt;
    if (e.detalle?.faltan) { try { await Store.load(); syncForm(true); } catch (x) {} }
    $('#fErr').innerHTML = `<div class="warnbox">${esc(e.message)}</div>`;
  }
}
