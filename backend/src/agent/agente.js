// Conversación con Gemini y function calling. Si falla o pasan 10 s, usa plantilla.js (REQUERIMIENTOS 2.2).
// Usa la Interactions API del SDK @google/genai (`ai.interactions.create`), la que recomienda su
// documentación vigente. El backend no guarda nada entre turnos: cada petición trae el historial
// completo (`mensajes`) y se manda con `store: false`.
//
// Un turno:
//   1. Gemini lee el historial y contesta con JSON (pregunta o confirmación) o llama herramientas.
//   2. Las herramientas corren en el backend (agent/herramientas.js) y su resultado vuelve a Gemini.
//   3. Si se evaluó, Gemini explica el resultado del motor. Si Gemini falla, explica la plantilla.
import { GoogleGenAI } from '@google/genai';
import { env } from '../config/env.js';
import { limpiarDatosExtraidos } from '../rules/validacion.js';
import { ajustarCategoria } from './categorias.js';
import { datos } from '../data/index.js';
import { ErrorApp } from '../utils/errores.js';
import { HERRAMIENTAS, ejecutarHerramienta, evaluarDatos } from './herramientas.js';
import { explicarResultado } from './plantilla.js';
import { construirPrompt } from './prompts.js';

// Tiempo máximo de cada llamada a Gemini (REQUERIMIENTOS 2.2: 10 s) y del turno completo, que debe
// terminar antes de los 15 s que espera la pantalla (frontend/src/services/api.js).
const TIEMPO_LIMITE_MS = 10_000;
const TIEMPO_TURNO_MS = 13_000;
// Rondas de herramientas por turno (obtener_unidad, evaluar_unidad y la explicación).
const MAX_RONDAS = 4;

let cliente = null;
function obtenerCliente() {
  if (!env.geminiApiKey || !env.geminiModel) {
    throw new ErrorApp(503, 'El asistente todavía no está configurado en el servidor.');
  }
  // La llave solo se lee de env.geminiApiKey. Nunca se escribe en el código ni se registra.
  cliente ??= new GoogleGenAI({ apiKey: env.geminiApiKey });
  return cliente;
}

// Quita la llave de cualquier texto antes de escribirlo en la consola.
const sinLlave = (texto) =>
  env.geminiApiKey ? String(texto).replaceAll(env.geminiApiKey, '***') : String(texto);

// Corta la espera a los `ms` aunque la librería no lo haga: gana lo que llegue primero.
// `cancelar` avisa a la petición para que deje de esperar en cuanto se acaba el tiempo.
export function conLimite(crearPromesa, ms) {
  const cancelar = new AbortController();
  let reloj;
  const limite = new Promise((_, rechazar) => {
    reloj = setTimeout(() => {
      cancelar.abort();
      rechazar(new ErrorApp(504, 'El asistente tardó demasiado en responder. Intenta de nuevo.'));
    }, ms);
  });
  return Promise.race([crearPromesa(cancelar.signal), limite]).finally(() => clearTimeout(reloj));
}

// Historial de la pantalla → pasos de la Interactions API.
const aPaso = ({ rol, texto }) => ({
  type: rol === 'usuario' ? 'user_input' : 'model_output',
  content: [{ type: 'text', text: texto }],
});

// Gemini contesta con JSON (prompts.js). Si no viene JSON, se usa su texto como mensaje.
export function leerRespuesta(texto) {
  const limpio = String(texto ?? '')
    .replace(/^\s*```(?:json)?\s*/i, '')
    .replace(/\s*```\s*$/, '')
    .trim();
  const inicio = limpio.indexOf('{');
  const fin = limpio.lastIndexOf('}');
  if (inicio >= 0 && fin > inicio) {
    try {
      const json = JSON.parse(limpio.slice(inicio, fin + 1));
      if (json && typeof json.mensaje === 'string') return json;
    } catch {
      // No era JSON válido: se usa el texto tal cual.
    }
  }
  return { mensaje: limpio };
}

// Botones: textos cortos, sin repetidos y máximo 9.
const limpiarOpciones = (opciones) =>
  Array.isArray(opciones)
    ? [...new Set(opciones.filter((o) => typeof o === 'string' && o.trim()).map((o) => o.trim()))]
        .filter((o) => o.length <= 80)
        .slice(0, 9)
    : [];

const DICE_PUEDES_SALIR = /puedes salir/i;

function respuestaResultado(resultado, datosExtraidos, explicacionIa) {
  const usarIa = explicacionIa && !DICE_PUEDES_SALIR.test(explicacionIa);
  return {
    tipo: 'resultado',
    mensaje: usarIa ? explicacionIa : explicarResultado(resultado),
    datos_extraidos: datosExtraidos,
    resultado,
    origen_explicacion: usarIa ? 'ia' : 'plantilla',
  };
}

// Razonamiento bajo para responder dentro de los 10 s. No todos los modelos aceptan todos los niveles
// (gemini-3.8-flash rechaza "minimal" con 400). Si el modelo rechaza el nivel, se repite sin él y ya
// no se manda en las siguientes llamadas. El rechazo no gasta cuota.
let usarNivelRazonamiento = true;
const RECHAZA_NIVEL = /thinking level/i;

async function llamarGemini(ai, entrada, prompt, msDisponibles) {
  try {
    return await pedirAGemini(ai, entrada, prompt, msDisponibles, usarNivelRazonamiento);
  } catch (err) {
    if (!(usarNivelRazonamiento && err?.status === 400 && RECHAZA_NIVEL.test(err?.message))) {
      throw err;
    }
    console.error('El modelo no acepta thinking_level "low"; se usa el nivel por defecto.');
    usarNivelRazonamiento = false;
    return pedirAGemini(ai, entrada, prompt, msDisponibles, false);
  }
}

function pedirAGemini(ai, entrada, prompt, msDisponibles, conNivel) {
  const ms = Math.min(TIEMPO_LIMITE_MS, msDisponibles);
  if (ms <= 0) throw new ErrorApp(504, 'El asistente tardó demasiado en responder.');
  return conLimite(
    (signal) =>
      ai.interactions.create(
        {
          model: env.geminiModel,
          system_instruction: prompt,
          input: entrada,
          tools: HERRAMIENTAS,
          store: false,
          // El tope cuenta también el razonamiento: con menos, la respuesta podía salir cortada.
          generation_config: {
            ...(conNivel && { thinking_level: 'low' }),
            max_output_tokens: 1500,
          },
        },
        // Sin reintentos: el SDK reintenta hasta 4 veces por su cuenta, cada intento gasta cuota
        // del plan gratis y juntos pasaban de los 10 s.
        { retries: { strategy: 'none' }, timeout_ms: ms, fetchOptions: { signal } },
      ),
    ms,
  );
}

// Si Gemini no está, se evalúa con lo que ya se extrajo en turnos anteriores, siempre que alcance
// para el motor. Si no alcanza, se avisa al operador (después: captura con botones, misión 5).
const alcanzaParaEvaluar = (d) =>
  Boolean(d?.senal_peligro || (d?.sistema && (d?.sintoma || d?.falla_en_tablero)));

async function planB(ctx, datosExtraidos, motivo) {
  console.error('Agente sin Gemini:', motivo);
  if (ctx.resultado) {
    return respuestaResultado(ctx.resultado, ctx.datosEvaluados ?? datosExtraidos, null);
  }
  if (alcanzaParaEvaluar(datosExtraidos)) {
    const r = await evaluarDatos(datosExtraidos, ctx);
    if (r.ok) return respuestaResultado(r.resultado, ctx.datosEvaluados ?? datosExtraidos, null);
  }
  return {
    tipo: 'error',
    mensaje:
      'El asistente no está disponible en este momento. Intenta de nuevo en un momento o avisa a coordinación.',
    opciones: [],
    datos_extraidos: datosExtraidos,
  };
}

// Un turno del chat. `ai` solo se pasa para probar sin gastar cuota de Gemini.
export async function turnoAgente(
  { unidadId, mensajes, datosExtraidos = {}, numeroEmpleado = null },
  { ai } = {},
) {
  const inicio = Date.now();
  const catalogos = await datos.catalogos();
  const previos = limpiarDatosExtraidos(ajustarCategoria(datosExtraidos ?? {}), catalogos).datos;
  const ctx = {
    unidadId,
    mensajes,
    numeroEmpleado,
    // S-02 busca palabras de peligro en lo que escribió el operador (reglas 4.1): se arma aquí con
    // sus mensajes reales, no con lo que resuma Gemini.
    textoOriginal: mensajes
      .filter((m) => m.rol === 'usuario')
      .map((m) => m.texto)
      .join('. '),
    // Gemini a veces no manda la categoría al llamar evaluar_unidad: se toma la del turno anterior.
    categoriaPrevia: previos.categoria ?? null,
    resultado: null,
    datosEvaluados: null,
    ronda: 0,
  };

  try {
    const cliente = ai ?? obtenerCliente();
    const prompt = construirPrompt({ unidadId, datosExtraidos: previos });
    let entrada = mensajes.map(aPaso);

    for (let ronda = 0; ronda < MAX_RONDAS; ronda++) {
      ctx.ronda = ronda;
      const interaccion = await llamarGemini(
        cliente,
        entrada,
        prompt,
        TIEMPO_TURNO_MS - (Date.now() - inicio),
      );
      const pasos = interaccion.steps ?? [];
      const llamadas = pasos.filter((p) => p.type === 'function_call');

      if (!llamadas.length) {
        const json = leerRespuesta(interaccion.output_text);
        if (!json.mensaje) throw new Error('Gemini no devolvió texto');
        if (ctx.resultado) {
          return respuestaResultado(ctx.resultado, ctx.datosEvaluados ?? previos, json.mensaje);
        }
        const extraidos =
          json.datos_extraidos && typeof json.datos_extraidos === 'object'
            ? limpiarDatosExtraidos(ajustarCategoria(json.datos_extraidos), catalogos).datos
            : previos;
        return {
          tipo: json.tipo === 'confirmacion' ? 'confirmacion' : 'pregunta',
          mensaje: json.mensaje,
          opciones: limpiarOpciones(json.opciones),
          datos_extraidos: extraidos,
        };
      }

      const resultados = [];
      for (const llamada of llamadas) resultados.push(await ejecutarHerramienta(llamada, ctx));
      // Con store: false hay que regresar los pasos de Gemini tal cual, más los resultados.
      entrada = [...entrada, ...pasos, ...resultados];
    }
    throw new Error(`Gemini no terminó en ${MAX_RONDAS} rondas`);
  } catch (err) {
    // Errores del motor o de datos (por ejemplo unidad inexistente) no son fallas de Gemini.
    if (err instanceof ErrorApp && err.status < 500 && err.status !== 429) throw err;
    const motivo =
      `${err?.status ?? ''} ${sinLlave(err?.message ?? err)} (ronda ${ctx.ronda + 1}, ${Date.now() - inicio} ms)`.trim();
    return planB(ctx, previos, motivo);
  }
}
