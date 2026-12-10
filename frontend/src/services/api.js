// Único punto de contacto con el backend. Ninguna página usa fetch directo.
const BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:3000';
const TIEMPO_LIMITE_MS = 15000;

// El token vive en sessionStorage: sobrevive a recargar la página y se borra al cerrar la pestaña.
let token = sessionStorage.getItem('milla_token');
export const guardarToken = (nuevo) => {
  token = nuevo;
  if (nuevo) sessionStorage.setItem('milla_token', nuevo);
  else sessionStorage.removeItem('milla_token');
};

// Quién entró (número, nombre, perfil y unidad), para el menú y para proteger las rutas.
// Vive junto al token y se borra con él.
export const leerSesion = () => {
  if (!token) return null;
  try {
    return JSON.parse(sessionStorage.getItem('milla_sesion'));
  } catch {
    return null;
  }
};
const guardarSesion = (sesion) => {
  if (sesion) sessionStorage.setItem('milla_sesion', JSON.stringify(sesion));
  else sessionStorage.removeItem('milla_sesion');
};

export class ErrorApi extends Error {
  constructor(status, mensaje) {
    super(mensaje);
    this.status = status;
  }
}

async function pedir(metodo, ruta, cuerpo) {
  const control = new AbortController();
  const reloj = setTimeout(() => control.abort(), TIEMPO_LIMITE_MS);
  try {
    const res = await fetch(`${BASE}${ruta}`, {
      method: metodo,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: cuerpo ? JSON.stringify(cuerpo) : undefined,
      signal: control.signal,
    });
    const datos = await res.json().catch(() => ({}));
    if (!res.ok) throw new ErrorApi(res.status, datos.error ?? 'No se pudo completar la acción.');
    return datos;
  } catch (err) {
    if (err instanceof ErrorApi) throw err;
    throw new ErrorApi(0, 'Sin conexión con el servidor.');
  } finally {
    clearTimeout(reloj);
  }
}

// simulado: historial de reportes por unidad (pantalla Mis reportes). Datos ficticios de las tres
// unidades de la demo. Cada reporte trae quién lo hizo (`operador`), cuándo (`fecha` con hora) y
// la gravedad (`nivel`: rojo, amarillo o verde). `paso` es el avance del reporte actual:
// 0 enviado, 1 coordinación lo vio, 2 en taller, 3 atendido.
const OPERADORES = {
  rafael: { nombre: 'Rafael Gómez', numero: '40218' },
  marcos: { nombre: 'Marcos Rivera', numero: '40377' },
  elena: { nombre: 'Elena Ruiz', numero: '40452' },
};
const hoyA = (hora, minuto) => {
  const d = new Date();
  d.setHours(hora, minuto, 0, 0);
  return d.toISOString();
};
const HISTORIALES = {
  'U-07': () => ({
    actual: {
      unidad_id: 'U-07',
      fecha: hoyA(7, 20),
      operador: OPERADORES.rafael,
      texto: 'Tiene falla en frenos y vibra al frenar en la bajada',
      nivel: 'rojo',
      estado: 'en_revision',
      paso: 1,
      mensaje:
        'Laura revisó tu reporte: U-07 va a taller. Por seguridad no salgas a ruta con ella.',
      pendientes: [
        { texto: 'Revisión de frenos', responsable: 'Taller', hecho: false },
        { texto: 'Reparación si hace falta', responsable: 'Taller', hecho: false },
        { texto: 'Liberar la unidad', responsable: 'Laura M.', hecho: false },
      ],
    },
    anteriores: [
      {
        unidad_id: 'U-07',
        fecha: '2026-12-03T16:40:00',
        operador: OPERADORES.rafael,
        texto: 'Suena algo atrás cuando paso topes',
        sistema: 'Suspensión',
        nivel: 'amarillo',
        estado: 'atendido',
        fecha_estado: '2026-12-04T12:00:00',
      },
      {
        unidad_id: 'U-07',
        fecha: '2026-11-21T18:05:00',
        operador: OPERADORES.marcos,
        texto: 'Se prendió el foco de la batería',
        sistema: 'Eléctrico',
        nivel: 'amarillo',
        estado: 'atendido',
        fecha_estado: '2026-11-22T12:00:00',
      },
      {
        unidad_id: 'U-07',
        fecha: '2026-11-10T06:55:00',
        operador: OPERADORES.rafael,
        texto: 'La llanta de adelante se ve baja',
        sistema: 'Llantas',
        nivel: 'verde',
        estado: 'cerrado',
        fecha_estado: '2026-11-10T12:00:00',
      },
    ],
  }),
  'U-03': () => ({
    actual: null,
    anteriores: [
      {
        unidad_id: 'U-03',
        fecha: '2026-12-05T17:30:00',
        operador: OPERADORES.elena,
        texto: 'Se siente duro el volante al girar',
        sistema: 'Dirección',
        nivel: 'rojo',
        estado: 'atendido',
        fecha_estado: '2026-12-07T12:00:00',
      },
      {
        unidad_id: 'U-03',
        fecha: '2026-11-18T07:10:00',
        operador: OPERADORES.rafael,
        texto: 'El limpiaparabrisas hace ruido',
        sistema: 'Otro',
        nivel: 'verde',
        estado: 'cerrado',
        fecha_estado: '2026-11-18T12:00:00',
      },
    ],
  }),
  'U-11': () => ({
    actual: {
      unidad_id: 'U-11',
      fecha: hoyA(6, 50),
      operador: OPERADORES.rafael,
      texto: 'Se prende el testigo de las llantas de vez en cuando',
      nivel: 'amarillo',
      estado: 'enviado',
      paso: 0,
      mensaje: 'Tu reporte ya llegó a coordinación. Laura lo va a revisar.',
      pendientes: [
        { texto: 'Revisión de llantas', responsable: 'Taller', hecho: false },
        { texto: 'Liberar la unidad', responsable: 'Laura M.', hecho: false },
      ],
    },
    anteriores: [
      {
        unidad_id: 'U-11',
        fecha: '2026-12-01T19:15:00',
        operador: OPERADORES.marcos,
        texto: 'Vibra el volante cuando voy a más de 80',
        sistema: 'Llantas',
        nivel: 'amarillo',
        estado: 'en_taller',
      },
    ],
  }),
};
function historialSimulado(unidadId) {
  const base = { coordinadora: 'Laura', actual: null, anteriores: [] };
  return { ...base, ...(HISTORIALES[unidadId]?.() ?? {}) };
}

// Un endpoint de REQUERIMIENTOS 2.3 = una función de una línea. Agrega aquí los que falten.
export const api = {
  salud: () => pedir('GET', '/health'),

  // Sesión. iniciarSesion regresa { numero, nombre, perfil, unidad, token } y guarda el token.
  identificar: (numero) => pedir('POST', '/api/sesion/identificar', { numero }),
  iniciarSesion: async ({ numero, contrasena, unidad }) => {
    const sesion = await pedir('POST', '/api/sesion', { numero, contrasena, unidad });
    guardarToken(sesion.token);
    const { token: _token, ...datos } = sesion;
    guardarSesion(datos);
    return sesion;
  },
  cerrarSesion: async () => {
    await pedir('DELETE', '/api/sesion').catch(() => {});
    guardarToken(null);
    guardarSesion(null);
  },

  // Flota ya ordenada por prioridad. estado opcional, por ejemplo 'programada'.
  unidades: (estado) => pedir('GET', `/api/unidades${estado ? `?estado=${estado}` : ''}`),
  unidad: (id) => pedir('GET', `/api/unidades/${id}`),
  // Coordinación: corrige datos (vacío = null), cambia estado y confirma la reasignación.
  // Las tres regresan el detalle de la unidad ya reevaluado.
  actualizarUnidad: (id, cambios) => pedir('PATCH', `/api/unidades/${id}`, cambios),
  cambiarEstado: (id, estado) => pedir('PATCH', `/api/unidades/${id}/estado`, { estado }),
  reasignar: (id, candidata_id) => pedir('POST', `/api/unidades/${id}/reasignar`, { candidata_id }),

  // Agenda del taller (reglas 13.4). cita = { fecha, bahia, hora_inicio, duracion_horas, indicaciones }.
  agenda: (fecha) => pedir('GET', `/api/agenda${fecha ? `?fecha=${fecha}` : ''}`),
  programar: (id, cita) => pedir('POST', `/api/unidades/${id}/agenda`, cita),
  // Reglas 13.3: liberar después del taller, o regresarle el resultado con un comentario.
  liberar: (id) => pedir('POST', `/api/unidades/${id}/liberar`),
  regresarAlTaller: (id, comentario) =>
    pedir('POST', `/api/unidades/${id}/regresar`, { comentario }),

  // Taller (RF-36): envía lo que encontró. cuerpo = { codigo_confirmado, alerta_correcta, hallazgos,
  // costos: [{ concepto, monto }] }. Regresa el detalle con `servicio_actual`.
  registrarServicio: (id, cuerpo) => pedir('POST', `/api/unidades/${id}/servicio`, cuerpo),

  // Captura con botones o datos estructurados. Regresa el objeto del motor (reglas 11).
  evaluar: ({ unidad_id, reporte, canal = 'botones' }) =>
    pedir('POST', '/api/evaluaciones', { unidad_id, reporte, canal }),
  // simulado: historial del operador (pantalla Mis reportes). Todavía no hay endpoint; cuando
  // exista se cambia por pedir('GET', ...). Regresa { coordinadora, actual, anteriores }.
  misReportes: async ({ unidad_id }) => {
    await new Promise((r) => setTimeout(r, 400));
    return historialSimulado(unidad_id);
  },
  // Un turno del chat con el agente (Gemini + motor de reglas). cuerpo = { unidad_id, mensajes:
  // [{ rol, texto }], datos_extraidos }. Regresa { tipo, mensaje, opciones, datos_extraidos,
  // resultado?, origen_explicacion? }; tipo es pregunta, confirmacion, resultado o error.
  agente: (cuerpo) => pedir('POST', '/api/agente', cuerpo),
};
