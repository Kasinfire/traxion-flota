# Reportar y agente con Gemini

**Responsable:** Ivy · **Prioridad:** Alta

Wireframes:
- [6 · Nuevo reporte](https://claude.ai/artifact/FrJAC8Cfs4wRvpFNc3NBZK#artboard-OperadorChat)
- [7 · Resultado en la conversación](https://claude.ai/artifact/FrJAC8Cfs4wRvpFNc3NBZK#artboard-OperadorChatResultado)
- [8 · Reporte con botones si falla la IA](https://claude.ai/artifact/FrJAC8Cfs4wRvpFNc3NBZK#artboard-OperadorSinIA)
- [5 · Mis reportes](https://claude.ai/artifact/FrJAC8Cfs4wRvpFNc3NBZK#artboard-OperadorResultado)

## 1. La regla más importante

**Gemini entiende y explica. Las reglas deciden.** Gemini nunca calcula puntaje, nivel, acción ni urgencia. Para eso llama a la herramienta `evaluar_unidad`, que corre `backend/src/rules/riesgo.js`. Si la respuesta de Gemini trae un nivel distinto al del motor, gana el motor.

## 2. Backend del agente (`backend/src/agent/`)

Requerimientos: RF-05 a RF-11, REQUERIMIENTOS 2.2, reglas 5.4.

| Archivo | Qué hace |
|---|---|
| `agente.js` | Un turno: manda el historial a Gemini con las dos herramientas, ejecuta la que pida y regresa la respuesta |
| `herramientas.js` | Declaración y ejecución de `obtener_unidad(unidad_id)` y `evaluar_unidad(unidad_id, datos_reporte)` |
| `prompts.js` | Prompt del sistema |
| `plantilla.js` | Explicación sin LLM a partir del objeto del motor. También la usa la captura con botones |

Conexión con Gemini:
- SDK oficial de Google para JavaScript (`npm install @google/genai` en `backend/`). Revisa la documentación vigente de AI Studio para function calling
- Llave en `backend/.env` como `GEMINI_API_KEY`, modelo en `GEMINI_MODEL` (el Flash vigente). Nunca en el frontend
- Tiempo límite de 10 s. Si responde 429, error o se pasa del tiempo: `origen_explicacion: "plantilla"` y la explicación sale de `plantilla.js`
- Capa gratuita: solo datos ficticios

Lo que el prompt le pide a Gemini (reglas 5.4):
- Extraer sistema, síntoma y condición del texto libre, y confirmar antes de evaluar ("Entendí vibración al frenar, sistema frenos. ¿Es correcto?")
- Preguntar máximo 1 o 2 datos por turno, primero los mínimos y luego los del sistema, con `opciones` para botones
- Aceptar "No sé" como respuesta válida (el dato queda `null`)
- Nunca asignar gravedad a un código: la gravedad sale del catálogo
- Explicar en lenguaje sencillo a partir del objeto del motor

Validación: todo lo que extrae Gemini pasa por `rules/validacion.js` antes del motor. Si un valor no está en el catálogo, se descarta y el agente vuelve a preguntar.

## 3. Contrato de `POST /api/agente`

Propuesta para confirmar con quien hace el backend. El backend no guarda estado entre turnos: el frontend manda el historial completo.

Petición:

```json
{
  "unidad_id": "U-07",
  "mensajes": [
    { "rol": "asistente", "texto": "¿Qué notaste en la unidad?" },
    { "rol": "usuario", "texto": "Tiene falla en frenos y vibra al frenar en la bajada" }
  ],
  "datos_extraidos": { "sistema": "frenos", "sintoma": "vibración al frenar" }
}
```

Respuesta (REQUERIMIENTOS 2.3):

```json
{
  "tipo": "pregunta | confirmacion | resultado | error",
  "mensaje": "texto para el usuario",
  "opciones": ["Hace menos de 6 meses", "Más de 6 meses", "No sé"],
  "datos_extraidos": { "sistema": "frenos", "sintoma": "vibración al frenar" },
  "resultado": "objeto del motor, solo cuando tipo es resultado",
  "origen_explicacion": "ia | plantilla"
}
```

Cuando `tipo` es `resultado`, el backend guarda el reporte y la conversación en `reportes` (RF-11) y la evaluación en `evaluaciones` (RF-18).

## 4. Pantalla Reportar (`frontend/src/pages/Reportar.jsx`)

| Parte | Componente | Notas |
|---|---|---|
| Conversación | `components/Chat.jsx` | Burbujas, campo de texto y estado "Analizando..." mientras espera (UX-11) |
| Botones de respuesta | `components/RespuestasRapidas.jsx` | Usa `opciones` de la respuesta. Mínimo 44 px de alto |
| Lo que recibe coordinación | dentro de la página | `datos_extraidos` en limpio. "No sabe" en lugar de vacío |
| Resultado | `components/Resultado.jsx` con `simple` | Semáforo, acción, urgencia y `AVISO_OPERADOR[urgencia_nivel]` de `lib/niveles.js`. Sin puntaje ni reglas (UX-15). Debajo, la explicación con la etiqueta "Explicación generada por IA" o "Explicación automática" |
| Plan B | `components/CapturaBotones.jsx` | Si `/api/agente` falla o tarda más de 10 s, cambia a botones y manda a `POST /api/evaluaciones` (reglas 5.5) |

Aviso fijo: "Haz el reporte con la unidad detenida en un lugar seguro o al terminar tu turno". Ningún texto dice "puedes salir".

Mientras no exista `/api/agente`, simula en `services/api.js` las respuestas del caso del reto (las de los wireframes 6 y 7) con un comentario `// simulado`.

## 5. Base que ya existe (no la repitas)

`components/base/` (Layout, Boton, Tarjeta, Etiqueta, Campo), `components/Semaforo.jsx`, `lib/niveles.js` (incluye `AVISO_OPERADOR`), `styles/tokens.css` y `services/api.js`.

## 6. Bitácora

Cada vez que corrijas el prompt porque Gemini respondió mal, agrega una entrada en `BITACORA_IA.md`. La entrega pide mínimo 3 reales (E-02).

## 7. Listo cuando

- [ ] El caso del reto completo: "tiene falla en frenos y vibra al frenar en la bajada" → confirma → pregunta balatas → "No sé" → Rojo · Intervenir · Inmediata con el aviso de seguridad
- [ ] El resultado es el mismo si Gemini se apaga (quita la llave del `.env` y prueba)
- [ ] Con botones: frenos + vibración + "Sí" en el tablero da el mismo resultado
- [ ] La llave de Gemini no aparece en el frontend ni en el repo
- [ ] Al menos 3 entradas en `BITACORA_IA.md`
- [ ] `npm run lint` pasa en backend y frontend
