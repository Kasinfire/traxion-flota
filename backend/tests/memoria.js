// Las pruebas nunca tocan Supabase ni Gemini: se cargan antes que el .env (dotenv no pisa lo que ya
// existe). Sin llave, el agente usa la plantilla.
process.env.FUENTE_DATOS = 'memoria';
process.env.GEMINI_API_KEY = '';
