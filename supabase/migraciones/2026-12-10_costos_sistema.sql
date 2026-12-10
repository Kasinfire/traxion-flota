-- Costos por sistema en la base (antes en backend/src/config/costos.json). Córrela una vez en el
-- SQL Editor de Supabase. Si ya existen filas, no las pisa.
create table if not exists costos_sistema (
  sistema text primary key,
  preventivo numeric not null,
  correctivo numeric not null,
  grua numeric not null,
  dias_fuera_correctivo numeric not null,
  costo_dia_unidad_parada numeric not null
);
alter table costos_sistema enable row level security;

insert into costos_sistema (sistema, preventivo, correctivo, grua, dias_fuera_correctivo, costo_dia_unidad_parada) values
  ('frenos', 8000, 35000, 12000, 4, 6000),
  ('motor', 12000, 90000, 12000, 10, 6000),
  ('direccion', 6000, 30000, 12000, 3, 6000),
  ('llantas', 5000, 15000, 8000, 1, 6000),
  ('electrico', 3000, 12000, 8000, 2, 6000),
  ('general', 6000, 30000, 10000, 3, 6000)
on conflict (sistema) do nothing;
