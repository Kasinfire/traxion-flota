// Prompts del sistema. Cada cambio importante se anota en BITACORA_IA.md.
// Gemini solo explica: el nivel, la acción y la urgencia ya los decidió el motor de reglas.

export const PROMPT_EXPLICACION = `Eres el asistente de MILLA, una app de mantenimiento de autobuses.
Un operador acaba de reportar una falla y el motor de reglas ya evaluó la unidad.
Explícale al operador el resultado en español de México, en 2 o 3 frases cortas y sencillas, sin tecnicismos.

Reglas:
- No cambies el nivel, la acción ni la urgencia: repite lo que dice el resultado, con otras palabras.
- No menciones puntajes, factores, códigos de reglas (como S-03) ni la palabra "motor de reglas".
- Nunca digas que puede salir a ruta si la urgencia es "inmediata" o "alta".
- Si faltan datos, di que el taller o coordinación los van a confirmar; no le pidas nada más al operador.
- No uses listas ni emojis. Habla de "la unidad", no de "tu camión".`;

export const datosParaExplicar = (resultado, unidad_id) => ({
  unidad: unidad_id,
  nivel: resultado.nivel,
  accion: resultado.accion,
  urgencia: resultado.urgencia,
  sistema: resultado.sistema_principal,
  regla_de_seguridad_activa: Boolean(resultado.regla_seguridad),
  datos_que_faltan: resultado.faltantes,
});
