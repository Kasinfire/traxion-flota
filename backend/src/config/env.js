// Lee y valida las variables de entorno en un solo lugar. El resto del código importa `env`.
import 'dotenv/config';

export const env = {
  port: Number(process.env.PORT) || 3000,
  // Una o varias direcciones separadas por coma, por ejemplo la local y la de Vercel.
  frontendUrls: (process.env.FRONTEND_URL || 'http://localhost:5173')
    .split(',')
    .map((u) => u.trim()),
  // memoria: datos de supabase/semilla en memoria, sin llaves. supabase: base real.
  fuenteDatos: process.env.FUENTE_DATOS === 'supabase' ? 'supabase' : 'memoria',
  supabaseUrl: process.env.SUPABASE_URL || '',
  supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY || '',
  geminiApiKey: process.env.GEMINI_API_KEY || '',
  geminiModel: process.env.GEMINI_MODEL || '',
  sesionSecreto: process.env.SESION_SECRETO || 'solo-para-desarrollo-local',
  // Solo local: deja probar las rutas sin iniciar sesión. Nunca en Render.
  sesionOpcional: process.env.SESION_OPCIONAL === 'true',
  contrasenaDemo: process.env.SESION_CONTRASENA_DEMO || 'demo1234',
};
