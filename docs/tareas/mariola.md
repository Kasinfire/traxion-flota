# Mariola · Inicio y Centro de control de flota

Vas a hacer las dos pantallas que el jurado ve primero:

1. **Inicio:** donde la persona escribe su número de empleado para entrar
2. **Centro de control de flota:** el tablero donde coordinación ve qué unidad mandar primero al taller

**No tienes que hacerlo todo de memoria.** Esta guía está hecha para trabajar con tu IA: cada misión trae un mensaje para copiar y pegar, y una forma de revisar que quedó bien.

**Fecha límite:** el código se congela el **jueves 10 de diciembre a las 9 am**. Ve haciendo las misiones en orden; si no te da tiempo de todas, las primeras son las importantes.

---

## Palabras que vas a ver

| Palabra | Qué significa |
|---|---|
| **Terminal** | La ventana donde escribes comandos. Usa la de VS Code: menú **Terminal › New Terminal** |
| **Repo** | La carpeta del proyecto que vive en GitHub |
| **Rama** | Una copia de trabajo para tu tarea. Así no rompes lo de las demás |
| **Commit** | Guardar un punto de tu trabajo con un mensaje |
| **PR (pull request)** | Pedir que tu rama se una al proyecto principal. Otra persona lo revisa antes |
| **Componente** | Una pieza de la pantalla en React, por ejemplo un botón o una tabla |
| **`.env`** | Un archivo con configuración que no se sube a GitHub |

---

## Preparación (una sola vez, unos 20 minutos)

**1. Instala lo necesario**
- **VS Code:** https://code.visualstudio.com
- **Node.js** versión LTS: https://nodejs.org
- **Git:** https://git-scm.com

Para comprobar, abre una terminal y escribe `node -v`. Debe salir un número que empiece con `v20` o mayor.

**2. Pide acceso al repo.** Pide que te agreguen como colaboradora en GitHub. Te llega un correo de invitación: **acéptala**.

**3. Descarga el proyecto.** En la terminal, una línea a la vez:

```bash
git clone https://github.com/Kasinfire/traxion-flota.git
cd traxion-flota/frontend
cp .env.example .env
npm install
```

`npm install` tarda un par de minutos. Es normal que salgan muchas líneas.

**4. Abre el proyecto en VS Code:** **File › Open Folder** y elige la carpeta `traxion-flota`.

**5. Prende la página.** En la terminal, dentro de `frontend`:

```bash
npm run dev
```

Abre http://localhost:5173 en el navegador.

✅ **Debes ver:** el logo de MILLA arriba y una caja que dice "Entrar a MILLA · En construcción".

Deja esa terminal abierta mientras trabajas: la página se actualiza sola cada vez que guardas un archivo. Para apagarla, presiona `Ctrl + C`.

**6. Abre los dibujos de cómo debe verse:**
- [Pantalla de Inicio](https://claude.ai/artifact/FrJAC8Cfs4wRvpFNc3NBZK#artboard-Inicio)
- [Centro de control de flota](https://claude.ai/artifact/FrJAC8Cfs4wRvpFNc3NBZK#artboard-Main)

No necesitas llaves secretas, ni Supabase, ni Gemini, ni prender el backend. Los datos de prueba ya están listos.

---

## Antes de cada misión: crea tu rama

Cada misión va en su propia rama. En la terminal (apaga la página con `Ctrl + C` o abre otra terminal):

```bash
git switch main
git pull
git switch -c feat/RF-19-tabla-flota
```

Cambia el nombre del final por el de la misión (cada misión dice cuál).

---

## Primer mensaje para tu IA (pégalo una vez al empezar la conversación)

> Estoy en un proyecto de hackatón llamado traxion-flota. El frontend es React + Vite con JavaScript, sin TypeScript. Soy principiante: explícame qué archivo cambias y por qué, en pasos cortos.
>
> Antes de escribir código, lee estos archivos: `docs/tareas/mariola.md` (sobre todo la sección "Referencia para tu IA"), `frontend/src/components/base/` (todos), `frontend/src/components/Semaforo.jsx`, `frontend/src/lib/niveles.js`, `frontend/src/styles/tokens.css`, `frontend/src/services/api.js` y `frontend/public/flota_respaldo.json`.
>
> Reglas: usa los componentes que ya existen en vez de crear otros parecidos; no escribas colores con #, usa los de tokens.css; no uses fetch directo en las páginas; textos en español de México. Si algo no está claro, pregúntame antes de suponer.

Después, para cada misión, pega el mensaje de esa misión.

---

## Misión 1 · Cargar los datos de la flota

**Rama:** `feat/RF-19-datos-flota`

**Qué vas a lograr:** que la página de Flota lea los datos de prueba y muestre cuántas unidades hay.

**Mensaje para tu IA:**

> Misión 1: llena `frontend/src/hooks/useUnidades.js` para que cargue `/flota_respaldo.json` y regrese `{ unidades, cargando, error }`. Luego, en `frontend/src/pages/Flota.jsx`, usa ese hook y muestra temporalmente el texto "Unidades: N" dentro de la Tarjeta que ya existe. Todavía no hagas la tabla.

**Para revisar:** abre http://localhost:5173/flota

✅ **Debes ver:** "Unidades: 10".

---

## Misión 2 · La tabla "Atender primero"

**Rama:** `feat/RF-19-tabla-flota`

**Qué vas a lograr:** la tabla principal del tablero.

**Mensaje para tu IA:**

> Misión 2: llena `frontend/src/components/TablaFlota.jsx` y úsalo en `Flota.jsx` en lugar del texto "Unidades: N". Columnas: Unidad, Ruta, Motivo, Urgencia, Confianza. Sigue las "Reglas de la tabla" de la sección "Referencia para tu IA" de `docs/tareas/mariola.md`. Usa el componente `Semaforo` y los textos de `lib/niveles.js`. Compárala con el wireframe: https://claude.ai/artifact/FrJAC8Cfs4wRvpFNc3NBZK#artboard-Main

**Para revisar en /flota:**

✅ **Debes ver:**
- 10 filas, en este orden: U-07, U-03, U-11, U-05, U-14, U-16, U-09, U-02, U-12, U-01
- U-07 con punto rojo, urgencia "Inmediata", confianza "Baja" en negritas y motivo que empieza con "S-03 ·"
- U-16 con ruta "Sin ruta"
- Ninguna fila dice "disponible"

---

## Misión 3 · Los indicadores de arriba

**Rama:** `feat/RF-29-indicadores`

**Mensaje para tu IA:**

> Misión 3: llena `frontend/src/components/Indicadores.jsx` y ponlo arriba de la tabla en `Flota.jsx`. Muestra: Rojo · Intervenir, Amarillo · Revisar, Verde · Mantener, Confianza baja, y "Costo si las fallas ocurren" (la suma de `costo_de_esperar`, en miles de MXN). Cuenta todo a partir de los datos, no escribas números fijos. Usa el wireframe como guía.

✅ **Debes ver:** 3 · 5 · 2 · 4 · 606 mil MXN

---

## Misión 4 · Unidad seleccionada, Taller de hoy y Faltan datos

**Rama:** `feat/RF-19-panel-flota`

**Mensaje para tu IA:**

> Misión 4: en `Flota.jsx` agrega tres partes, como en el wireframe. (1) A la izquierda, la unidad seleccionada: ID, ruta, motivo y un botón "Ver U-xx" que lleve a `/unidades/:id`. Al dar clic en una fila de la tabla, cambia la seleccionada; al inicio es la primera. (2) A la derecha, "Taller de hoy": las unidades con `estado_mantenimiento` igual a "programada"; si no hay, muestra "Sin unidades programadas hoy". (3) Debajo, "Faltan datos": las unidades con `faltantes`, con un botón "Capturar". Haz que en pantallas angostas las columnas se acomoden una debajo de otra.

✅ **Debes ver:** al dar clic en U-14, la izquierda cambia a U-14. "Faltan datos" muestra U-07, U-14, U-16 y U-02. "Taller de hoy" dice "Sin unidades programadas hoy".

---

## Misión 5 · Pantalla de Inicio

**Rama:** `feat/RF-34-inicio`

**Mensaje para tu IA:**

> Misión 5: llena `frontend/src/pages/Inicio.jsx` siguiendo "Flujo de Inicio" y "Login simulado" de la sección "Referencia para tu IA" de `docs/tareas/mariola.md`. La simulación va en `services/api.js`, no en la página. Usa `Campo` y `Boton`. Compara con el wireframe: https://claude.ai/artifact/FrJAC8Cfs4wRvpFNc3NBZK#artboard-Inicio

**Para revisar en http://localhost:5173:**

✅ **Debes ver:**
- Escribes 10032 › Continuar › pide contraseña › escribes `demo1234` › te lleva a /flota
- Escribes 40218 › Continuar › pide la unidad › escribes U-07 › te lleva a /reportar/U-07
- Escribes 99999 › sale "No encontramos ese número. Revisa tu gafete o pregunta a tu coordinador"
- "No soy yo" te regresa al inicio con el campo vacío
- Abajo se ven los 3 botones de números de prueba

---

## Al terminar cada misión: guarda y sube

**1. Revisa que todo esté bien.** En la terminal, dentro de `frontend`:

```bash
npm run lint
npm run build
```

Si alguno marca error, cópialo completo y pégaselo a tu IA: "me salió este error, arréglalo".

**2. Guarda y sube:**

```bash
git status
git add .
git commit -m "feat(frontend): tabla de flota (RF-19)"
git push -u origin feat/RF-19-tabla-flota
```

- En `git status` revisa que **no** aparezca ningún archivo `.env`. Si aparece, no sigas y pide ayuda
- Cambia el mensaje y el nombre de la rama por los de tu misión
- La primera vez, VS Code te puede pedir iniciar sesión con GitHub: acepta

**3. Abre el PR.** Entra al repo en GitHub. Va a salir un botón amarillo **Compare & pull request**: dale clic, escribe en una línea qué hiciste y da **Create pull request**. Avisa al equipo para que lo revisen.

---

## Si algo sale mal

| Lo que pasa | Qué hacer |
|---|---|
| `npm` o `node` "no se reconoce" | Node no quedó instalado. Reinstálalo y cierra y abre VS Code |
| La página sale en blanco | Abre la consola del navegador (`F12` › Console), copia el error rojo y pégaselo a tu IA |
| "Port 5173 is in use" | Ya tienes la página prendida en otra terminal. Usa esa o ciérrala con `Ctrl + C` |
| `git push` dice "permission denied" | Todavía no aceptas la invitación al repo. Revisa tu correo |
| Tu IA crea un `Button.jsx`, un `colors.js` o algo que ya existe | Detenla: "ya existe en components/base, usa ese" |
| Llevas más de 30 minutos atorada en lo mismo | Pide ayuda en el grupo. Es normal y ahorra tiempo |

---

## Referencia para tu IA


### Qué ya tiene código y qué está vacío

**Ya funcionan, no los crees de nuevo:** `components/base/` (`Layout`, `Boton`, `Tarjeta`, `Etiqueta`, `Campo`), `components/Semaforo.jsx`, `lib/niveles.js`, `styles/` y `services/api.js`. Si les falta algo, se agrega en ese mismo archivo.

**Vacíos, son de Mariola:** `pages/Flota.jsx`, `pages/Inicio.jsx` (hoy solo dicen "En construcción"), `components/TablaFlota.jsx`, `components/Indicadores.jsx` y `hooks/useUnidades.js` (solo un comentario).

| Necesitas | Usa |
|---|---|
| Menú, contenido y pie | `<Layout>` de `components/base` |
| Botón, o enlace con forma de botón | `<Boton variante="primario">` o `<Boton a="/flota">` |
| Caja blanca con título | `<Tarjeta titulo="Atender primero">` |
| Campo con etiqueta | `<Campo etiqueta="Número de empleado" />` |
| Etiqueta de color por nivel | `<Etiqueta nivel="rojo">` |
| Punto de color + texto | `<Semaforo nivel="rojo" />` |
| Colores | `var(--rojo)`, `var(--tinta-suave)`, etc. de `styles/tokens.css` |
| Textos por nivel, urgencia y confianza | `NIVELES`, `URGENCIA_CORTA`, `CONFIANZA` de `lib/niveles.js` |

### Datos

`frontend/public/flota_respaldo.json` tiene 10 unidades con la misma forma que va a mandar `GET /api/unidades` (REQUERIMIENTOS 2.3):

```json
{
  "id": "U-07",
  "tipo_unidad": "autobus",
  "ruta": { "id": "R-12", "nombre": "Ruta 12", "condicion": "sierra" },
  "estado_mantenimiento": "sin_accion",
  "costo_de_esperar": 63000,
  "evaluacion": {
    "nivel": "rojo",
    "accion": "intervenir",
    "urgencia_nivel": "inmediata",
    "regla_seguridad": "S-03",
    "reglas_piso_aplicadas": [],
    "puntaje": 100,
    "confianza": "baja",
    "faltantes": ["codigo_exacto", "fecha_cambio_balatas"],
    "factores": [{ "id": "P-04", "descripcion": "...", "puntos": 35 }]
  }
}
```

- `ruta` puede ser `null`: se muestra "Sin ruta"
- `costo_de_esperar` puede ser `null` (unidades verdes): cuenta como 0
- `factores` puede estar vacío: el motivo sale de `faltantes` o de `supuestos`
- `useUnidades.js` lee `/flota_respaldo.json` con `fetch` por ahora. Cuando exista `GET /api/unidades`, solo cambia ese hook para usar `api.unidades()` con el JSON como respaldo. Ninguna página cambia

### Reglas de la tabla (RF-19, RF-20, UX-06)

- **No reordenar.** El JSON ya viene en el orden correcto (reglas 10.1)
- **Semáforo** con `<Semaforo nivel={evaluacion.nivel} />`: color y texto, nunca solo color
- **Urgencia:** `URGENCIA_CORTA[evaluacion.urgencia_nivel]`, con el color de texto del nivel
- **Motivo:** la descripción del primer factor. Si hay `regla_seguridad`, empieza con ella ("S-03 · ..."). Si hay `reglas_piso_aplicadas`, termina con ellas ("... · F-02"). Si no hay factores, usa el primer supuesto o "Sin datos suficientes"
- **Confianza:** `CONFIANZA[evaluacion.confianza]`. Si es baja: `font-weight: 600` y `color: var(--amarillo-texto)`
- Las filas son `<button>` (o tienen `onClick` en un elemento accesible) para seleccionar la unidad
- Nunca escribir "disponible" para una unidad verde: verde es prioridad de mantenimiento, no permiso para circular

### Flujo de Inicio (RF-31, RF-32, RF-34, RNF-13, REQUERIMIENTOS 3.6)

1. Un solo campo "Número de empleado" + botón "Continuar"
2. Con la respuesta de `api.identificar(numero)`:
   - `coordinacion` o `taller`: muestra "Hola, {nombre}" y pide contraseña. Con `api.iniciarSesion(...)` correcta navega a `/flota` o `/taller`
   - `operador`: muestra "Hola, {nombre}" y pide "¿Qué unidad manejas hoy?". Navega a `/reportar/{unidad}`
3. "No soy yo" regresa al paso 1 y borra todo
4. Error 404: "No encontramos ese número. Revisa tu gafete o pregunta a tu coordinador". Nunca decir qué perfil tendría
5. Los botones de números de prueba (40218 Operador, 10032 Coordinación, 20511 Taller) solo si `import.meta.env.VITE_DEMO === 'true'`. Al darles clic llenan el campo

### Login simulado (va en `services/api.js`)

```js
// simulado: quitar cuando existan POST /api/sesion/identificar y POST /api/sesion. Nombres ficticios
const DEMO = {
  40218: { nombre: 'Rafael Gómez', perfil: 'operador' },
  10032: { nombre: 'Laura Méndez', perfil: 'coordinacion' },
  20511: { nombre: 'Jorge Pérez', perfil: 'taller' },
};
const NO_ENCONTRADO = 'No encontramos ese número. Revisa tu gafete o pregunta a tu coordinador.';

// dentro de `export const api = { ... }`:
identificar: async (numero) => {
  const empleado = DEMO[numero];
  if (!empleado) throw new ErrorApi(404, NO_ENCONTRADO);
  return empleado;
},
iniciarSesion: async ({ numero, contrasena, unidad }) => {
  const empleado = DEMO[numero];
  if (!empleado) throw new ErrorApi(404, NO_ENCONTRADO);
  if (empleado.perfil !== 'operador' && contrasena !== 'demo1234') {
    throw new ErrorApi(401, 'La contraseña no es correcta.');
  }
  return { ...empleado, numero, unidad: unidad ?? null, token: 'demo' };
},
```
