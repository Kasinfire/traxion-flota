# Ivy · Reportar y agente con Gemini

Vas a hacer la parte que más luce en la demo: el chat donde el operador cuenta qué le pasa a su unidad.

El operador escribe algo como *"tiene falla en frenos y vibra al frenar en la bajada"*. Gemini lo entiende, pregunta lo que falta con botones y, al final, explica el resultado en palabras sencillas.

**No tienes que hacerlo todo de memoria.** Esta guía está hecha para trabajar con tu IA: cada misión trae un mensaje para copiar y pegar, y una forma de revisar que quedó bien.

**Fecha límite:** el código se congela el **jueves 10 de diciembre a las 9 am**. Ve haciendo las misiones en orden; si no te da tiempo de todas, las primeras son las importantes.

---

## La regla más importante

**Gemini entiende y explica. Las reglas deciden.**

Gemini nunca dice si la unidad está en rojo, amarillo o verde. Eso lo calcula el motor de reglas del proyecto, que ya está programado y probado en `backend/src/rules/`. Gemini solo:

1. Entiende lo que escribió el operador
2. Pregunta lo que falta
3. Le pasa los datos al motor
4. Explica con palabras sencillas lo que el motor decidió

Si tu IA quiere que Gemini "calcule el riesgo", detenla.

---

## Palabras que vas a ver

| Palabra | Qué significa |
|---|---|
| **Terminal** | La ventana donde escribes comandos. Usa la de VS Code: menú **Terminal › New Terminal** |
| **Repo** | La carpeta del proyecto que vive en GitHub |
| **Rama** | Una copia de trabajo para tu tarea. Así no rompes lo de las demás |
| **Commit** | Guardar un punto de tu trabajo con un mensaje |
| **PR (pull request)** | Pedir que tu rama se una al proyecto principal. Otra persona lo revisa antes |
| **Frontend** | Lo que se ve en el navegador (carpeta `frontend`) |
| **Backend** | El servidor que guarda la llave de Gemini y habla con él (carpeta `backend`) |
| **Endpoint** | Una dirección del backend que el frontend llama, por ejemplo `/api/agente` |
| **Llave (API key)** | Contraseña para usar Gemini. Es secreta |
| **`.env`** | Archivo con configuración y llaves. **Nunca se sube a GitHub** |
| **Simulado** | Respuestas falsas escritas a mano para avanzar mientras lo real no existe |

---

## Preparación (una sola vez, unos 30 minutos)

**1. Instala lo necesario**
- **VS Code:** https://code.visualstudio.com
- **Node.js** versión LTS: https://nodejs.org
- **Git:** https://git-scm.com

Para comprobar, abre una terminal y escribe `node -v`. Debe salir un número que empiece con `v20` o mayor.

**2. Pide acceso al repo.** Pide que te agreguen como colaboradora en GitHub. Te llega un correo de invitación: **acéptala**.

**3. Saca tu propia llave de Gemini** (gratis, no pide tarjeta)
1. Entra a https://aistudio.google.com con tu cuenta de Google
2. Da clic en **Get API key** y luego en **Create API key**
3. Donde dice proyecto, elige **Create project** y ponle `milla-ivy`
4. Copia la llave (empieza con `AIza`) y guárdala por ahora en un lugar privado

Es tuya para probar, así tus pruebas no gastan el límite de la demo. **No la pegues en el chat del equipo, en capturas ni dentro del código.**

**4. Descarga el proyecto.** En la terminal, una línea a la vez:

```bash
git clone https://github.com/Kasinfire/traxion-flota.git
cd traxion-flota
cd backend
cp .env.example .env
npm install
cd ../frontend
cp .env.example .env
npm install
```

**5. Abre el proyecto en VS Code:** **File › Open Folder** y elige la carpeta `traxion-flota`.

**6. Llena tus dos `.env`.** Ábrelos en VS Code (están en la lista de archivos de la izquierda).

`backend/.env`: reemplaza solo estas líneas y deja las demás como están:

```
FRONTEND_URL=http://localhost:5173
GEMINI_API_KEY=pega-aqui-tu-llave
GEMINI_MODEL=gemini-3.8-flash
SESION_OPCIONAL=true
```

`SESION_OPCIONAL=true` te deja probar el chat sin pasar por la pantalla de Inicio (que hace Mariola). Es solo para tu computadora: en Render nunca se pone.

Si en AI Studio no aparece "Gemini 3.8 Flash", usa el Flash más alto que sí aparezca, con su nombre tal cual.

`frontend/.env`:

```
VITE_API_URL=http://localhost:3000
VITE_DEMO=true
```

**7. Prende las dos partes.** Necesitas **dos terminales** (en VS Code, el botón **+** de la terminal abre otra).

Terminal 1:
```bash
cd backend
npm run dev
```

Terminal 2:
```bash
cd frontend
npm run dev
```

✅ **Debes ver:**
- http://localhost:3000/health dice `{"ok":true}`
- http://localhost:5173 muestra el logo de MILLA

Deja las dos terminales abiertas mientras trabajas. Para apagarlas, `Ctrl + C`.

**8. Abre los dibujos de cómo debe verse:**
- [Nuevo reporte (el chat)](https://claude.ai/artifact/FrJAC8Cfs4wRvpFNc3NBZK#artboard-OperadorChat)
- [Resultado del reporte](https://claude.ai/artifact/FrJAC8Cfs4wRvpFNc3NBZK#artboard-OperadorChatResultado)
- [Con botones si falla la IA](https://claude.ai/artifact/FrJAC8Cfs4wRvpFNc3NBZK#artboard-OperadorSinIA)

---

## Antes de cada misión: crea tu rama

Cada misión va en su propia rama. En una terminal libre:

```bash
git switch main
git pull
git switch -c feat/RF-05-chat
```

Cambia el nombre del final por el de la misión (cada misión dice cuál).

---

## Primer mensaje para tu IA (pégalo una vez al empezar la conversación)

> Estoy en un proyecto de hackatón llamado traxion-flota: backend en Node.js + Express con ES Modules y frontend en React + Vite, todo en JavaScript, sin TypeScript. Soy principiante: explícame qué archivo cambias y por qué, en pasos cortos.
>
> Antes de escribir código, lee: `docs/tareas/ivy.md` (sobre todo la sección "Referencia para tu IA"), la sección 5 de `docs/reglas_de_riesgo.md`, `frontend/src/components/base/` (todos), `frontend/src/components/Semaforo.jsx`, `frontend/src/lib/niveles.js`, `frontend/src/services/api.js`, `backend/src/app.js`, `backend/src/config/env.js` y `backend/src/utils/errores.js`.
>
> Reglas: Gemini nunca calcula el riesgo, solo entiende, pregunta y explica. La llave solo se lee de `env.geminiApiKey`, nunca escrita en el código. Usa los componentes que ya existen en vez de crear otros parecidos; no escribas colores con #; no uses fetch directo en las páginas; textos en español de México. Si algo no está claro, pregúntame antes de suponer.

Después, para cada misión, pega el mensaje de esa misión.

---

## Misión 1 · El chat con respuestas simuladas

**Rama:** `feat/RF-05-chat`

**Qué vas a lograr:** la pantalla del chat funcionando con el caso del reto, sin Gemini todavía. Así ya tienes algo que enseñar aunque Gemini falle.

**Mensaje para tu IA:**

> Misión 1: llena `frontend/src/pages/Reportar.jsx`, `components/Chat.jsx` y `components/RespuestasRapidas.jsx` como en el wireframe https://claude.ai/artifact/FrJAC8Cfs4wRvpFNc3NBZK#artboard-OperadorChat. Agrega `agente` en `services/api.js` como dice "Respuestas simuladas" de la referencia de `docs/tareas/ivy.md`, con el comentario `// simulado`. La página no debe saber si la respuesta es simulada o real. Sigue "Reglas de la pantalla" de esa misma referencia.

**Para revisar:** abre http://localhost:5173/reportar/U-07

✅ **Debes ver:**
- Arriba el aviso "Haz el reporte con la unidad detenida en un lugar seguro o al terminar tu turno"
- Escribes "tiene falla en frenos y vibra al frenar en la bajada" › sale "Analizando..." › el asistente confirma lo que entendió con botones "Sí" y "No"
- Das "Sí" › pregunta por las balatas con botones › das "No sé"
- A la derecha, "Lo que recibe coordinación" se va llenando, y la fecha de balatas dice "No sabe"

---

## Misión 2 · El resultado para el operador

**Rama:** `feat/UX-15-resultado`

**Mensaje para tu IA:**

> Misión 2: llena `frontend/src/components/Resultado.jsx` con una opción `simple` para el operador, y muéstralo en Reportar cuando la respuesta tenga `tipo: "resultado"`. Sigue "Resultado para el operador" de la referencia de `docs/tareas/ivy.md`. Compara con el wireframe https://claude.ai/artifact/FrJAC8Cfs4wRvpFNc3NBZK#artboard-OperadorChatResultado

✅ **Debes ver**, después de responder "No sé" en el caso del reto:
- Punto rojo con "Rojo · Intervenir" y "Inmediata"
- Un aviso de que la unidad no vuelve a ruta hasta la inspección
- **Sin** puntaje ni códigos de reglas (eso es para coordinación)
- Debajo, la explicación con la etiqueta "Explicación automática"
- En ninguna parte dice "puedes salir"

---

## Misión 3 · Hablar con Gemini por primera vez

**Rama:** `feat/RF-10-agente`

**Qué vas a lograr:** que el backend mande un mensaje a Gemini y regrese la respuesta. Todavía sin preguntas ni reglas: solo comprobar que la conexión sirve.

Primero instala la librería de Gemini. En una terminal:

```bash
cd backend
npm install @google/genai
```

**Mensaje para tu IA:**

> Misión 3: crea el endpoint `POST /api/agente` conectando `backend/src/routes/agente.routes.js`, `controllers/agente.controller.js` y `agent/agente.js`, y regístralo en `app.js`. Por ahora `agente.js` solo manda el último mensaje del usuario a Gemini con `@google/genai`, usando `env.geminiApiKey` y `env.geminiModel`, y regresa `{ tipo: "pregunta", mensaje: <texto de Gemini> }`. Usa `manejar()` y `ErrorApp` de `utils/errores.js`. Revisa la documentación vigente de https://ai.google.dev porque el SDK cambia. Dame también un comando curl para probarlo.

**Para revisar:** corre el curl que te dé tu IA.

✅ **Debes ver:** una respuesta en español escrita por Gemini.

Si sale error 400 o "API key not valid", revisa tu `backend/.env` y reinicia el backend (`Ctrl + C` y `npm run dev`).

---

## Misión 4 · El agente de verdad

**Rama:** `feat/RF-10-agente-herramientas`

Esta es la más difícil. Hazla por partes y prueba después de cada una.

**Mensaje para tu IA, parte A (el prompt):**

> Misión 4A: escribe el prompt del sistema en `backend/src/agent/prompts.js` siguiendo "Lo que el prompt le pide a Gemini" de la referencia de `docs/tareas/ivy.md` y la sección 5.4 de `docs/reglas_de_riesgo.md`. Úsalo en `agente.js` y manda el historial completo (`mensajes`) en lugar de solo el último.

**Mensaje para tu IA, parte B (las herramientas):**

> Misión 4B: en `backend/src/agent/herramientas.js` declara y ejecuta `obtener_unidad(unidad_id)` y `evaluar_unidad(unidad_id, datos_reporte)` con function calling de Gemini. Usa lo que ya existe, no lo vuelvas a programar: `obtener_unidad` llama `obtenerDetalle(unidad_id)` de `services/unidades.service.js`, y `evaluar_unidad` primero limpia los datos con `limpiarDatosExtraidos` de `rules/validacion.js` y luego llama `evaluarReporte(...)` de `services/evaluaciones.service.js`, como dice "Funciones del backend que ya existen" en la referencia. Si `limpiarDatosExtraidos` descarta algo, el agente vuelve a preguntar ese dato. Cuando Gemini llame `evaluar_unidad`, la respuesta es `tipo: "resultado"` con ese objeto en `resultado`. Respeta el "Contrato de POST /api/agente" de la referencia.

**Mensaje para tu IA, parte C (el plan B):**

> Misión 4C: escribe `backend/src/agent/plantilla.js`, que arma una explicación sin Gemini a partir del objeto del motor. En `agente.js`, si Gemini tarda más de 10 segundos, da error o responde 429, regresa el resultado con la explicación de la plantilla y `origen_explicacion: "plantilla"`. Si Gemini sí responde, `origen_explicacion: "ia"`.

**Mensaje para tu IA, parte D (conectar la pantalla):**

> Misión 4D: en `frontend/src/services/api.js` cambia `agente` simulado por la llamada real `pedir('POST', '/api/agente', cuerpo)`. En Resultado, la etiqueta dice "Explicación generada por IA" si `origen_explicacion` es "ia" y "Explicación automática" si es "plantilla".

✅ **Debes ver:**
- El caso del reto completo funcionando con Gemini, con la etiqueta "Explicación generada por IA"
- Gemini confirma antes de evaluar y pregunta máximo 2 cosas a la vez
- **Prueba del apagón:** borra tu llave del `backend/.env`, reinicia el backend y repite el caso. Debe salir el mismo resultado rojo con "Explicación automática". Después vuelve a poner tu llave

**Cada vez que Gemini responda mal** y corrijas el prompt, anótalo en `BITACORA_IA.md` (ver más abajo).

---

## Misión 5 · Plan B con botones

**Rama:** `feat/RNF-07-botones`

**Qué vas a lograr:** si el backend no responde, el operador puede reportar con 4 preguntas de botones.

**Mensaje para tu IA:**

> Misión 5: llena `frontend/src/components/CapturaBotones.jsx` con las 4 preguntas de "Captura con botones" de la referencia de `docs/tareas/ivy.md`, como en el wireframe https://claude.ai/artifact/FrJAC8Cfs4wRvpFNc3NBZK#artboard-OperadorSinIA. En Reportar, si `api.agente` falla o tarda más de 10 segundos, cambia a esta captura. Para mandarla usa `api.evaluar(...)`, que ya existe en `services/api.js` y llama a `POST /api/evaluaciones` (también ya existe). Llena `backend/src/rules/botones.js` con una función `traducirBotones(respuestas)` que regrese un `reporte` con la forma de "Forma de datos_reporte" (reglas 5.5), y úsala donde dice "Pendiente (Ivy)" en `backend/src/controllers/evaluaciones.controller.js`. Cambia el `test.todo` de botones en `backend/tests/riesgo.test.js` por una prueba real.

✅ **Debes ver:** apagas el backend (`Ctrl + C` en la terminal 1), escribes en el chat, y en máximo 10 segundos aparecen los botones. Frenos + Vibración + "Sí" en el tablero da Rojo · Intervenir · Inmediata, igual que el chat.

---

## Bitácora de IA (durante todas las misiones)

La entrega pide **mínimo 3 entradas reales** en `BITACORA_IA.md`. Cada vez que Gemini haga algo mal y cambies el prompt para corregirlo, copia la plantilla que ya tiene el archivo y llénala: qué pasó, qué cambiaste y cómo quedó.

Cosas que suelen pasar: Gemini inventa qué tan grave es un código, pregunta 4 cosas a la vez, dice "riesgo alto" antes de llamar al motor, o no acepta "No sé".

---

## Al terminar cada misión: guarda y sube

**1. Revisa que todo esté bien.** En `frontend` y en `backend`:

```bash
npm run lint
```

Y en `frontend` también:

```bash
npm run build
```

Si alguno marca error, cópialo completo y pégaselo a tu IA: "me salió este error, arréglalo".

**2. Guarda y sube:**

```bash
git status
git add .
git commit -m "feat(frontend): chat del operador con respuestas simuladas (RF-05)"
git push -u origin feat/RF-05-chat
```

- ⚠️ En `git status` revisa que **no** aparezca ningún archivo `.env`. Si aparece, **no sigas** y pide ayuda: tu llave quedaría pública
- Cambia el mensaje y el nombre de la rama por los de tu misión
- La primera vez, VS Code te puede pedir iniciar sesión con GitHub: acepta

**3. Abre el PR.** Entra al repo en GitHub. Va a salir un botón amarillo **Compare & pull request**: dale clic, escribe en una línea qué hiciste y da **Create pull request**. Avisa al equipo para que lo revisen.

---

## Si algo sale mal

| Lo que pasa | Qué hacer |
|---|---|
| `npm` o `node` "no se reconoce" | Node no quedó instalado. Reinstálalo y cierra y abre VS Code |
| La página sale en blanco | Abre la consola del navegador (`F12` › Console), copia el error rojo y pégaselo a tu IA |
| "Port 3000 is in use" o "5173 is in use" | Ya lo tienes prendido en otra terminal. Usa esa o ciérrala con `Ctrl + C` |
| El chat dice "Sin conexión con el servidor" | El backend está apagado. Revisa la terminal 1 |
| Error de CORS en la consola | En `backend/.env`, `FRONTEND_URL` debe ser `http://localhost:5173`. Reinicia el backend |
| Gemini responde 429 | Llegaste al límite por minuto del plan gratis. Espera un minuto. Por eso existe la plantilla |
| Cambiaste el `.env` y no pasa nada | Hay que reiniciar con `Ctrl + C` y `npm run dev` |
| `git push` dice "permission denied" | Todavía no aceptas la invitación al repo. Revisa tu correo |
| Tu IA crea un `Button.jsx`, un `gemini.js` suelto o su propio cálculo de riesgo | Detenla: "ya existe, usa lo que dice la guía" |
| Llevas más de 30 minutos atorada en lo mismo | Pide ayuda en el grupo. Es normal y ahorra tiempo |

---

## Referencia para tu IA

Esta parte es técnica. No necesitas entenderla toda: tu IA la usa.

### Qué ya tiene código y qué está vacío

**Ya funcionan, no los crees de nuevo:** frontend `components/base/` (`Layout`, `Boton`, `Tarjeta`, `Etiqueta`, `Campo`), `components/Semaforo.jsx`, `lib/niveles.js`, `styles/` y `services/api.js`. Backend `app.js`, `server.js`, `config/env.js`, `utils/errores.js` y `middlewares/errores.js`. Si les falta algo, se agrega en ese mismo archivo.

**Vacíos, son de Ivy:**
- Frontend: `pages/Reportar.jsx` (hoy dice "En construcción"), `components/Chat.jsx`, `RespuestasRapidas.jsx`, `Resultado.jsx` y `CapturaBotones.jsx`
- Backend: `agent/agente.js`, `herramientas.js`, `prompts.js`, `plantilla.js`, `routes/agente.routes.js`, `controllers/agente.controller.js` y `rules/botones.js`

**Ya existen y no son de Ivy (no los cambies):** el motor de reglas (`rules/riesgo.js`, `validacion.js`, `faltantes.js`, `config.js`, `costos.js`), `services/`, `data/`, las rutas de sesión, unidades y evaluaciones, y sus pruebas (`npm test` en `backend`). Si algo del motor no te cuadra, avisa en el grupo en lugar de cambiarlo.

| Necesitas | Usa |
|---|---|
| Menú, contenido y pie | `<Layout>` de `components/base` |
| Botones | `<Boton variante="primario">` |
| Caja blanca con título | `<Tarjeta titulo="Lo que recibe coordinación">` |
| Punto de color + texto | `<Semaforo nivel="rojo" completo />` |
| Textos de urgencia y aviso al operador | `URGENCIA_CORTA` y `AVISO_OPERADOR` de `lib/niveles.js` |
| Llamar al backend | `services/api.js` |
| Errores en el backend | `ErrorApp` y `manejar()` de `backend/src/utils/errores.js` |
| Colores | tokens de `styles/tokens.css`, nunca `#` |

### Reglas de la pantalla (RF-05 a RF-09, UX-05, UX-11, UX-13)

- Aviso fijo arriba: "Haz el reporte con la unidad detenida en un lugar seguro o al terminar tu turno"
- Burbujas del asistente a la izquierda y del operador a la derecha. "Analizando..." mientras espera (UX-11)
- Los botones de respuesta salen de `opciones` de la respuesta. Mínimo 44 px de alto (`var(--toque)`)
- El campo de texto siempre está disponible aunque haya botones
- "Lo que recibe coordinación": `datos_extraidos` en limpio. Si un dato es `null` porque el operador dijo "No sé", se muestra "No sabe"
- La página manda siempre el historial completo; el backend no guarda nada entre turnos
- Ningún texto dice "puedes salir"

### Resultado para el operador (UX-15, reglas 10.2)

- `<Semaforo nivel={resultado.nivel} completo />` y `URGENCIA_CORTA[resultado.urgencia_nivel]`
- El aviso de `AVISO_OPERADOR[resultado.urgencia_nivel]`
- Sin puntaje, factores ni códigos de reglas
- La explicación debajo, con la etiqueta "Explicación generada por IA" (`origen_explicacion: "ia"`) o "Explicación automática" (`"plantilla"`)

### Respuestas simuladas (misiones 1 y 2, van en `services/api.js`)

```js
// simulado: quitar en la misión 4D
const RESULTADO_U07 = {
  nivel: 'rojo',
  accion: 'intervenir',
  urgencia_nivel: 'inmediata',
  regla_seguridad: 'S-03',
  confianza: 'baja',
  faltantes: ['codigo_exacto', 'fecha_cambio_balatas'],
};

// dentro de `export const api = { ... }`. Decide la respuesta por cuántos mensajes del usuario hay
agente: async ({ mensajes }) => {
  await new Promise((r) => setTimeout(r, 800));
  const turno = mensajes.filter((m) => m.rol === 'usuario').length;
  if (turno === 1) {
    return {
      tipo: 'confirmacion',
      mensaje: 'Entendí: vibración al frenar en bajada, sistema frenos. ¿Es correcto?',
      opciones: ['Sí', 'No'],
      datos_extraidos: { sistema: 'frenos', sintoma: 'vibración al frenar', condicion: 'bajada' },
    };
  }
  if (turno === 2) {
    return {
      tipo: 'pregunta',
      mensaje: '¿Cuándo se cambiaron las balatas por última vez?',
      opciones: ['Hace menos de 6 meses', 'Más de 6 meses', 'No sé'],
      datos_extraidos: { sistema: 'frenos', sintoma: 'vibración al frenar', condicion: 'bajada' },
    };
  }
  return {
    tipo: 'resultado',
    mensaje: 'La unidad tiene una falla en frenos y no se sabe cuándo se cambiaron las balatas. Por seguridad necesita inspección antes de volver a ruta.',
    datos_extraidos: { sistema: 'frenos', sintoma: 'vibración al frenar', condicion: 'bajada', fecha_cambio_balatas: null },
    resultado: RESULTADO_U07,
    origen_explicacion: 'plantilla',
  };
},
```

### Forma de `datos_reporte`

Es lo que recibe el motor (`backend/src/rules/riesgo.js`). Gemini lo va llenando en `datos_extraidos` y `evaluar_unidad` lo manda tal cual:

```js
{
  texto_original: 'tiene falla en frenos y vibra al frenar en la bajada', // lo que escribió el operador (S-02 busca aquí)
  sistema: 'frenos',             // frenos | motor | direccion | llantas | electrico
  sintoma: 'vibración al frenar',
  codigo: null,                  // código exacto si lo dijo, por ejemplo 'C1201'. Nunca la gravedad
  falla_en_tablero: true,        // "tiene falla en frenos" sin código
  senal_peligro: false,          // casilla de peligro de la captura con botones
  datos_extra: { fecha_cambio_balatas: null }, // null = "No sé"
  no_sabe: [],                   // en botones: campos que respondió "No sé", por ejemplo ['sistema']
}
```

Con esos datos, U-07 da Rojo · Intervenir · Inmediata por la regla S-03.

### Funciones del backend que ya existen

```js
import { obtenerDetalle } from '../services/unidades.service.js';
import { evaluarReporte } from '../services/evaluaciones.service.js';
import { limpiarDatosExtraidos } from '../rules/validacion.js';
import { datos } from '../data/index.js';

const unidad = await obtenerDetalle('U-07'); // datos, último reporte, evaluación actual y catálogos
const { datos: limpios, descartados } = limpiarDatosExtraidos(datosExtraidos, await datos.catalogos());
const resultado = await evaluarReporte({
  unidad_id: 'U-07',
  reporte: limpios,          // forma de datos_reporte
  canal: 'chat',
  conversacion: mensajes,
  numero_empleado: req.sesion.numero,
}); // objeto del motor (reglas 11). Si los datos no pasan la validación lanza ErrorApp(400)
```

Para proteger `/api/agente`: `agenteRoutes.post('/', requierePerfil('operador', 'coordinacion'), manejar(c.turno))`, con `requierePerfil` de `middlewares/auth.js`, y móntala en `app.js` donde dice "Pendiente (Ivy)".

### Contrato de `POST /api/agente` (REQUERIMIENTOS 2.2 y 2.3)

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

Respuesta:

```json
{
  "tipo": "pregunta | confirmacion | resultado | error",
  "mensaje": "texto para el usuario",
  "opciones": ["Hace menos de 6 meses", "Más de 6 meses", "No sé"],
  "datos_extraidos": { "sistema": "frenos", "sintoma": "vibración al frenar" },
  "resultado": "objeto del motor (reglas sección 11), solo cuando tipo es resultado",
  "origen_explicacion": "ia | plantilla"
}
```

### Conexión con Gemini

Idea general; revisar la documentación vigente de function calling en https://ai.google.dev:

```js
import { GoogleGenAI } from '@google/genai';
import { env } from '../config/env.js';

const ai = new GoogleGenAI({ apiKey: env.geminiApiKey });

const respuesta = await ai.models.generateContent({
  model: env.geminiModel,
  contents: historial,
  config: { systemInstruction: PROMPT_SISTEMA, tools: [{ functionDeclarations: HERRAMIENTAS }] },
});
// Si respuesta.functionCalls trae evaluar_unidad, se ejecuta con el motor y el resultado vuelve a Gemini para que lo explique
```

- Tiempo límite de 10 s con `Promise.race`. Si se pasa, hay error o 429: plantilla con `origen_explicacion: "plantilla"`
- La llave solo se lee de `env.geminiApiKey`
- Solo datos ficticios (plan gratis)
- Todo lo que extrae Gemini pasa por `limpiarDatosExtraidos(datos, catalogos)` de `rules/validacion.js` antes del motor. Regresa `{ datos, descartados }`: si `descartados` no está vacío, el agente vuelve a preguntar esos campos

### Lo que el prompt le pide a Gemini (reglas 5.4)

- Extraer sistema, síntoma y condición del texto libre, y **confirmar antes de evaluar**
- Preguntar **máximo 1 o 2 datos por turno**, primero los mínimos y luego los del sistema, con `opciones` para botones
- Aceptar "No sé" como respuesta válida: el dato queda `null`, nunca `0`
- **Nunca asignar gravedad** a un código: la gravedad sale del catálogo
- Nunca decir rojo, amarillo, verde, urgencia ni "puedes salir" antes de llamar a `evaluar_unidad`
- Explicar en lenguaje sencillo a partir del objeto del motor, sin cambiar nivel, acción ni urgencia
- Español de México, frases cortas, sin tecnicismos

### Captura con botones (RNF-07, reglas 5.5)

Se activa si `api.agente` falla o tarda más de 10 s. Manda a `POST /api/evaluaciones` con `canal: "botones"`.

1. ¿Qué sistema? Frenos · Motor · Dirección · Llantas · Eléctrico · No sé
2. ¿Qué notaste? Vibración · Ruido · Fuga · Testigo encendido · Pérdida de potencia · Se va de lado
3. ¿El tablero marca una falla de ese sistema? Sí · No · No sé
4. ¿Pasa alguna de estas? (casillas) No frena o el pedal se va al fondo · Humo, fuego u olor a quemado · El volante se jalonea o no gira

La traducción de respuestas a datos del motor va en `backend/src/rules/botones.js` (reglas 5.5). Frenos + Vibración + "Sí" en el tablero debe dar el mismo resultado que el chat.
