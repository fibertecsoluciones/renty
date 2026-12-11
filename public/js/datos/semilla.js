'use strict';
/* Renty · Datos iniciales: catálogo base, cláusulas y pedidos de ejemplo */

// Clave para preferencias locales de este dispositivo (por ejemplo, si ya vio el recorrido)
const KEY = 'renty';

const CLAUSULAS = [
  'El cliente recibe el mobiliario en buen estado y se compromete a devolverlo limpio y en las mismas condiciones.',
  'Cualquier artículo dañado, manchado o faltante se cobrará a precio de reposición.',
  'El apartado queda confirmado con el anticipo. Si el cliente cancela con menos de 48 horas de anticipación, el anticipo no es reembolsable.',
  'El saldo pendiente se liquida al momento de la entrega del mobiliario.',
  'La renta cubre hasta la fecha y hora de recolección indicadas. Cada día adicional se cobra al 50% del total.',
  'El mobiliario no debe exponerse a la lluvia sin lona ni usarse para fines distintos a los del evento.'
].join('\n');

function seed() {
  const T = today();
  const items = [
    {id: 'sp', nombre: 'Silla plegable blanca', cat: 'Sillas', stock: 200, precio: 15, repo: 350},
    {id: 'st', nombre: 'Silla Tiffany chocolate', cat: 'Sillas', stock: 80, precio: 45, repo: 900},
    {id: 'si', nombre: 'Silla infantil', cat: 'Sillas', stock: 60, precio: 10, repo: 200},
    {id: 'mr', nombre: 'Mesa redonda 10 personas', cat: 'Mesas', stock: 20, precio: 120, repo: 1800},
    {id: 'mt', nombre: 'Tablón rectangular 2.40 m', cat: 'Mesas', stock: 25, precio: 90, repo: 1500},
    {id: 'mi', nombre: 'Mesa infantil', cat: 'Mesas', stock: 10, precio: 60, repo: 700},
    {id: 'xr', nombre: 'Mantel redondo blanco', cat: 'Mantelería', stock: 30, precio: 50, repo: 400},
    {id: 'xt', nombre: 'Mantel rectangular blanco', cat: 'Mantelería', stock: 30, precio: 45, repo: 350},
    {id: 'xc', nombre: 'Cubremantel de color', cat: 'Mantelería', stock: 40, precio: 30, repo: 200},
    {id: 'ln', nombre: 'Lona 6 x 8 m', cat: 'Lonas', stock: 3, precio: 1200, repo: 6000}
  ];
  const price = id => items.find(i => i.id === id).precio;
  let n = 100;
  const mk = (dE, dR, hE, hR, evento, nombre, tel, dir, ref, lin, flete, estado, frac) => {
    const lineas = lin.map(([item, cant]) => ({item, cant, precio: price(item)}));
    const total = lineas.reduce((s, l) => s + l.cant * l.precio, 0) + flete;
    const ant = Math.round(total * frac / 50) * 50;
    const ent = addDays(T, dE);
    const pagos = [];
    if (estado === 'Liquidado') pagos.push({m: ant, f: addDays(T, dE - 7), n: 'Anticipo'}, {m: total - ant, f: ent, n: 'Liquidación'});
    else if (ant > 0) pagos.push({m: ant, f: addDays(T, Math.min(dE, 0) - 5), n: 'Anticipo'});
    const hist = [{e: 'Apartado', f: addDays(T, Math.min(dE, 0) - 5)}];
    ESTADOS.slice(1, ESTADOS.indexOf(estado) + 1).forEach((e, i) => hist.push({e, f: addDays(T, i === 0 ? dE : dR)}));
    n++;
    return {id: uid(), folio: 'F-' + pad(n).padStart(4, '0'), evento, cliente: {nombre, tel, dir, ref},
      ent: {d: ent, h: hE}, rec: {d: addDays(T, dR), h: hR}, lineas, flete, pagos, estado, notas: '', hist};
  };
  const pedidos = [
    mk(-6, -5, '10:00', '12:00', 'Boda civil', 'Claudia Méndez', '5551234501', 'Av. Juárez 145, Col. Centro', 'Salón Los Arcos', [['st', 60], ['mr', 6], ['xr', 6]], 200, 'Liquidado', 0.5),
    mk(-3, -2, '09:00', '18:00', 'Cumpleaños 50', 'Roberto Salinas', '5551234502', 'Calle Pino 32, Col. Las Flores', 'Casa verde, portón negro', [['sp', 60], ['mt', 6], ['xt', 6]], 150, 'Recolectado', 0.5),
    mk(-1, 0, '11:00', '10:00', 'Comida familiar', 'Javier Ortega', '5551234503', 'Privada Encinos 8, Fracc. Real del Valle', 'Frente al parque', [['sp', 40], ['mt', 4], ['xt', 4]], 100, 'Entregado', 0.5),
    mk(0, 1, '09:00', '12:00', 'XV años', 'Martha Hernández', '5551234504', 'Jardín Las Palmas, Carretera a San Pedro km 3', 'Entrada por el estacionamiento', [['sp', 100], ['mr', 12], ['xr', 12], ['xc', 12], ['ln', 1]], 300, 'Entregado', 0.5),
    mk(0, 1, '16:00', '11:00', 'Bautizo', 'Lupita Ramírez', '5551234505', 'Calle Morelos 210, Col. Hidalgo', 'Junto a la tienda Don Pepe', [['sp', 30], ['mr', 3], ['xr', 3]], 100, 'Apartado', 0.3),
    mk(1, 2, '10:00', '13:00', 'Posada de oficina', 'Luis Sánchez', '5551234506', 'Ferretería Sánchez, Blvd. Industrial 500', 'Bodega trasera', [['sp', 40], ['mt', 6], ['xt', 6]], 150, 'Apartado', 0.5),
    mk(2, 3, '08:00', '12:00', 'Primera comunión', 'Ana Gutiérrez', '5551234507', 'Calle Rosales 77, Col. Jardines', 'Casa de dos pisos color crema', [['st', 60], ['mr', 6], ['xr', 6], ['xc', 6]], 200, 'Apartado', 0.5),
    mk(5, 6, '09:00', '12:00', 'Graduación de kínder', 'Patricia Luna', '5551234508', 'Jardín de niños Benito Juárez, Calle 5 de Mayo 40', 'Patio principal', [['sp', 150], ['mt', 10], ['xt', 10], ['mi', 2]], 300, 'Apartado', 0.5),
    mk(5, 6, '12:00', '10:00', 'Cumpleaños infantil', 'Diego Torres', '5551234509', 'Calle Nogal 15, Col. Arboledas', 'Portón azul', [['sp', 40], ['si', 40], ['mi', 8], ['ln', 1]], 150, 'Apartado', 0.3),
    mk(9, 10, '15:00', '11:00', 'Posada vecinal', 'Carmen Ruiz', '5551234510', 'Calle Olivos esquina con Fresnos', 'Cerrada de la calle', [['sp', 100], ['mt', 12], ['xt', 12], ['ln', 2]], 300, 'Apartado', 0.5),
    mk(14, 15, '10:00', '12:00', 'Boda religiosa', 'Sofía Castillo', '5551234511', 'Quinta San Gabriel, Camino Real 900', 'Preguntar por el encargado', [['st', 80], ['mr', 10], ['xr', 10], ['xc', 10], ['ln', 2]], 400, 'Apartado', 0.5)
  ];
  const cot = mk(7, 8, '13:00', '11:00', 'Cumpleaños', 'Fernanda López', '5551234512', 'Calle Cedro 21, Col. Bosques', '', [['sp', 50], ['mt', 5], ['xt', 5]], 150, 'Cotización', 0);
  cot.folio = cot.folio.replace('F-', 'C-'); cot.hist = [{e: 'Cotización', f: T}]; pedidos.push(cot);
  pedidos[1].cargos = [{item: 'sp', cant: 2, monto: 700, n: 'Silla plegable blanca'}];
  return {v: 1, seq: n, negocio: {nombre: 'Rentas Festeja', giro: 'Mobiliario para eventos', tel: '5550102030', dir: 'Col. Centro', logo: '', clausulas: CLAUSULAS}, items, pedidos};
}
