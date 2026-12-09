# Guías por tarea

Cada guía dice qué construir, con qué archivos, qué contrato usar y cuándo está listo. Pásale a tu IA la guía completa junto con la sección 0 de `REQUERIMIENTOS.md`.

| Guía | Responsable | Rama sugerida |
|---|---|---|
| [Mariola · Inicio y Centro de control de flota](mariola.md) | Mariola | `feat/RF-34-inicio`, `feat/RF-19-flota` |
| [Ivy · Reportar y agente con Gemini](ivy.md) | Ivy | `feat/RF-05-reportar`, `feat/RF-10-agente`, `feat/RNF-07-botones` |

Wireframes: https://claude.ai/artifact/FrJAC8Cfs4wRvpFNc3NBZK

## Prompt base para tu IA

> Lee `REQUERIMIENTOS.md` (secciones 0, 2.3 y 7) y `docs/tareas/<tu-guia>.md`. Construye solo lo que pide la guía, usando los componentes de `frontend/src/components/base/`, los tokens de `frontend/src/styles/tokens.css`, `frontend/src/lib/niveles.js` y `frontend/src/services/api.js`. No inventes campos que no estén en el contrato. Si algo falta, pregúntame antes de suponer.
