# Renty

Sistema web para negocios que rentan mesas, sillas y mobiliario para eventos. Se usa desde el celular o la computadora.

**Plan Base (incluido):** tablero del día, checklist de carga, pedidos con validación de stock por fecha, paquetes y servicios (banquete, medio banquete, mesas forradas o sencillas, tablones, infantil, coffee break, meseros), inventario por tipo y color, cotización rápida, cobros y estados (Apartado → Entregado → Recolectado → Liquidado), daños y faltantes, WhatsApp, catálogo e inventario, nota de remisión en PDF con logo y cláusulas, y versión para PC.

**Plan Pro (pendiente):** fletes y choferes, recordatorios automáticos, reportes y clientes morosos.

## Estructura

```
renty/
├── server.js                         # Arranque: migraciones, primer negocio y Express
├── migrations/
│   ├── 001_inicial.sql               # Esquema de la base (se aplica solo al arrancar)
│   └── 002_paquetes.sql              # Modelo/color, paquetes y servicios
├── scripts/
│   └── crear-negocio.js              # Alta de un negocio nuevo con su usuario
├── src/
│   ├── app.js                        # Configuración de Express
│   ├── config/
│   │   ├── env.js                    # Variables de entorno
│   │   └── database.js               # Postgres, transacciones y migraciones
│   ├── models/                       # Acceso a datos, una por tabla o entidad
│   │   ├── negocio.model.js
│   │   ├── usuario.model.js
│   │   ├── cliente.model.js
│   │   ├── articulo.model.js
│   │   ├── pedido.model.js           # Pedidos y cotizaciones con artículos, pagos, daños e historial
│   │   └── carga.model.js
│   ├── controllers/                  # Validan la petición y responden
│   │   ├── auth, negocio, articulos, paquetes, clientes, pedidos, disponibilidad, carga, demo
│   ├── routes/                       # Una ruta por recurso, montadas en /api
│   ├── middlewares/
│   │   ├── auth.middleware.js        # Exige sesión y fija req.negocioId
│   │   ├── limiteLogin.middleware.js # Máximo 10 intentos cada 15 min
│   │   └── error.middleware.js
│   ├── services/
│   │   ├── disponibilidad.service.js # Stock libre por fecha (validación en el servidor)
│   │   ├── sesion.service.js         # Cookie de sesión firmada
│   │   ├── password.service.js       # Hash de contraseñas (scrypt)
│   │   ├── alta.service.js           # Crear negocio + usuario + catálogo base
│   │   └── demo.service.js           # Datos de ejemplo
│   └── utils/                        # Errores HTTP, fechas y validación de entrada
└── public/                           # App web (HTML, CSS y JS separados)
    ├── index.html
    ├── css/  base.css · componentes.css · escritorio.css
    └── js/
        ├── utilidades.js · reglas.js · app.js
        ├── datos/   semilla.js · store.js   # store.js llama a la API REST
        ├── ui/      comun · componentes · eventos · planes · recorrido
        ├── pantallas/  hoy · carga · pedidos · agenda · catalogo · pedido-form · pedido-detalle · ajustes
        └── servicios/  nota-pdf.js
```

## Base de datos (Postgres)

Es multi-negocio: cada tabla de datos lleva `negocio_id`, directo o a través del pedido, y cada consulta se filtra por el negocio de la sesión. Un usuario de un negocio no puede ver ni cambiar nada de otro.

| Tabla | Qué guarda |
|---|---|
| `negocios` | Nombre, contacto, logo, cláusulas, plan (base/pro) y contadores de folio |
| `usuarios` | Usuario, contraseña (hash scrypt) y rol, ligado a un negocio |
| `clientes` | Nombre, teléfono, dirección y referencia. Se reutiliza por teléfono |
| `articulos` | Nombre, categoría, modelo (Tiffany, Venecia…), color, stock, precio y precio de reposición. Se da de baja sin borrar |
| `pedidos` | Pedidos y cotizaciones (`tipo`), folio, fechas y horas de entrega y recolección, estado, flete y notas |
| `pedido_articulos` | Piezas que aparta cada pedido: las sueltas con su precio y las de cada paquete (precio 0, ligadas a `paquete_linea_id`) |
| `paquetes` | Paquetes y servicios: nombre, se cobra por (persona, mesa de 10, mesero…), precio, opciones (ej. Barbacoa / Spaghetti y salsa) |
| `paquete_articulos` | Piezas por unidad de cada paquete (0.1 mesa por persona = 1 mesa cada 10). Un servicio no tiene piezas y no aparta inventario |
| `pedido_paquetes` | Paquetes vendidos en cada pedido: cantidad, precio y opción elegida |
| `pagos` | Anticipo, abonos y liquidación |
| `danos` | Piezas dañadas o faltantes y su monto |
| `pedido_historial` | Cada cambio de estado con su fecha |
| `carga_checks` | Palomitas del checklist de carga |

El total, lo pagado y el saldo se calculan a partir de las líneas, el flete, los daños y los pagos; no se guardan aparte para que nunca se descuadren.

**Migraciones:** son archivos `.sql` numerados en `migrations/`. Al arrancar se aplican, en orden, los que falten y se anotan en `schema_migrations`. Para cambiar el esquema, agrega `002_lo-que-sea.sql`.

**Stock por fecha:** al crear, editar, convertir una cotización o reactivar un pedido, el servidor suma lo que ocupan los pedidos Apartados o Entregados en cada día del periodo y toma el día más ocupado. Si no alcanza, responde 409 con el detalle. El negocio se bloquea durante la transacción para que dos personas no aparten las mismas sillas al mismo tiempo.

## API

Todo bajo `/api`. Salvo `salud`, `sesion` y `login`, todo requiere sesión.

| Método | Ruta | Qué hace |
|---|---|---|
| GET | `/salud` | Revisa que el servidor esté en línea |
| GET | `/sesion` | Dice si hay sesión y si es modo demo |
| POST | `/login` · `/logout` | `{usuario, password}`; cookie de 30 días |
| GET · PUT | `/negocio` | Datos del negocio, logo y cláusulas |
| GET · POST | `/articulos` | Catálogo |
| PUT · DELETE | `/articulos/:id` | Editar o dar de baja |
| GET · POST | `/paquetes` | Paquetes y servicios |
| GET · PUT · DELETE | `/paquetes/:id` | Ver, editar o dar de baja |
| GET | `/clientes?q=` | Buscar por nombre o teléfono |
| GET | `/pedidos?desde=&hasta=&estado=&q=` | Pedidos y cotizaciones con todo su detalle |
| POST | `/pedidos` | Crear con `lineas` (piezas sueltas) y `paquetes` (`{paquete, cant, precio, opcion}`); `tipo: "cotizacion"` para cotizar sin apartar. Valida stock pieza por pieza |
| GET · PUT · DELETE | `/pedidos/:id` | Ver, editar (valida stock) o borrar (solo cotizaciones) |
| POST | `/pedidos/:id/estado` | `{estado}`: Apartado, Entregado, Recolectado, Liquidado o Cancelado |
| POST | `/pedidos/:id/convertir` | Cotización a pedido, con cliente y anticipo. Valida stock |
| POST · DELETE | `/pedidos/:id/pagos[/:pagoId]` | Registrar o quitar un pago |
| PUT | `/pedidos/:id/danos` | `{danos: [{item, cant}]}`; cobra a precio de reposición |
| GET | `/disponibilidad?desde=&hasta=&excluir=` | Libres por artículo en ese rango |
| GET · PUT | `/carga` | Checklist de carga `{fecha, modo, articulo, hecho}` |
| POST | `/demo/reiniciar` | Solo con `DEMO=1` |

## Probarlo en tu compu

Necesitas Node 20 o más reciente y Postgres. Con Docker:

```bash
docker run -d --name renty-db -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=renty -p 5432:5432 postgres:16
npm install
DATABASE_URL=postgres://postgres:postgres@localhost:5432/renty ADMIN_PASSWORD=1234 npm start
```

Abre http://localhost:3000 y entra con el usuario `admin` y la contraseña `1234`. Para arrancar con datos de ejemplo, agrega `DEMO=1`.

Para dar de alta otro negocio (otro cliente de Renty):

```bash
npm run crear-negocio -- "Rentas El Sol" elsol una-contraseña
```

## Subirlo a Railway

1. Sube el proyecto a GitHub.
2. En Railway: **New Project → Deploy from GitHub repo**, y elige el repositorio.
3. En el mismo proyecto: **+ New → Database → PostgreSQL**.
4. En el servicio de la app, en **Variables**:
   - `DATABASE_URL` = `${{Postgres.DATABASE_URL}}`
   - `SESSION_SECRET` = un texto largo al azar
   - `ADMIN_USUARIO` y `ADMIN_PASSWORD`: el usuario del primer negocio
   - `NEGOCIO_NOMBRE`: el nombre del primer negocio
   - `DEMO` = `1`, solo para la demo
5. En **Settings → Networking**, toca **Generate Domain**.

Al arrancar se crean las tablas y el primer negocio. Para dar de alta más negocios, corre `npm run crear-negocio` desde la terminal de Railway (`railway run npm run crear-negocio -- ...`).

## Siguientes pasos sugeridos

- Banquete de varios tiempos (hoy es de un solo tiempo, con opción de platillo).

- Pantalla para que el dueño invite empleados (la tabla de usuarios ya tiene rol).
- Panel de administración de Renty para dar de alta negocios y cobrar planes.
- Pruebas automáticas de la API.
- Respaldo diario de la base de datos.
- Módulos del Plan Pro.
