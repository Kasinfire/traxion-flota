// Error de la app con código HTTP. Lánzalo desde cualquier capa y middlewares/errores.js responde.
// Ejemplo: throw new ErrorApp(400, 'Los km no pueden ser negativos. Déjalo vacío si no lo sabes.');
export class ErrorApp extends Error {
  constructor(status, mensaje, detalle) {
    super(mensaje);
    this.status = status;
    this.detalle = detalle;
  }
}

// Envuelve un controlador async para que sus errores lleguen al middleware sin try/catch repetido.
export const manejar = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
