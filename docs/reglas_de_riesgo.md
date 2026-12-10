# Reglas de riesgo mecánico · v2

**Proyecto:** Hackatón Bécalos Traxión Tech Challenge 2026 · Eje 3 · Mantenimiento predictivo de flota
**Ubicación en el repo:** `docs/reglas_de_riesgo.md`
**Código que las implementa:** `backend/src/rules/` (`config.js`, `validacion.js`, `faltantes.js`, `riesgo.js`, `costos.js`, `reasignacion.js`)
**Versión de reglas:** `2.0` (se exporta como `VERSION_REGLAS` en `config.js` y se guarda en cada evaluación). El documento v2.1 solo agrega aclaraciones (5.5, 10, 10.2, 13.1), no cambia pesos ni umbrales.

`config.js` guarda pesos, umbrales, multiplicadores, palabras de S-02 y los catálogos fijos (sistemas, gravedades, condiciones). El catálogo `codigos_falla` vive en Supabase y llega al motor en el parámetro `catalogos`.

> **Nota para asistentes de IA:** este documento es la fuente de verdad del motor de reglas. Si generas o modificas código en `backend/src/rules/`, respeta exactamente estos pesos, umbrales y el orden de evaluación. Los casos de prueba de la sección 12 deben pasar. Si cambias una regla aquí, cambia también `config.js` y las pruebas, y al revés. El motor es JavaScript puro, sin dependencias de Express, Supabase ni del LLM.

---

## 1. Principio

La IA entiende el reporte y explica el resultado, pero **el puntaje y la decisión los calculan estas reglas**. El LLM nunca inventa el nivel de riesgo. Así cada recomendación se puede justificar paso por paso.

Tres ideas guían todo el motor

- **Con la seguridad de los pasajeros no se promedia.** Una regla de seguridad manda sobre cualquier puntaje.
- **No saber no significa que la unidad esté sana.** Un dato desconocido (`null`) nunca baja el riesgo. Se usa el peor caso razonable y baja la confianza.
- **Siempre se contesta la pregunta del reto.** El resultado siempre es una de tres acciones (mantener, revisar, intervenir). Lo incompleto se muestra como confianza y faltantes, nunca como un cuarto estado.
- **Verde no es autorización de circulación.** Es una prioridad de mantenimiento. La decisión de operar la toma una persona.

La flota de la demo son autobuses y vans de transporte de personal, con datos ficticios.

Los pesos son supuestos razonables con datos ficticios, no datos reales de Traxión. En una versión real se calibrarían con el historial de fallas.

---

## 2. Orden de evaluación

1. Validación de la entrada (si algo es inválido, error y no se evalúa)
2. Reglas de seguridad
3. Datos faltantes y confianza
4. Puntaje base
5. Multiplicador por condición de operación
6. Clasificación por puntaje
7. Reglas de piso (niveles mínimos)
8. Factor principal y explicación

La confianza se calcula **antes** de las reglas de piso porque F-02 depende de ella.

---

## 3. Validación de la entrada

Antes de evaluar, `validacion.js` revisa los datos. Si algo no pasa, el backend responde `400` con un mensaje claro y el motor no corre.

| ID | Regla |
|---|---|
| V-01 | `km_desde_servicio` es un número mayor o igual a 0, o `null` |
| V-02 | `intervalo_servicio_km` es un número mayor a 0, o `null` |
| V-03 | `sistema` está en el catálogo: `frenos`, `motor`, `direccion`, `llantas`, `electrico` |
| V-04 | `gravedad` está en el catálogo: `baja`, `media`, `alta`, `critica`, `desconocida` |
| V-05 | `condicion` está en el catálogo: `ciudad`, `carretera`, `sierra`, `carga_pesada`, o `null` |

Todo lo que extrae el LLM pasa por esta validación. Si el LLM regresa un valor fuera de catálogo, se descarta y el agente vuelve a preguntar.

---

## 4. Reglas de seguridad

Se revisan antes que el puntaje. Si se cumple cualquiera, el resultado es **rojo · intervenir · urgencia inmediata**, sin importar el puntaje. Igual se calcula el puntaje para mostrarlo.

| ID | Regla |
|---|---|
| S-01 | Código activo de gravedad **crítica** en sistema **frenos** o **dirección** |
| S-02 | El reporte del operador menciona una señal de peligro inmediato |
| S-03 | Código activo en **frenos** o **dirección** (de cualquier gravedad, incluida `desconocida`) **y** síntoma reportado del mismo sistema |

Urgencia por regla de seguridad: **"Inmediata · no vuelve a ruta hasta inspección"** (`urgencia_nivel: "inmediata"`).

### 4.1 Palabras que activan S-02

Se buscan en el **texto original** del reporte, dentro de `rules/` y sin pasar por el LLM. Antes de buscar, el texto se pasa a minúsculas y se le quitan los acentos.

- "no frena", "sin frenos", "pedal se va al fondo"
- "humo", "olor a quemado", "fuego"
- "se jalonea el volante", "no gira", "direccion dura de repente"
- "fuga de aire" cuando el sistema involucrado es frenos

Limitación conocida: la búsqueda no entiende negaciones ("no hay humo" activa S-02). Es intencional, en seguridad preferimos un falso positivo que termina en una inspección a un falso negativo.

### 4.2 Por qué S-03

En una flota que mueve personas, una alerta de frenos o dirección que además el operador siente al manejar ya no es una sospecha, son dos fuentes que coinciden. Además garantiza que el caso del reto salga en `intervenir` aunque el agente no logre identificar el código exacto.

---

## 5. Datos faltantes y confianza

### 5.1 Datos mínimos

- `km_desde_servicio`
- `condicion_ruta` (de la ruta asignada)
- `codigos_activos` (se considera faltante cuando `fecha_lectura_codigos` es `null`)

Normalmente vienen de la base de datos. El agente solo los pregunta si están en `null`. **Si falta un dato mínimo, la confianza es `baja` automáticamente.**

Los códigos activos vienen de `unidad_codigos`. Hay que distinguir dos casos que parecen iguales

- **Ninguno confirmado.** `fecha_lectura_codigos` tiene fecha y no hay códigos activos. La unidad no tiene fallas registradas
- **Desconocido.** `fecha_lectura_codigos` es `null`. No sabemos si tiene códigos. No suma puntos (no se inventa una falla), pero es un dato mínimo faltante y por F-02 la unidad no puede quedar en verde

Si el operador menciona una falla sin código ("tiene una falla en frenos"), se registra como código del sistema mencionado con gravedad `desconocida`. El LLM nunca asigna gravedad, la gravedad sale del catálogo.

### 5.2 Datos extra según el sistema involucrado

Un sistema está involucrado si tiene un código activo o si el síntoma reportado es de ese sistema.

| Sistema | Datos extra |
|---|---|
| `frenos` | `fecha_cambio_balatas` |
| `motor` | `nivel_aceite`, `temperatura_operacion` |
| `direccion` | `fecha_alineacion` |
| `llantas` | `presion_llantas`, `profundidad_dibujo` |
| `electrico` | `antiguedad_bateria` |
| cualquiera con gravedad `desconocida` | `codigo_exacto` |

Los datos extra no suman puntos. Solo afectan la confianza y lo que el agente pregunta.

### 5.3 Confianza

| Datos faltantes | Confianza |
|---|---|
| 0 | `alta` |
| 1 | `media` |
| 2 o más, o cualquier dato mínimo faltante | `baja` |

### 5.4 Cómo pregunta el agente

- Máximo 1 o 2 preguntas por turno (carga cognitiva)
- Primero los datos mínimos, luego los del sistema involucrado
- Antes de evaluar confirma lo que entendió, por ejemplo "Entendí vibración al frenar, sistema frenos. ¿Es correcto?"
- Cuando se pueda, ofrece botones ("Hace menos de 6 meses", "Más de 6 meses", "No sé")
- Si el usuario responde "no sé", el dato cuenta como faltante y el agente da el resultado igual con la confianza que corresponda

### 5.5 Captura con botones (sin LLM)

Si el LLM falla (RNF-07) o tarda más de 10 s, el reporte se captura con botones y llega al motor por `POST /api/evaluaciones`. Cada respuesta se traduce así, para que el mismo caso dé el mismo resultado que en el chat

| Pregunta | Respuesta | Qué recibe el motor |
|---|---|---|
| ¿Qué sistema? | Frenos, motor, dirección, llantas, eléctrico | `sistema` del catálogo |
| ¿Qué sistema? | No sé | Sin sistema. Cuenta como faltante |
| ¿Qué notaste? | Vibración, ruido, fuga, testigo encendido, pérdida de potencia, se va de lado | Síntoma del sistema elegido (P-06) |
| ¿El tablero marca una falla de ese sistema? | Sí | Código del sistema elegido con gravedad `desconocida`, igual que cuando el operador escribe "tiene falla en frenos" (5.1). Agrega `codigo_exacto` a faltantes |
| ¿El tablero marca una falla de ese sistema? | No / No sé | Sin código nuevo. "No sé" cuenta como faltante |
| ¿Pasa alguna de estas? | No frena o el pedal se va al fondo · Humo, fuego u olor a quemado · El volante se jalonea o no gira | Activa S-02 directo, sin buscar palabras |

Con estas reglas, frenos + vibración + "Sí" en el tablero activa S-03, igual que el caso del reto en el chat. El reporte guarda `canal: "botones"` y la explicación sale siempre de la plantilla.

---

## 6. Puntaje base

Se suman los puntos de cada señal.

### 6.1 Kilometraje relativo al intervalo

`K = km_desde_servicio / intervalo_servicio_km`

El intervalo vive en cada unidad (`intervalo_servicio_km`) para que se pueda configurar por marca y modelo. Si está en `null`, se usa la referencia de 50,000 km y se agrega el supuesto a la salida.

| ID | Regla | Puntos |
|---|---|---|
| P-01 | K menor a 1.0 (servicio vigente) | 0 |
| P-02 | K de 1.0 a 1.6 | +15 |
| P-03 | K mayor a 1.6 (servicio muy vencido) | +30 |
| P-03 | `km_desde_servicio` en `null` (se asume el peor caso) | +30 |

Con un intervalo de 50,000 km, P-02 equivale a 50,000 a 80,000 km y P-03 a más de 80,000 km.

### 6.2 Demás señales

| ID | Señal | Regla | Puntos |
|---|---|---|---|
| P-04 | Códigos de falla | El código activo **más grave** suma completo. Crítica +45, alta +35, media +20, baja +5 | según gravedad |
| P-04 | Gravedad desconocida | Cuenta como **alta** (+35) en frenos o dirección y como **media** (+20) en los demás sistemas | según sistema |
| P-05 | Códigos de falla | Cada código activo adicional | +10 |
| P-06 | Síntoma reportado | El operador reporta un síntoma (vibración, ruido, fuga, testigo encendido, pérdida de potencia, etc.) | +20 |
| P-07 | Síntoma y código coinciden | El síntoma es del mismo sistema que algún código activo | +10 |
| P-08 | Historial | La unidad tuvo un código en el mismo sistema en los últimos 180 días (`unidad_codigos` inactivos) | +10 |
| P-09 | Hábitos de conducción | `eventos_bruscos_100km` mayor a 5 | +10 |
| P-10 | Antigüedad | Unidad con más de 8 años | +5 |

P-08 y P-09 son señales secundarias. Si no hay dato suman 0 y no cuentan como faltante, pero la interfaz muestra "sin dato". Está declarado en limitaciones.

---

## 7. Multiplicador por condición de operación

| Condición | Multiplicador | Por qué |
|---|---|---|
| `ciudad` | ×1.0 | Velocidad baja, cerca de talleres |
| `carretera` | ×1.1 | Velocidad alta, más lejos de apoyo |
| `sierra` | ×1.3 | Pendientes y curvas, exige mucho a frenos y motor |
| `carga_pesada` | ×1.3 | Ruta industrial con ocupación completa y paradas frecuentes, más esfuerzo en todos los sistemas |
| `null` | ×1.3 | Ruta desconocida, se asume el peor caso |

**Puntaje final** = `Math.min(100, Math.round(base × multiplicador))`

La clasificación siempre usa el puntaje ya redondeado.

---

## 8. Clasificación por puntaje

| Puntaje final | Nivel | Acción | Urgencia | `urgencia_nivel` |
|---|---|---|---|---|
| 0 a 39 | `verde` | `mantener` | Siguiente servicio programado | `baja` |
| 40 a 69 | `amarillo` | `revisar` | En los próximos 7 días | `media` |
| 70 a 100 | `rojo` | `intervenir` | En 24 a 48 horas · no sale a ruta de sierra ni carga pesada | `alta` |

Si aplica una regla de seguridad, la urgencia es "Inmediata · no vuelve a ruta hasta inspección" (`inmediata`).

---

## 9. Reglas de piso

Después de clasificar se aplican niveles mínimos. Una regla de piso solo puede **subir** el nivel, nunca bajarlo.

| ID | Regla | Nivel mínimo |
|---|---|---|
| F-01 | K mayor o igual a 1.0 (servicio vencido) | `amarillo` |
| F-02 | Confianza `baja` | `amarillo` |
| F-03 | Se cumplió una regla de seguridad | `rojo` |

En `reglas_piso_aplicadas` solo se listan las reglas cuya condición se cumple **y** cuyo nivel mínimo es mayor que el nivel por puntaje. Si F-01 se cumple pero el puntaje ya dio amarillo, no se lista.

Si `km_desde_servicio` es `null`, F-01 no se evalúa (no sabemos si está vencido), pero F-02 sí aplica por el dato mínimo faltante.

Cuando una regla de piso cambia el nivel, se dice en la explicación, por ejemplo "Subió a amarillo porque faltan datos para confirmar".

---

## 10. Factor principal y explicación

- **Factor principal.** Si se cumplió una regla de seguridad, es esa regla (`S-01`, `S-02` o `S-03`). Si no, es la señal que más puntos aportó al puntaje base. En empate gana en este orden: códigos (P-04), síntoma (P-06), kilometraje (P-02/P-03), el resto.
- **Explicación.** El LLM la redacta a partir del objeto de resultado (sección 11). No puede cambiar nivel, acción ni urgencia. Si el LLM no responde, el sistema arma la explicación con una plantilla usando `factores`, `reglas_piso_aplicadas`, `faltantes` y `supuestos`. En la interfaz, el resultado del motor y la explicación se muestran por separado.
- **Faltantes con regla de seguridad.** Si hay `regla_seguridad`, ningún dato faltante puede cambiar la acción. La interfaz lo dice ("con la regla S-03 activa, estos datos no cambian la acción"). Sin regla de seguridad, si aplica F-02 la interfaz dice que la unidad no baja de amarillo mientras falten datos.
- **Regla de piso visible.** Si `reglas_piso_aplicadas` no está vacío, el detalle muestra el nivel por puntaje y el nivel final, por ejemplo "Verde 39 → Revisar por F-02".

### 10.2 Lo que ve el operador

El operador ve el resultado simplificado: semáforo, acción, urgencia y un aviso según `urgencia_nivel`. No ve puntaje, factores ni IDs de reglas. El coordinador ve el resultado completo.

| `urgencia_nivel` | Aviso al operador |
|---|---|
| `inmediata` | "Por seguridad, no salgas a ruta hasta que coordinación te confirme" |
| `alta` | "No salgas a ruta de sierra ni carga pesada. Coordinación te dirá qué unidad usar" |
| `media` o `baja` | "Reporte enviado. Coordinación decide si la unidad sale" |

Ningún aviso dice "puedes salir". Verde no es autorización de circulación.

### 10.1 Orden de prioridad en la tabla de flota

1. Unidades con regla de seguridad (`regla_seguridad` distinto de `null`)
2. Nivel, de rojo a verde
3. Puntaje, de mayor a menor
4. En empate, primero confianza `baja`, luego `media`, luego `alta`

Así una unidad con S-02 y puntaje 20 aparece arriba de una roja con 75. Un puntaje menor puede tener más prioridad.

---

## 11. Formato de salida del motor

La función principal es `evaluarUnidad(unidad, reporte, catalogos, hoy)`. La forma de cada parámetro está al inicio de `backend/src/rules/riesgo.js`. `factores` viene ordenado de más a menos puntos y `sistema_principal` es el sistema del factor principal (o `null`), que usa el costo de esperar. Este objeto es el contrato entre backend, agente y frontend. Se guarda completo en `evaluaciones.resultado`.

Ejemplo con el caso literal del reto (T-09)

```json
{
  "version_reglas": "2.0",
  "unidad_id": "U-07",
  "puntaje_base": 95,
  "multiplicador": 1.3,
  "puntaje": 100,
  "nivel_por_puntaje": "rojo",
  "nivel": "rojo",
  "accion": "intervenir",
  "urgencia": "Inmediata · no vuelve a ruta hasta inspección",
  "urgencia_nivel": "inmediata",
  "regla_seguridad": "S-03",
  "reglas_piso_aplicadas": [],
  "factores": [
    { "id": "P-04", "descripcion": "Falla en frenos sin código exacto (se toma como gravedad alta)", "puntos": 35 },
    { "id": "P-03", "descripcion": "Servicio muy vencido, 82,000 km con intervalo de 50,000 (K = 1.64)", "puntos": 30 },
    { "id": "P-06", "descripcion": "Síntoma reportado: vibración al frenar", "puntos": 20 },
    { "id": "P-07", "descripcion": "El síntoma coincide con la falla de frenos", "puntos": 10 }
  ],
  "factor_principal": "S-03",
  "sistema_principal": "frenos",
  "faltantes": ["codigo_exacto", "fecha_cambio_balatas"],
  "confianza": "baja",
  "supuestos": ["Falla de frenos sin gravedad confirmada, se tomó como alta"]
}
```

---

## 12. Casos de prueba

Van en `backend/tests/riesgo.test.js` y tienen que pasar. En todos, `intervalo_servicio_km = 50,000` y la lectura de códigos tiene fecha, salvo en T-12.

| Caso | Datos | Cálculo | Resultado esperado |
|---|---|---|---|
| **T-01 Caso del reto con código** | 82,000 km, código C1201 (frenos, alta), vibración al frenar, sierra, sin fecha de balatas | Se activa S-03. Base 30 + 35 + 20 + 10 = 95, ×1.3 = 123.5, tope 100 | `rojo`, `intervenir`, `inmediata`, `regla_seguridad: "S-03"`, puntaje 100, faltantes `["fecha_cambio_balatas"]`, confianza `media` |
| **T-02 Seguridad por código** | 20,000 km, código C1210 (frenos, crítica), sin síntomas, ciudad, con fecha de balatas | Se activa S-01. Base 45 ×1.0 = 45 → amarillo | `rojo`, `intervenir`, `regla_seguridad: "S-01"`, `reglas_piso_aplicadas: ["F-03"]` |
| **T-03 Seguridad por reporte** | 15,000 km, sin códigos, reporte "El pedal se va al fondo" (con mayúscula), ciudad, con fecha de balatas | Se activa S-02. Base 20 ×1.0 = 20 → verde | `rojo`, `intervenir`, `regla_seguridad: "S-02"`, `reglas_piso_aplicadas: ["F-03"]` |
| **T-04 Unidad sana** | 30,000 km, sin códigos, sin síntomas, ciudad | 0 ×1.0 = 0 | `verde`, `mantener`, confianza `alta`, sin reglas de piso |
| **T-05 Piso por servicio vencido** | 85,000 km, sin códigos, sin síntomas, sierra | 30 ×1.3 = 39 → verde, pero aplica F-01 | `amarillo`, `revisar`, confianza `alta`, `reglas_piso_aplicadas: ["F-01"]` |
| **T-06 Piso por vencido y confianza baja** | 60,000 km, código P0300 (motor, media), carretera, sin nivel de aceite ni temperatura | 15 + 20 = 35, ×1.1 = 38.5 → 39 → verde | `amarillo`, `revisar`, confianza `baja`, `reglas_piso_aplicadas: ["F-01", "F-02"]` |
| **T-07 Rojo por suma de señales** | 55,000 km, código C0750 (llantas, media), síntoma "se va de lado" (llantas), carretera, con presión y dibujo | 15 + 20 + 20 + 10 = 65, ×1.1 = 71.5 → 72 | `rojo`, `intervenir`, urgencia `alta`, `regla_seguridad: null` |
| **T-08 Amarillo normal** | 70,000 km, código P0520 (motor, alta), sin síntomas, ciudad, con aceite y temperatura | 15 + 35 = 50 ×1.0 = 50 | `amarillo`, `revisar`, confianza `alta`, sin reglas de piso listadas |
| **T-09 Caso literal del reto** | 82,000 km, "falla en frenos" sin código, vibración al frenar, sierra, sin fecha de balatas | Se activa S-03. Gravedad desconocida en frenos cuenta como alta. 30 + 35 + 20 + 10 = 95, ×1.3 → 100 | `rojo`, `intervenir`, `inmediata`, `regla_seguridad: "S-03"`, faltantes `["codigo_exacto", "fecha_cambio_balatas"]`, confianza `baja` |
| **T-10 Unidad sin datos** | `km_desde_servicio: null`, ruta `null`, sin códigos, sin síntomas | 30 ×1.3 = 39 → verde | `amarillo`, `revisar`, confianza `baja`, faltantes `["km_desde_servicio", "condicion_ruta"]`, `reglas_piso_aplicadas: ["F-02"]` |
| **T-11 Validación** | `km_desde_servicio: -5` y, en otro caso, `intervalo_servicio_km: 0` | No se evalúa | Lanza error de validación (V-01, V-02) |
| **T-12 Códigos sin lectura** | 30,000 km, `fecha_lectura_codigos: null`, sin síntomas, ciudad | 0 ×1.0 = 0 → verde | `amarillo`, `revisar`, confianza `baja`, faltantes `["codigos_activos"]`, `reglas_piso_aplicadas: ["F-02"]` |

T-09, T-10 y T-12 son las pruebas que más hay que enseñar en la demo. T-09 es la pregunta del reto tal cual. T-10 y T-12 demuestran que no saber no significa que la unidad esté sana.

---

## 13. Reglas de los diferenciadores

### 13.1 Costo de esperar (RF-23)

Usa la tabla `costos_sistema` de la base (semilla en `backend/src/data/semilla.js`, `COSTOS_SISTEMA`) con valores **ficticios** en MXN, por sistema y uno `general`.

```
costo_si_falla = correctivo + grua + (dias_fuera_correctivo × costo_dia_unidad_parada)
costo_de_esperar = costo_si_falla - preventivo
```

- Se calcula para el sistema del factor principal. Si el factor principal es una regla de seguridad, se usa el sistema que la activó (en S-02, el sistema del reporte). Si no hay sistema involucrado, se usa `general`.
- La función vive en `rules/costos.js` y recibe la tabla de costos como parámetro, para que se pueda probar sin leer archivos.
- Solo se calcula para unidades en `amarillo` o `rojo`.
- El dashboard muestra la **exposición de la flota** como la suma del `costo_de_esperar` de esas unidades. Se presenta como "costo si las fallas ocurren", no como ahorro garantizado.

Valores de ejemplo para arrancar (ficticios, el equipo los ajusta)

| Sistema | preventivo | correctivo | grua | dias_fuera_correctivo | costo_dia_unidad_parada |
|---|---|---|---|---|---|
| frenos | 8,000 | 35,000 | 12,000 | 4 | 6,000 |
| motor | 12,000 | 90,000 | 12,000 | 10 | 6,000 |
| direccion | 6,000 | 30,000 | 12,000 | 3 | 6,000 |
| llantas | 5,000 | 15,000 | 8,000 | 1 | 6,000 |
| electrico | 3,000 | 12,000 | 8,000 | 2 | 6,000 |
| general | 6,000 | 30,000 | 10,000 | 3 | 6,000 |

### 13.2 Reasignación de ruta (RF-24)

La elección de la candidata es una función pura en `rules/reasignacion.js`. Aplicar el cambio en Supabase le toca a `services/reasignacion.service.js`.

Si una unidad queda en `rojo` y su ruta es `sierra` o `carga_pesada`

1. Se buscan unidades en `verde`, con ruta de `ciudad` y del **mismo `tipo_unidad`** (autobús por autobús, van por van)
2. Para cada candidata se recalcula su riesgo **como si** tuviera la ruta exigente. Solo se sugiere si sigue en `verde`
3. Se sugiere la candidata con menor puntaje proyectado
4. Si no hay ninguna, se sugiere suspender la ruta o pedir unidad de respaldo, y se escala al coordinador
5. El cambio solo se aplica cuando el coordinador lo confirma con un botón

Al confirmar, la candidata toma la ruta exigente (`cubre_ruta_de` guarda a quién cubre) y la unidad roja pasa a `estado_mantenimiento: pendiente`. **La unidad roja no se manda a la ruta de ciudad**, queda fuera de operación hasta su inspección. La ruta de ciudad que deja la candidata se muestra como "pendiente de cubrir".

### 13.3 Estado de seguimiento (RF-30)

Cada unidad tiene `estado_mantenimiento`: `sin_accion`, `pendiente`, `programada`, `en_taller`, `liberada`.

- Cambiar el estado **no borra** la alerta
- Para pasar a `liberada` el coordinador confirma el servicio. Eso pone `km_desde_servicio = 0`, `fecha_ultimo_servicio = hoy`, marca los códigos como inactivos y se vuelve a evaluar la unidad
- Si el taller registró el resultado (RF-36), el coordinador lo ve antes de liberar. Si no le cuadra, regresa la unidad a `en_taller` con un comentario
- `alerta_correcta` del resultado del taller (`si`, `en_parte`, `no`) es el primer dato para medir la efectividad de las alertas (sección 14)

### 13.4 Agenda de taller (RF-25, solo si sobra tiempo)

- Capacidad fija por día (por ejemplo 3 unidades)
- Primero las rojas por puntaje de mayor a menor, después las amarillas dentro de sus 7 días
- Las verdes no entran

---

## 14. Limitaciones

- Pesos y umbrales definidos por el equipo con supuestos, no calibrados con datos reales
- Catálogo de códigos de falla reducido y ficticio
- Costos ficticios
- S-02 busca palabras y no entiende negaciones
- P-08 y P-09 suman 0 cuando no hay dato
- No detecta lecturas desactualizadas (solo distingue si hay o no lectura de códigos)
- El catálogo de códigos es ficticio y no sirve para interpretar códigos reales de fabricantes
- No considera horas de motor ni historial por marca y modelo (siguiente paso)
- No mide todavía la efectividad de las alertas (cuántas terminaron en falla real y cuántas fueron falsas alarmas). Es el primer paso para calibrar los pesos con datos de Traxión
