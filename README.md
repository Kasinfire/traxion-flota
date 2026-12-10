<div align="center">

# MILLA · Anticipa. Opera. Avanza.

**Mantenimiento de flota basado en riesgo explicable**

Hackatón Bécalos Traxión Tech Challenge 2026 · Eje 3 · Mantenimiento predictivo de flota

[Demo en vivo](https://traxion-flota.vercel.app/) · [Requerimientos](REQUERIMIENTOS.md) · [Reglas de riesgo](docs/reglas_de_riesgo.md) · [Bitácora de IA](BITACORA_IA.md)

</div>

---

El operador cuenta lo que nota en su unidad, un asistente con IA lo convierte en datos, un motor de reglas calcula el riesgo y coordinación decide si la unidad **se mantiene, se revisa o se interviene**. El taller registra lo que encontró y la unidad se vuelve a evaluar.

> **La IA entiende y explica. Las reglas deciden. Las personas validan.**

<p align="center"><img src="docs/capturas/flota.png" alt="Vista de flota de coordinación" width="100%"></p>

## Índice

1. [El problema](#1-el-problema)
2. [Cómo funciona](#2-cómo-funciona)
3. [¿Para quién va dirigido?](#3-para-quién-va-dirigido)
4. [Motor de riesgo](#4-motor-de-riesgo)
5. [Asistente con IA](#5-asistente-con-ia)
6. [Impacto esperado](#6-impacto-esperado)
7. [Probar la demo](#7-probar-la-demo)
8. [Arquitectura y API](#8-arquitectura-y-api)
9. [Estructura del proyecto](#9-estructura-del-proyecto)
10. [Limitaciones](#10-limitaciones)
11. [Siguientes pasos](#11-siguientes-pasos)
---

## 1. El problema

El mantenimiento por kilometraje o por calendario no ve lo que pasa en la operación diaria. Lo que siente el operador al manejar, el tipo de ruta y los datos que faltan suelen quedar en mensajes sueltos. Cuando hay varias alertas y pocas bahías de taller, coordinación tiene que decidir sin una forma clara de comparar.

MILLA responde tres preguntas para cada unidad:

1. ¿Qué unidad atender primero?
2. ¿Por qué representa un riesgo?
3. ¿Qué hacer a continuación: mantener, revisar o intervenir?

## 2. Cómo funciona

```mermaid
flowchart TD
    O["Operador<br/>reporta lo que nota"] -->|1. Chat guiado| M["MILLA<br/>asistente IA + motor de reglas"]
    M -->|2. Nivel, motivos y datos faltantes| C["Coordinación<br/>prioriza la flota"]
    C -->|3. Programa bahía y horario| T["Taller<br/>inspecciona y repara"]
    T -->|4. Hallazgos, costos y si la alerta era correcta| V["Coordinación<br/>revisa el servicio"]
    V -->|5a. Lo regresa con un comentario| T
    V -->|5b. Libera la unidad| R["MILLA<br/>reevalúa la unidad"]
    R -->|6. Estado actualizado| C
    O -.->|Consulta el avance de su reporte| M
```

Tres ideas guían el sistema ([reglas, sección 1](docs/reglas_de_riesgo.md#1-principio)):

- **Con la seguridad no se promedia.** Una regla de seguridad manda sobre cualquier puntaje.
- **No saber no significa que la unidad esté sana.** Un dato desconocido nunca baja el riesgo: se toma el peor caso razonable y baja la confianza.
- **Verde no autoriza a circular.** Es una prioridad de mantenimiento. La decisión de operar la toma una persona.

## 3. ¿Para quién va dirigido?

| Perfil | Qué necesita | Qué le da MILLA | Pantallas |
|---|---|---|---|
| **Operador** | Reportar una falla sin ser mecánico y sin llenar formularios largos | Chat guiado con botones que convierte lo que nota en datos estructurados | `/mis-reportes` (reportes de su unidad) y `/reportar/:unidad` (chat) |
| **Coordinación** | Decidir qué unidad entra a taller con datos incompletos y bahías limitadas | Flota ordenada por prioridad, motivo de cada nivel, costo de esperar, reasignación de ruta y agenda por bahía | `/flota`, `/unidades/:id`, `/reportes`, `/perfil` |
| **Taller** | Recibir la unidad con contexto y cerrar la orden | Órdenes del día con el diagnóstico previo, registro de hallazgos y costos, y si la alerta era correcta | `/taller` |

Cada perfil entra con su número de empleado en `/`. El logo de MILLA regresa a la primera pantalla del perfil sin cerrar la sesión.

### Operador

1. **Reportes de la unidad** (`/mis-reportes`). Muestra el reporte en curso con su avance (enviado, coordinación lo vio, en taller, atendido), quién reportó, la hora y la gravedad con color y texto. Desde aquí empieza un reporte nuevo.
2. **Chat** (`/reportar/U-07`). El asistente pregunta en este orden y se salta lo que el operador ya dijo:
   1. ¿Estás en ruta? Solo si está en ruta, pregunta por señales de peligro inmediato (no frena, humo o fuego, el volante se jalonea).
   2. ¿En qué sistema está la falla? Frenos, Dirección, Motor, Llantas, Eléctrico y luces, Enfriamiento y anticongelante, Carrocería y vidrios, Otra falla o No sé.
   3. ¿Qué notas? ¿El tablero marca una falla? ¿Sabes el código?
   4. Los datos extra de ese sistema, por ejemplo el último cambio de balatas en frenos.
   5. Confirmación con la opción de cambiar la parte o el síntoma.

   "No sé" siempre es una respuesta válida. A la derecha, el panel "Lo que recibe coordinación" se llena en vivo con el operador, la fecha, la hora y cada dato. Un "No sé" aparece como "No sabe".
3. **Resultado.** Muestra la gravedad en palabras (alta, media o baja), el semáforo, la urgencia, el aviso de seguridad y la explicación con su etiqueta: "Explicación generada por IA" o "Explicación automática". El operador no ve puntaje ni códigos de reglas, y ningún texto dice "puedes salir".

<table>
<tr>
<td width="50%"><b>Reportes de la unidad</b><br><img src="docs/capturas/mis-reportes.png" alt="Reportes de la unidad del operador" width="100%"></td>
<td width="50%"><b>Chat con el asistente</b><br><img src="docs/capturas/reportar.png" alt="Chat del operador con el asistente MILLA" width="100%"></td>
</tr>
</table>

### Coordinación

La flota aparece ordenada por prioridad ([reglas 10.1](docs/reglas_de_riesgo.md#101-orden-de-prioridad-en-la-tabla-de-flota)). En el detalle de cada unidad se ve el nivel y por qué, los datos que faltan, el costo de esperar ([reglas 13.1](docs/reglas_de_riesgo.md#131-costo-de-esperar-rf-23)) y la sugerencia de reasignar la ruta ([reglas 13.2](docs/reglas_de_riesgo.md#132-reasignación-de-ruta-rf-24)). Desde ahí coordinación corrige datos, programa la unidad en una bahía y la libera después del servicio o la regresa al taller con un comentario.

<table>
<tr>
<td width="50%"><b>Detalle de unidad</b><br><img src="docs/capturas/unidad.png" alt="Detalle de la unidad U-07" width="100%"></td>
<td width="50%"><b>Reportes de evaluación</b><br><img src="docs/capturas/reportes.png" alt="Reporte de evaluación con las reglas que se cumplieron" width="100%"></td>
</tr>
</table>

Si el backend no responde, la flota se muestra desde `frontend/public/flota_respaldo.json` en modo de solo lectura y la pantalla lo avisa.

### Taller

El técnico ve las órdenes del día, registra lo que encontró y los costos, y responde si la alerta de MILLA era correcta: sí, en parte o no. Esa respuesta es el primer dato para medir qué tan buenas son las alertas.

<p align="center"><img src="docs/capturas/taller.png" alt="Órdenes del día en taller" width="100%"></p>

## 4. Motor de riesgo

El motor vive en `backend/src/rules/`. Es JavaScript puro, sin base de datos ni IA, y con los mismos datos siempre da el mismo resultado. La fuente de verdad es [`docs/reglas_de_riesgo.md`](docs/reglas_de_riesgo.md).

| Nivel | Acción | Cuándo |
|---|---|---|
| 🔴 Rojo | Intervenir | Puntaje de 70 a 100, o cualquier regla de seguridad |
| 🟡 Amarillo | Revisar | Puntaje de 40 a 69, servicio vencido o datos insuficientes |
| 🟢 Verde | Mantener | Puntaje de 0 a 39 con datos completos |

**Reglas de seguridad.** Si se cumple cualquiera, el resultado es rojo, intervenir, con urgencia inmediata:

- **S-01:** código de falla crítico en frenos o dirección.
- **S-02:** el reporte menciona una señal de peligro (humo, no frena, el volante se jalonea...).
- **S-03:** falla en frenos o dirección más un síntoma del mismo sistema. Es la regla del caso del reto.

**Puntaje.** Suma kilometraje relativo al intervalo de servicio, códigos de falla, síntomas, historial, hábitos de conducción y antigüedad, y lo multiplica según la ruta: ciudad ×1.0, carretera ×1.1, sierra y carga pesada ×1.3. Las **reglas de piso** solo suben el nivel: un servicio vencido o la confianza baja no dejan la unidad en verde.

**Confianza.** Mide qué tan completos están los datos, no una probabilidad. Es alta sin faltantes, media con uno y baja con dos o más, o cuando falta un dato mínimo.

Hay 12 casos de prueba (T-01 a T-12) en `backend/tests/riesgo.test.js`.

## 5. Asistente con IA

El asistente usa **Gemini** con el SDK `@google/genai` (Interactions API), y la llave solo existe en el backend.

**Qué hace Gemini:** entiende lo que escribe el operador, pregunta lo que falta (máximo 1 o 2 cosas por turno, con botones) y explica el resultado en palabras sencillas.

**Qué no hace:** no decide el nivel, no asigna gravedad a los códigos y no dice rojo, amarillo ni verde antes de que el motor evalúe.

**Herramientas** (`backend/src/agent/herramientas.js`):

- `obtener_unidad`: datos de la unidad, sin el nivel actual para que no lo adelante.
- `evaluar_unidad`: limpia los datos fuera de catálogo con `limpiarDatosExtraidos` y llama al motor. La unidad siempre es la de la sesión, y las palabras de peligro se buscan en lo que escribió el operador, no en un resumen de la IA.

**Si Gemini falla.** Si tarda más de 10 s, da error o llega a su límite de uso, la explicación sale de una plantilla sin IA (`backend/src/agent/plantilla.js`) con la etiqueta "Explicación automática". Si ya había datos suficientes de turnos anteriores, el reporte se evalúa con ellos. Si la explicación de la IA dijera "puedes salir", se reemplaza por la plantilla.

El backend no guarda la conversación entre turnos: la pantalla manda el historial completo en cada mensaje. Los ajustes del prompt se anotan en [`BITACORA_IA.md`](BITACORA_IA.md).

## 6. Impacto esperado

MILLA busca pasar de reparar cuando algo ya falló a atender primero lo que más riesgo tiene. Los montos de esta sección son **ficticios** (`backend/src/config/costos.json`) y sirven para mostrar cómo se calcula, no como ahorro garantizado.

**Para la operación**

- **Menos fallas en ruta.** Una falla de frenos o dirección que el operador siente al manejar se atiende antes de volver a ruta (regla S-03), en lugar de esperar al siguiente servicio por kilometraje.
- **Prioridades claras con pocas bahías.** Coordinación ve la flota ordenada por riesgo y el motivo de cada nivel, así decide qué unidad entra primero al taller sin comparar mensajes sueltos.
- **La ruta exigente sigue cubierta.** Si una unidad roja tenía ruta de sierra o carga pesada, MILLA sugiere una unidad verde del mismo tipo para cubrirla, y la roja queda fuera hasta su inspección.

**Para el costo**

El detalle de cada unidad muestra el **costo de esperar**: lo que costaría la falla correctiva menos lo que cuesta atenderla a tiempo ([reglas 13.1](docs/reglas_de_riesgo.md#131-costo-de-esperar-rf-23)). Por ejemplo, con los valores de prueba de frenos:

| Concepto | Monto ficticio |
|---|---|
| Reparación correctiva | $35,000 |
| Grúa | $12,000 |
| 4 días con la unidad parada ($6,000 por día) | $24,000 |
| **Costo si la falla ocurre** | **$71,000** |
| Mantenimiento preventivo | $8,000 |
| **Costo de esperar** | **$63,000** |

En la flota, la tarjeta **Costo de esperar** suma ese monto de todas las unidades con riesgo: lo que costaría de más si fallan en ruta, contra arreglarlas hoy. La tarjeta lo marca como "Cifras de demostración".

**Para la calidad de los datos**

- **Reportes en el mismo formato.** El chat guiado convierte lo que dice el operador en datos estructurados (sistema, síntoma, tablero y datos extra), en lugar de mensajes que cada quien escribe distinto.
- **Lo que falta se ve.** Cada "No sé" queda registrado como dato faltante y baja la confianza, así coordinación sabe qué confirmar antes de decidir.
- **Cada decisión se puede revisar.** Queda guardado qué datos había, qué reglas se cumplieron, qué decidió coordinación y qué encontró el taller.

**Para mejorar con el tiempo**

El taller responde si cada alerta era correcta (sí, en parte o no). Con ese historial se puede medir cuántas alertas terminaron en una falla real y calibrar los pesos del motor con datos de Traxión, que hoy son supuestos del equipo.
## 7. Probar la demo

Entra a **[traxion-flota.vercel.app](https://traxion-flota.vercel.app/)**. El backend gratuito de Render se duerme si no se usa, así que la primera carga puede tardar alrededor de un minuto.

<p align="center"><img src="docs/capturas/inicio.png" alt="Pantalla de entrada con los números de prueba" width="100%"></p>

| Perfil | Número de empleado | Segundo dato | Qué probar |
|---|---|---|---|
| Operador | `40218` | Unidad `U-07` | Hacer un reporte en el chat |
| Coordinación | `10032` | Contraseña `demo1234` | Ver la flota, revisar U-07 y programarla en taller |
| Taller | `20511` | Contraseña `demo1234` | Registrar hallazgos y costos de U-07 |

**Caso del reto (unos 3 minutos)**

1. Entra como operador `40218` con la unidad `U-07` y toca **+ Nuevo reporte**.
2. Escribe *"tiene falla en frenos y vibra al frenar en la bajada"*. Cuando pregunte por las balatas, responde **No sé**.
3. El resultado es **Rojo · Intervenir · Inmediata** por la regla S-03, con confianza baja porque faltan el código exacto y la fecha de las balatas.
4. Entra como coordinación `10032`. U-07 aparece arriba por la regla de seguridad. Ábrela y prográmala en una bahía.
5. Entra como taller `20511`, abre la orden de U-07 y registra lo que encontraste.
6. Vuelve a coordinación, revisa el servicio y libera la unidad. Se reevalúa con el servicio nuevo.

## 8. Arquitectura y API

```mermaid
flowchart LR
    subgraph Vercel
        UI["React + Vite<br/>pantallas por perfil"]
    end
    subgraph Render
        API["Node.js + Express<br/>sesión y validación"]
        RULES["Motor de reglas<br/>rules/"]
        AGENT["Agente<br/>agent/ + Gemini"]
    end
    DB[("Supabase PostgreSQL<br/>o datos en memoria")]
    UI <-->|HTTPS / JSON| API
    API --> RULES
    API --> AGENT
    AGENT --> RULES
    API <--> DB
```

| Capa | Tecnología |
|---|---|
| Frontend | React 18, Vite, React Router, CSS con tokens (`styles/tokens.css`) |
| Backend | Node.js 22, Express, ES Modules |
| Motor de riesgo | Reglas en JavaScript puro, con pruebas en `node:test` |
| Asistente | Google Gemini con `@google/genai` |
| Datos | Supabase (PostgreSQL) o datos de prueba en memoria |
| Publicación | Vercel (frontend) y Render (backend) |

**Endpoints.** Todos menos `/health` y los de sesión piden token. El detalle y los cuerpos de cada uno están en [REQUERIMIENTOS 2.3](REQUERIMIENTOS.md).

| Método y ruta | Qué hace | Perfil |
|---|---|---|
| `GET /health` | Revisa que el backend esté vivo | público |
| `POST /api/sesion/identificar` | Dice qué perfil tiene un número de empleado | público |
| `POST /api/sesion` · `DELETE /api/sesion` | Inicia o cierra la sesión | público |
| `GET /api/unidades` | Flota ordenada por prioridad (acepta `?estado=`) | coordinación, taller |
| `GET /api/unidades/:id` | Detalle con evaluación, costo y reasignación | coordinación, taller, operador |
| `PATCH /api/unidades/:id` | Corrige datos de la unidad y la reevalúa | coordinación |
| `PATCH /api/unidades/:id/estado` | Cambia el estado de mantenimiento | coordinación, taller |
| `POST /api/unidades/:id/reasignar` | Confirma la reasignación de ruta | coordinación |
| `POST /api/unidades/:id/agenda` | Programa la unidad en una bahía del taller | coordinación |
| `GET /api/agenda` | Agenda del taller (acepta `?fecha=`) | coordinación, taller |
| `POST /api/unidades/:id/servicio` | El taller registra hallazgos y costos | taller |
| `POST /api/unidades/:id/liberar` · `.../regresar` | Libera la unidad o la regresa al taller | coordinación |
| `POST /api/evaluaciones` | Evalúa un reporte con datos estructurados | operador, coordinación |
| `POST /api/agente` | Un turno del chat con el asistente | operador, coordinación |

## 9. Estructura del proyecto

```text
traxion-flota/
├── frontend/
│   ├── public/flota_respaldo.json   # Flota para cuando el backend no responde
│   └── src/
│       ├── pages/                   # Una página por pantalla
│       ├── components/base/         # Layout, Boton, Tarjeta, Etiqueta, Campo, Modal
│       ├── lib/                     # niveles.js (semáforo), textos.js, rutas.js
│       ├── services/api.js          # Única forma de llamar al backend
│       └── styles/                  # tokens.css y estilos por pantalla
├── backend/
│   ├── src/
│   │   ├── rules/                   # Motor de reglas: riesgo, faltantes, costos, reasignación
│   │   ├── agent/                   # Agente: prompt, herramientas y plantilla
│   │   ├── services/                # Casos de uso (evaluar, taller, sesión...)
│   │   ├── routes/ y controllers/   # Endpoints de la API
│   │   ├── data/                    # Datos en memoria o Supabase
│   │   └── config/                  # Variables de entorno y costos
│   └── tests/                       # Pruebas del motor (T-01 a T-12)
├── supabase/                        # schema.sql y seed.sql
└── docs/                            # Reglas de riesgo, UX, guía visual y guías por tarea
```

## 10. Limitaciones

- **Datos ficticios.** La flota, los códigos de falla y los costos son de prueba, no de Traxión.
- **Pesos sin calibrar.** Los puntos y umbrales del motor son supuestos del equipo. Se calibrarían con el historial real de fallas.
- **S-02 busca palabras.** No entiende negaciones: "no hay humo" activa la regla. Es intencional, porque en seguridad preferimos una inspección de más.
- **Límite del plan gratis de Gemini.** Hay un número de peticiones por día, y cada turno del chat puede usar 2 o 3. Al llegar al límite, el chat avisa que el asistente no está disponible.
- **Reporte con botones sin IA pendiente.** Si Gemini falla antes de tener datos, todavía no aparece la captura con botones (RNF-07, [reglas 5.5](docs/reglas_de_riesgo.md#55-captura-con-botones-sin-llm)).
- **Historial del operador simulado.** "Reportes de la unidad" muestra datos de ejemplo de U-07, U-03 y U-11 hasta que exista el endpoint que lista reportes por unidad.
- **Lecturas desactualizadas.** El motor no detecta si la lectura de códigos es vieja, solo si existe.

## 11. Siguientes pasos

- Leer los códigos de falla y el kilometraje directo de la unidad (telemetría, OBD-II o J1939).
- Estimar ahorro económico ante acciones preventivas y correctivas con el empleo de la página.
- Medir la efectividad de las alertas con la respuesta del taller y calibrar los parámetros de las reglas de riesgo con datos reales.

---

<div align="center">

**MILLA · Anticipa. Opera. Avanza.**
Hackatón Bécalos Traxión Tech Challenge 2026

</div>
