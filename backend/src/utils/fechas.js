// Fechas en la hora de la flota (Guadalajara). Render corre en UTC: sin esto, después de las 6 pm
// "hoy" ya sería mañana.
const ZONA = 'America/Mexico_City';

// 'YYYY-MM-DD' de hoy (o de la fecha dada) en la zona de la flota.
export const hoyFlota = (fecha = new Date()) =>
  fecha.toLocaleDateString('en-CA', { timeZone: ZONA });
