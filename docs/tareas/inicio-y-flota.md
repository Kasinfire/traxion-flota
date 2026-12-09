# Inicio y Centro de control de flota

**Responsable:** Mariola · **Prioridad:** Alta

Wireframes:
- [0 · Inicio](https://claude.ai/artifact/FrJAC8Cfs4wRvpFNc3NBZK#artboard-Inicio)
- [1 · Centro de control de flota](https://claude.ai/artifact/FrJAC8Cfs4wRvpFNc3NBZK#artboard-Main)

## 1. Inicio (`frontend/src/pages/Inicio.jsx`)

Requerimientos: RF-31, RF-32, RF-34, RNF-13 y el flujo de acceso de REQUERIMIENTOS 3.6.

Un solo campo de número de empleado. El perfil lo decide el backend, nadie elige su perfil.

1. Número + "Continuar" → `POST /api/sesion/identificar` → `{ nombre, perfil }`
2. Según el perfil
   - `coordinacion` o `taller`: pide contraseña → `POST /api/sesion` → token → navega a `/flota` o `/taller`
   - `operador`: pide la unidad (escrita o del QR) → `POST /api/sesion` → navega a `/reportar/:unidadId`
3. "No soy yo" regresa al paso 1 y borra todo
4. Número que no existe: "No encontramos ese número. Revisa tu gafete o pregunta a tu coordinador". Nunca digas qué perfil tendría
5. Los números de prueba (40218, 10032, 20511) solo se ven si `import.meta.env.VITE_DEMO === 'true'`

Mientras no exista el backend de sesión, simula las respuestas dentro de `services/api.js` (no en la página) y deja un comentario `// simulado` para quitarlo después.

## 2. Centro de control de flota (`frontend/src/pages/Flota.jsx`)

Requerimientos: RF-19, RF-20, RF-22, RF-29, UX-06.

Partes de la pantalla, de izquierda a derecha:

| Parte | Componente | Qué muestra |
|---|---|---|
| Indicadores | `components/Indicadores.jsx` | Rojo · Intervenir, Amarillo · Revisar, Verde · Mantener, Confianza baja y "Costo si las fallas ocurren" (suma de `costo_de_esperar`) |
| Unidad seleccionada | dentro de la página | ID, ruta, estado por sistema y botón "Ver U-xx" → `/unidades/:id` |
| Atender primero | `components/TablaFlota.jsx` | Unidad, Ruta, Motivo, Urgencia, Confianza. Filtro "Requieren atención / Todas" |
| Taller de hoy y Faltan datos | dentro de la página | Unidades programadas y unidades con faltantes, con botón "Capturar" |

Reglas de la tabla:
- **No reordenes.** `GET /api/unidades` ya viene ordenado (reglas 10.1)
- Semáforo con `components/Semaforo.jsx` (color y texto, nunca solo color)
- Urgencia corta con `URGENCIA_CORTA[urgencia_nivel]` de `lib/niveles.js`
- Motivo: si hay `regla_seguridad`, empieza con ella ("S-03 · ..."). Si hay `reglas_piso_aplicadas`, termina con ellas ("· F-02")
- Confianza baja en negritas y color ámbar (`--amarillo-texto`)
- Nunca escribas "disponible" para una unidad verde

## 3. Datos

Mientras no exista la API, usa `frontend/public/flota_respaldo.json` a través de `hooks/useUnidades.js`. Escribe a mano 8 unidades con la forma de abajo, copiando los casos de la tabla de los wireframes (U-07, U-03, U-11, U-05, U-14, U-16, U-09, U-02).

Forma de cada unidad en `GET /api/unidades` (REQUERIMIENTOS 2.3):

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

Campos de `evaluacion` que usa la pantalla: `nivel`, `accion`, `urgencia_nivel`, `regla_seguridad`, `reglas_piso_aplicadas`, `puntaje`, `confianza`, `faltantes`, `factor_principal`.

## 4. Base que ya existe (no la repitas)

- `components/base/`: `Layout`, `Boton`, `Tarjeta`, `Etiqueta`, `Campo`
- `components/Semaforo.jsx`
- `lib/niveles.js`: colores por nivel, urgencia corta, confianza
- `styles/tokens.css`: todos los colores y medidas
- `services/api.js`: agrega cada endpoint como una función de una línea

Si necesitas un componente nuevo que también serviría en otra pantalla, ponlo en `components/base/` y avísale al equipo.

## 5. Listo cuando

- [ ] Inicio entra con 10032 + `demo1234` a Flota y con 40218 + U-07 a Reportar
- [ ] Los números de prueba desaparecen con `VITE_DEMO=false`
- [ ] La tabla muestra las 8 unidades en el orden en que llegan, con semáforo, urgencia y confianza
- [ ] Clic en una fila cambia la unidad seleccionada. "Ver" abre `/unidades/:id`
- [ ] Ningún hex suelto en los componentes: todo con `var(--...)`
- [ ] `npm run lint` y `npm run build` pasan
