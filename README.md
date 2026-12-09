# MILLA · Anticipa. Opera. Avanza.

Mantenimiento de flota basado en riesgo. Hackatón Bécalos Traxión Tech Challenge 2026, Eje 3.

El operador cuenta lo que siente en la unidad, la IA lo convierte en datos, un motor de reglas calcula el riesgo y coordinación decide si la unidad **se mantiene, se revisa o se interviene**. La IA entiende y explica; las reglas deciden.

> En construcción. Las secciones de problema, impacto y limitaciones se completan antes de la entrega.

## Si eres del equipo, empieza aquí

1. Busca tu guía en [`docs/tareas/`](docs/tareas/). Dice qué construir, qué archivos tocar y cuándo está listo
2. Prepara tu computadora con los pasos de [Correr en local](#correr-en-local)
3. Crea tu rama y trabaja como dice [`CONTRIBUTING.md`](CONTRIBUTING.md)
4. Antes de crear un componente, estilo o función, revisa si ya existe. La tabla "No te repitas" está en la sección 7 de [`REQUERIMIENTOS.md`](REQUERIMIENTOS.md)

No necesitas leer todo `REQUERIMIENTOS.md`. Tu guía te dice qué secciones importan.

## Correr en local

Necesitas Node.js 20 o más nuevo.

**Backend** (http://localhost:3000)

```bash
cd backend
cp .env.example .env
npm install
npm run dev
```

Abre http://localhost:3000/health. Si responde `{"ok":true}`, el backend está listo. Sin llaves funciona con los datos de prueba en memoria (`FUENTE_DATOS=memoria`). La llave de Gemini y las de Supabase van solo en `backend/.env`.

`npm test` corre las pruebas del motor. `npm run seed` regenera `supabase/seed.sql` y `npm run respaldo` regenera `frontend/public/flota_respaldo.json`, los dos desde `backend/src/data/semilla.js`.

**Frontend** (http://localhost:5173)

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

**Antes de abrir un PR**

```bash
npm run lint    # en backend y en frontend
npm test        # en backend
```

## Dónde está cada cosa

| Carpeta | Qué hay |
|---|---|
| `frontend/src/pages/` | Una página por pantalla: Inicio, Flota, Unidad, Reportar, Taller |
| `frontend/src/components/base/` | Piezas compartidas: Layout, Boton, Tarjeta, Etiqueta, Campo |
| `frontend/src/styles/tokens.css` | Todos los colores y medidas |
| `frontend/src/lib/niveles.js` | Colores y textos de rojo, amarillo y verde |
| `frontend/src/services/api.js` | Única forma de llamar al backend |
| `backend/src/rules/` | Motor de reglas. Aquí se calcula el riesgo |
| `backend/src/agent/` | Conversación con Gemini |
| `backend/tests/` | Pruebas del motor (T-01 a T-12) |
| `supabase/` | Tablas y datos de prueba |
| `docs/` | Reglas de riesgo, guías por tarea y UX |

Los archivos que solo tienen un comentario están vacíos a propósito: el comentario dice qué va ahí y qué requerimiento cumple.

## Cómo probar la demo

- Link de la app: _pendiente_
- Números de prueba: **40218** operador, **10032** coordinación, **20511** taller. Contraseña de demo `demo1234`
- Caso del reto: entra como 40218 con la unidad U-07, escribe "tiene falla en frenos y vibra al frenar en la bajada" y responde "No sé" a las balatas. Luego entra como 10032 y verás U-07 primero por la regla de seguridad S-03

## Documentos

- [Requerimientos](REQUERIMIENTOS.md): qué se construye, stack, API, base de datos y estructura
- [Reglas de riesgo](docs/reglas_de_riesgo.md): cómo se calcula el riesgo y los casos de prueba
- [Guías por tarea](docs/tareas/)
- [Wireframes](https://claude.ai/artifact/FrJAC8Cfs4wRvpFNc3NBZK)
- [Bitácora de IA](BITACORA_IA.md)

