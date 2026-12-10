// Recibe el turno del chat y llama a agent/agente.js. Responde con el formato de REQUERIMIENTOS 2.3.
import { turnoAgente } from '../agent/agente.js';
import { ErrorApp } from '../utils/errores.js';

// Límites para que nadie mande textos enormes a Gemini con nuestra llave.
const MAX_TEXTO = 1000;
const MAX_MENSAJES = 40;
const ROLES = ['usuario', 'asistente'];

// POST /api/agente. Cuerpo: { unidad_id, mensajes: [{ rol, texto }], datos_extraidos }.
export async function turno(req, res) {
  const { unidad_id, mensajes, datos_extraidos } = req.body ?? {};
  const unidadId = String(unidad_id ?? '').toUpperCase().trim();
  if (!unidadId) throw new ErrorApp(400, 'Falta la unidad.');
  if (req.sesion.perfil === 'operador' && req.sesion.unidad !== unidadId) {
    throw new ErrorApp(403, 'Solo puedes reportar la unidad que manejas hoy.');
  }
  if (!Array.isArray(mensajes) || mensajes.length === 0) {
    throw new ErrorApp(400, 'Falta el historial de mensajes.');
  }
  if (mensajes.length > MAX_MENSAJES) {
    throw new ErrorApp(400, 'La conversación es muy larga. Empieza un reporte nuevo.');
  }
  const historial = mensajes.map((m) => ({
    rol: m?.rol,
    texto: typeof m?.texto === 'string' ? m.texto.trim() : '',
  }));
  if (historial.some((m) => !ROLES.includes(m.rol) || !m.texto)) {
    throw new ErrorApp(400, 'Hay un mensaje vacío o con un rol que no existe.');
  }
  if (historial.some((m) => m.texto.length > MAX_TEXTO)) {
    throw new ErrorApp(400, `El mensaje es muy largo. Usa máximo ${MAX_TEXTO} caracteres.`);
  }
  if (historial.at(-1).rol !== 'usuario') throw new ErrorApp(400, 'Falta el mensaje del operador.');

  res.json(
    await turnoAgente({
      unidadId,
      mensajes: historial,
      datosExtraidos:
        datos_extraidos && typeof datos_extraidos === 'object' && !Array.isArray(datos_extraidos)
          ? datos_extraidos
          : {},
      numeroEmpleado: req.sesion.numero,
    }),
  );
}
