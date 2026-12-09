// Escribe frontend/public/flota_respaldo.json con la flota evaluada por el motor (RNF-10).
// Usa los datos de semilla.js en memoria, sin servidor ni llaves. Uso: npm run respaldo
import { writeFileSync } from 'node:fs';
import { memoria } from '../src/data/memoria.js';
import { evaluarFlota } from '../src/services/evaluaciones.service.js';

const flota = evaluarFlota(await memoria.listarUnidades(), await memoria.catalogos());
writeFileSync(
  new URL('../../frontend/public/flota_respaldo.json', import.meta.url),
  `${JSON.stringify(flota, null, 2)}\n`,
);
console.log(`flota_respaldo.json listo con ${flota.length} unidades`);
