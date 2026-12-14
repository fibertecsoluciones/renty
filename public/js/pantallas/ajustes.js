'use strict';
/* Renty · Ajustes del negocio */

function verAjustes() {
  const n = Store.negocio;
  openSheet('Ajustes del negocio', `
    <div class="rbrand sm">${RMARK}<b>Renty</b></div>
    <div class="inc"><b>Renty Plan Base fundador.</b> Incluye tablero del día, pedidos con validación de stock, cobros y estados, WhatsApp, catálogo y nota de remisión en PDF con tu logo.</div>
    <label for="aNom">Nombre del negocio</label><input id="aNom" value="${esc(n.nombre)}">
    <label for="aGiro">Descripción</label><input id="aGiro" value="${esc(n.giro)}">
    <div class="g2"><div><label for="aTel">Teléfono</label><input id="aTel" type="tel" value="${esc(n.tel)}"></div><div><label for="aDir">Dirección</label><input id="aDir" value="${esc(n.dir)}"></div></div>
    <label for="aLogo">Logo para la nota PDF</label>
    <div class="row"><div class="logo" style="width:54px;height:54px;border-radius:12px;border:1px solid var(--line);display:grid;place-items:center;overflow:hidden" id="aLogoPrev">${n.logo ? `<img alt="" src="${esc(n.logo)}" style="width:100%;height:100%;object-fit:contain">` : logoSvg()}</div>
    <input id="aLogo" type="file" accept="image/png,image/jpeg,image/webp" style="flex:1"></div>
    ${n.logo ? '<button class="btn ghost" data-act="sinlogo" style="margin-top:8px">Quitar logo</button>' : ''}
    <h2>Mensaje de cotización (WhatsApp)</h2>
    <label for="aSal">Saludo</label><input id="aSal" value="${esc(n.saludo || '')}" placeholder="Te comparto tu cotización de {negocio}">
    <p class="sub" style="margin-top:4px">{negocio} pone el nombre de tu negocio.</p>
    <div class="g2"><div><label for="aPct">Anticipo sugerido (%)</label><input id="aPct" type="number" inputmode="numeric" min="0" max="100" value="${n.anticipoPct ?? 50}"></div>
      <div><label for="aVig">Válida por (días)</label><input id="aVig" type="number" inputmode="numeric" min="0" max="90" value="${n.vigencia ?? 7}"></div></div>
    <h2>Contrato de servicio</h2>
    <div class="g2"><div><label for="aCol">Color del contrato</label><input id="aCol" type="color" value="${esc(n.color || '#4f46e5')}" style="padding:4px;height:48px"></div>
      <div><label>&nbsp;</label><button class="btn ghost full" data-act="nota-ej">Ver cómo queda</button></div></div>
    <label for="aCas">Casillas de "Incluye" (una por renglón)</label><textarea id="aCas" rows="4" style="min-height:96px" placeholder="Plato&#10;Vaso&#10;Meseros">${esc(n.casillas || '')}</textarea>
    <p class="sub" style="margin-top:4px">Se palomean solas si el pedido lleva algo con ese nombre.</p>
    <label for="aLey">Leyenda bajo la nota (opcional)</label><input id="aLey" value="${esc(n.leyenda || '')}" placeholder="Ej. El servicio dura cinco horas; al terminar se retiran meseros, refrescos y hielo.">
    <label for="aCla">Condiciones del servicio (una por renglón)</label><textarea id="aCla" rows="8">${esc(n.clausulas)}</textarea>
    <button class="btn ghost" data-act="cla-ej" style="margin-top:6px">Usar las condiciones de ejemplo</button>
    <button class="btn pri full" data-act="aj-guardar" style="margin-top:14px">Guardar ajustes</button>
    <h2>Módulos Plan Pro</h2>
    ${proHtml()}
    <h2>Demo</h2>
    <button class="btn ghost full" data-act="tour">Ver otra vez el recorrido</button>
    ${Store.demo ? '<button class="btn bad full" data-act="reset" style="margin-top:8px">Reiniciar demo con datos de ejemplo</button>' : ''}
    <button class="btn ghost full" data-act="salir" style="margin-top:8px">Cerrar sesión en este dispositivo</button>`);
  $('#aLogo').addEventListener('change', e => {
    const f = e.target.files[0]; if (!f) return;
    const img = new Image(), url = URL.createObjectURL(f);
    img.onload = () => {
      const s = Math.min(1, 240 / Math.max(img.width, img.height));
      const c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      Store.saveNegocio({...Store.negocio, logo: c.toDataURL('image/png')}).then(() => { header(); verAjustes(); toast('Logo actualizado'); }).catch(e => toast(e.message));
    };
    img.src = url;
  });
}
