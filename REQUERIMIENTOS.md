# Requerimientos del proyecto · v2.1

**Hackatón Bécalos Traxión Tech Challenge 2026**
**Eje 3 · Mantenimiento predictivo de flota**
**Nombre de la solución:** MILLA · Anticipa. Opera. Avanza.

Este documento junta lo que pide el reto, lo que decidimos agregar como equipo, el stack, la estructura del repo y la forma de trabajar. La v2 une las propuestas del equipo (REQUERIMIENTOS v1, FleetGuard, MILLA y el plan integrado). La base es la arquitectura con agente y motor de reglas, con el rigor de datos faltantes de FleetGuard, la narrativa de negocio de MILLA y los acuerdos de trabajo del plan integrado. Cada requerimiento tiene un ID para referenciarlo en issues, ramas, commits y en el README.

**Este archivo y `docs/reglas_de_riesgo.md` son los únicos documentos de referencia.** Los documentos anteriores ya quedaron integrados aquí y no se suben a `docs/`. Para una explicación con diagramas, ver `docs/guia_visual.md`.

**Tipo de flota de la demo.** Autobuses y vans de transporte de personal (datos ficticios). Encaja con el contexto del reto, donde Traxión opera la plataforma de movilidad de personas más grande de México, y explica por qué las reglas de seguridad pesan tanto.

Prioridades
- **Alta** — obligatorio, lo pide el reto o sin esto no hay demo
- **Media** — nuestro diferenciador, se hace si da tiempo
- **Baja** — se menciona como siguiente paso

---

## 0. Nota para asistentes de IA

Si eres una IA ayudando a alguien del equipo, lee esto antes de generar código o documentos.

- Este archivo y `docs/reglas_de_riesgo.md` (v2) son la fuente de verdad del proyecto. No inventes requerimientos, tablas ni reglas que no estén aquí.
- Stack fijo. React + Vite en el frontend, Node.js + Express en el backend, Supabase como base de datos, JavaScript con ES Modules (no TypeScript, no Python).
- **Costo cero.** No propongas servicios de paga ni nada que pida tarjeta de crédito.
- El LLM **nunca** calcula el riesgo. Puntaje, nivel, acción y urgencia salen del motor de reglas en `backend/src/rules/`. El LLM solo extrae datos del texto, pregunta lo que falta y explica el resultado.
- Todo lo que extrae el LLM se valida contra los catálogos antes de llegar al motor.
- Si el LLM falla, la app sigue funcionando solo con el motor de reglas y una explicación con plantilla.
- Un dato desconocido es `null`, nunca `0`. No saber no significa que la unidad esté sana.
- Verde no es una autorización de circulación ni significa que la unidad esté disponible. Es una prioridad de mantenimiento.
- No presentes una función simulada como si estuviera implementada, ni en la app ni en el README.
- Respeta la estructura de carpetas de la sección 7 y la arquitectura en capas (routes → controllers → services → rules).
- No te repitas (DRY). Antes de crear algo, busca si ya existe en la base compartida (sección 7). Si copias un bloque por segunda vez, conviértelo en función o componente.
- Commits con Conventional Commits y el ID del requerimiento, por ejemplo `feat(rules): agrega regla S-03 (RF-14)`.
- La llave `service_role` de Supabase y las llaves del LLM solo van en el backend, en `.env`. Nunca en el frontend ni en el repo.
- Textos de la interfaz en español de México.
- Entrega el jueves 10 de diciembre de 2026 a las 11:59 am. El código se congela a las 9 am. Prioriza lo de prioridad Alta.

---

## 1. Idea general

El operador no llena formularios, platica. MILLA deja que el operador reporte un problema en texto libre ("vibra al frenar en la bajada"), un agente de IA lo convierte en datos, un motor de reglas calcula el riesgo y el sistema le dice al coordinador qué hacer con la unidad, con su ruta y cuánto cuesta esperar.

La IA entiende y explica, pero **las reglas deciden**. Así el resultado siempre se puede justificar.

**La IA entiende y explica. Las reglas evalúan. Las personas autorizan.**

Frase del pitch: *"Hoy la flota impone la agenda. Con MILLA, el coordinador la recupera."*

Lo que MILLA no hace. No predice la fecha de una avería, no diagnostica un componente de forma definitiva y no certifica que una unidad puede circular. El puntaje es una prioridad, no una probabilidad de falla.

---

## 2. Stack

| Capa | Tecnología | Para qué |
|---|---|---|
| Frontend | React + Vite | Interfaz web (vista de flota con indicadores, detalle de unidad, chat) |
| Ruteo frontend | React Router | Navegación entre páginas |
| Backend | Node.js + Express (ES Modules) | API, motor de reglas y conexión con el LLM |
| Base de datos | Supabase (PostgreSQL) | Unidades, rutas, códigos de falla, reportes y evaluaciones |
| IA principal | Gemini API (Google AI Studio), modelo Flash, con function calling | Extraer datos del texto, preguntar faltantes y explicar |
| IA de respaldo | Explicación con plantilla (siempre). Groq solo si sobra tiempo | Si Gemini regresa 429, error o tarda más de 10 s |
| Pruebas | Test runner de Node (`node --test`) | Probar el motor de reglas sin configurar nada extra |
| Calidad de código | ESLint + Prettier | Mismo estilo para las tres |
| Deploy | Vercel (frontend) + Render (backend) | Link público de la solución |
| Wireframes | Canvas de diseño en Claude (alta fidelidad) | Pantallas y flujos de los tres perfiles. Las imágenes exportadas van a `docs/wireframes/` |
| Gestión | GitHub Projects | Tablero Kanban con los issues |

### 2.1 Costo cero

Todo el proyecto se hace sin pagar y sin meter tarjeta.

| Servicio | Plan | Cuidados |
|---|---|---|
| Gemini API | Capa gratuita de Google AI Studio | Límite bajo de peticiones por minuto. En la capa gratis Google puede usar los datos para mejorar sus productos, por eso solo usamos datos ficticios |
| Groq | Capa gratuita sin tarjeta (opcional) | Si se pasa del límite regresa error 429, no cobra |
| Supabase | Plan gratuito | Pausa proyectos con poca actividad durante una semana, no nos afecta en 3 días |
| Vercel | Plan Hobby | — |
| Render | Plan gratuito | El backend se "duerme" sin uso. Ping programado con GitHub Actions y mensaje de "despertando el servidor" en el frontend |
| GitHub | Repo público | GitHub Actions es gratis en repos públicos |

### 2.2 Manejo de la IA

- El backend intenta con Gemini. Si responde 429, error o pasan 10 segundos, usa la explicación con plantilla. Groq se agrega en medio solo si sobra tiempo.
- El agente tiene solo dos herramientas (function calling)
  - `obtener_unidad(unidad_id)` regresa los datos de la unidad y su última evaluación
  - `evaluar_unidad(unidad_id, datos_reporte)` corre el motor de reglas y regresa el objeto de resultado
- Las respuestas del agente usan el objeto de resultado del motor (`docs/reglas_de_riesgo.md`, sección 11). El LLM no puede cambiar nivel, acción ni urgencia.
- Los valores que extrae el LLM (sistema, síntoma, gravedad, condición) se validan contra los catálogos. Si no pasan, se descartan y el agente vuelve a preguntar.
- El LLM no asigna gravedad a un código. La gravedad siempre sale del catálogo `codigos_falla`. Si no hay código exacto, la gravedad es `desconocida`.
- Los prompts del sistema viven en `backend/src/agent/prompts.js`. Cada cambio importante a un prompt se anota en `BITACORA_IA.md`.

### 2.3 API mínima

| Método | Ruta | Qué hace |
|---|---|---|
| GET | `/health` | Responde `{ ok: true }`. Sirve para revisar el deploy y para el ping que despierta a Render |
| GET | `/api/unidades` | Flota con su evaluación actual, ya ordenada por prioridad (ver 3.4) |
| GET | `/api/unidades/:id` | Detalle de la unidad, su último reporte, su evaluación y los catálogos que necesita el frontend |
| PATCH | `/api/unidades/:id` | Corrige datos de la unidad desde la tarjeta editable. Valida y vuelve a evaluar |
| POST | `/api/evaluaciones` | Recibe datos estructurados (captura con botones), valida, corre el motor y guarda |
| POST | `/api/agente` | Procesa un turno del chat. Nunca decide el riesgo, llama al motor |
| POST | `/api/unidades/:id/reasignar` | Aplica la reasignación de ruta que el coordinador confirmó |
| PATCH | `/api/unidades/:id/estado` | Cambia el estado de seguimiento |
| POST | `/api/unidades/:id/servicio` | El taller registra el resultado de la inspección (RF-36) |
| POST | `/api/sesion/identificar` | Recibe el número de empleado y responde solo nombre y perfil. No dice si el número existe a quien pregunta muchas veces seguidas |
| POST | `/api/sesion` | Coordinación y taller: número y contraseña, inicia sesión con Supabase Auth y regresa el token. Operador: número y unidad, regresa un token que solo sirve para crear reportes de esa unidad durante el turno |
| DELETE | `/api/sesion` | Cierra la sesión |

Respuesta de `/api/agente`

```json
{
  "tipo": "pregunta | confirmacion | resultado | error",
  "mensaje": "texto para el usuario",
  "opciones": ["Hace menos de 6 meses", "Más de 6 meses", "No sé"],
  "datos_extraidos": { "sistema": "frenos", "sintoma": "vibración al frenar" },
  "resultado": { "...": "objeto del motor, solo cuando tipo es resultado" },
  "origen_explicacion": "ia | plantilla"
}
```

`GET /api/unidades` regresa la flota ya ordenada (reglas 10.1) y acepta `?estado=programada` para que el taller vea sus órdenes sin otro endpoint. Cada unidad trae

```json
{
  "id": "U-07",
  "tipo_unidad": "autobus",
  "ruta": { "id": "R-12", "nombre": "Ruta 12", "condicion": "sierra" },
  "estado_mantenimiento": "sin_accion",
  "costo_de_esperar": 63000,
  "evaluacion": { "...": "objeto de la sección 11 de docs/reglas_de_riesgo.md" }
}
```

`POST /api/agente` no guarda estado entre turnos: recibe `{ unidad_id, mensajes: [{ rol, texto }], datos_extraidos }` con el historial completo.

En el chat, el resultado del motor se muestra en una tarjeta aparte (semáforo, acción, urgencia, factores) y la explicación va debajo con la etiqueta "Explicación generada por IA" o "Explicación automática". Así se ve qué decidieron las reglas y qué redactó la IA. El operador ve la versión simplificada de la tarjeta (UX-15).

### 2.4 Contrato y fixtures

Antes de programar, las tres acuerdan el objeto de salida del motor (`docs/reglas_de_riesgo.md`, sección 11) y la respuesta de `/api/agente`. Con eso cada capa trabaja sin esperar a las otras.

- `backend/tests/fixtures/` tiene unidades de entrada para las pruebas T-01 a T-12
- `frontend/public/flota_respaldo.json` arranca escrito a mano con resultados de ejemplo. El frontend lo usa mientras no exista la API y después queda como respaldo sin conexión (RNF-10)
- `backend/src/agent/` usa resultados de ejemplo mientras el motor no esté listo

---

## 3. Requerimientos funcionales

### 3.1 Datos de la unidad

| ID | Requerimiento | Prioridad |
|---|---|---|
| RF-01 | El sistema guarda los datos de cada unidad (ID, tipo de unidad, marca, modelo, año, km totales, km desde el último servicio, intervalo de servicio en km, fecha del último servicio, fecha de la última lectura de códigos, eventos bruscos por 100 km, ruta asignada, estado de mantenimiento) en Supabase | Alta |
| RF-02 | El sistema tiene un catálogo de códigos de falla con su sistema afectado (frenos, motor, dirección, llantas, eléctrico) y su gravedad | Alta |
| RF-03 | El sistema tiene un catálogo de rutas con su condición de operación (ciudad, carretera, sierra, carga pesada). En una flota de personal, carga pesada es una ruta industrial con ocupación completa y paradas frecuentes | Alta |
| RF-04 | Existen 15 a 20 unidades simuladas en Supabase para la demo. Incluyen la unidad del caso del reto y unidades que reproducen T-01 a T-10 | Alta |
| RF-27 | El backend valida los datos antes de evaluar (km negativo, intervalo menor o igual a 0, valores fuera de catálogo) y responde con un mensaje claro | Alta |
| RF-28 | El detalle de la unidad tiene una tarjeta con sus datos que se puede editar. Funciona como el formulario de datos que pide el brief y permite corregir un dato mal capturado | Alta |

### 3.2 Agente conversacional

| ID | Requerimiento | Prioridad |
|---|---|---|
| RF-05 | El operador o coordinador puede describir un problema en texto libre | Alta |
| RF-06 | El agente convierte el texto libre en datos estructurados (sistema, síntoma, condición) y confirma lo que entendió antes de evaluar | Alta |
| RF-07 | El agente detecta qué datos faltan para decidir y los pregunta, uno o dos a la vez | Alta |
| RF-08 | Si el usuario no tiene el dato, el agente da una recomendación igual pero indica que la confianza es menor | Alta |
| RF-09 | El agente explica en lenguaje sencillo por qué llegó a esa recomendación | Alta |
| RF-10 | El agente no calcula el riesgo por su cuenta, llama a las funciones del motor de reglas | Alta |
| RF-11 | Cada reporte y su conversación se guardan en Supabase. Sin esto la tabla de flota no puede reflejar lo que reportó el operador | Alta |

### 3.3 Motor de reglas y riesgo

El detalle completo está en `docs/reglas_de_riesgo.md` v2. Resumen rápido
- Primero se valida la entrada y se revisan las reglas de seguridad. Un código crítico en frenos o dirección (S-01), un reporte de peligro inmediato (S-02), o un código en frenos o dirección con síntoma del mismo sistema (S-03) dan rojo directo
- Luego se calculan faltantes y confianza. Si falta un dato mínimo, la confianza es baja
- Puntaje base por kilometraje relativo al intervalo de cada unidad, códigos de falla, síntomas, historial, hábitos de conducción y antigüedad
- Un dato desconocido nunca baja el riesgo. Km desconocido suma como servicio muy vencido, ruta desconocida usa ×1.3, gravedad desconocida en frenos o dirección cuenta como alta
- Si no hay lectura de códigos, eso no significa "sin fallas". Cuenta como dato mínimo faltante
- Multiplicador por ruta (ciudad ×1.0, carretera ×1.1, sierra ×1.3, carga pesada ×1.3), tope de 100
- 0 a 39 verde mantener, 40 a 69 amarillo revisar, 70 a 100 rojo intervenir
- Reglas de piso. Servicio vencido o confianza baja nunca dan verde
- Siempre sale una de las tres acciones. Lo incompleto se muestra como confianza y faltantes

| ID | Requerimiento | Prioridad |
|---|---|---|
| RF-12 | El sistema calcula un puntaje de riesgo con reglas documentadas en `docs/reglas_de_riesgo.md` | Alta |
| RF-13 | El puntaje considera km desde el servicio relativo al intervalo, códigos de falla, síntomas reportados y condición de la ruta | Alta |
| RF-14 | El sistema clasifica el resultado en tres niveles (verde, amarillo, rojo) y aplica reglas de seguridad y de piso | Alta |
| RF-15 | Cada nivel tiene una acción sugerida (mantener, revisar, intervenir) y una urgencia | Alta |
| RF-16 | El sistema muestra qué señal pesó más, qué datos faltan, qué supuestos usó y, si aplica, qué regla de piso subió el nivel ("Verde 39 → Revisar por F-02") | Alta |
| RF-17 | El caso del reto (82,000 km, falla en frenos, vibración en sierra) da "intervenir" con urgencia inmediata, tanto con código conocido (T-01) como escrito tal cual en el brief sin código (T-09) | Alta |
| RF-18 | Cada evaluación se guarda en Supabase con fecha, versión de reglas y el objeto de resultado completo | Alta |

### 3.4 Vista de flota

| ID | Requerimiento | Prioridad |
|---|---|---|
| RF-19 | Hay una tabla con todas las unidades ordenadas por prioridad. Primero las que activaron una regla de seguridad, luego por nivel (rojo, amarillo, verde), luego por puntaje de mayor a menor y, en empate, primero las de confianza baja | Alta |
| RF-20 | Cada fila muestra el semáforo con texto, la acción sugerida, la urgencia y si la confianza es baja | Alta |
| RF-21 | Al dar clic en una unidad se abre su detalle con la tarjeta de datos, el resultado y el chat del agente | Alta |
| RF-22 | Se puede filtrar la tabla por nivel de riesgo | Media |
| RF-29 | Arriba de la tabla hay tarjetas con unidades por nivel, unidades en riesgo en rutas exigentes, evaluaciones con confianza baja y exposición de la flota (costo si las fallas ocurren) | Media |

### 3.5 Diferenciadores

| ID | Requerimiento | Prioridad |
|---|---|---|
| RF-23 | El sistema muestra el costo de esperar por unidad (preventivo hoy contra correctivo con grúa y días parada si falla), con costos ficticios marcados como tales | Media |
| RF-24 | Si una unidad en rojo tiene asignada una ruta exigente, el sistema sugiere cambiarla por una unidad verde de ciudad del mismo tipo (autobús por autobús, van por van) que siga en verde con la nueva ruta. Nunca se manda la unidad roja a otra ruta, queda fuera de operación hasta la inspección. El coordinador confirma el cambio | Media |
| RF-30 | Cada unidad tiene un estado de seguimiento (sin acción, pendiente, programada, en taller, liberada). Cambiar el estado no borra la alerta. Liberar la unidad registra el servicio y la vuelve a evaluar | Media |
| RF-36 | El taller registra el resultado de la inspección: código confirmado, si la alerta fue correcta (sí, en parte, no), hallazgos extra y costo real. Coordinación lo ve antes de liberar. Es el primer dato para medir la efectividad de las alertas | Media |
| RF-25 | El sistema propone una agenda de taller para la semana según urgencia y capacidad del taller | Baja |
| RF-26 | Un script genera telemetría simulada y la sube a Supabase | Baja |


### 3.6 Acceso y usuarios

| ID | Requerimiento | Prioridad |
|---|---|---|
| RF-31 | Todos entran con su número de empleado en un solo campo. MILLA sabe el perfil por ese número: a coordinación y taller les pide contraseña, al operador no. Nadie elige su perfil | Media |
| RF-32 | El operador, después de su número, escribe o escanea la unidad y entra directo al reporte. El QR pegado en la unidad abre esta misma pantalla con la unidad ya puesta | Media |
| RF-33 | Cada reporte, decisión, reasignación y registro de taller guarda quién lo hizo | Media |
| RF-34 | La pantalla de inicio muestra números de prueba (operador, coordinación y taller) para que el jurado entre sin escribir | Alta |
| RF-35 | Si el operador reporta una unidad que no tiene asignada hoy según el rol de turnos, el reporte llega a coordinación marcado como "sin turno asignado" para que lo confirme | Baja |

El inicio de sesión usa Supabase Auth (gratis) y pasa por el backend, igual que todo lo demás. El frontend nunca habla directo con Supabase. Los perfiles se crean a mano en Supabase para la demo, no hay registro ni recuperación de contraseña dentro de la app.

**Flujo de acceso**

1. La persona escribe su número de empleado y da Continuar. El backend responde con su nombre y perfil.
2. Si es coordinación o taller, pide contraseña. Con la contraseña correcta entra a Flota o a Órdenes de hoy.
3. Si es operador, pide la unidad (escrita o con el QR pegado en la unidad). Entra directo a Nuevo reporte. No pide contraseña.
4. Si el número no existe, el mensaje es "No encontramos ese número. Revisa tu gafete o pregunta a tu coordinador". Nunca dice qué perfil tendría.
5. "No soy yo" regresa al paso 1 y borra lo que se escribió.

**Por qué el número de empleado y qué tan seguro es**

- Todos lo tienen (viene en el gafete), no hace falta correo y es un solo campo para los tres perfiles.
- El número no es secreto. Por eso solo identifica, y lo que importa es lo que cada perfil puede hacer después (RNF-11).
- El operador sin contraseña solo puede crear reportes. Un reporte nunca decide nada: pasa por las reglas y luego por coordinación. Lo peor que puede pasar con un reporte falso es una revisión de más.
- Todo lo que cambia el estado de una unidad (programar, reasignar, liberar, registrar costos) pide sesión con contraseña.

---

## 4. Requerimientos de experiencia de usuario

Aplicamos lo que vimos en Modelado Centrado en la Experiencia de Usuario. Todo se documenta en `docs/ux.md`.

### 4.0 Metodologías de diseño

| Metodología | Cómo la usamos |
|---|---|
| **Design Thinking** | Base del proceso. Empatizar (personas), definir (problema y journey map), idear (reglas y flujo del agente), prototipar (wireframes y app), probar (heurísticas y casos de prueba) |
| **Diseño Centrado en el Usuario (ISO 9241-210)** | Las decisiones de interfaz se justifican por el contexto del operador y del coordinador |
| **Agile UX / Lean UX** | Ciclos cortos dentro del sprint de día y medio. Prototipo rápido, revisar y corregir |
| **Double Diamond** | Solo como diagrama en la presentación para mostrar el proceso |

En la presentación lo resumimos como "Design Thinking con enfoque centrado en el usuario, en ciclos cortos de Agile UX".

Los wireframes se hicieron en alta fidelidad en un canvas de diseño, con los flujos de coordinación, operador y taller, los estados de error y el plan B sin IA. Se exportan como imagen a `docs/wireframes/`. Para programar, la prioridad es Flota, Detalle de unidad (incluida una unidad en Revisar) y Reportar. Las demás pantallas siguen el orden de recorte (8.7).

### 4.1 Usuarios

| ID | Requerimiento | Prioridad |
|---|---|---|
| UX-01 | Definir dos perfiles de usuario (personas). El **operador**, que reporta desde el celular con la unidad detenida o al terminar su turno, nunca manejando. El **coordinador de mantenimiento**, que decide qué unidad entra al taller y tiene que justificarlo | Alta |
| UX-02 | Hacer un journey map corto de cómo es hoy (falla en carretera, grúa, taller no planeado) y cómo sería con MILLA (reporte, alerta, cita programada, unidad liberada) | Alta |
| UX-03 | Si alguien del equipo conoce a un chofer, hacer una mini entrevista de 5 minutos para validar a la persona del operador | Media |

### 4.2 Diseño

| ID | Requerimiento | Origen en la clase | Prioridad |
|---|---|---|---|
| UX-04 | Wireframes de la vista de flota, del detalle de unidad y del reporte del operador, antes de programar el frontend | Wireframes | Alta |
| UX-05 | El agente pregunta máximo uno o dos datos a la vez y ofrece botones de respuesta rápida | Carga cognitiva | Alta |
| UX-06 | El semáforo usa colores y además texto (Mantener, Revisar, Intervenir), para que se entienda sin depender solo del color | Modelos mentales, accesibilidad | Alta |
| UX-07 | El sistema siempre explica por qué decidió, no solo qué decidió, y dice qué datos faltan | Panal de Morville (creíble) | Alta |
| UX-08 | Los botones de acción (Programar en taller, Reasignar ruta, Liberar unidad) se ven claramente como botones y el nivel rojo se percibe urgente | Affordances | Media |
| UX-09 | La pantalla del operador se adapta a celular con CSS responsivo (columnas que se apilan, botones de al menos 44 px). Los wireframes están en escritorio y no hay maqueta móvil aparte | Diseño centrado en el usuario | Media |
| UX-15 | El operador ve el resultado simplificado (semáforo, acción, urgencia y el aviso de `reglas_de_riesgo.md` 10.2), sin puntaje ni reglas. Ningún aviso dice "puedes salir" | Modelos mentales | Alta |

### 4.3 Evaluación de usabilidad

| ID | Requerimiento | Prioridad |
|---|---|---|
| UX-10 | Revisar el prototipo con al menos 4 heurísticas de Nielsen y anotar qué se corrigió | Media |
| UX-11 | Heurística 1, visibilidad del estado del sistema. Mostrar cuando el agente está analizando y cuando el servidor está despertando | Media |
| UX-12 | Heurística 3, control y libertad del usuario. Se puede corregir un dato mal capturado desde la tarjeta de datos | Media |
| UX-13 | Heurística 6, reconocer antes que recordar. Opciones en botones en vez de escribir todo | Media |
| UX-14 | Heurística 9, ayudar a reconocer y recuperarse de errores. Mensajes claros si falla el agente, la conexión o la validación | Media |

---

## 5. Requerimientos no funcionales

| ID | Requerimiento | Prioridad |
|---|---|---|
| RNF-01 | La solución está desplegada y se puede usar desde un link público | Alta |
| RNF-02 | El código está en un repo público de GitHub | Alta |
| RNF-03 | Las llaves (LLM y Supabase) no se suben al repo. Se usa `.env` y hay un `.env.example` | Alta |
| RNF-04 | La llave `service_role` de Supabase solo se usa en el backend. El frontend no se conecta directo a Supabase, todo pasa por el backend | Alta |
| RNF-05 | Las tablas de Supabase tienen Row Level Security activado sin políticas públicas (el backend usa `service_role`, que se salta RLS) | Alta |
| RNF-06 | El agente responde en menos de 10 segundos en condiciones normales | Media |
| RNF-07 | Si el LLM falla, el motor de reglas sigue funcionando. El usuario captura sistema, síntoma, falla en tablero y señales de peligro con botones (`reglas_de_riesgo.md` 5.5) y ve el resultado con una explicación de plantilla | Alta |
| RNF-08 | El motor de reglas tiene pruebas automáticas con los casos T-01 a T-12 | Alta |
| RNF-09 | El código pasa ESLint y está formateado con Prettier | Media |
| RNF-10 | Si el backend no responde, el frontend muestra la flota desde un respaldo estático (`frontend/public/flota_respaldo.json`, generado con el motor) y avisa que es una vista sin conexión | Media |
| RNF-11 | El backend revisa el perfil en cada ruta, no el frontend. Operador: solo `POST /api/agente` y `POST /api/evaluaciones` de su unidad. Taller: además registra resultado y costos de sus órdenes. Coordinación: todo lo demás. Una ruta sin permiso responde 403 | Alta |
| RNF-12 | Inicio de sesión con límite de intentos (el de Supabase Auth), contraseña de al menos 8 caracteres y sesión que caduca a las 12 horas. El token del operador caduca al terminar el turno | Media |
| RNF-13 | Los números de prueba de la pantalla de inicio solo aparecen si `VITE_DEMO=true`. En producción no se muestran | Alta |

---

## 6. Base de datos (Supabase)

Base ligera, solo lo necesario.

| Tabla | Campos principales | Relación |
|---|---|---|
| `rutas` | id, nombre, condicion | — |
| `codigos_falla` | codigo, sistema, descripcion, gravedad | — |
| `unidades` | id, tipo_unidad (`autobus`, `van`), marca, modelo, anio, km_totales, km_desde_servicio, intervalo_servicio_km, fecha_ultimo_servicio, fecha_lectura_codigos, eventos_bruscos_100km, ruta_id, estado_mantenimiento, cubre_ruta_de | `ruta_id` → `rutas.id` |
| `unidad_codigos` | id, unidad_id, codigo, fecha_detectado, activo | `unidad_id` → `unidades.id`, `codigo` → `codigos_falla.codigo` |
| `reportes` | id, unidad_id, numero_empleado, canal (`chat`, `botones`), texto_original, datos_extraidos (jsonb), conversacion (jsonb), fecha | `unidad_id` → `unidades.id` |
| `evaluaciones` | id, unidad_id, reporte_id, decidido_por, puntaje, nivel, accion, urgencia_nivel, confianza, version_reglas, resultado (jsonb), fecha | `unidad_id` → `unidades.id`, `reporte_id` → `reportes.id` |
| `empleados` | numero_empleado, nombre, rol (`operador`, `coordinacion`, `taller`), auth_id (solo coordinación y taller) | `auth_id` → `auth.users.id` |
| `agenda_taller` | id, unidad_id, evaluacion_id, fecha_programada, bahia, indicaciones, estado | `unidad_id` → `unidades.id`. Guarda la cita cuando coordinación programa (RF-30). La propuesta automática de la semana es RF-25 |
| `servicios` | id, unidad_id, evaluacion_id, numero_empleado, codigo_confirmado, alerta_correcta (`si`, `en_parte`, `no`), hallazgos, costos (jsonb: concepto y monto), costo_real, fecha | `unidad_id` → `unidades.id`, `evaluacion_id` → `evaluaciones.id` (RF-36) |

`evaluaciones.decidido_por` guarda el número de empleado de quien disparó la evaluación (operador, coordinación o el sistema al liberar).

Los campos que se pueden desconocer (`km_desde_servicio`, `intervalo_servicio_km`, `fecha_lectura_codigos`, `eventos_bruscos_100km`, `ruta_id`) aceptan `null`. Nunca se guarda `0` para decir "no sé".

`fecha_lectura_codigos` distingue dos casos que se ven iguales. Si tiene fecha y la unidad no tiene códigos activos, es "ninguno confirmado". Si está en `null`, no sabemos si tiene códigos.

El script SQL para crear las tablas, activar RLS y cargar los datos de prueba va en `supabase/`.

---

## 7. Estructura del repo

Arquitectura en capas. Las rutas solo reciben la petición, los controladores coordinan, los servicios hablan con Supabase y el motor de reglas no depende de nada externo (ni de Express ni de Supabase ni del LLM), por eso se puede probar solo.

Dirección de las dependencias: `routes → middlewares → controllers → agent → services → rules`. Nada importa hacia atrás, y `rules/` no importa nada fuera de `rules/`. Todo lo que se calcula (riesgo, costo de esperar, candidata para reasignar) es una función pura en `rules/`. Los servicios solo leen y escriben datos.

**No te repitas (DRY).** Antes de crear algo, busca si ya existe. Cada cosa vive en un solo lugar

| Qué | Dónde vive | No hagas |
|---|---|---|
| Colores, tipografía, radios, espacios | `frontend/src/styles/tokens.css` | Escribir un hex suelto en un componente |
| Botón, tarjeta, etiqueta, campo, layout con menú y pie | `frontend/src/components/base/` | Copiar el estilo de un botón a otro componente |
| Color y texto por nivel, aviso al operador por urgencia | `frontend/src/lib/niveles.js` | Repetir `if (nivel === 'rojo')` en cada pantalla |
| Nombres para mostrar (sistemas, faltantes, estados, reglas) | `frontend/src/lib/textos.js` | Escribir "Último cambio de balatas" en cada componente |
| Llamadas al backend, token y tiempo límite | `frontend/src/services/api.js` | Usar `fetch` directo en una página |
| Cálculo de riesgo, costo y reasignación | `backend/src/rules/` | Calcular algo del riesgo en un controlador o en el frontend |
| Orden de la tabla de flota | El backend (`GET /api/unidades` ya viene ordenado) | Volver a ordenar en el frontend |
| Errores del backend | `backend/src/utils/errores.js` y `middlewares/errores.js` | `res.status(500).json(...)` a mano en cada ruta |
| Datos de prueba | `backend/src/data/semilla.js` (de ahí salen la base en memoria, `seed.sql` y `flota_respaldo.json`) | Escribir las unidades a mano en otro archivo |
| Lectura y escritura de datos | `backend/src/data/` (`FUENTE_DATOS=memoria` o `supabase`, misma interfaz) | Usar el cliente de Supabase fuera de `data/supabase.js` |
| Pesos, umbrales, catálogos y palabras de S-02 | `backend/src/rules/config.js` | Números mágicos en `riesgo.js` |

```
traxion-flota/
├── README.md
├── REQUERIMIENTOS.md
├── BITACORA_IA.md
├── CONTRIBUTING.md            # cómo trabajamos (ramas, commits, PR)
├── .gitignore
├── .prettierrc                # un solo formato para backend y frontend
├── .github/
│   ├── pull_request_template.md
│   ├── ISSUE_TEMPLATE/requerimiento.md
│   └── workflows/
│       ├── despertar-backend.yml  # ping a Render cada 10 min (secreto BACKEND_URL)
│       └── pruebas.yml            # npm test del backend en cada PR
│
├── docs/
│   ├── reglas_de_riesgo.md
│   ├── guia_visual.md
│   ├── ux.md
│   ├── arquitectura.png
│   ├── tareas/                # una guía por tarea para pasarle a la IA
│   └── wireframes/
│
├── supabase/
│   ├── schema.sql             # tablas y RLS, se corre una vez en el SQL Editor
│   └── seed.sql               # generado con npm run seed, no se edita a mano
│
├── backend/
│   ├── package.json           # scripts dev, start, test, lint, seed, respaldo
│   ├── eslint.config.js
│   ├── .env.example
│   ├── scripts/               # generar_seed.js y generar_respaldo.js, ambos desde data/semilla.js
│   ├── src/
│   │   ├── server.js
│   │   ├── app.js             # CORS, /health, rutas y manejo de errores
│   │   ├── config/            # env.js, supabase.js, costos.json
│   │   ├── routes/            # sesion, unidades, evaluaciones, agente
│   │   ├── middlewares/       # auth.js (RNF-11), errores.js
│   │   ├── controllers/       # sesion, unidades, evaluaciones, agente
│   │   ├── agent/             # agente.js, herramientas.js, prompts.js, plantilla.js
│   │   ├── services/          # sesion, unidades, evaluaciones, reasignacion, taller
│   │   ├── data/              # semilla.js (datos de prueba), memoria.js, supabase.js, index.js
│   │   ├── rules/             # config, validacion, faltantes, riesgo, botones, costos, reasignacion
│   │   └── utils/errores.js   # ErrorApp y manejar() para no repetir try/catch
│   └── tests/
│       ├── fixtures/unidades.js  # entradas de T-01 a T-12
│       └── riesgo.test.js     # T-01 a T-12 y el caso con botones
│
└── frontend/
    ├── package.json
    ├── eslint.config.js
    ├── vite.config.js
    ├── vercel.json            # todas las rutas a index.html
    ├── .env.example           # VITE_API_URL y VITE_DEMO
    ├── index.html
    ├── public/flota_respaldo.json
    └── src/
        ├── main.jsx
        ├── App.jsx            # rutas
        ├── styles/            # tokens.css, base.css, componentes.css, unidad.css
        ├── lib/niveles.js     # color y texto por nivel, urgencia corta, aviso al operador
        ├── lib/textos.js      # nombres de sistemas, datos faltantes, estados, reglas y rutas
        ├── services/api.js    # único cliente del backend
        ├── hooks/             # useSesion.js, useUnidades.js
        ├── components/
        │   ├── base/          # Layout, Boton, Tarjeta, Etiqueta, Campo
        │   ├── unidad/        # EstadoSistemas, DesglosePuntaje, FaltaConfirmar, CostoEsperar
        │   ├── Semaforo.jsx
        │   ├── Indicadores.jsx, TablaFlota.jsx, TarjetaDatos.jsx, Resultado.jsx
        │   ├── Chat.jsx, RespuestasRapidas.jsx, CapturaBotones.jsx
        │   └── TarjetaAccion.jsx, AvisoServidor.jsx
        └── pages/             # Inicio, Flota, Unidad, Reportar, Taller
```

Qué cambió contra la v2 y por qué

- Se agregaron `sesion.*` y `middlewares/auth.js`. La API ya tenía `/api/sesion` y RNF-11 pide revisar el perfil en el backend, pero no había dónde ponerlo.
- El costo de esperar y la elección de candidata pasaron de `services/` a `rules/` como funciones puras, para probarlas sin Supabase.
- `scripts/` pasó a `backend/scripts/`. En la raíz no hay `package.json`.
- Se agregó `backend/src/data/`. Con `FUENTE_DATOS=memoria` (por defecto) el backend funciona sin llaves usando `semilla.js`, y se reinicia limpio cada vez que arranca. Con `FUENTE_DATOS=supabase` usa la base real. Los services no saben cuál es.
- `unidades` tiene `datos_extra` (jsonb) para los datos por sistema de reglas 5.2 (balatas, aceite, presión, etc.).
- El objeto del motor incluye `sistema_principal` (sistema del factor principal) para calcular el costo de esperar (reglas 13.1).
- Detalle de unidad: `components/unidad/` (EstadoSistemas, DesglosePuntaje, FaltaConfirmar, CostoEsperar), `TarjetaDatos` y `TarjetaAccion`. API: `PATCH /api/unidades/:id`, `PATCH /:id/estado` y `POST /:id/reasignar`. El detalle trae `costo` (desglose de 13.1) y `reasignacion` (candidatas de 13.2). `liberada` y `POST /:id/servicio` siguen pendientes.
- Los tokens de sesión se firman con `SESION_SECRETO` en el backend. La contraseña de demo de coordinación y taller es `SESION_CONTRASENA_DEMO`. Supabase Auth queda como siguiente paso.
- El frontend suma las páginas `Inicio`, `Reportar` y `Taller`, la base compartida (`components/base/`, `lib/niveles.js`, `styles/tokens.css`) y los componentes `CapturaBotones` y `AvisoServidor`.
- `frontend/.env.example` incluye `VITE_DEMO` (RNF-13).
- `docs/tareas/` con una guía por tarea para que la IA de cada quien siga las mismas reglas.
- Pruebas: solo `riesgo.test.js` (RNF-08) y un workflow que la corre en cada PR. No hay pruebas de frontend: en un hackatón no compensan.

---

## 8. Metodología de trabajo

### 8.1 Marco ágil

Trabajamos con **Kanban en GitHub Projects**, con un sprint corto de un día y medio, como en Agile UX.

Columnas del tablero
- Por hacer
- En progreso
- En revisión
- Hecho

Cada requerimiento de este documento es un issue con su ID en el título, por ejemplo `RF-12 Motor de reglas`. Cada issue tiene responsable y prioridad.

### 8.2 Ramas (GitHub Flow)

- `main` siempre funciona y es lo que se despliega. Nadie sube directo a `main`.
- Cada issue tiene su rama, por ejemplo `feat/RF-12-motor-reglas`, `fix/RF-19-orden-tabla` o `docs/UX-01-personas`.
- Para juntar cambios se abre un Pull Request y otra persona del equipo lo revisa antes de hacer merge.

### 8.3 Commits (Conventional Commits)

```
feat(rules): agrega regla S-03 de frenos con síntoma (RF-14)
fix(frontend): corrige color del semáforo amarillo (UX-06)
docs(readme): agrega sección de limitaciones
test(rules): agrega caso literal del reto T-09 (RF-17)
```

Tipos que usamos: `feat`, `fix`, `docs`, `test`, `refactor`, `style`, `chore`.

### 8.4 Definición de terminado

Un issue pasa a Hecho cuando
- El código funciona en local y en el deploy
- Pasa ESLint y las pruebas
- Tiene PR revisado por otra persona
- Si cambió una regla, se actualizó `docs/reglas_de_riesgo.md`, `config.js` y las pruebas
- Si se usó IA para resolverlo y hubo que corregir el prompt, se anotó en `BITACORA_IA.md`

### 8.5 Reparto

| Persona | Responsable de |
|---|---|
| 1 · Backend y datos | `backend/src/rules`, `services`, `middlewares`, endpoints, `supabase/`, pruebas, `backend/scripts/` |
| 2 · Agente de IA | `backend/src/agent`, prompts, plantilla de respaldo, `rules/botones.js` con su prueba, `BITACORA_IA.md` |
| 3 · Frontend y UX | `frontend/`, `docs/ux.md`, wireframes, deploy, ping de Render |
| Las tres | README y presentación |

Hoy en la noche las tres acuerdan el objeto de salida del motor (`docs/reglas_de_riesgo.md`, sección 11). Es el contrato que une backend, agente y frontend. Mientras el motor no esté listo, frontend y agente trabajan con ese objeto escrito a mano.

### 8.6 Plan por día

| Cuándo | Qué tiene que quedar funcionando |
|---|---|
| Martes noche | Una sola fuente de verdad (esta v2). Registrar equipo. Schema y seed en Supabase. Wireframes. Issues en el tablero. Deploy de "hola mundo" en Vercel y Render |
| Miércoles hasta las 2 pm | Motor con T-01 a T-12 pasando. Endpoints. Vista de flota con semáforo y texto. Detalle con tarjeta de datos, factores y faltantes. **Esto es lo mínimo que tiene que funcionar sí o sí** |
| Miércoles tarde | Agente con Gemini (extraer, confirmar, preguntar con botones, explicar). Plantilla de respaldo. Dudas a las 6:30 pm |
| **Miércoles 4:30 pm · punto de corte** | Si el caso del reto no funciona de punta a punta en el deploy (reportar, evaluar, ver la tabla actualizada), se cancelan todos los diferenciadores y la noche se dedica solo a eso |
| Miércoles noche | Costo de esperar, indicadores, reasignación, estado de seguimiento. Revisión con heurísticas. Respaldo estático |
| Jueves antes de las 9 am | **Se congela el código.** Después solo README y bitácora |
| Jueves 11 am | Entrega por formulario (no esperar a las 11:58) |

### 8.7 Orden de recorte

Si no da el tiempo, se quita en este orden
1. RF-26 telemetría simulada
2. RF-25 agenda semanal
3. RF-31 contraseñas reales (se queda la pantalla de inicio con los números de prueba)
4. Groq como segundo LLM
5. RF-22 filtro de la tabla
6. RF-36 resultado del taller (y la página Taller)
7. RNF-10 respaldo estático
8. RF-30 estado de seguimiento

Nunca se recorta el motor de reglas, sus pruebas, la plantilla de respaldo ni el deploy.

---

## 9. Entregables

| ID | Entregable | Ubicación | Prioridad |
|---|---|---|---|
| E-01 | README con problema, para quién es, cómo funciona, cómo probarla, impacto esperado y limitaciones | `README.md` | Alta |
| E-02 | Bitácora de IA con 3 prompts reales y qué se corrigió en cada uno | `BITACORA_IA.md` | Alta |
| E-03 | ~~Documento ejecutivo~~: no se pide en esta edición. Problema, impacto, limitaciones y siguientes pasos van en el README | — | — |
| E-04 | Tabla de reglas de riesgo y justificación de umbrales | `docs/reglas_de_riesgo.md` | Alta |
| E-05 | Documento de UX con personas, journey map, wireframes y revisión de heurísticas | `docs/ux.md` | Alta |
| E-06 | Diagrama de arquitectura | `docs/arquitectura.png` | Media |
| E-07 | Link a la solución desplegada | README y formulario | Alta |
| E-08 | Formulario de entrega llenado | Typeform | Alta |

El README empieza con una sección "Cómo probar en 1 minuto", para que el jurado lo encuentre sin buscar:

- Link de la app
- Números de prueba: 40218 operador, 10032 coordinación, 20511 taller. Contraseña de demo `demo1234`
- Caso del reto: entrar como 40218, unidad U-07, escribir "tiene falla en frenos y vibra al frenar en la bajada" y responder "No sé" a las balatas. Luego entrar como 10032 y ver que U-07 sale primero por la regla S-03

Lo mismo va en el campo de comentarios del formulario de entrega.

En limitaciones del README va: "El número de empleado no es secreto. Por eso el operador sin contraseña solo puede crear reportes, nunca decidir. Todo lo que cambia una unidad pide contraseña."

### 9.1 Guion de demo (3 a 5 minutos)

1. **Problema.** Hoy la flota impone la agenda. Falla en carretera, grúa, taller no planeado
2. **Flota.** Indicadores y tabla priorizada. Una unidad con regla de seguridad sale arriba aunque su puntaje sea menor
3. **Reporte del operador.** Abrir la unidad del caso, escribir "tiene falla en frenos y vibra al frenar en la bajada". El agente confirma lo que entendió y pregunta la fecha de balatas. Responder "No sé"
4. **Resultado.** Intervenir, urgencia inmediata por S-03, factores, faltantes y confianza baja. Señalar que la tarjeta del resultado viene de las reglas y la explicación de la IA
5. **No saber no es estar sano.** Mostrar una unidad sin datos que sale en revisar y no en mantener
6. **Negocio.** Costo de esperar y reasignación de ruta confirmada por el coordinador
7. **Cierre.** Impacto esperado, limitaciones y siguientes pasos

---

## 10. Fuera de alcance

Esto no lo vamos a hacer en esta versión y va en limitaciones del README.

- Conexión con telemetría real de Traxión
- Modelos de machine learning entrenados con datos históricos
- Registro de usuarios, recuperación de contraseña y permisos más finos que coordinación, taller y operador
- Órdenes de trabajo completas, asignación de técnicos, refacciones e inventario. El taller solo registra el resultado de la inspección y el costo real (RF-36)
- Horas de motor e historial por marca y modelo
- Entrevistas formales con operadores y coordinadores reales (las personas se basan en supuestos)

Siguientes pasos que mencionamos en el README y el pitch
- Medir la efectividad de las alertas (cuántas terminaron en falla real, cuántas fueron falsas alarmas, cuántas fallas no se detectaron) y con eso calibrar los pesos
- Intervalos y pesos por marca, modelo y tipo de operación
- Integrar la telemetría que Traxión ya tenga mediante su API
- Reporte del operador por voz
- Inicio de sesión con la cuenta de la empresa para coordinación y taller, y número con PIN o gafete para operadores, revisado contra el rol de turnos

---

## 11. Fechas

| Fecha | Qué |
|---|---|
| Martes 8 | Definir reglas, base de datos, wireframes y repartir tareas |
| Miércoles 9, 6:30 pm | Sesión de dudas |
| Miércoles 9, 11:59 pm | Límite para registrar el equipo |
| Jueves 10, 9:00 am | Congelamos el código (fecha interna) |
| Jueves 10, 11:59 am | Límite de entrega |
| Jueves 10, 6:30 pm | Presentación de finalistas |

---

## 12. Criterios de evaluación

| Criterio | Peso | Qué lo cubre |
|---|---|---|
| Problema y diseño | 40% | RF-05 a RF-17, RF-27, RF-28, UX-01 a UX-09, E-04, E-05 |
| Ejecución y proceso | 30% | RF-19 a RF-22, RNF-01 a RNF-10, metodología (sección 8), E-02 |
| Impacto y presentación | 30% | RF-23, RF-24, RF-29, RF-30, RF-36, E-01 |

---

## 13. Riesgos del proyecto

| Riesgo | Qué pasaría | Cómo lo evitamos |
|---|---|---|
| Querer hacer todo | Llegamos al jueves con todo al 70% | Orden de recorte (8.7) y código congelado a las 9 am |
| Gemini da 429 o tarda | El chat se queda colgado en la demo | Tiempo límite de 10 s y explicación con plantilla |
| Render dormido | El jurado abre el link y no carga | Ping con GitHub Actions, mensaje de "despertando" y respaldo estático |
| El agente no entiende el caso del reto | Sale amarillo en lugar de intervenir | Regla S-03, gravedad desconocida cuenta como alta y prueba T-09 |
| Cada quien trabaja con un diseño distinto | Medio día perdido integrando | Esta v2.1 como única fuente de verdad, objeto de salida acordado hoy y fixtures compartidos |
| Documentos que se contradicen | El jurado nota que el README dice una cosa y las reglas otra | Solo REQUERIMIENTOS y reglas v2 en el repo. Los borradores anteriores no se suben |
| Llaves en el repo | Riesgo de seguridad y puntos menos | `.env` en `.gitignore`, `.env.example`, revisar el PR antes del merge |
| Integración al final | Nada funciona junto el jueves | Deploy desde el martes y merge pequeño varias veces al día |

---

## 14. Cambios de la v2.1

Ajustes después de revisar los wireframes contra las reglas. No cambian pesos, umbrales ni casos de prueba.

- Estructura del repo corregida (sección 7). La lista de cambios está al final de esa sección
- Regla DRY en la sección 0 y la sección 7
- Contrato de `GET /api/unidades` y de la petición a `POST /api/agente` (2.3)
- RF-16 incluye la regla de piso visible. Nuevos RF-36 (resultado del taller) y UX-15 (resultado simplificado para el operador)
- UX-04 y UX-09 reflejan los wireframes reales: alta fidelidad y en escritorio, con el operador en CSS responsivo
- RNF-07 apunta a la captura con botones de `reglas_de_riesgo.md` 5.5
- Base de datos: `reportes.canal`, tabla `servicios` y `agenda_taller` con bahía e indicaciones
- API: `POST /api/unidades/:id/servicio` y el filtro `?estado=programada`
- Orden de recorte con RF-36
- En `reglas_de_riesgo.md`: captura con botones (5.5), faltantes con regla de seguridad y regla de piso visible (10), avisos al operador (10.2), sistema para el costo con S-02 (13.1) y dónde vive cada función
