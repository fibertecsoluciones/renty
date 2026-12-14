-- Renty · Paquete con precio fijo: al cotizar se pueden ajustar las piezas de ese pedido
-- {pieza del paquete: cantidad total para este pedido}
alter table pedido_paquetes add column ajustes jsonb not null default '{}';
