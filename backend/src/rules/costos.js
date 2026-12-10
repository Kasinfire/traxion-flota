// Costo de esperar (docs/reglas_de_riesgo.md, 13.1). Recibe la tabla de costos como parámetro.
// Solo para amarillo y rojo. Usa el sistema del factor principal o `general` si no hay.

export function desgloseCosto(resultado, costos) {
  if (resultado.nivel === 'verde') return null;
  const sistema = costos[resultado.sistema_principal] ? resultado.sistema_principal : 'general';
  const c = costos[sistema];
  const costo_si_falla =
    c.correctivo + c.grua + c.dias_fuera_correctivo * c.costo_dia_unidad_parada;
  return {
    sistema,
    preventivo: c.preventivo,
    costo_si_falla,
    dias_fuera: c.dias_fuera_correctivo,
    costo_de_esperar: costo_si_falla - c.preventivo,
  };
}

export const costoDeEsperar = (resultado, costos) =>
  desgloseCosto(resultado, costos)?.costo_de_esperar ?? null;

// Filas de costos_sistema → { frenos: { preventivo, ... }, general: { ... } }, la forma que usa
// desgloseCosto. Postgres puede regresar numeric como texto: se pasa a número.
export const porSistema = (filas = []) =>
  Object.fromEntries(
    filas.map(({ sistema, ...c }) => [
      sistema,
      Object.fromEntries(Object.entries(c).map(([k, v]) => [k, Number(v)])),
    ]),
  );
