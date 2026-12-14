'use strict';
/* Renty · Nuevo pedido / editar en 3 pasos */

let draft = null;
const EVENTOS = ['Cumpleaños', 'XV años', 'Boda', 'Bautizo', 'Primera comunión', 'Posada', 'Graduación'];
const sabado = () => { const d = parseD(today()); d.setDate(d.getDate() + ((6 - d.getDay() + 7) % 7 || 7)); return ymd(d); };
function nuevoPedido(dia) {
  const d = dia && dia >= today() ? dia : today();
  draft = {id: '', folio: '', evento: '', cliente: {nombre: '', tel: '', dir: '', ref: ''}, ent: {d, h: '10:00'}, rec: {d: addDays(d, 1), h: '12:00'}, lineas: [], paquetes: [], flete: 150, pagos: [], estado: 'Apartado', notas: '', hist: [], _ant: 0, _step: 1, _draft: true};
  formPedido();
}
function editarPedido(id) {
  draft = JSON.parse(JSON.stringify(Store.pedido(id)));
  prepDraft(draft); draft._step = 1;
  formPedido();
}
// Borrador editable: los extras que no se movieron a mano siguen a los invitados
function prepDraft(d) {
  d._draft = true;
  d.paquetes = (d.paquetes || []).map(x => ({...x, elige: x.elige || {}, extras: (x.extras || []).map(e => ({n: e.n, cant: e.cant, manual: e.base != null && e.cant !== e.base}))}));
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
    `<div id="fErr"></div><div class="row" style="flex-wrap:nowrap;gap:8px"><div style="flex:1 1 auto;min-width:0"><div class="sub" style="font-size:13px">Total</div><div id="fTotal" style="font-size:20px;font-weight:700;line-height:1.1;white-space:nowrap"></div></div>
     ${!p.id && p._step === 1 ? '<button class="btn ghost" data-act="cotizar" id="fCot" style="flex:none;padding:0 12px">Cotizar</button>' : ''}
     <button class="btn acc" id="fSave" data-act="${p._step < 3 ? 'paso-sig' : 'ped-guardar'}" style="flex:none;min-width:128px">${p._step < 3 ? 'Siguiente' : nuevo ? 'Guardar apartado' : 'Guardar cambios'}</button></div>`);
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
      <div class="pkg">${Store.paquetes.filter(x => x.piezas.length).map(pq => `<button class="${p.paquetes.some(y => y.paquete === pq.id) ? 'on' : ''}" data-act="f-pq" data-i="${pq.id}"><b>${esc(pq.nombre)}</b><span>${money(pq.precio)}${pq.unidad === 'paquete' ? '' : ' por ' + esc(pq.unidad)}</span></button>`).join('')}
        ${SUELTAS.filter(([c]) => Store.items.some(it => it.cat === c)).map(([c, l]) => `<button class="${p._cat === c ? 'on' : ''}" data-act="f-cat" data-c="${esc(c)}"><b>${esc(l)}</b><span>${esc(Store.items.filter(it => it.cat === c).map(it => it.modelo || it.nombre).filter((v, i, a) => a.indexOf(v) === i).slice(0, 4).join(', '))}</span></button>`).join('')}</div>
      <div id="fSel"></div>
      ${Store.paquetes.some(x => !x.piezas.length) ? `<h3 class="sec">¿Algo más?</h3>
      <div class="chips wrap">${Store.paquetes.filter(x => !x.piezas.length).map(pq => `<button class="chip ${p.paquetes.some(y => y.paquete === pq.id) ? 'on' : ''}" data-act="f-pq" data-i="${pq.id}">+ ${esc(pq.nombre)}</button>`).join('')}</div>` : ''}
      <details class="fold" id="fSueltas" style="margin-top:14px" ${p.lineas.length || p._cat ? 'open' : ''}><summary><span><b>${p._cat ? esc((SUELTAS.find(([c]) => c === p._cat) || [, p._cat])[1]) : 'Piezas sueltas'}</b><small>${p._cat ? 'Por pieza, sin paquete' : 'Toldos, neveras, sillas o mesas por pieza'}</small></span></summary><div id="fLin" style="padding:0 14px 6px"></div></details>`;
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
        <table style="margin-top:8px">${renglones(p).map(l => `<tr><td>${l.cant}</td><td>${esc(l.nombre)}${unidadTxt(l.cant, l.unidad) ? `<div class="sub">${money(l.precio)} por ${esc(l.unidad)}</div>` : ''}</td><td class="n">${money(l.cant * l.precio)}</td></tr>`).join('')}</table>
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
  if (id && id.startsWith('pp-')) { const x = draft.paquetes.find(y => y.paquete === Number(id.slice(3))); if (x) x.precio = Math.max(0, Number(e.target.value) || 0); syncForm(false); return; }
  if (id && id.startsWith('pq-')) { setPaq(id.slice(3), Math.max(0, parseInt(e.target.value, 10) || 0), false); return; }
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
function setPaq(id, cant, rewrite) {
  const x = draft.paquetes.find(y => y.paquete === Number(id)); if (!x) return;
  if (x.unidad === 'paquete' && x.cant !== cant) x.ajustes = {};   // al cambiar cuántos paquetes, las piezas vuelven a lo del paquete
  x.cant = cant;
  if (rewrite) { const el = document.getElementById('pq-' + id); if (el) el.value = cant || ''; }
  syncForm(false);
}
// Toques dentro del paso 1 (paquetes, silla y color, extras)
// Lo que se renta solo, sin paquete: botón grande al cotizar → categoría del inventario
const SUELTAS = [['Sillas', 'Solo sillas'], ['Toldos', 'Toldos'], ['Neveras', 'Neveras grandes']];
function actForm(a, b) {
  if (!draft) return false;
  if (a === 'f-cat') { readForm(); draft._cat = draft._cat === b.dataset.c ? '' : b.dataset.c; formPedido(); if (draft._cat) document.getElementById('fSueltas')?.scrollIntoView?.({behavior: 'smooth', block: 'start'}); return true; }
  const id = Number(b.dataset.i || b.dataset.p), x = draft.paquetes.find(y => y.paquete === id);
  switch (a) {
    case 'f-pq': {
      if (x) { document.getElementById('bk-' + id)?.scrollIntoView({behavior: 'smooth', block: 'center'}); return true; }
      const pq = Store.paquete(id);
      draft.paquetes.push({paquete: id, cant: pq.unidad === 'paquete' ? 1 : 0, precio: pq.precio, opcion: pq.opciones[0] || '', nombre: pq.nombre, unidad: pq.unidad, elige: {}, extras: [], ajustes: {}});
      b.classList.add('on'); syncForm(true);
      const el = document.getElementById('pq-' + id); if (el) { el.focus(); el.scrollIntoView?.({behavior: 'smooth', block: 'center'}); }
      return true;
    }
    case 'f-pq-quitar': draft.paquetes = draft.paquetes.filter(y => y !== x); document.querySelectorAll(`[data-act=f-pq][data-i="${id}"]`).forEach(c => c.classList.remove('on')); syncForm(true); return true;
    case 'pmas': case 'pmenos': setPaq(id, Math.max(0, x.cant + (a === 'pmas' ? 1 : -1)), true); return true;
    case 'pmas10': setPaq(id, x.cant + Number(b.dataset.n || 10), true); return true;
    case 'f-aj': { const c = Store.paquete(id).piezas.find(y => y.item === Number(b.dataset.c)); x.ajustes = {...x.ajustes, [c.item]: Math.max(0, cantPieza(x, c) + Number(b.dataset.d) * (Number(b.dataset.s) || 1))}; syncForm(false); return true; }
    case 'f-op': x.opcion = b.dataset.o; syncForm(false); return true;
    case 'f-el': {
      x.elige = {...x.elige, [b.dataset.d]: Number(b.dataset.e)};
      // Si cambió la mesa, el mantel se ajusta a uno que le quede
      const pq = Store.paquete(id), mesa = mesaDe(x, pq);
      for (const c of pq.piezas.filter(z => z.elegible && tipoPieza(Store.item(z.item)) === 'mantel')) {
        const ops = opcionesPieza(c.item, mesa), cur = x.elige[c.item] || c.item;
        if (ops.length && !ops.some(o => o.id === cur)) x.elige[c.item] = ops[0].id;
      }
      syncForm(false); return true;
    }
    case 'f-ex': {
      const e = extrasDe(x).find(y => y.n === b.dataset.n), paso = MEDIDA.test(e.u) ? 0.5 : 1;
      const cant = Math.max(0, e.cant + Number(b.dataset.d) * paso);
      x.extras = x.extras.filter(y => y.n !== e.n).concat({n: e.n, cant, manual: cant !== e.base});
      syncForm(false); return true;
    }
  }
  return false;
}
// Bloque de un paquete elegido: cuántos, silla y color, extras
function bloquePaq(x) {
  const pq = Store.paquete(x.paquete) || {piezas: [], extras: [], opciones: []};
  if (x.unidad === 'paquete') return `<div class="blk" id="bk-${x.paquete}">
    <div class="bh"><div><b>${esc(x.nombre)}</b>${pq.desc ? `<div class="sub">${esc(pq.desc)}</div>` : ''}</div><button class="icon-btn" data-act="f-pq-quitar" data-i="${x.paquete}" aria-label="Quitar ${esc(x.nombre)}">✕</button></div>
    <div class="g2"><div><label for="pp-${x.paquete}">Precio</label><input id="pp-${x.paquete}" type="number" inputmode="decimal" min="0" value="${x.precio}"></div>
      <div><label for="pq-${x.paquete}">Cantidad</label><div class="step"><button data-act="pmenos" data-i="${x.paquete}" aria-label="Menos">−</button><input id="pq-${x.paquete}" type="number" inputmode="numeric" min="0" value="${x.cant || ''}" aria-label="Cuántos paquetes"><button data-act="pmas" data-i="${x.paquete}" aria-label="Más">+</button></div></div></div>
    <p class="sub" style="margin:6px 0 0;font-size:13px">El precio lo puedes cambiar solo para este pedido.</p>
    <div class="av" id="pa-${x.paquete}"></div>
    <div id="bx-${x.paquete}"></div></div>`;
  return `<div class="blk" id="bk-${x.paquete}">
    <div class="bh"><div><b>${esc(x.nombre)}</b><div class="sub">${money(x.precio)} por ${esc(x.unidad)}</div></div><button class="icon-btn" data-act="f-pq-quitar" data-i="${x.paquete}" aria-label="Quitar ${esc(x.nombre)}">✕</button></div>
    <label for="pq-${x.paquete}">¿Cuántas ${esc(plural(x.unidad))}?</label>
    <div class="row" style="gap:6px;flex-wrap:nowrap"><div class="step"><button data-act="pmenos" data-i="${x.paquete}" aria-label="Menos">−</button><input id="pq-${x.paquete}" type="number" inputmode="numeric" min="0" placeholder="0" value="${x.cant || ''}" aria-label="Cantidad de ${esc(plural(x.unidad))}"><button data-act="pmas" data-i="${x.paquete}" aria-label="Más">+</button></div>
      ${x.unidad === 'persona' ? [10, 50].map(n => `<button class="chip" data-act="pmas10" data-n="${n}" data-i="${x.paquete}">+${n}</button>`).join('') : ''}</div>
    <div class="av" id="pa-${x.paquete}"></div>
    <div id="bx-${x.paquete}"></div></div>`;
}
function detalleFijo(x, pq, lib) {
  const mesa = mesaDe(x, pq);
  const fila = c => {
    const sel = (c.elegible && x.elige?.[c.item]) || c.item, it = Store.item(sel); if (!it) return '';
    const n = cantPieza(x, c), L = Math.max(0, lib[sel]), paso = n >= 50 ? 10 : 1, base = Store.item(c.item);
    const ops = c.elegible ? opcionesPieza(c.item, mesa) : [];
    let h = `<div class="ex"><div><span>${esc(it.nombre)}</span><small class="${n > L ? 'bad' : ''}">${n > L ? `Solo hay ${L} libres` : `${L} libres`}</small></div>
      <div class="mini"><button data-act="f-aj" data-p="${x.paquete}" data-c="${c.item}" data-d="-1" data-s="${paso}" aria-label="Menos">−</button><b>${n}</b><button data-act="f-aj" data-p="${x.paquete}" data-c="${c.item}" data-d="1" data-s="${paso}" aria-label="Más">+</button></div></div>`;
    // Las opciones que no alcanzan para la cantidad salen en gris
    if (ops.length > 1) h += `<div class="elige"><small>${esc(preguntaPieza(c.item))}</small><div class="chips wrap">${ops.map(o => { const Lo = Math.max(0, lib[o.id]); return `<button class="chip sm ${sel === o.id ? 'on' : ''}" data-act="f-el" data-p="${x.paquete}" data-d="${c.item}" data-e="${o.id}" ${Lo < n && sel !== o.id ? 'disabled' : ''}>${esc(etiquetaOpcion(o, base, ops))} <small>${Lo}</small></button>`; }).join('')}</div></div>`;
    return h;
  };
  const grupo = t => pq.piezas.filter(c => t.includes(tipoPieza(Store.item(c.item))));
  const mesas = grupo(['mesa', 'mantel']), sillas = grupo(['silla', 'moño']), resto = pq.piezas.filter(c => !mesas.includes(c) && !sillas.includes(c));
  let h = '';
  if (mesas.length) h += `<div class="gp"><b>Mesa</b>${[...mesas].sort((a, b) => (tipoPieza(Store.item(a.item)) === 'mesa' ? -1 : 1)).map(fila).join('')}</div>`;
  if (sillas.length) h += `<div class="gp"><b>Silla</b>${[...sillas].sort((a, b) => (tipoPieza(Store.item(a.item)) === 'silla' ? -1 : 1)).map(fila).join('')}</div>`;
  const ex = extrasDe(x);
  if (resto.length || ex.length) h += `<div class="gp"><b>Además lleva</b>${resto.map(fila).join('')}${ex.map(e => `<div class="ex"><div><span>${esc(e.n)}</span><small>${e.tipo === 'comida' ? 'Menú' : e.cant > e.base && e.precio ? `${num(e.cant - e.base)} de más, ${money(e.precio)} c/u` : 'Incluido'}</small></div>
      <div class="mini"><button data-act="f-ex" data-p="${x.paquete}" data-n="${esc(e.n)}" data-d="-1" aria-label="Menos ${esc(e.n)}">−</button><b>${num(e.cant)} <small>${esc(medida(e.cant, e.u))}</small></b><button data-act="f-ex" data-p="${x.paquete}" data-n="${esc(e.n)}" data-d="1" aria-label="Más ${esc(e.n)}">+</button></div></div>`).join('')}</div>`;
  if (pq.incluye?.length) h += `<p class="sub" style="margin:8px 0 0;font-size:13px">También incluye: ${esc(pq.incluye.join(', '))}</p>`;
  return h;
}
function detalleBloque(x, lib) {
  const pq = Store.paquete(x.paquete); if (!pq) return '';
  if (x.unidad === 'paquete') return detalleFijo(x, pq, lib);
  const det = detallePaq(pq, x);
  let h = det ? `<div class="incl">${det.split(' · ').map(t => { const [k, v] = t.split(': '); return `<div><span>${esc(k)}</span>${esc(v)}</div>`; }).join('')}</div>` : '';
  if (pq.opciones.length) h += `<label>¿Cuál prefiere?</label><div class="chips wrap">${pq.opciones.map(o => `<button class="chip ${x.opcion === o ? 'on' : ''}" data-act="f-op" data-p="${x.paquete}" data-o="${esc(o)}">${esc(o)}</button>`).join('')}</div>`;
  for (const c of pq.piezas.filter(c => c.elegible)) {
    const base = Store.item(c.item); if (!base) continue;
    const opciones = opcionesPieza(c.item, mesaDe(x, pq)), sel = x.elige?.[c.item] || c.item;
    if (opciones.length < 2) continue;
    h += `<label>${esc(preguntaPieza(c.item))}</label><div class="chips wrap">${opciones.map(it => { const L = Math.max(0, lib[it.id]); return `<button class="chip ${sel === it.id ? 'on' : ''}" data-act="f-el" data-p="${x.paquete}" data-d="${c.item}" data-e="${it.id}" ${L === 0 && sel !== it.id ? 'disabled' : ''}>${esc(it.nombre)} <small>${L} libres</small></button>`; }).join('')}</div>`;
  }
  const ex = extrasDe(x);
  if (ex.length && x.cant > 0) h += `<label>Incluye para ${x.cant} ${esc(x.cant === 1 ? x.unidad : plural(x.unidad))}</label><div class="exl">${ex.map(e => `<div class="ex"><div><span>${esc(e.n)}</span><small>${e.cant === e.base ? 'Calculado' : `Calculado ${num(e.base)}`}${e.precio > 0 ? ` · cada uno de más ${money(e.precio)}` : ''}</small></div>
      <div class="mini"><button data-act="f-ex" data-p="${x.paquete}" data-n="${esc(e.n)}" data-d="-1" aria-label="Menos ${esc(e.n)}">−</button><b>${num(e.cant)} <small>${esc(medida(e.cant, e.u))}</small></b><button data-act="f-ex" data-p="${x.paquete}" data-n="${esc(e.n)}" data-d="1" aria-label="Más ${esc(e.n)}">+</button></div></div>`).join('')}</div>`;
  return h;
}
// Para cuántas alcanza con lo libre en esas fechas (descontando lo demás del pedido)
function alcanza(x, lib, usadas) {
  const pq = Store.paquete(x.paquete);
  if (!pq || !pq.piezas.length) return Infinity;
  let n = Infinity;
  for (const c of pq.piezas) {
    const it = (c.elegible && x.elige?.[c.item]) || c.item;
    const otras = (usadas[it] || 0) - Math.ceil(x.cant * c.cant - 1e-9);
    n = Math.min(n, Math.floor((Math.max(0, lib[it]) - otras) / c.cant + 1e-9));
  }
  return Math.max(0, n);
}
function erroresPaso(n) {
  const p = draft, e = [];
  if (n === 1) {
    const lib = libresRango(p.ent.d, p.rec.d, p.id);
    for (const l of expandir(p)) { const L = Math.max(0, lib[l.item]); if (l.cant > L) e.push(`${Store.item(l.item)?.nombre}: se necesitan ${l.cant} y solo hay ${L} libres`); }
    for (const x of p.paquetes) if (!(x.cant > 0)) e.push(`Escribe cuántas ${plural(x.unidad)} para ${x.nombre}`);
    if (!p.lineas.length && !p.paquetes.length) e.push('Elige un paquete o agrega piezas sueltas');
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
    const usadas = Object.fromEntries(expandir(p).map(l => [l.item, l.cant]));
    if (rebuild && $('#fSel')) $('#fSel').innerHTML = p.paquetes.map(bloquePaq).join('');
    for (const x of p.paquetes) {
      const n = x.unidad === 'paquete' ? Infinity : alcanza(x, lib, usadas), over = x.cant > n;
      const av = document.getElementById('pa-' + x.paquete), bk = document.getElementById('bk-' + x.paquete), bx = document.getElementById('bx-' + x.paquete);
      if (av) { av.textContent = n === Infinity ? (x.cant ? `${money(x.cant * x.precio)}` : '') : over ? `Solo alcanza para ${n}` : `Alcanza para ${n}${x.cant ? ' · ' + money(x.cant * x.precio) : ''}`; av.className = 'av' + (over || n === 0 ? ' bad' : ''); }
      if (bk) bk.classList.toggle('err', over);
      if (bx) bx.innerHTML = detalleBloque(x, lib);
    }
    if (rebuild && $('#fLin')) {
      $('#fLin').innerHTML = (p._cat ? '<button class="btn ghost" data-act="f-cat" data-c="" style="margin:4px 0">Ver todas las piezas</button>' : '') + Store.items.filter(it => !p._cat || it.cat === p._cat || p.lineas.some(l => l.item === it.id)).map(it => `<div class="line" id="ln-${esc(it.id)}"><div><div class="nm">${esc(it.nombre)}</div>${it.modelo || it.color ? `<div class="sub" style="font-size:13px">${esc([it.modelo, it.color].filter(Boolean).join(' · '))}</div>` : ''}<div class="av" id="av-${esc(it.id)}"></div></div>
        <div class="row" style="gap:6px;flex-wrap:nowrap">${it.stock >= 50 ? `<button class="chip" data-act="mas10" data-i="${esc(it.id)}" aria-label="Diez más">+10</button>` : ''}
        <div class="step"><button data-act="menos" data-i="${esc(it.id)}" aria-label="Menos">−</button><input id="q-${esc(it.id)}" type="number" inputmode="numeric" min="0" value="${cant(it.id)}" aria-label="Cantidad de ${esc(it.nombre)}"><button data-act="mas" data-i="${esc(it.id)}" aria-label="Más">+</button></div></div></div>`).join('');
    }
    for (const it of Store.items) {
      const c = cant(it.id), L = Math.max(0, lib[it.id]), enPaq = (usadas[it.id] || 0) - c, over = c + enPaq > L;
      const av = document.getElementById('av-' + it.id), ln = document.getElementById('ln-' + it.id);
      if (av) { av.textContent = (over ? `Solo hay ${L} libres` : `${L} libres · ${money(it.precio)} c/u`) + (enPaq > 0 ? ` · ${enPaq} van en paquetes` : ''); av.className = 'av' + (over || L === 0 ? ' bad' : ''); }
      if (ln) { ln.classList.toggle('err', over); ln.classList.toggle('has', c > 0 && !over); }
    }
  }
  const t = totales({...p, pagos: p.id && !p._conv ? p.pagos : [{m: p._ant || 0}]});
  if ($('#fCot')) $('#fCot').disabled = !p.lineas.length && !p.paquetes.length;
  $('#fTotal').textContent = money(t.total);
  if ($('#fTot')) $('#fTot').innerHTML = `<div><span>Paquetes y mobiliario</span><span>${money(t.sub)}</span></div><div><span>Flete</span><span>${money(p.flete)}</span></div>
    <div class="big"><span>Total</span><span>${money(t.total)}</span></div>
    <div><span>${p.id ? 'Pagado' : 'Anticipo'}</span><span>${money(t.pagado)}</span></div>
    <div class="big"><span>Saldo pendiente</span><span class="saldo">${money(Math.max(0, t.total - t.pagado))}</span></div>`;
  const errs = erroresPaso(p._step);
  const stock = errs.some(e => e.includes('libres'));
  $('#fErr').innerHTML = errs.length ? (stock ? `<div class="warnbox">${faltaTexto(p)}</div>` : `<p class="sub" style="margin:0 0 8px">${esc(errs[0])}</p>`) : '';
  $('#fSave').disabled = errs.length > 0;
}
// Explica en palabras simples por qué no alcanza: qué falta, quién lo tiene apartado esos días y qué otra silla sí hay
function faltaTexto(p) {
  const lib = libresRango(p.ent.d, p.rec.d, p.id), out = [];
  const faltan = expandir(p).filter(l => l.cant > Math.max(0, lib[l.item]));
  for (const l of faltan.slice(0, 2)) {
    const it = Store.item(l.item) || {}, L = Math.max(0, lib[l.item]);
    const quien = Store.pedidos.filter(o => ocupa(o) && o.id !== p.id && o.ent.d <= p.rec.d && p.ent.d <= o.rec.d && piezasDe(o).some(z => z.item === l.item))
      .map(o => `${o.cliente.nombre.split(' ')[0]}${o.evento ? ' (' + o.evento + ')' : ''}`);
    let t = `<b>${esc(it.nombre)}:</b> necesitas ${l.cant} y quedan ${L} libres de ${it.stock}.`;
    if (quien.length) t += ` Esos días ya están apartadas para ${esc(quien.slice(0, 3).join(', '))}${quien.length > 3 ? ' y más' : ''}.`;
    const otra = Store.items.filter(o => o.cat === it.cat && o.id !== it.id && Math.max(0, lib[o.id]) >= l.cant)[0];
    if (otra && p.paquetes.some(x => Store.paquete(x.paquete)?.piezas.some(c => c.elegible && (x.elige?.[c.item] || c.item) === it.id))) t += ` Puedes escoger ${esc(otra.nombre)}: hay ${Math.max(0, lib[otra.id])} libres.`;
    out.push(t);
  }
  if (faltan.length > 2) out.push(`Y faltan ${faltan.length - 2} piezas más. Prueba con otra fecha o menos personas.`);
  return out.join('<br>');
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
