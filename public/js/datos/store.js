'use strict';
/* Renty · Store: datos del negocio sincronizados con el servidor */

function seedVacio() {
  const d = seed();
  return {v: 1, rev: 0, seq: 0, negocio: {...d.negocio, nombre: 'Mi negocio', tel: '', dir: ''}, items: d.items, pedidos: []};
}
/* Datos en el servidor (Node/Express). Se guarda todo el documento del negocio;
   "rev" evita que un dispositivo pise cambios más nuevos de otro. */
const Store = {
  data: null, demo: false, busy: false, again: false, pend: false,
  async load() {
    const r = await fetch('/api/datos', {credentials: 'same-origin'});
    if (r.status === 401) throw new Error('login');
    if (!r.ok) throw new Error('red');
    const d = await r.json();
    if (d) this.data = d;
    else { this.data = this.demo ? {...seed(), rev: 0} : seedVacio(); await this.push(); }
  },
  save() { this.pend = true; syncUI(); clearTimeout(this.t); this.t = setTimeout(() => this.push(), 250); },
  async push() {
    if (this.busy) { this.again = true; return; }
    this.busy = true; this.again = false; this.pend = true; syncUI();
    try {
      const r = await fetch('/api/datos', {method: 'PUT', credentials: 'same-origin', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(this.data)});
      if (r.status === 401) { this.busy = false; pedirLogin(); return; }
      if (r.status === 409) { const j = await r.json(); this.data = j.datos; this.pend = false; toast('Otro dispositivo hizo cambios. Ya se actualizó, revisa y vuelve a intentar.'); if (!$('#sheet').classList.contains('open')) render(); }
      else if (r.ok) { const j = await r.json(); this.data.rev = j.rev; this.pend = false; }
      else throw new Error('srv');
    } catch (e) { this.busy = false; syncUI('Sin conexión. Reintentando…'); setTimeout(() => this.push(), 5000); return; }
    this.busy = false; syncUI();
    if (this.again) this.push();
  },
  async refrescar() {
    if (this.busy || this.pend || document.hidden || $('#sheet').classList.contains('open') || $('#modal').classList.contains('open')) return;
    try {
      const r = await fetch('/api/datos', {credentials: 'same-origin'});
      if (r.status === 401) return pedirLogin();
      const d = r.ok ? await r.json() : null;
      if (d && Number(d.rev) > Number(this.data.rev || 0)) { this.data = d; render(); }
    } catch (e) {}
  },
  reset() { this.data = {...seed(), rev: this.data.rev}; this.save(); },
  get negocio() { return this.data.negocio; },
  get items() { return this.data.items; },
  get pedidos() { return this.data.pedidos; },
  item(id) { return this.data.items.find(i => i.id === id); },
  pedido(id) { return this.data.pedidos.find(p => p.id === id); },
  saveItem(it) { const i = this.data.items.findIndex(x => x.id === it.id); if (i >= 0) this.data.items[i] = it; else this.data.items.push(it); this.save(); },
  savePedido(p) {
    const i = this.data.pedidos.findIndex(x => x.id === p.id);
    if (i >= 0) this.data.pedidos[i] = p;
    else { this.data.seq++; p.folio = (p.estado === 'Cotización' ? 'C-' : 'F-') + String(this.data.seq).padStart(4, '0'); this.data.pedidos.push(p); }
    this.save();
  },
  saveNegocio(n) { this.data.negocio = n; this.save(); },
  carga(k) { return !!(this.data.carga || {})[k]; },
  toggleCarga(k) { this.data.carga = this.data.carga || {}; if (this.data.carga[k]) delete this.data.carga[k]; else this.data.carga[k] = 1; this.save(); }
};
