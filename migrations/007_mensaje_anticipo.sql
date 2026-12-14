-- Renty · Mensaje de cotización por WhatsApp: saludo, anticipo sugerido y vigencia
alter table negocios add column wa_saludo text not null default '';
alter table negocios add column anticipo_pct integer not null default 50;
alter table negocios add column vigencia integer not null default 7;
