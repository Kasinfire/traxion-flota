// Un turno del chat del operador (RF-05 a RF-10, REQUERIMIENTOS 2.2 y 2.3).
// La conversación guiada decide qué preguntar; el motor de reglas decide el riesgo; Gemini solo
// explica el resultado. Si Gemini falla o tarda más de 10 s, explica la plantilla.
import { env } from '../config/env.js';
import { siguienteTurno } from './conversacion.js';
import { armarReporte, evaluarUnidad } from './herramientas.js';
import { explicacionPlantilla } from './plantilla.js';
import { PROMPT_EXPLICACION, datosParaExplicar } from './prompts.js';

const LIMITE_MS = 10_000;
const URL_GEMINI = 'https://generativelanguage.googleapis.com/v1beta/models';

// Lo que ve coordinación en "Lo que recibe coordinación": sin el texto libre interno.
const paraMostrar = (datos = {}) =>
  Object.fromEntries(Object.entries(datos).filter(([k]) => k !== 'texto_libre'));

async function explicarConGemini(resultado, unidad_id) {
  const modelo = env.geminiModel.trim();
  if (!env.geminiApiKey || !modelo) return null;
  const respuesta = await fetch(`${URL_GEMINI}/${modelo}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.geminiApiKey },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: PROMPT_EXPLICACION }] },
      contents: [
        {
          role: 'user',
          parts: [{ text: JSON.stringify(datosParaExplicar(resultado, unidad_id)) }],
        },
      ],
    }),
    signal: AbortSignal.timeout(LIMITE_MS),
  });
  if (!respuesta.ok) return null; // 429, llave inválida, modelo que no existe…
  const cuerpo = await respuesta.json();
  const texto = cuerpo.candidates?.[0]?.content?.parts
    ?.map((p) => p.text ?? '')
    .join('')
    .trim();
  return texto || null;
}

export async function turnoAgente({ unidad_id, mensajes = [], numero_empleado = null }) {
  const turno = siguienteTurno(mensajes);
  if (turno.tipo !== 'fin')
    return { ...turno, datos_extraidos: paraMostrar(turno.datos_extraidos) };

  // Fin de la conversación: el motor evalúa y se guardan reporte y evaluación en la base.
  const reporte = armarReporte(turno.est, turno.config.sistema);
  const { resultado, descartados } = await evaluarUnidad({
    unidad_id,
    reporte,
    mensajes,
    numero_empleado,
  });

  let explicacion = null;
  try {
    explicacion = await explicarConGemini(resultado, unidad_id);
  } catch {
    explicacion = null; // tiempo agotado o sin red: plan B
  }
  const nota = descartados.includes('codigo')
    ? ' El código que escribiste no está en el catálogo; el taller lo confirmará.'
    : '';
  return {
    tipo: 'resultado',
    mensaje: (explicacion ?? explicacionPlantilla(resultado)) + nota,
    datos_extraidos: paraMostrar(turno.datos_extraidos),
    resultado,
    origen_explicacion: explicacion ? 'ia' : 'plantilla',
  };
}
