-- Renty · Lo que incluye cada paquete, su menú y los insumos por unidad (lista de compras)

alter table paquetes add column incluye text not null default '';     -- una cosa por renglón (Mesas, Loza, Meseros…)
alter table paquetes add column menu text not null default '';        -- platillos que incluye, uno por renglón
alter table paquetes add column insumos jsonb not null default '[]';  -- [{"n": "Barbacoa de res", "cant": 0.25, "u": "kg"}] por unidad
