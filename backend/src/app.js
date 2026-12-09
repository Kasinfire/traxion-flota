import express from 'express';
import cors from 'cors';
import { env } from './config/env.js';
import { manejarErrores, rutaNoEncontrada } from './middlewares/errores.js';

export const app = express();

app.use(cors({ origin: env.frontendUrl }));
app.use(express.json());

app.get('/health', (req, res) => res.json({ ok: true }));

// Monta aquí las rutas de routes/ cuando existan, por ejemplo:
// app.use('/api/unidades', unidadesRoutes);

app.use(rutaNoEncontrada);
app.use(manejarErrores);
