// Lee y valida las variables de entorno en un solo lugar. El resto del código importa `env`.
import 'dotenv/config';

// Convierte FRONTEND_URL en la lista que recibe cors. Una entrada con * acepta en ese lugar
// solo letras, números y guiones (sin puntos ni /), por ejemplo cada preview de Vercel:
// https://traxion-flota-*-kasinfires-projects.vercel.app
export function origenesPermitidos(texto) {
  return texto
    .split(',')
    .map((u) => u.trim().replace(/\/+$/, ''))
    .filter(Boolean)
    .map((u) => {
      if (!u.includes('*')) return u;
      const partes = u.split('*').map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
      return new RegExp(`^${partes.join('[a-z0-9-]+')}$`);
    });
}

export const env = {
  port: Number(process.env.PORT) || 3000,
  // Una o varias direcciones separadas por coma: la local, la de Vercel y el patrón de previews.
  frontendUrls: origenesPermitidos(process.env.FRONTEND_URL || 'http://localhost:5173'),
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
