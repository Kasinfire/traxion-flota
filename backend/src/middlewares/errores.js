import { ErrorApp } from '../utils/errores.js';

// Único lugar que convierte errores en respuestas HTTP.
// eslint-disable-next-line no-unused-vars
export function manejarErrores(err, req, res, next) {
  if (err instanceof ErrorApp) {
    return res.status(err.status).json({ error: err.message, detalle: err.detalle });
  }
  console.error(err);
  return res.status(500).json({ error: 'Algo falló en el servidor. Intenta de nuevo.' });
}

export function rutaNoEncontrada(req, res) {
  res.status(404).json({ error: 'Ruta no encontrada' });
}
