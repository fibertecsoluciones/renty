-- Renty · Esquema inicial (multi-negocio)
-- Todas las tablas de datos llevan negocio_id directo o a través del pedido.

create table negocios (
  id             serial primary key,
  nombre         text not null,
  giro           text not null default 'Mobiliario para eventos',
  telefono       text not null default '',
  direccion      text not null default '',
  logo           text not null default '',
  clausulas      text not null default '',
  plan           text not null default 'base' check (plan in ('base', 'pro')),
  folio_pedido   integer not null default 0,
  folio_cotizacion integer not null default 0,
  creado_en      timestamptz not null default now()
);

create table usuarios (
  id          serial primary key,
  negocio_id  integer not null references negocios(id) on delete cascade,
  usuario     text not null unique,
  nombre      text not null default '',
  pass_hash   text not null,
  rol         text not null default 'dueno' check (rol in ('dueno', 'empleado')),
  creado_en   timestamptz not null default now()
);

create table clientes (
  id          serial primary key,
  negocio_id  integer not null references negocios(id) on delete cascade,
  nombre      text not null,
  telefono    text not null default '',
  direccion   text not null default '',
  referencia  text not null default '',
  creado_en   timestamptz not null default now()
);
create index clientes_negocio_idx on clientes (negocio_id);
create unique index clientes_negocio_tel_uq on clientes (negocio_id, telefono) where telefono <> '';

create table articulos (
  id                 serial primary key,
  negocio_id         integer not null references negocios(id) on delete cascade,
  nombre             text not null,
  categoria          text not null default 'Otros',
  stock              integer not null default 0 check (stock >= 0),
  precio             numeric(12,2) not null default 0 check (precio >= 0),
  precio_reposicion  numeric(12,2) not null default 0 check (precio_reposicion >= 0),
  activo             boolean not null default true,
  creado_en          timestamptz not null default now()
);
create index articulos_negocio_idx on articulos (negocio_id);

-- Pedidos y cotizaciones viven en la misma tabla (tipo).
create table pedidos (
  id                 serial primary key,
  negocio_id         integer not null references negocios(id) on delete cascade,
  tipo               text not null default 'pedido' check (tipo in ('pedido', 'cotizacion')),
  folio              text not null,
  cliente_id         integer references clientes(id) on delete set null,
  evento             text not null default '',
  entrega_fecha      date not null,
  entrega_hora       time not null default '10:00',
  recoleccion_fecha  date not null,
  recoleccion_hora   time not null default '12:00',
  estado             text not null check (estado in ('Cotización', 'Apartado', 'Entregado', 'Recolectado', 'Liquidado', 'Cancelado')),
  flete              numeric(12,2) not null default 0 check (flete >= 0),
  notas              text not null default '',
  creado_en          timestamptz not null default now(),
  actualizado_en     timestamptz not null default now(),
  check (recoleccion_fecha >= entrega_fecha),
  unique (negocio_id, folio)
);
create index pedidos_negocio_fechas_idx on pedidos (negocio_id, entrega_fecha, recoleccion_fecha);

create table pedido_articulos (
  id           serial primary key,
  pedido_id    integer not null references pedidos(id) on delete cascade,
  articulo_id  integer not null references articulos(id),
  cantidad     integer not null check (cantidad > 0),
  precio       numeric(12,2) not null check (precio >= 0),
  unique (pedido_id, articulo_id)
);

create table pagos (
  id         serial primary key,
  pedido_id  integer not null references pedidos(id) on delete cascade,
  monto      numeric(12,2) not null check (monto > 0),
  fecha      date not null,
  concepto   text not null default 'Abono',
  creado_en  timestamptz not null default now()
);
create index pagos_pedido_idx on pagos (pedido_id);

create table danos (
  id           serial primary key,
  pedido_id    integer not null references pedidos(id) on delete cascade,
  articulo_id  integer not null references articulos(id),
  cantidad     integer not null check (cantidad > 0),
  monto        numeric(12,2) not null check (monto >= 0),
  unique (pedido_id, articulo_id)
);

create table pedido_historial (
  id         serial primary key,
  pedido_id  integer not null references pedidos(id) on delete cascade,
  estado     text not null,
  fecha      date not null,
  creado_en  timestamptz not null default now()
);
create index historial_pedido_idx on pedido_historial (pedido_id);

-- Palomitas del checklist de carga (qué artículos ya se subieron o regresaron)
create table carga_checks (
  negocio_id   integer not null references negocios(id) on delete cascade,
  fecha        date not null,
  modo         text not null check (modo in ('sube', 'regresa')),
  articulo_id  integer not null references articulos(id) on delete cascade,
  primary key (negocio_id, fecha, modo, articulo_id)
);
