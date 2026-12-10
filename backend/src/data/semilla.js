import { hoyFlota } from '../utils/fechas.js';

// Datos ficticios de la demo (RF-04). Única fuente: de aquí salen la base en memoria,
// supabase/seed.sql (npm run seed) y frontend/public/flota_respaldo.json (npm run respaldo).
// Las 8 primeras unidades de la tabla reproducen los wireframes y los casos de reglas 12.

export const RUTAS = [
  { id: 'R-01', nombre: 'Ruta 1', condicion: 'ciudad' },
  { id: 'R-02', nombre: 'Ruta 2', condicion: 'ciudad' },
  { id: 'R-03', nombre: 'Ruta 3', condicion: 'ciudad' },
  { id: 'R-04', nombre: 'Ruta 4', condicion: 'ciudad' },
  { id: 'R-05', nombre: 'Ruta 5', condicion: 'ciudad' },
  { id: 'R-06', nombre: 'Ruta 6', condicion: 'carretera' },
  { id: 'R-07', nombre: 'Ruta 7', condicion: 'ciudad' },
  { id: 'R-08', nombre: 'Ruta 8', condicion: 'carretera' },
  { id: 'R-09', nombre: 'Ruta 9', condicion: 'carretera' },
  { id: 'R-10', nombre: 'Ruta 10', condicion: 'ciudad' },
  { id: 'R-11', nombre: 'Ruta 11', condicion: 'ciudad' },
  { id: 'R-12', nombre: 'Ruta 12', condicion: 'sierra' },
  { id: 'R-13', nombre: 'Ruta 13', condicion: 'carga_pesada' },
  { id: 'R-14', nombre: 'Ruta 14', condicion: 'ciudad' },
  { id: 'R-15', nombre: 'Ruta 15', condicion: 'sierra' },
];

// Catálogo reducido y ficticio (reglas 14). La gravedad sale de aquí, nunca del LLM.
export const CODIGOS_FALLA = [
  {
    codigo: 'C1201',
    sistema: 'frenos',
    descripcion: 'Sensor de desgaste de balatas',
    gravedad: 'alta',
  },
  {
    codigo: 'C1210',
    sistema: 'frenos',
    descripcion: 'Pérdida de presión en circuito de frenos',
    gravedad: 'critica',
  },
  {
    codigo: 'C1145',
    sistema: 'frenos',
    descripcion: 'Sensor de velocidad de rueda (ABS)',
    gravedad: 'media',
  },
  {
    codigo: 'C0460',
    sistema: 'direccion',
    descripcion: 'Sensor de ángulo de dirección',
    gravedad: 'alta',
  },
  {
    codigo: 'C0545',
    sistema: 'direccion',
    descripcion: 'Falla en asistencia hidráulica de dirección',
    gravedad: 'critica',
  },
  { codigo: 'C0750', sistema: 'llantas', descripcion: 'Presión baja en llanta', gravedad: 'media' },
  {
    codigo: 'C0755',
    sistema: 'llantas',
    descripcion: 'Sensor de presión de llanta sin señal',
    gravedad: 'baja',
  },
  {
    codigo: 'P0300',
    sistema: 'motor',
    descripcion: 'Falla de encendido en varios cilindros',
    gravedad: 'media',
  },
  {
    codigo: 'P0520',
    sistema: 'motor',
    descripcion: 'Sensor de presión de aceite',
    gravedad: 'alta',
  },
  {
    codigo: 'P0217',
    sistema: 'motor',
    descripcion: 'Sobrecalentamiento del motor',
    gravedad: 'critica',
  },
  {
    codigo: 'P0401',
    sistema: 'motor',
    descripcion: 'Flujo insuficiente en recirculación de gases',
    gravedad: 'baja',
  },
  {
    codigo: 'P0562',
    sistema: 'electrico',
    descripcion: 'Voltaje bajo del sistema',
    gravedad: 'media',
  },
  {
    codigo: 'B1325',
    sistema: 'electrico',
    descripcion: 'Batería con carga baja',
    gravedad: 'baja',
  },
];

const LEIDO = '2026-12-08';
const base = (u) => ({
  intervalo_servicio_km: 50000,
  fecha_lectura_codigos: LEIDO,
  eventos_bruscos_100km: 2,
  estado_mantenimiento: 'sin_accion',
  cubre_ruta_de: null,
  datos_extra: {},
  ...u,
});

export const UNIDADES = [
  // Caso del reto (T-09): falla en frenos sin código, vibración al frenar, sierra, sin fecha de balatas → S-03
  base({
    id: 'U-07',
    tipo_unidad: 'autobus',
    marca: 'Volvo',
    modelo: '9700',
    anio: 2019,
    km_totales: 412000,
    km_desde_servicio: 82000,
    fecha_ultimo_servicio: '2026-03-02',
    ruta_id: 'R-12',
  }),
  // Olor a quemado al frenar → S-02 con puntaje 20
  base({
    id: 'U-03',
    tipo_unidad: 'autobus',
    marca: 'Mercedes-Benz',
    modelo: 'Torino',
    anio: 2021,
    km_totales: 198000,
    km_desde_servicio: 20000,
    fecha_ultimo_servicio: '2026-09-20',
    ruta_id: 'R-04',
    datos_extra: { fecha_cambio_balatas: '2026-08-15' },
    estado_mantenimiento: 'programada',
  }),
  // T-07: rojo por suma de señales
  base({
    id: 'U-11',
    tipo_unidad: 'autobus',
    marca: 'Scania',
    modelo: 'K410',
    anio: 2020,
    km_totales: 305000,
    km_desde_servicio: 55000,
    fecha_ultimo_servicio: '2026-06-11',
    ruta_id: 'R-08',
    datos_extra: { presion_llantas: '95 psi', profundidad_dibujo: '5 mm' },
    estado_mantenimiento: 'programada',
  }),
  // T-08: amarillo normal
  base({
    id: 'U-05',
    tipo_unidad: 'autobus',
    marca: 'Volvo',
    modelo: '9700',
    anio: 2020,
    km_totales: 290000,
    km_desde_servicio: 70000,
    fecha_ultimo_servicio: '2026-05-04',
    ruta_id: 'R-02',
    datos_extra: { nivel_aceite: 'normal', temperatura_operacion: 'normal' },
    // En taller desde las 8:00 y con el resultado ya enviado: lista para que coordinación la libere.
    estado_mantenimiento: 'en_taller',
  }),
  // T-06: piso por servicio vencido y confianza baja
  base({
    id: 'U-14',
    tipo_unidad: 'autobus',
    marca: 'Irizar',
    modelo: 'i6',
    anio: 2021,
    km_totales: 240000,
    km_desde_servicio: 60000,
    fecha_ultimo_servicio: '2026-06-01',
    ruta_id: 'R-09',
  }),
  // T-10: sin km ni ruta
  base({
    id: 'U-16',
    tipo_unidad: 'van',
    marca: 'Mercedes-Benz',
    modelo: 'Sprinter',
    anio: 2022,
    km_totales: 96000,
    km_desde_servicio: null,
    fecha_ultimo_servicio: null,
    ruta_id: null,
  }),
  // T-05: piso por servicio vencido
  base({
    id: 'U-09',
    tipo_unidad: 'autobus',
    marca: 'Scania',
    modelo: 'K410',
    anio: 2020,
    km_totales: 335000,
    km_desde_servicio: 85000,
    fecha_ultimo_servicio: '2026-02-15',
    ruta_id: 'R-15',
  }),
  // T-12: sin lectura de códigos
  base({
    id: 'U-02',
    tipo_unidad: 'autobus',
    marca: 'Irizar',
    modelo: 'i6',
    anio: 2022,
    km_totales: 150000,
    km_desde_servicio: 30000,
    fecha_ultimo_servicio: '2026-08-10',
    ruta_id: 'R-01',
    fecha_lectura_codigos: null,
  }),
  // Unidades sanas (T-04). U-06 cubre carga pesada; U-13 es una van de ciudad candidata a reasignación.
  base({
    id: 'U-12',
    tipo_unidad: 'autobus',
    marca: 'Volvo',
    modelo: '9800',
    anio: 2023,
    km_totales: 88000,
    km_desde_servicio: 25000,
    fecha_ultimo_servicio: '2026-09-01',
    ruta_id: 'R-05',
  }),
  base({
    id: 'U-01',
    tipo_unidad: 'autobus',
    marca: 'Volvo',
    modelo: '9800',
    anio: 2023,
    km_totales: 76000,
    km_desde_servicio: 18000,
    fecha_ultimo_servicio: '2026-10-05',
    ruta_id: 'R-03',
  }),
  base({
    id: 'U-04',
    tipo_unidad: 'autobus',
    marca: 'Scania',
    modelo: 'Touring',
    anio: 2022,
    km_totales: 121000,
    km_desde_servicio: 12000,
    fecha_ultimo_servicio: '2026-10-28',
    ruta_id: 'R-07',
  }),
  base({
    id: 'U-06',
    tipo_unidad: 'autobus',
    marca: 'Mercedes-Benz',
    modelo: 'Torino',
    anio: 2022,
    km_totales: 133000,
    km_desde_servicio: 22000,
    fecha_ultimo_servicio: '2026-09-30',
    ruta_id: 'R-13',
  }),
  base({
    id: 'U-08',
    tipo_unidad: 'autobus',
    marca: 'Irizar',
    modelo: 'i6',
    anio: 2021,
    km_totales: 201000,
    km_desde_servicio: 41000,
    fecha_ultimo_servicio: '2026-07-22',
    ruta_id: 'R-10',
  }),
  base({
    id: 'U-10',
    tipo_unidad: 'autobus',
    marca: 'Volvo',
    modelo: '9700',
    anio: 2023,
    km_totales: 64000,
    km_desde_servicio: 8000,
    fecha_ultimo_servicio: '2026-11-14',
    ruta_id: 'R-06',
  }),
  base({
    id: 'U-13',
    tipo_unidad: 'van',
    marca: 'Mercedes-Benz',
    modelo: 'Sprinter',
    anio: 2023,
    km_totales: 58000,
    km_desde_servicio: 15000,
    fecha_ultimo_servicio: '2026-10-12',
    ruta_id: 'R-11',
  }),
  base({
    id: 'U-15',
    tipo_unidad: 'autobus',
    marca: 'Scania',
    modelo: 'K410',
    anio: 2022,
    km_totales: 142000,
    km_desde_servicio: 33000,
    fecha_ultimo_servicio: '2026-08-25',
    ruta_id: 'R-14',
  }),
];

export const UNIDAD_CODIGOS = [
  { id: 1, unidad_id: 'U-11', codigo: 'C0750', fecha_detectado: '2026-12-07', activo: true },
  { id: 2, unidad_id: 'U-05', codigo: 'P0520', fecha_detectado: '2026-12-06', activo: true },
  { id: 3, unidad_id: 'U-14', codigo: 'P0300', fecha_detectado: '2026-12-05', activo: true },
];

// Contraseña de demo de coordinación y taller: SESION_CONTRASENA_DEMO (por defecto demo1234).
// Costos estimados por sistema en MXN (reglas 13.1). 'general' cuando no hay sistema.
export const COSTOS_SISTEMA = [
  {
    sistema: 'frenos',
    preventivo: 8000,
    correctivo: 35000,
    grua: 12000,
    dias_fuera_correctivo: 4,
    costo_dia_unidad_parada: 6000,
  },
  {
    sistema: 'motor',
    preventivo: 12000,
    correctivo: 90000,
    grua: 12000,
    dias_fuera_correctivo: 10,
    costo_dia_unidad_parada: 6000,
  },
  {
    sistema: 'direccion',
    preventivo: 6000,
    correctivo: 30000,
    grua: 12000,
    dias_fuera_correctivo: 3,
    costo_dia_unidad_parada: 6000,
  },
  {
    sistema: 'llantas',
    preventivo: 5000,
    correctivo: 15000,
    grua: 8000,
    dias_fuera_correctivo: 1,
    costo_dia_unidad_parada: 6000,
  },
  {
    sistema: 'electrico',
    preventivo: 3000,
    correctivo: 12000,
    grua: 8000,
    dias_fuera_correctivo: 2,
    costo_dia_unidad_parada: 6000,
  },
  {
    sistema: 'general',
    preventivo: 6000,
    correctivo: 30000,
    grua: 10000,
    dias_fuera_correctivo: 3,
    costo_dia_unidad_parada: 6000,
  },
];

export const EMPLEADOS = [
  { numero_empleado: '40218', nombre: 'Rafael Gómez', rol: 'operador' },
  { numero_empleado: '10032', nombre: 'Laura Méndez', rol: 'coordinacion' },
  { numero_empleado: '20511', nombre: 'Jorge Pérez', rol: 'taller' },
];

// Reportes previos. `datos_extraidos` tiene la forma de `reporte` de rules/riesgo.js.
export const REPORTES = [
  {
    id: 1,
    unidad_id: 'U-07',
    numero_empleado: '40218',
    canal: 'chat',
    texto_original: 'tiene falla en frenos y vibra al frenar en la bajada',
    datos_extraidos: {
      sistema: 'frenos',
      sintoma: 'vibración al frenar',
      falla_en_tablero: true,
      datos_extra: { fecha_cambio_balatas: null },
    },
    conversacion: [],
    fecha: '2026-12-09T07:40:00-06:00',
  },
  {
    id: 2,
    unidad_id: 'U-03',
    numero_empleado: '40218',
    canal: 'chat',
    texto_original: 'Hay olor a quemado cuando freno',
    datos_extraidos: { sistema: 'frenos', sintoma: 'olor a quemado al frenar' },
    conversacion: [],
    fecha: '2026-12-09T06:55:00-06:00',
  },
  {
    id: 3,
    unidad_id: 'U-11',
    numero_empleado: '40218',
    canal: 'botones',
    texto_original: null,
    datos_extraidos: { sistema: 'llantas', sintoma: 'se va de lado' },
    conversacion: [],
    fecha: '2026-12-08T18:10:00-06:00',
  },
  // U-07 con varios reportes pendientes: el de frenos manda aunque el último sea el de llantas.
  {
    id: 4,
    unidad_id: 'U-07',
    numero_empleado: '40218',
    canal: 'chat',
    texto_original: 'Suena como golpeteo cuando acelero en subida',
    datos_extraidos: { sistema: 'motor', sintoma: 'ruido al acelerar' },
    conversacion: [],
    fecha: '2026-12-09T08:30:00-06:00',
  },
  {
    id: 5,
    unidad_id: 'U-07',
    numero_empleado: '40218',
    canal: 'botones',
    texto_original: null,
    datos_extraidos: { sistema: 'llantas', sintoma: 'presión baja' },
    conversacion: [],
    fecha: '2026-12-09T09:10:00-06:00',
  },
  // Anterior al último servicio de U-07 (2026-03-02): queda como resuelto en el historial.
  {
    id: 6,
    unidad_id: 'U-07',
    numero_empleado: '40218',
    canal: 'chat',
    texto_original: 'Las luces de adentro se apagan y prenden solas',
    datos_extraidos: { sistema: 'electrico', sintoma: 'luces parpadean' },
    conversacion: [],
    fecha: '2026-02-20T07:15:00-06:00',
  },
];

// Agenda del taller de hoy (reglas 13.4). `fecha_programada` es hoy para que la demo no envejezca;
// supabase/seed.sql usa la fecha del día en que se corre.
const HOY = hoyFlota();
export const AGENDA = [
  {
    id: 1,
    unidad_id: 'U-05',
    fecha_programada: HOY,
    bahia: '2',
    hora_inicio: '08:00',
    duracion_horas: 4,
    indicaciones: 'Revisar código P0520 del sensor de presión de aceite.',
    estado: 'programada',
    programado_por: '10032',
  },
  {
    id: 2,
    unidad_id: 'U-03',
    fecha_programada: HOY,
    bahia: '1',
    hora_inicio: '12:30',
    duracion_horas: 3,
    indicaciones: 'Olor a quemado al frenar. Revisar balatas y temperatura de discos.',
    estado: 'programada',
    programado_por: '10032',
  },
  {
    id: 3,
    unidad_id: 'U-11',
    fecha_programada: HOY,
    bahia: '3',
    hora_inicio: '16:00',
    duracion_horas: 2,
    indicaciones: 'Código C0750 y se va de lado. Revisar presión y alineación.',
    estado: 'programada',
    programado_por: '10032',
  },
];

// Resultado del taller ya enviado para U-05 (RF-36): coordinación lo revisa y libera la unidad.
export const SERVICIOS = [
  {
    id: 1,
    unidad_id: 'U-05',
    numero_empleado: '20511',
    codigo_confirmado: 'P0520',
    alerta_correcta: 'si',
    hallazgos: 'Sensor de presión de aceite dañado, se cambió. Filtro de aceite saturado.',
    costos: [
      { concepto: 'Sensor de presión de aceite', monto: 2400 },
      { concepto: 'Filtro y aceite', monto: 3100 },
      { concepto: 'Mano de obra (2 h)', monto: 1200 },
    ],
    costo_real: 6700,
    devuelto_en: null,
    comentario_devolucion: null,
    fecha: `${HOY}T11:40:00-06:00`,
  },
];
