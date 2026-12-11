'use strict';
/* Renty · Arranque: sesión, carga de datos y sincronización */

function syncUI(msg) {
  const el = document.getElementById('sync'); if (!el) return;
  el.textContent = msg || (Store.pend ? 'Guardando…' : 'Todo guardado en la nube');
}
function pedirLogin(err) {
  const box = $('#login');
  box.innerHTML = `<form class="lg-box" id="lgForm"><span class="rhero">${RMARK}<b>Renty</b></span>
    <label for="lgUser">Usuario</label><input id="lgUser" autocomplete="username" autocapitalize="none" required>
    <label for="lgPass">Contraseña</label><input id="lgPass" type="password" autocomplete="current-password" required>
    <p class="lg-err" id="lgErr">${esc(err || '')}</p><button class="btn acc full" type="submit">Entrar</button></form>`;
  box.classList.add('open');
  $('#lgForm').addEventListener('submit', async e => {
    e.preventDefault();
    const r = await fetch('/api/login', {method: 'POST', credentials: 'same-origin', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({usuario: $('#lgUser').value, password: $('#lgPass').value})}).catch(() => null);
    if (r && r.ok) { box.classList.remove('open'); arrancar(); }
    else { const j = r ? await r.json().catch(() => ({})) : {}; $('#lgErr').textContent = j.error || 'No hay conexión'; }
  });
  setTimeout(() => $('#lgUser')?.focus(), 50);
}
async function arrancar() {
  try {
    const s = await (await fetch('/api/sesion', {credentials: 'same-origin'})).json();
    Store.demo = !!s.demo;
    if (!s.activa) return pedirLogin();
    await Store.load();
  } catch (e) {
    if (e.message === 'login') return pedirLogin();
    view.innerHTML = '<div class="empty"><b>No hay conexión</b>Revisa tu internet y vuelve a abrir la app.<button class="btn acc" onclick="location.reload()">Reintentar</button></div>';
    return;
  }
  const h0 = location.hash.slice(1);
  if (['hoy', 'pedidos', 'agenda', 'catalogo'].includes(h0)) tab = h0;
  render();
  let visto = false; try { visto = !!localStorage.getItem(KEY + '-tour'); } catch (e) {}
  if (!visto) showTour(0);
  clearInterval(arrancar.t); arrancar.t = setInterval(() => Store.refrescar(), 20000);
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && Store.data) Store.refrescar(); });
arrancar();
