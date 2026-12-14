-- Renty · Paquetes fáciles: el cliente elige modelo y color, y extras con cantidad

-- La pieza se puede cambiar al cotizar por otra de la misma categoría (ej. cualquier silla)
alter table paquete_articulos add column elegible boolean not null default false;
alter table paquete_articulos alter column cantidad type numeric(10,4);

-- Lo que eligió el cliente {pieza del paquete: pieza elegida} y los extras con su cantidad final
alter table pedido_paquetes add column elecciones jsonb not null default '{}';
alter table pedido_paquetes add column extras jsonb not null default '[]';
