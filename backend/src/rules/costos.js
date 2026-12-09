// Costo de esperar (docs/reglas_de_riesgo.md, 13.1). Recibe la tabla de costos como parámetro.
// Solo para amarillo y rojo. Usa el sistema del factor principal o `general` si no hay.
export function costoDeEsperar(resultado, costos) {
  if (resultado.nivel === 'verde') return null;
  const c = costos[resultado.sistema_principal] ?? costos.general;
  const costoSiFalla = c.correctivo + c.grua + c.dias_fuera_correctivo * c.costo_dia_unidad_parada;
  return costoSiFalla - c.preventivo;
}
