# Renty

Sistema web para negocios que rentan mesas, sillas y mobiliario para eventos. Se usa desde el celular o la computadora.

**Plan Base (incluido):** tablero del día, checklist de carga, pedidos con validación de stock por fecha, cotización rápida, cobros y estados (Apartado → Entregado → Recolectado → Liquidado), daños y faltantes, WhatsApp, catálogo e inventario, nota de remisión en PDF con logo y cláusulas, y versión para PC.

**Plan Pro (pendiente):** fletes y choferes, recordatorios automáticos, reportes y clientes morosos.

## Estructura

```
renty/
├── server.js                      # Punto de entrada: conecta la base y arranca Express
├── src/
│   ├── app.js                     # Configuración de Express (API + archivos estáticos)
│   ├── config/
│   │   ├── env.js                 # Variables de entorno
│   │   └── database.js            # Postgres (Railway) o archivo local
│   ├── models/
│   │   └── negocio.model.js       # Documento del negocio y control de versiones (rev)
│   ├── controllers/
│   │   ├── auth.controller.js     # Iniciar y cerrar sesión
│   │   └── datos.controller.js    # Leer y guardar datos del negocio
│   ├── routes/
│   │   ├── index.js               # /api
│   │   ├── auth.routes.js         # /api/sesion, /api/login, /api/logout
│   │   └── datos.routes.js        # /api/datos (requiere sesión)
│   ├── middlewares/
│   │   ├── auth.middleware.js     # Bloquea peticiones sin sesión
│   │   ├── limiteLogin.middleware.js  # Máximo 10 intentos de contraseña cada 15 min
│   │   └── error.middleware.js    # 404 y errores
│   └── services/
│       └── sesion.service.js      # Firma de la cookie de sesión
└── public/                        # App web (HTML, CSS y JS sin compilar)
    ├── index.html
    ├── css/
    │   ├── base.css               # Colores, tipografía, botones, formularios
    │   ├── componentes.css        # Tarjetas, hojas, calendario, nota, recorrido
    │   └── escritorio.css         # Versión para PC (900 px o más)
    └── js/
        ├── utilidades.js          # Fechas, dinero, estados
        ├── reglas.js              # Totales y disponibilidad de inventario por fecha
        ├── datos/
        │   ├── semilla.js         # Catálogo base y datos de ejemplo
        │   └── store.js           # Sincronización con el servidor
        ├── ui/                    # Partes compartidas: hojas, avisos, tarjetas, eventos, recorrido
        ├── pantallas/             # Hoy, carga, pedidos, agenda, catálogo, nuevo pedido, detalle, ajustes
        ├── servicios/
        │   └── nota-pdf.js        # Nota de remisión en PDF
        └── app.js                 # Arranque, inicio de sesión y sincronización
```

Los scripts del frontend se cargan en orden desde `index.html` y comparten el mismo ámbito global, sin necesidad de compilar nada.

### API

| Método | Ruta | Qué hace |
|---|---|---|
| GET | `/api/salud` | Revisa que el servidor esté en línea |
| GET | `/api/sesion` | Dice si hay sesión, si se pide contraseña y si es modo demo |
| POST | `/api/login` | `{password}`: inicia sesión con una cookie de 30 días |
| POST | `/api/logout` | Cierra la sesión |
| GET | `/api/datos` | Devuelve el documento del negocio |
| PUT | `/api/datos` | Guarda el documento. Responde 409 si otro dispositivo guardó antes |

### Datos

Por ahora se guarda un documento JSON por negocio, con el negocio, el catálogo y los pedidos. Con `DATABASE_URL` se guarda en Postgres, en la tabla `renty_docs`; sin ella, en `data/renty.json`. El campo `rev` evita que un celular borre cambios más nuevos de otro, y la app revisa cambios cada 20 segundos.

## Probarlo en tu compu

Necesitas Node 20 o más reciente.

```bash
npm install
ADMIN_PASSWORD=1234 npm start          # negocio vacío
ADMIN_PASSWORD=1234 DEMO=1 npm start   # con pedidos de ejemplo
```

Abre http://localhost:3000 y entra con la contraseña.

## Subirlo a Railway

1. Sube este proyecto a un repositorio de GitHub.
2. En [railway.com](https://railway.com), crea un proyecto nuevo con **Deploy from GitHub repo** y elige el repositorio.
3. En el mismo proyecto, agrega una base de datos con **+ New → Database → PostgreSQL**.
4. En el servicio de la app, abre la pestaña **Variables** y agrega:
   - `DATABASE_URL` = `${{Postgres.DATABASE_URL}}` (Railway te la sugiere)
   - `ADMIN_PASSWORD` = la contraseña del negocio
   - `SESSION_SECRET` = un texto largo al azar. Para generarlo: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`
   - `DEMO` = `1`, solo si es para enseñar la demo con datos de ejemplo
5. En **Settings → Networking**, toca **Generate Domain** para obtener el link público.

Railway detecta Node y arranca la app con `npm start`. Para revisar que esté en línea, abre `/api/salud`.

## Siguientes pasos sugeridos

- Varios negocios en una sola instalación, cada uno con su usuario. Hoy cada instalación es un solo negocio.
- Separar pedidos, clientes e inventario en tablas propias cuando el volumen crezca.
- Respaldo diario de la base de datos.
- Módulos del Plan Pro.
