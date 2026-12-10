import express from 'express';
import cors from 'cors';
import { env } from './config/env.js';
import { manejarErrores, rutaNoEncontrada } from './middlewares/errores.js';
import { agendaRoutes } from './routes/agenda.routes.js';
import { agenteRoutes } from './routes/agente.routes.js';
import { evaluacionesRoutes } from './routes/evaluaciones.routes.js';
import { sesionRoutes } from './routes/sesion.routes.js';
import { unidadesRoutes } from './routes/unidades.routes.js';

export const app = express();

// Render pasa las peticiones por un proxy: así req.ip es la del usuario (limitarIntentos).
app.set('trust proxy', 1);

app.use(cors({ origin: env.frontendUrls }));
app.use(express.json());

app.get('/health', (req, res) => res.json({ ok: true }));

app.use('/api/sesion', sesionRoutes);
app.use('/api/unidades', unidadesRoutes);
app.use('/api/evaluaciones', evaluacionesRoutes);
app.use('/api/agenda', agendaRoutes);
app.use('/api/agente', agenteRoutes);

app.use(rutaNoEncontrada);
app.use(manejarErrores);
