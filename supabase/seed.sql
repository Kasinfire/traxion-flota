-- Generado por backend/scripts/generar_seed.js desde backend/src/data/semilla.js. No lo edites a mano.
-- Córrelo en el SQL Editor de Supabase después de schema.sql. Borra los datos anteriores.
truncate servicios, agenda_taller, evaluaciones, reportes, unidad_codigos, unidades, empleados, codigos_falla, rutas, costos_sistema restart identity cascade;

insert into rutas (id, nombre, condicion) values
  ('R-01', 'Ruta 1', 'ciudad'),
  ('R-02', 'Ruta 2', 'ciudad'),
  ('R-03', 'Ruta 3', 'ciudad'),
  ('R-04', 'Ruta 4', 'ciudad'),
  ('R-05', 'Ruta 5', 'ciudad'),
  ('R-06', 'Ruta 6', 'carretera'),
  ('R-07', 'Ruta 7', 'ciudad'),
  ('R-08', 'Ruta 8', 'carretera'),
  ('R-09', 'Ruta 9', 'carretera'),
  ('R-10', 'Ruta 10', 'ciudad'),
  ('R-11', 'Ruta 11', 'ciudad'),
  ('R-12', 'Ruta 12', 'sierra'),
  ('R-13', 'Ruta 13', 'carga_pesada'),
  ('R-14', 'Ruta 14', 'ciudad'),
  ('R-15', 'Ruta 15', 'sierra');

insert into codigos_falla (codigo, sistema, descripcion, gravedad) values
  ('C1201', 'frenos', 'Sensor de desgaste de balatas', 'alta'),
  ('C1210', 'frenos', 'Pérdida de presión en circuito de frenos', 'critica'),
  ('C1145', 'frenos', 'Sensor de velocidad de rueda (ABS)', 'media'),
  ('C0460', 'direccion', 'Sensor de ángulo de dirección', 'alta'),
  ('C0545', 'direccion', 'Falla en asistencia hidráulica de dirección', 'critica'),
  ('C0750', 'llantas', 'Presión baja en llanta', 'media'),
  ('C0755', 'llantas', 'Sensor de presión de llanta sin señal', 'baja'),
  ('P0300', 'motor', 'Falla de encendido en varios cilindros', 'media'),
  ('P0520', 'motor', 'Sensor de presión de aceite', 'alta'),
  ('P0217', 'motor', 'Sobrecalentamiento del motor', 'critica'),
  ('P0401', 'motor', 'Flujo insuficiente en recirculación de gases', 'baja'),
  ('P0562', 'electrico', 'Voltaje bajo del sistema', 'media'),
  ('B1325', 'electrico', 'Batería con carga baja', 'baja');

insert into costos_sistema (sistema, preventivo, correctivo, grua, dias_fuera_correctivo, costo_dia_unidad_parada) values
  ('frenos', 8000, 35000, 12000, 4, 6000),
  ('motor', 12000, 90000, 12000, 10, 6000),
  ('direccion', 6000, 30000, 12000, 3, 6000),
  ('llantas', 5000, 15000, 8000, 1, 6000),
  ('electrico', 3000, 12000, 8000, 2, 6000),
  ('general', 6000, 30000, 10000, 3, 6000);

insert into unidades (id, tipo_unidad, marca, modelo, anio, km_totales, km_desde_servicio, intervalo_servicio_km, fecha_ultimo_servicio, fecha_lectura_codigos, eventos_bruscos_100km, ruta_id, estado_mantenimiento, cubre_ruta_de, datos_extra) values
  ('U-07', 'autobus', 'Volvo', '9700', 2019, 412000, 82000, 50000, '2026-03-02', '2026-12-08', 2, 'R-12', 'sin_accion', null, '{}'::jsonb),
  ('U-03', 'autobus', 'Mercedes-Benz', 'Torino', 2021, 198000, 20000, 50000, '2026-09-20', '2026-12-08', 2, 'R-04', 'programada', null, '{"fecha_cambio_balatas":"2026-08-15"}'::jsonb),
  ('U-11', 'autobus', 'Scania', 'K410', 2020, 305000, 55000, 50000, '2026-06-11', '2026-12-08', 2, 'R-08', 'programada', null, '{"presion_llantas":"95 psi","profundidad_dibujo":"5 mm"}'::jsonb),
  ('U-05', 'autobus', 'Volvo', '9700', 2020, 290000, 70000, 50000, '2026-05-04', '2026-12-08', 2, 'R-02', 'en_taller', null, '{"nivel_aceite":"normal","temperatura_operacion":"normal"}'::jsonb),
  ('U-14', 'autobus', 'Irizar', 'i6', 2021, 240000, 60000, 50000, '2026-06-01', '2026-12-08', 2, 'R-09', 'sin_accion', null, '{}'::jsonb),
  ('U-16', 'van', 'Mercedes-Benz', 'Sprinter', 2022, 96000, null, 50000, null, '2026-12-08', 2, null, 'sin_accion', null, '{}'::jsonb),
  ('U-09', 'autobus', 'Scania', 'K410', 2020, 335000, 85000, 50000, '2026-02-15', '2026-12-08', 2, 'R-15', 'sin_accion', null, '{}'::jsonb),
  ('U-02', 'autobus', 'Irizar', 'i6', 2022, 150000, 30000, 50000, '2026-08-10', null, 2, 'R-01', 'sin_accion', null, '{}'::jsonb),
  ('U-12', 'autobus', 'Volvo', '9800', 2023, 88000, 25000, 50000, '2026-09-01', '2026-12-08', 2, 'R-05', 'sin_accion', null, '{}'::jsonb),
  ('U-01', 'autobus', 'Volvo', '9800', 2023, 76000, 18000, 50000, '2026-10-05', '2026-12-08', 2, 'R-03', 'sin_accion', null, '{}'::jsonb),
  ('U-04', 'autobus', 'Scania', 'Touring', 2022, 121000, 12000, 50000, '2026-10-28', '2026-12-08', 2, 'R-07', 'sin_accion', null, '{}'::jsonb),
  ('U-06', 'autobus', 'Mercedes-Benz', 'Torino', 2022, 133000, 22000, 50000, '2026-09-30', '2026-12-08', 2, 'R-13', 'sin_accion', null, '{}'::jsonb),
  ('U-08', 'autobus', 'Irizar', 'i6', 2021, 201000, 41000, 50000, '2026-07-22', '2026-12-08', 2, 'R-10', 'sin_accion', null, '{}'::jsonb),
  ('U-10', 'autobus', 'Volvo', '9700', 2023, 64000, 8000, 50000, '2026-11-14', '2026-12-08', 2, 'R-06', 'sin_accion', null, '{}'::jsonb),
  ('U-13', 'van', 'Mercedes-Benz', 'Sprinter', 2023, 58000, 15000, 50000, '2026-10-12', '2026-12-08', 2, 'R-11', 'sin_accion', null, '{}'::jsonb),
  ('U-15', 'autobus', 'Scania', 'K410', 2022, 142000, 33000, 50000, '2026-08-25', '2026-12-08', 2, 'R-14', 'sin_accion', null, '{}'::jsonb);

insert into unidad_codigos (unidad_id, codigo, fecha_detectado, activo) values
  ('U-11', 'C0750', '2026-12-07', true),
  ('U-05', 'P0520', '2026-12-06', true),
  ('U-14', 'P0300', '2026-12-05', true);

insert into empleados (numero_empleado, nombre, rol) values
  ('40218', 'Rafael Gómez', 'operador'),
  ('10032', 'Laura Méndez', 'coordinacion'),
  ('20511', 'Jorge Pérez', 'taller');

insert into reportes (unidad_id, numero_empleado, canal, texto_original, datos_extraidos, conversacion, fecha) values
  ('U-07', '40218', 'chat', 'tiene falla en frenos y vibra al frenar en la bajada', '{"sistema":"frenos","sintoma":"vibración al frenar","falla_en_tablero":true,"datos_extra":{"fecha_cambio_balatas":null}}'::jsonb, '[]'::jsonb, '2026-12-09T07:40:00-06:00'),
  ('U-03', '40218', 'chat', 'Hay olor a quemado cuando freno', '{"sistema":"frenos","sintoma":"olor a quemado al frenar"}'::jsonb, '[]'::jsonb, '2026-12-09T06:55:00-06:00'),
  ('U-11', '40218', 'botones', null, '{"sistema":"llantas","sintoma":"se va de lado"}'::jsonb, '[]'::jsonb, '2026-12-08T18:10:00-06:00'),
  ('U-07', '40218', 'chat', 'Suena como golpeteo cuando acelero en subida', '{"sistema":"motor","sintoma":"ruido al acelerar"}'::jsonb, '[]'::jsonb, '2026-12-09T08:30:00-06:00'),
  ('U-07', '40218', 'botones', null, '{"sistema":"llantas","sintoma":"presión baja"}'::jsonb, '[]'::jsonb, '2026-12-09T09:10:00-06:00'),
  ('U-07', '40218', 'chat', 'Las luces de adentro se apagan y prenden solas', '{"sistema":"electrico","sintoma":"luces parpadean"}'::jsonb, '[]'::jsonb, '2026-02-20T07:15:00-06:00');

insert into agenda_taller (unidad_id, fecha_programada, bahia, hora_inicio, duracion_horas, indicaciones, estado, programado_por) values
  ('U-05', (now() at time zone 'America/Mexico_City')::date, '2', '08:00', 4, 'Revisar código P0520 del sensor de presión de aceite.', 'programada', '10032'),
  ('U-03', (now() at time zone 'America/Mexico_City')::date, '1', '12:30', 3, 'Olor a quemado al frenar. Revisar balatas y temperatura de discos.', 'programada', '10032'),
  ('U-11', (now() at time zone 'America/Mexico_City')::date, '3', '16:00', 2, 'Código C0750 y se va de lado. Revisar presión y alineación.', 'programada', '10032');

insert into servicios (unidad_id, numero_empleado, codigo_confirmado, alerta_correcta, hallazgos, costos, costo_real, fecha) values
  ('U-05', '20511', 'P0520', 'si', 'Sensor de presión de aceite dañado, se cambió. Filtro de aceite saturado.', '[{"concepto":"Sensor de presión de aceite","monto":2400},{"concepto":"Filtro y aceite","monto":3100},{"concepto":"Mano de obra (2 h)","monto":1200}]'::jsonb, 6700, now() - interval '20 minutes');
