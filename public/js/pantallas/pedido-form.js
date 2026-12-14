'use strict';
/* Renty · Cotizar / apartar en una sola pantalla */

let draft = null;
const EVENTOS = ['Cumpleaños', 'XV años', 'Boda', 'Bautizo', 'Primera comunión', 'Posada', 'Graduación'];
const sabado = () => { const d = parseD(today()); d.setDate(d.getDate() + ((6 - d.getDay() + 7) % 7 || 7)); return ymd(d); };
function nuevoPedido(dia) {
  const d = dia && dia >= today() ? dia : today();
  draft = {id: '', folio: '', evento: '', cliente: {nombre: '', tel: '', dir: '', ref: ''}, ent: {d, h: '10:00'}, rec: {d: addDays(d, 1), h: '12:00'}, lineas: [], paquetes: [], flete: 150, pagos: [], estado: 'Apartado', notas: '', hist: [], _ant: 0, _draft: true};
  formPedido();
}
function editarPedido(id) {
  draft = JSON.parse(JSON.stringify(Store.pedido(id)));
  prepDraft(draft);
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
// Cotizar en una sola pantalla: cuándo, cliente, paquete y personas; lo demás ya viene lleno
function formPedido() {
  const p = draft, nuevo = !p.id || p._conv;
  const box = document.querySelector('#sheetBox .box'), scroll = box && document.getElementById('wBody') ? box.scrollTop : 0;
  openSheet(p._conv ? 'Apartar ' + esc(p.folio) : nuevo ? 'Nueva cotización' : (p.estado === 'Cotización' ? 'Editar cotización ' : 'Editar pedido ') + esc(p.folio), `<div id="wBody"></div>`,
    `<div id="fErr"></div><div class="row" style="flex-wrap:nowrap;gap:8px"><div style="flex:1 1 auto;min-width:0"><div class="sub" style="font-size:13px">Total</div><div id="fTotal" style="font-size:22px;font-weight:700;line-height:1.1;white-space:nowrap"></div><div id="fResta" class="sub" style="font-size:12px"></div></div>
     ${!p.id ? `<button class="btn wa" data-act="cotizar" id="fCot" style="flex:none;padding:0 12px"><svg viewBox="0 0 24 24" fill="currentColor" width="18" height="18" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2z"/></svg>Enviar</button>` : ''}
     <button class="btn acc" id="fSave" data-act="ped-guardar" style="flex:none;min-width:110px">${nuevo ? 'Apartar' : 'Guardar'}</button></div>`);
  const T = today(), chips = [['Hoy', T], ['Mañana', addDays(T, 1)], ['Sábado', sabado()]];
  const dias = diasRenta(p), prev = clientesPrevios();
  $('#wBody').innerHTML = `
    <div class="fsec"><b>¿Cuándo?</b>
      <div class="chips" style="margin-top:8px">${chips.map(([l, d]) => `<button class="chip ${p.ent.d === d ? 'on' : ''}" data-act="f-dia" data-d="${d}">${l}</button>`).join('')}
        <input type="date" id="fEd" value="${p.ent.d}" aria-label="Otra fecha" style="width:auto;min-height:40px;padding:6px 10px;border-radius:999px;font-size:15px"></div>
      <details class="hrs"><summary>${dias} día${dias === 1 ? '' : 's'} · entrega ${fmtH(p.ent.h)} · recoge ${fmtD(p.rec.d)} ${fmtH(p.rec.h)} <span>Cambiar</span></summary>
        <div class="row" style="margin-top:6px"><span class="sub">Días de renta</span>${[1, 2, 3].map(n => `<button class="chip ${dias === n ? 'on' : ''}" data-act="f-dias" data-n="${n}">${n}</button>`).join('')}</div>
        <div class="g2"><div><label for="fEh">Hora de entrega</label><input id="fEh" type="time" value="${p.ent.h}"></div><div><label for="fRh">Hora de recolección</label><input id="fRh" type="time" value="${p.rec.h}"></div></div>
        <label for="fRd">Fecha de recolección</label><input id="fRd" type="date" value="${p.rec.d}"></details></div>
    <div class="fsec"><b>Cliente</b>
      <div class="g2"><div><input id="fNom" list="cliList" autocomplete="off" value="${esc(p.cliente.nombre)}" placeholder="Nombre" aria-label="Nombre del cliente"><datalist id="cliList">${[...prev.keys()].map(n => `<option value="${esc(n)}">`).join('')}</datalist></div>
        <div><input id="fTel" type="tel" inputmode="tel" value="${esc(p.cliente.tel)}" placeholder="WhatsApp (10 dígitos)" aria-label="WhatsApp"></div></div>
      <input id="fDir" value="${esc(p.cliente.dir)}" placeholder="Dirección del evento" aria-label="Dirección del evento" style="margin-top:8px">
      <details class="hrs"><summary>${p.evento ? esc(p.evento) : 'Tipo de evento y referencia'} <span>${p.evento ? 'Cambiar' : 'Opcional'}</span></summary>
        <div class="chips wrap" style="margin-top:6px">${EVENTOS.map(e => `<button class="chip sm ${p.evento === e ? 'on' : ''}" data-act="f-ev" data-e="${esc(e)}">${esc(e)}</button>`).join('')}</div>
        <input id="fRef" value="${esc(p.cliente.ref)}" placeholder="Referencia, ej. casa blanca junto a la tienda" aria-label="Referencia" style="margin-top:8px"></details></div>
    <div class="fsec"><b>¿Qué paquete?</b>
      <div class="pkg">${Store.paquetes.filter(x => x.piezas.length).map(pq => `<button class="${p.paquetes.some(y => y.paquete === pq.id) ? 'on' : ''}" data-act="f-pq" data-i="${pq.id}"><b>${esc(pq.nombre)}</b><span>${money(pq.precio)}${pq.unidad === 'paquete' ? '' : ' por ' + esc(pq.unidad)}</span></button>`).join('')}</div>
      <div id="fSel"></div></div>
    <div class="fsec"><b>¿Algo más?</b>
      <div class="chips wrap" style="margin-top:8px">${Store.paquetes.filter(x => !x.piezas.length).map(pq => `<button class="chip sm ${p.paquetes.some(y => y.paquete === pq.id) ? 'on' : ''}" data-act="f-pq" data-i="${pq.id}">+ ${esc(pq.nombre)}</button>`).join('')}
        ${SUELTAS.filter(([c]) => Store.items.some(it => it.cat === c)).map(([c, l]) => `<button class="chip sm ${p._cat === c ? 'on' : ''}" data-act="f-cat" data-c="${esc(c)}">+ ${esc(l)}</button>`).join('')}</div>
      <details class="fold" id="fSueltas" style="margin-top:10px" ${p.lineas.length || p._cat ? 'open' : ''}><summary><span><b>${p._cat ? esc((SUELTAS.find(([c]) => c === p._cat) || [, p._cat])[1]) : 'Piezas sueltas'}</b><small>Por pieza, sin paquete</small></span></summary><div id="fLin" style="padding:0 14px 6px"></div></details></div>
    <div class="fsec"><b>Cobro</b>
      <div class="g2"><div><label for="fFl">Flete</label><input id="fFl" type="number" inputmode="decimal" min="0" value="${p.flete}"></div><p class="sub" style="font-size:13px;margin:26px 0 0">El cliente no ve el flete, solo el total.</p></div>
      <input id="fNo" value="${esc(p.notas)}" placeholder="Nota (opcional)" aria-label="Nota" style="margin-top:8px"></div>`;
  syncForm(true);
  const box2 = document.querySelector('#sheetBox .box'); if (box2 && scroll) box2.scrollTop = scroll;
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
}
function onFormInput(e) {
  const id = e.target.id;
  if (!draft || !document.getElementById('wBody')) return;
  if (id && id.startsWith('pp-')) { const x = draft.paquetes.find(y => y.paquete === Number(id.slice(3))); if (x) x.precio = Math.max(0, Number(e.target.value) || 0); syncForm(false); return; }
  if (id && id.startsWith('pe-')) { const x = draft.paquetes.find(y => y.paquete === Number(id.slice(3))); if (x && Number(e.target.value) > 0) setPersonas(x, Number(e.target.value), false); return; }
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
// Personas del paquete fijo: todo sube o baja parejo (mesas, sillas, loza, meseros…) y el precio también
function setPersonas(x, n, rewrite) {
  const pq = Store.paquete(x.paquete), sp = sillaDe(pq); if (!sp) return;
  n = Math.max(1, Math.round(n) || 1);
  const f = n / sp.cant;
  x.cant = 1;
  x.ajustes = Object.fromEntries(pq.piezas.map(c => [c.item, c === sp ? n : Math.ceil(c.cant * f - 1e-9)]));
  x.extras = [];
  x.precio = Math.round(pq.precio * f / 10) * 10;
  if (rewrite) { const el = document.getElementById('pe-' + x.paquete); if (el) el.value = n; }
  const pp = document.getElementById('pp-' + x.paquete); if (pp) pp.value = x.precio;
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
  if (actAnticipo(a, b)) return true;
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
    case 'f-per': setPersonas(x, personasDe(x, Store.paquete(id)) + Number(b.dataset.d), true); return true;
    case 'f-ab': x._ab = {...x._ab, [b.dataset.g]: !x._ab?.[b.dataset.g]}; syncForm(false); return true;
    case 'f-fix': x.ajustes = {...x.ajustes, [b.dataset.c]: Number(b.dataset.n)}; syncForm(false); return true;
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
  if (x.unidad === 'paquete') {
    const sp = sillaDe(pq), per = sp ? personasDe(x, pq) : 0;
    return `<div class="blk" id="bk-${x.paquete}">
    <div class="bh"><div><b>${esc(x.nombre)}</b>${pq.desc ? `<div class="sub">${esc(pq.desc)}</div>` : ''}</div><button class="icon-btn" data-act="f-pq-quitar" data-i="${x.paquete}" aria-label="Quitar ${esc(x.nombre)}">✕</button></div>
    <div class="g2">${sp ? `<div><label for="pe-${x.paquete}">Personas</label><div class="step"><button data-act="f-per" data-p="${x.paquete}" data-d="-10" aria-label="Diez menos">−</button><input id="pe-${x.paquete}" type="number" inputmode="numeric" min="1" value="${per}" aria-label="Personas"><button data-act="f-per" data-p="${x.paquete}" data-d="10" aria-label="Diez más">+</button></div></div>`
      : `<div><label for="pq-${x.paquete}">Cantidad</label><div class="step"><button data-act="pmenos" data-i="${x.paquete}" aria-label="Menos">−</button><input id="pq-${x.paquete}" type="number" inputmode="numeric" min="0" value="${x.cant || ''}" aria-label="Cuántos paquetes"><button data-act="pmas" data-i="${x.paquete}" aria-label="Más">+</button></div></div>`}
      <div><label for="pp-${x.paquete}">Precio</label><input id="pp-${x.paquete}" type="number" inputmode="decimal" min="0" value="${x.precio}"></div></div>
    <div class="av" id="pa-${x.paquete}" hidden></div>
    <div id="bx-${x.paquete}"></div></div>`;
  }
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
  const elegida = c => Store.item((c.elegible && x.elige?.[c.item]) || c.item);
  const falta = cs => cs.some(c => cantPieza(x, c) > Math.max(0, lib[elegida(c).id]));
  const ab = x._ab || {};
  const boton = g => `<button class="chip sm" data-act="f-ab" data-p="${x.paquete}" data-g="${g}">${ab[g] ? 'Listo' : g === 'mas' ? 'Ajustar' : 'Cambiar'}</button>`;
  // "10 × Mesa redonda · mantel Blanco [Cambiar]"
  const renglon = (g, cs, k = g) => {
    const main = cs.find(c => tipoPieza(Store.item(c.item)) === g) || cs[0], it = elegida(main), bad = falta(cs);
    const otros = cs.filter(c => c !== main).map(c => { const i = elegida(c), b0 = Store.item(c.item); return `${i.nombre.split(' ')[0].toLowerCase()} ${esc(etiquetaOpcion(i, b0, opcionesPieza(c.item, mesa)))}`; });
    return `<div class="rs${bad ? ' bad' : ''}"><div><span><b>${cantPieza(x, main)} ×</b> ${esc(it.nombre)}${otros.length ? ' · ' + otros.join(' · ') : ''}</span>${bad ? '<small>No alcanza ese día</small>' : ''}</div>${boton(k)}</div>
      ${ab[k] ? `<div class="rsd">${[main, ...cs.filter(c => c !== main)].map(fila).join('')}</div>` : ''}`;
  };
  let h = '';
  // Cada tipo de mesa en su renglón, con el mantel que le queda (ej. redondas y tablones)
  const tiposMesa = mesas.filter(c => tipoPieza(Store.item(c.item)) === 'mesa');
  if (tiposMesa.length > 1) {
    const usados = new Set();
    tiposMesa.forEach((m, i) => {
      const mod = norm(elegida(m).modelo), cs = [m, ...mesas.filter(c => tipoPieza(Store.item(c.item)) === 'mantel' && !usados.has(c) && norm(elegida(c).modelo) === mod)];
      cs.forEach(c => usados.add(c));
      if (i === tiposMesa.length - 1) cs.push(...mesas.filter(c => !usados.has(c) && !tiposMesa.includes(c)));
      h += renglon('mesa', cs, 'mesa' + i);
    });
  } else if (mesas.length) h += renglon('mesa', mesas);
  if (sillas.length) h += renglon('silla', sillas);
  const ex = extrasDe(x);
  if (resto.length || ex.length) {
    const cosas = [...resto.map(c => `${cantPieza(x, c)} ${elegida(c).nombre.toLowerCase()}`), ...ex.filter(e => e.tipo !== 'comida' && e.cant).map(e => `${num(e.cant)} ${e.n.toLowerCase() === e.u.toLowerCase() ? medida(e.cant, e.u) : e.n.toLowerCase()}`)];
    const menu = ex.filter(e => e.tipo === 'comida' && e.cant).map(e => e.n.toLowerCase()), demas = ex.filter(e => e.precio && e.cant > e.base);
    const bad = falta(resto);
    h += `<div class="rs${bad ? ' bad' : ''}"><div><span>${esc(cosas.join(' · '))} <em>— incluido</em></span>${menu.length ? `<small>Menú: ${esc(menu.join(', '))}</small>` : ''}${demas.length ? `<small class="mas">${demas.map(e => `${num(e.cant - e.base)} ${esc(e.n.toLowerCase())} de más, ${money(e.precio)} c/u`).join(' · ')}</small>` : ''}${bad ? '<small>No alcanza ese día</small>' : ''}</div>${boton('mas')}</div>
      ${ab.mas ? `<div class="rsd">${resto.map(fila).join('')}${ex.map(e => `<div class="ex"><div><span>${esc(e.n)}</span><small>${e.tipo === 'comida' ? 'Menú' : e.cant > e.base && e.precio ? `${num(e.cant - e.base)} de más, ${money(e.precio)} c/u` : 'Incluido'}</small></div>
      <div class="mini"><button data-act="f-ex" data-p="${x.paquete}" data-n="${esc(e.n)}" data-d="-1" aria-label="Menos ${esc(e.n)}">−</button><b>${num(e.cant)} <small>${esc(medida(e.cant, e.u))}</small></b><button data-act="f-ex" data-p="${x.paquete}" data-n="${esc(e.n)}" data-d="1" aria-label="Más ${esc(e.n)}">+</button></div></div>`).join('')}</div>` : ''}`;
  }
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
  return e;
}
function syncForm(rebuild) {
  const p = draft;
  const cant = id => (p.lineas.find(l => l.item === id) || {}).cant || 0;
  {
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
  $('#fTotal').textContent = money(t.total);
  $('#fResta').textContent = t.pagado ? `${p.id && !p._conv ? 'Pagado' : 'Anticipo'} ${money(t.pagado)} · resta ${money(Math.max(0, t.total - t.pagado))}` : '';
  if ($('#fTot')) $('#fTot').innerHTML = `<div><span>Paquetes y mobiliario</span><span>${money(t.sub)}</span></div><div><span>Flete</span><span>${money(p.flete)}</span></div>
    <div class="big"><span>Total</span><span>${money(t.total)}</span></div>
    <div><span>${p.id ? 'Pagado' : 'Anticipo'}</span><span>${money(t.pagado)}</span></div>
    <div class="big"><span>Saldo pendiente</span><span class="saldo">${money(Math.max(0, t.total - t.pagado))}</span></div>`;
  // Para enviar la cotización basta con qué y cuándo; para apartar también el cliente
  const e1 = erroresPaso(1), todos = p.estado === 'Cotización' && !p._conv ? e1 : [...e1, ...erroresPaso(2), ...erroresPaso(3)];
  const stock = e1.some(e => e.includes('libres'));
  $('#fErr').innerHTML = stock ? `<div class="warnbox">${faltaTexto(p)}</div>` : todos.length && (p.paquetes.length || p.lineas.length) ? `<p class="sub" style="margin:0 0 8px">${esc(todos[0])}</p>` : '';
  $('#fSave').disabled = todos.length > 0;
  if ($('#fCot')) $('#fCot').disabled = e1.length > 0;
}
// Aviso en palabras simples, con la solución a un toque ("¿Usar blancos?")
function faltaTexto(p) {
  const lib = libresRango(p.ent.d, p.rec.d, p.id), out = [];
  const faltan = expandir(p).filter(l => l.cant > Math.max(0, lib[l.item]));
  for (const l of faltan.slice(0, 2)) {
    const it = Store.item(l.item) || {}, L = Math.max(0, lib[l.item]);
    let t = `Solo tienes <b>${L} ${esc(it.nombre.toLowerCase())}</b> libres ese día (necesitas ${l.cant}).`;
    // ¿Se puede cambiar por otra opción que sí alcance?
    for (const x of p.paquetes) {
      const pq = Store.paquete(x.paquete); if (!pq) continue;
      const c = pq.piezas.find(z => z.elegible && ((x.elige?.[z.item] || z.item) === l.item)); if (!c) continue;
      const otra = opcionesPieza(c.item, mesaDe(x, pq)).find(o => o.id !== l.item && Math.max(0, lib[o.id]) >= l.cant);
      if (otra) t += ` <button class="chip sm" data-act="f-el" data-p="${x.paquete}" data-d="${c.item}" data-e="${otra.id}">Usar ${esc(etiquetaOpcion(otra, Store.item(c.item), opcionesPieza(c.item, mesaDe(x, pq))).toLowerCase())}</button>`;
      else if (L > 0) t += ` <button class="chip sm" data-act="f-fix" data-p="${x.paquete}" data-c="${c.item}" data-n="${L}">Dejar ${L}</button>`;
      break;
    }
    out.push(t);
  }
  if (faltan.length > 2) out.push(`Y falta${faltan.length === 3 ? ' 1 cosa' : `n ${faltan.length - 2} cosas`} más. Prueba otra fecha o menos personas.`);
  return out.join('<br>');
}
// Al apartar: "¿Deja anticipo?" con monto, forma de pago y lo que queda debiendo
const FORMAS = ['Efectivo', 'Transferencia', 'Tarjeta'];
function ventanaAnticipo() {
  const p = draft, total = totales({...p, pagos: []}).total;
  if (p._antSi == null) { p._antSi = true; p._ant = Math.round(total * (Store.negocio.anticipoPct ?? 50) / 100 / 10) * 10; p._forma = p._forma || 'Efectivo'; }
  modalFn = () => { p._antOk = true; if (!p._antSi) { p._ant = 0; p._forma = ''; } guardarPedido(); };
  const si = p._antSi;
  $('#modalBox').innerHTML = `<h3>¿Deja anticipo?</h3><p>Total del pedido: <b>${money(total)}</b></p>
    <div class="chips"><button class="chip ${si ? 'on' : ''}" data-act="an-si">Sí</button><button class="chip ${si ? '' : 'on'}" data-act="an-no">No, después</button></div>
    ${si ? `<label for="mAnt">¿Cuánto deja?</label><input id="mAnt" type="number" inputmode="decimal" min="0" value="${p._ant || ''}">
      <div class="chips" style="margin-top:6px">${[30, 50].map(n => `<button class="chip sm" data-act="an-pct" data-n="${n}">${n}%</button>`).join('')}<button class="chip sm" data-act="an-pct" data-n="100">Todo</button></div>
      <label>¿Cómo pagó?</label><div class="chips">${FORMAS.map(f => `<button class="chip ${p._forma === f ? 'on' : ''}" data-act="an-forma" data-f="${f}">${f}</button>`).join('')}</div>
      <p id="mSaldo" class="sub" style="margin-top:10px"></p>` : '<p class="sub" style="margin-top:10px">Queda apartado y el pedido dice cuánto debe hasta que lo liquide.</p>'}
    <div class="acts"><button class="btn ghost" data-act="m-no">Volver</button><button class="btn pri" data-act="m-si" id="mOk">Apartar</button></div>`;
  $('#modal').classList.add('open');
  saldoAnticipo();
}
function saldoAnticipo() {
  const p = draft, total = totales({...p, pagos: []}).total, el = document.getElementById('mAnt'), s = document.getElementById('mSaldo'), ok = document.getElementById('mOk');
  if (el) p._ant = Math.max(0, Number(el.value) || 0);
  const mal = p._antSi && p._ant > total;
  if (s) { s.textContent = mal ? 'El anticipo es mayor que el total' : `Queda debiendo ${money(Math.max(0, total - p._ant))}`; s.style.color = mal ? 'var(--bad)' : ''; }
  if (ok) ok.disabled = mal;
}
function actAnticipo(a, b) {
  if (!draft || !a.startsWith('an-')) return false;
  const p = draft, total = totales({...p, pagos: []}).total;
  saldoAnticipo();
  if (a === 'an-si') p._antSi = true;
  if (a === 'an-no') p._antSi = false;
  if (a === 'an-pct') p._ant = Number(b.dataset.n) === 100 ? total : Math.round(total * Number(b.dataset.n) / 100 / 10) * 10;
  if (a === 'an-forma') p._forma = b.dataset.f;
  ventanaAnticipo();
  return true;
}
async function guardarPedido() {
  readForm();
  if ((p0 => p0.estado === 'Cotización' && !p0._conv ? [1] : [1, 2, 3])(draft).some(k => erroresPaso(k).length)) { syncForm(false); return; }
  const p = draft, nuevo = !p.id || p._conv, btn = $('#fSave'), txt = btn.textContent;
  if (nuevo && !p._antOk) { p._antSi = null; ventanaAnticipo(); return; }
  p._antOk = false;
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
