import { NOMBRE_SISTEMA, SISTEMAS } from './textos.js';

// Etiqueta corta del nivel de un sistema: "Crítico" cuando decide una regla de seguridad.
export const etiquetaSistema = (s) =>
  s.nivel === 'rojo'
    ? s.regla_seguridad
      ? 'Crítico'
      : 'Intervenir'
    : s.nivel === 'amarillo'
      ? 'Revisar'
      : 'Mantener';

// "Dirección, Eléctrico": los sistemas que no aparecen en la lista con problema.
export const sinAlertas = (conProblema) =>
  SISTEMAS.filter((s) => !conProblema.includes(s)).map((s) => NOMBRE_SISTEMA[s]);
