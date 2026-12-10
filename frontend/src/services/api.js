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

// Mis reportes del operador (wireframe 5), armado con el detalle real de la unidad: cada reporte
// trae su estado (pendiente o resuelto), su gravedad y quién lo hizo. `paso` es el avance del
// reporte en curso: 0 enviado, 1 coordinación lo vio, 2 en taller, 3 atendido.
const SISTEMA_REPORTE = {
  frenos: 'Frenos',
  motor: 'Motor',
  direccion: 'Dirección',
  llantas: 'Llantas',
  electrico: 'Eléctrico',
};
const PASO_POR_ESTADO = { sin_accion: 0, pendiente: 1, programada: 1, en_taller: 2, liberada: 3 };
const ESTADO_POR_PASO = ['enviado', 'en_revision', 'en_taller', 'atendido'];

function historialDeUnidad(u) {
  const paso = u.servicio_actual ? 2 : (PASO_POR_ESTADO[u.estado_mantenimiento] ?? 0);
  const deMasNuevo = [...(u.reportes ?? [])].sort((a, b) => new Date(b.fecha) - new Date(a.fecha));
  const aReporte = (r) => ({
    unidad_id: u.id,
    fecha: r.fecha,
    operador: {
      nombre: r.operador_nombre ?? `Empleado ${r.numero_empleado}`,
      numero: r.numero_empleado,
    },
    texto: r.texto_original ?? r.datos_extraidos?.sintoma ?? 'Reporte con botones',
    sistema: SISTEMA_REPORTE[r.datos_extraidos?.sistema] ?? 'Sin sistema',
    nivel: r.nivel,
    estado: r.estado === 'resuelto' ? 'atendido' : ESTADO_POR_PASO[paso],
    ...(r.estado === 'resuelto' &&
      u.fecha_ultimo_servicio && { fecha_estado: `${u.fecha_ultimo_servicio}T12:00:00` }),
  });

  const [enCurso] = deMasNuevo.filter((r) => r.estado === 'pendiente');
  let actual = null;
  if (enCurso) {
    const sistemas = [
      ...new Set(
        deMasNuevo
          .filter((r) => r.estado === 'pendiente')
          .map((r) => SISTEMA_REPORTE[r.datos_extraidos?.sistema])
          .filter(Boolean),
      ),
    ];
    const mensaje = [
      paso === 0 && 'Tu reporte ya llegó a coordinación.',
      paso === 1 &&
        (u.estado_mantenimiento === 'programada'
          ? `Coordinación programó la ${u.id} en el taller${u.cita?.hora_inicio ? ` a las ${u.cita.hora_inicio}` : ''}.`
          : 'Coordinación ya vio tu reporte.'),
      paso === 2 && `La ${u.id} está en el taller.`,
      u.evaluacion?.urgencia_nivel === 'inmediata' && 'Por seguridad, no salgas a ruta con ella.',
    ]
      .filter(Boolean)
      .join(' ');
    actual = {
      ...aReporte(enCurso),
      paso,
      mensaje,
      pendientes: [
        ...sistemas.map((s) => ({
          texto: `Revisión de ${s.toLowerCase()}`,
          responsable: 'Taller',
          hecho: false,
        })),
        { texto: 'Liberar la unidad', responsable: 'Coordinación', hecho: false },
      ],
    };
  }
  return {
    coordinadora: 'Coordinación',
    actual,
    anteriores: deMasNuevo.filter((r) => r !== enCurso).map(aReporte),
  };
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
  // Mis reportes: historial real de la unidad del operador.
  misReportes: async ({ unidad_id }) =>
    historialDeUnidad(await pedir('GET', `/api/unidades/${unidad_id}`)),
  // Un turno del chat del operador. Recibe { unidad_id, mensajes, datos_extraidos }. El último turno
  // regresa tipo "resultado" y el backend ya guardó el reporte y su evaluación.
  agente: (cuerpo) => pedir('POST', '/api/agente', cuerpo),
};
