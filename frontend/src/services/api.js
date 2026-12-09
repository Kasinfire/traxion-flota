// Único punto de contacto con el backend. Ninguna página usa fetch directo.
const BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:3000';
const TIEMPO_LIMITE_MS = 15000;

let token = null;
export const guardarToken = (nuevo) => {
  token = nuevo;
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

export const api = {
  salud: () => pedir('GET', '/health'),
  // Agrega aquí cada endpoint de REQUERIMIENTOS 2.3 como una función de una línea:
  // unidades: () => pedir('GET', '/api/unidades'),
};
