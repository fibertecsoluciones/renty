'use strict';
/* Renty · Pantalla Agenda (calendario) */

function vAgenda() {
  const [y, m] = calMes.split('-').map(Number);
  const first = new Date(y, m - 1, 1);
  const start = new Date(first); start.setDate(1 - ((first.getDay() + 6) % 7));
  const T = today();
  const P = Store.pedidos.filter(vivo);
  let cells = '';
  for (let i = 0; i < 42; i++) {
    const d = new Date(start); d.setDate(start.getDate() + i);
    const s = ymd(d);
    const ev = P.filter(p => p.ent.d === s);
    cells += `<button class="${d.getMonth() !== m - 1 ? 'out' : ''} ${s === T ? 'td' : ''} ${s === calSel ? 'sel' : ''}" data-act="calsel" data-d="${s}" aria-label="${fmtDL(s)}, ${ev.length} eventos"><span>${d.getDate()}</span><span class="ds">${ev.slice(0, 4).map(p => `<i style="background:${COLOR[p.estado]}"></i>`).join('')}</span><span class="cn">${ev.slice(0, 3).map(p => `<em style="--c:${COLOR[p.estado]}">${esc(p.cliente.nombre.split(' ')[0])}</em>`).join('')}</span></button>`;
  }
  const ent = P.filter(p => p.ent.d === calSel), rec = P.filter(p => p.rec.d === calSel && p.ent.d !== calSel);
  view.innerHTML = `<div class="cols cc"><div>
  <div class="row" style="justify-content:space-between;margin-bottom:10px">
    <button class="btn ghost" data-act="mes" data-n="-1" aria-label="Mes anterior">‹</button>
    <h2 style="margin:0">${MESES[m - 1].replace(/^./, c => c.toUpperCase())} ${y}</h2>
    <button class="btn ghost" data-act="mes" data-n="1" aria-label="Mes siguiente">›</button>
  </div>
  <div class="cal">${['L', 'M', 'M', 'J', 'V', 'S', 'D'].map(w => `<div class="wd">${w}</div>`).join('')}${cells}</div>
  <div class="row" style="gap:12px;margin-top:10px;font-size:13px;color:var(--mut)">${ESTADOS.map(e => `<span><span class="dot" style="background:${COLOR[e]}"></span>${estadoTxt(e)}</span>`).join('')}</div>
  </div><div>
  <h2>${fmtDL(calSel).replace(/^./, c => c.toUpperCase())}</h2>
  ${ent.length ? ent.map(p => cardPedido(p)).join('') : '<div class="empty">Sin entregas este día</div>'}
  ${rec.length ? `<h2 style="font-size:16px;color:var(--mut)">Recolecciones</h2>${rec.map(p => cardPedido(p, 'rec')).join('')}` : ''}
  <div class="panel" style="margin-top:12px"><b>Lo más apretado ese día</b>${semaforo(calSel, 4)}</div>
  <button class="btn acc full" data-act="nuevo" data-d="${calSel}" style="margin-top:12px">Apartar para este día</button></div></div>`;
}
