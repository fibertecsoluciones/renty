-- Renty · Nota con forma de contrato: color, casillas de "Incluye" y leyenda
alter table negocios add column color text not null default '#4f46e5';
alter table negocios add column casillas text not null default E'Plato\nVaso\nCopa\nTenedor\nCuchillo\nServilleta\nTortillero\nSalsero\nMeseros';
alter table negocios add column leyenda text not null default '';
