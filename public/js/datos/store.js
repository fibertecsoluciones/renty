'use strict';
/* Renty · Store: caché de los datos del negocio y llamadas a la API REST.
   Las pantallas leen de la caché (rápido) y cada cambio se manda al recurso que toca:
   /api/pedidos, /api/articulos, /api/negocio, /api/carga. El servidor valida el stock. */

async function api(metodo, ruta, cuerpo) {
  const r = await fetch('/api' + ruta, {
    method: metodo,
    credentials: 'same-origin',
    headers: cuerpo ? {'Content-Type': 'application/json'} : {},
    body: cuerpo ? JSON.stringify(cuerpo) : undefined
  });
  if (r.status === 401) { pedirLogin(); throw new Error('Tu sesión se cerró. Entra otra vez.'); }
  if (r.status === 204) return null;
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error(j.error || 'No se pudo guardar. Revisa tu conexión.'); e.status = r.status; e.detalle = j.detalle; throw e; }
  return j;
}

const cuerpoPedido = p => ({
  tipo: p.estado === 'Cotización' ? 'cotizacion' : 'pedido',
  cliente: p.cliente, evento: p.evento, ent: p.ent, rec: p.rec,
  lineas: p.lineas.map(l => ({item: Number(l.item), cant: l.cant, precio: l.precio})),
  paquetes: (p.paquetes || []).map(x => ({paquete: Number(x.paquete), cant: x.cant, precio: x.precio, opcion: x.opcion || '', elige: x.elige || {}, ajustes: x.ajustes || {}, extras: extrasDe(x).map(e => ({n: e.n, cant: e.cant}))})),
  flete: p.flete, notas: p.notas, anticipo: p._ant || 0, formaPago: p._forma || ''
});
const nucleo = p => JSON.stringify([p.cliente.nombre, p.cliente.tel, p.cliente.dir, p.cliente.ref, p.evento, p.ent, p.rec, Number(p.flete), p.notas,
  p.lineas.map(l => [Number(l.item), l.cant, Number(l.precio)]), (p.paquetes || []).map(x => [Number(x.paquete), x.cant, Number(x.precio), x.opcion || '', x.elige || {}, x.ajustes || {}, extrasDe(x).map(e => e.cant)])]);
const danosDe = p => JSON.stringify((p.cargos || []).map(c => [Number(c.item), c.cant]).sort());
const claveCarga = c => `${c.fecha}|${c.modo}|${c.articulo}`;

// Vuelve a pintar lo que se ve si cambió un pedido
function repintar(id) {
  if ($('#sheet').classList.contains('open')) { if (id != null && String(sheetDe) === String(id)) verPedido(id); }
  else render();
}

const Store = {
  data: null, demo: false, pend: 0, copia: new Map(), cola: new Map(),

  async load() {
    const [negocio, items, paquetes, pedidos, carga] = await Promise.all([api('GET', '/negocio'), api('GET', '/articulos'), api('GET', '/paquetes'), api('GET', '/pedidos'), api('GET', '/carga')]);
    this.data = {negocio, items, paquetes, pedidos, carga: Object.fromEntries(carga.map(c => [claveCarga(c), 1]))};
    this.copia = new Map(pedidos.map(p => [String(p.id), JSON.stringify(p)]));
  },
  async refrescar() {
    if (this.pend || document.hidden || $('#sheet').classList.contains('open') || $('#modal').classList.contains('open')) return;
    try { const antes = JSON.stringify(this.data); await this.load(); if (JSON.stringify(this.data) !== antes) render(); } catch (e) {}
  },
  async trabajo(fn) {
    this.pend++; syncUI();
    try { return await fn(); } finally { this.pend--; syncUI(); }
  },

  get negocio() { return this.data.negocio; },
  get items() { return this.data.items; },
  get pedidos() { return this.data.pedidos; },
  get paquetes() { return this.data.paquetes; },
  paquete(id) { return this.data.paquetes.find(x => String(x.id) === String(id)); },
  item(id) { return this.data.items.find(i => String(i.id) === String(id)); },
  pedido(id) { return this.data.pedidos.find(p => String(p.id) === String(id)); },

  poner(p) {
    const i = this.data.pedidos.findIndex(x => String(x.id) === String(p.id));
    if (i >= 0) this.data.pedidos[i] = p; else this.data.pedidos.push(p);
    this.copia.set(String(p.id), JSON.stringify(p));
    return p;
  },

  /* Pedidos: altas y ediciones esperan al servidor (para mostrar si no hay stock) */
  crearPedido(p) { return this.trabajo(async () => this.poner(await api('POST', '/pedidos', cuerpoPedido(p)))); },
  actualizarPedido(p) { return this.trabajo(async () => this.poner(await api('PUT', `/pedidos/${p.id}`, cuerpoPedido(p)))); },
  convertir(p) { return this.trabajo(async () => this.poner(await api('POST', `/pedidos/${p.id}/convertir`, cuerpoPedido({...p, estado: 'Apartado'})))); },
  borrarPedido(id) {
    return this.trabajo(async () => {
      await api('DELETE', `/pedidos/${id}`);
      this.data.pedidos = this.data.pedidos.filter(x => String(x.id) !== String(id));
      this.copia.delete(String(id));
    });
  },

  /* Cambios rápidos (estado, pagos, daños): se ven al instante y se mandan en orden.
     Se compara con la última copia del servidor para llamar solo a lo que cambió. */
  savePedido(p) {
    const i = this.data.pedidos.findIndex(x => String(x.id) === String(p.id));
    if (i >= 0) this.data.pedidos[i] = p;
    const id = String(p.id), antes = this.cola.get(id) || Promise.resolve();
    const run = antes.then(() => this.trabajo(() => this.sincronizar(p))).catch(async e => {
      toast(e.message);
      try { this.poner(await api('GET', `/pedidos/${p.id}`)); } catch (x) {}
      repintar(p.id);
    });
    this.cola.set(id, run);
    return run;
  },
  async sincronizar(p) {
    const old = JSON.parse(this.copia.get(String(p.id)));
    let res = null;
    if (nucleo(p) !== nucleo(old)) res = await api('PUT', `/pedidos/${p.id}`, cuerpoPedido(p));
    for (const pg of old.pagos) if (!p.pagos.some(x => x.id === pg.id)) res = await api('DELETE', `/pedidos/${p.id}/pagos/${pg.id}`);
    for (const pg of p.pagos) if (pg.id == null) res = await api('POST', `/pedidos/${p.id}/pagos`, {monto: pg.m, concepto: pg.n});
    if (danosDe(p) !== danosDe(old)) res = await api('PUT', `/pedidos/${p.id}/danos`, {danos: (p.cargos || []).map(c => ({item: Number(c.item), cant: c.cant}))});
    if (p.estado !== old.estado) res = await api('POST', `/pedidos/${p.id}/estado`, {estado: p.estado});
    if (res) { this.poner(res); repintar(p.id); }
  },

  /* Catálogo */
  saveItem(it) {
    return this.trabajo(async () => {
      const cuerpo = {nombre: it.nombre, cat: it.cat, modelo: it.modelo, color: it.color, stock: it.stock, precio: it.precio, repo: it.repo};
      const r = it.id ? await api('PUT', `/articulos/${it.id}`, cuerpo) : await api('POST', '/articulos', cuerpo);
      const i = this.data.items.findIndex(x => String(x.id) === String(r.id));
      if (i >= 0) this.data.items[i] = r; else this.data.items.push(r);
      return r;
    });
  },

  /* Paquetes y servicios */
  savePaquete(pq) {
    return this.trabajo(async () => {
      const cuerpo = {nombre: pq.nombre, cat: pq.cat, unidad: pq.unidad, precio: pq.precio, desc: pq.desc, opciones: pq.opciones, incluye: pq.incluye, extras: pq.extras, piezas: pq.piezas};
      const r = pq.id ? await api('PUT', `/paquetes/${pq.id}`, cuerpo) : await api('POST', '/paquetes', cuerpo);
      const i = this.data.paquetes.findIndex(x => String(x.id) === String(r.id));
      if (i >= 0) this.data.paquetes[i] = r; else this.data.paquetes.push(r);
      return r;
    });
  },
  borrarItem(id) {
    return this.trabajo(async () => { await api('DELETE', `/articulos/${id}`); this.data.items = this.data.items.filter(x => String(x.id) !== String(id)); });
  },
  borrarPaquete(id) {
    return this.trabajo(async () => { await api('DELETE', `/paquetes/${id}`); this.data.paquetes = this.data.paquetes.filter(x => String(x.id) !== String(id)); });
  },

  /* Negocio */
  saveNegocio(n) {
    return this.trabajo(async () => { this.data.negocio = await api('PUT', '/negocio', n); return this.data.negocio; });
  },

  /* Checklist de carga */
  carga(k) { return !!this.data.carga[k]; },
  toggleCarga(k) {
    const [fecha, modo, articulo] = k.split('|');
    const hecho = !this.data.carga[k];
    if (hecho) this.data.carga[k] = 1; else delete this.data.carga[k];
    this.trabajo(() => api('PUT', '/carga', {fecha, modo, articulo: Number(articulo), hecho})).catch(e => {
      if (hecho) delete this.data.carga[k]; else this.data.carga[k] = 1;
      toast(e.message); render();
    });
  },

  /* Solo en modo demo */
  async reset() { await this.trabajo(() => api('POST', '/demo/reiniciar')); await this.load(); }
};
