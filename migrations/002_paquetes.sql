-- Renty · Paquetes y servicios, y modelo/color en el inventario

alter table articulos add column modelo text not null default '';
alter table articulos add column color text not null default '';

-- Paquete: lo que se le ofrece al cliente (banquete, mesa forrada, meseros…).
-- Si tiene piezas, cada unidad del paquete aparta esas piezas del inventario.
-- Sin piezas es un servicio (coffee break, meseros) y no descuenta stock.
create table paquetes (
  id           serial primary key,
  negocio_id   integer not null references negocios(id) on delete cascade,
  nombre       text not null,
  categoria    text not null default 'Paquetes',
  unidad       text not null default 'paquete',
  precio       numeric(12,2) not null default 0 check (precio >= 0),
  descripcion  text not null default '',
  opciones     text not null default '',   -- una por renglón, por ejemplo el platillo
  activo       boolean not null default true,
  creado_en    timestamptz not null default now()
);
create index paquetes_negocio_idx on paquetes (negocio_id);

create table paquete_articulos (
  paquete_id   integer not null references paquetes(id) on delete cascade,
  articulo_id  integer not null references articulos(id),
  cantidad     numeric(8,2) not null check (cantidad > 0),   -- por cada unidad del paquete (0.1 = una mesa cada 10 personas)
  primary key (paquete_id, articulo_id)
);

create table pedido_paquetes (
  id          serial primary key,
  pedido_id   integer not null references pedidos(id) on delete cascade,
  paquete_id  integer not null references paquetes(id),
  nombre      text not null,
  unidad      text not null,
  cantidad    integer not null check (cantidad > 0),
  precio      numeric(12,2) not null check (precio >= 0),
  opcion      text not null default ''
);
create index pedido_paquetes_pedido_idx on pedido_paquetes (pedido_id);

-- Las piezas que aparta cada paquete se guardan como artículos del pedido (precio 0),
-- así la disponibilidad por fecha las cuenta igual que las piezas sueltas.
alter table pedido_articulos add column paquete_linea_id integer references pedido_paquetes(id) on delete cascade;
alter table pedido_articulos drop constraint pedido_articulos_pedido_id_articulo_id_key;
create unique index pedido_articulos_sueltos_uq on pedido_articulos (pedido_id, articulo_id) where paquete_linea_id is null;
