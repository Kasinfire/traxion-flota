-- Para una base que ya corrió schema.sql antes del flujo de coordinación (agenda, liberar, regresar).
-- Córrela una vez en el SQL Editor de Supabase y después vuelve a correr seed.sql.
alter table agenda_taller add column if not exists hora_inicio text;
alter table agenda_taller add column if not exists duracion_horas numeric;
alter table agenda_taller add column if not exists programado_por text references empleados (numero_empleado);
alter table servicios add column if not exists devuelto_en timestamptz;
alter table servicios add column if not exists comentario_devolucion text;
