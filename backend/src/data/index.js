// Elige de dónde salen los datos según FUENTE_DATOS. Los services solo importan `datos`.
import { env } from '../config/env.js';
import { memoria } from './memoria.js';
import { supabaseDatos } from './supabase.js';
import { supabase } from '../config/supabase.js';

if (env.fuenteDatos === 'supabase' && !supabase) {
  throw new Error(
    'FUENTE_DATOS=supabase necesita SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY en el .env',
  );
}

export const datos = env.fuenteDatos === 'supabase' ? supabaseDatos : memoria;
