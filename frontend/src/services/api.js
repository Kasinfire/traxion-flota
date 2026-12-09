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

// Un endpoint de REQUERIMIENTOS 2.3 = una función de una línea. Agrega aquí los que falten.
export const api = {
  salud: () => pedir('GET', '/health'),

  // Sesión. iniciarSesion regresa { numero, nombre, perfil, unidad, token } y guarda el token.
  identificar: (numero) => pedir('POST', '/api/sesion/identificar', { numero }),
  iniciarSesion: async ({ numero, contrasena, unidad }) => {
    const sesion = await pedir('POST', '/api/sesion', { numero, contrasena, unidad });
    guardarToken(sesion.token);
    return sesion;
  },
  cerrarSesion: async () => {
    await pedir('DELETE', '/api/sesion').catch(() => {});
    guardarToken(null);
  },

  // Flota ya ordenada por prioridad. estado opcional, por ejemplo 'programada'.
  unidades: (estado) => pedir('GET', `/api/unidades${estado ? `?estado=${estado}` : ''}`),
  unidad: (id) => pedir('GET', `/api/unidades/${id}`),
  // Coordinación: corrige datos (vacío = null), cambia estado y confirma la reasignación.
  // Las tres regresan el detalle de la unidad ya reevaluado.
  actualizarUnidad: (id, cambios) => pedir('PATCH', `/api/unidades/${id}`, cambios),
  cambiarEstado: (id, estado) => pedir('PATCH', `/api/unidades/${id}/estado`, { estado }),
  reasignar: (id, candidata_id) => pedir('POST', `/api/unidades/${id}/reasignar`, { candidata_id }),

  // Taller (RF-36): envía lo que encontró. cuerpo = { codigo_confirmado, alerta_correcta, hallazgos,
  // costos: [{ concepto, monto }] }. Regresa el detalle con `servicio_actual`.
  registrarServicio: (id, cuerpo) => pedir('POST', `/api/unidades/${id}/servicio`, cuerpo),

  // Captura con botones o datos estructurados. Regresa el objeto del motor (reglas 11).
  evaluar: ({ unidad_id, reporte, canal = 'botones' }) =>
    pedir('POST', '/api/evaluaciones', { unidad_id, reporte, canal }),
};
