// Motor de reglas (docs/reglas_de_riesgo.md). JavaScript puro: sin Express, Supabase ni LLM.
//
// evaluarUnidad(unidad, reporte, catalogos, hoy) devuelve el objeto de la sección 11.
//
// unidad: { id, tipo_unidad, anio, km_desde_servicio, intervalo_servicio_km, fecha_lectura_codigos,
//           eventos_bruscos_100km, ruta: { condicion } | null, codigos: [{ codigo, activo, fecha_detectado }],
//           datos_extra: { fecha_cambio_balatas, nivel_aceite, ... } }
// reporte (opcional): { texto_original, sistema, sintoma, codigo, falla_en_tablero, senal_peligro,
//           datos_extra: {...}, no_sabe: ['sistema', ...] }
//   - sistema + sintoma: lo que notó el operador (P-06)
//   - codigo: código exacto que dijo el operador, se busca en el catálogo
//   - falla_en_tablero: "tiene falla en frenos" sin código → gravedad desconocida (reglas 5.1)
//   - senal_peligro: casilla de peligro de la captura con botones → S-02 directo (reglas 5.5)
//   - datos_extra: un campo en null significa "No sé"
// catalogos: { codigos_falla: [{ codigo, sistema, descripcion, gravedad }] }

import { hoyFlota } from '../utils/fechas.js';
import {
  ACCION,
  ANTIGUEDAD_LIMITE_ANIOS,
  EVENTOS_BRUSCOS_LIMITE,
  HISTORIAL_DIAS,
  INTERVALO_REFERENCIA_KM,
  KILOMETRAJE,
  MULTIPLICADORES,
  MULTIPLICADOR_DESCONOCIDO,
  NOMBRE_SISTEMA,
  ORDEN_NIVEL,
  PALABRAS_PELIGRO,
  PALABRAS_PELIGRO_FRENOS,
  PUNTOS,
  PUNTOS_GRAVEDAD,
  SISTEMAS_CRITICOS,
  UMBRALES,
  URGENCIA,
  URGENCIA_POR_NIVEL,
  VERSION_REGLAS,
} from './config.js';
import { calcularConfianza, calcularFaltantes } from './faltantes.js';
import { buscarCodigo, validarReporte, validarUnidad } from './validacion.js';

const DIA_MS = 24 * 60 * 60 * 1000;
const km = (n) => n.toLocaleString('en-US');
const GRAVEDAD_TEXTO = { critica: 'crítica', alta: 'alta', media: 'media', baja: 'baja' };

export const normalizar = (texto = '') => texto.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

const puntosCodigo = (c) =>
  c.gravedad === 'desconocida'
    ? SISTEMAS_CRITICOS.includes(c.sistema)
      ? 35
      : 20
    : PUNTOS_GRAVEDAD[c.gravedad];

// Códigos activos con su sistema y gravedad del catálogo, más los que trae el reporte.
function resolverCodigos(unidad, reporte, catalogos, supuestos) {
  const codigos = [];
  for (const uc of unidad.codigos ?? []) {
    if (!uc.activo) continue;
    const c = buscarCodigo(uc.codigo, catalogos);
    if (c && !codigos.some((x) => x.codigo === c.codigo)) codigos.push({ ...c });
  }
  if (reporte?.codigo) {
    const c = buscarCodigo(reporte.codigo, catalogos);
    if (c && !codigos.some((x) => x.codigo === c.codigo)) codigos.push({ ...c });
  }
  if (
    reporte?.falla_en_tablero &&
    reporte.sistema &&
    !codigos.some((c) => c.sistema === reporte.sistema)
  ) {
    codigos.push({ codigo: null, sistema: reporte.sistema, gravedad: 'desconocida' });
  }
  for (const c of codigos.filter((x) => x.gravedad === 'desconocida')) {
    const comoAlta = SISTEMAS_CRITICOS.includes(c.sistema);
    supuestos.push(
      `Falla de ${NOMBRE_SISTEMA[c.sistema]} sin gravedad confirmada, se tomó como ${comoAlta ? 'alta' : 'media'}`,
    );
  }
  return codigos;
}

// Reglas 4. Devuelve { id, sistema } de la primera regla que se cumple, o null.
function reglaDeSeguridad({ codigos, sintoma, reporte, sistemasInvolucrados }) {
  const critico = codigos.find(
    (c) => SISTEMAS_CRITICOS.includes(c.sistema) && c.gravedad === 'critica',
  );
  if (critico) return { id: 'S-01', sistema: critico.sistema };

  const texto = normalizar(reporte?.texto_original ?? '');
  const palabras = sistemasInvolucrados.includes('frenos')
    ? [...PALABRAS_PELIGRO, ...PALABRAS_PELIGRO_FRENOS]
    : PALABRAS_PELIGRO;
  if (reporte?.senal_peligro || palabras.some((p) => texto.includes(p))) {
    return { id: 'S-02', sistema: reporte?.sistema ?? null };
  }

  if (
    sintoma?.sistema &&
    SISTEMAS_CRITICOS.includes(sintoma.sistema) &&
    codigos.some((c) => c.sistema === sintoma.sistema)
  ) {
    return { id: 'S-03', sistema: sintoma.sistema };
  }
  return null;
}

// Reglas 6. Cada factor: { id, descripcion, puntos, sistema }.
function puntajeBase({
  unidad,
  codigos,
  sintoma,
  sistemasInvolucrados,
  catalogos,
  hoy,
  supuestos,
}) {
  const factores = [];
  let K = null;

  let intervalo = unidad.intervalo_servicio_km;
  if (intervalo === null || intervalo === undefined) {
    intervalo = INTERVALO_REFERENCIA_KM;
    supuestos.push(
      `Intervalo de servicio desconocido, se usó la referencia de ${km(INTERVALO_REFERENCIA_KM)} km`,
    );
  }
  const kmServicio = unidad.km_desde_servicio;
  if (kmServicio === null || kmServicio === undefined) {
    factores.push({
      id: 'P-03',
      descripcion: 'Kilometraje desde el servicio desconocido (se asume muy vencido)',
      puntos: KILOMETRAJE.puntos_muy_vencido,
    });
    supuestos.push('Km desde el servicio desconocido, se tomó como servicio muy vencido');
  } else {
    K = kmServicio / intervalo;
    const texto = `${km(kmServicio)} km con intervalo de ${km(intervalo)} (K = ${K.toFixed(2)})`;
    if (K > KILOMETRAJE.muy_vencido) {
      factores.push({
        id: 'P-03',
        descripcion: `Servicio muy vencido, ${texto}`,
        puntos: KILOMETRAJE.puntos_muy_vencido,
      });
    } else if (K >= KILOMETRAJE.vencido) {
      factores.push({
        id: 'P-02',
        descripcion: `Servicio vencido, ${texto}`,
        puntos: KILOMETRAJE.puntos_vencido,
      });
    }
  }

  if (codigos.length) {
    const principal = [...codigos].sort((a, b) => puntosCodigo(b) - puntosCodigo(a))[0];
    const nombre = NOMBRE_SISTEMA[principal.sistema];
    const descripcion =
      principal.gravedad === 'desconocida'
        ? `Falla en ${nombre} sin código exacto (se toma como gravedad ${puntosCodigo(principal) === 35 ? 'alta' : 'media'})`
        : `Código ${principal.codigo} en ${nombre}, gravedad ${GRAVEDAD_TEXTO[principal.gravedad]}`;
    factores.push({
      id: 'P-04',
      descripcion,
      puntos: puntosCodigo(principal),
      sistema: principal.sistema,
    });
    if (codigos.length > 1) {
      const n = codigos.length - 1;
      factores.push({
        id: 'P-05',
        descripcion: `${n} ${n === 1 ? 'código activo adicional' : 'códigos activos adicionales'}`,
        puntos: n * PUNTOS.codigo_adicional,
      });
    }
  }

  if (sintoma) {
    factores.push({
      id: 'P-06',
      descripcion: `Síntoma reportado: ${sintoma.texto}`,
      puntos: PUNTOS.sintoma,
      sistema: sintoma.sistema,
    });
    const coincide = codigos.find((c) => c.sistema === sintoma.sistema);
    if (coincide) {
      const nombre = NOMBRE_SISTEMA[coincide.sistema];
      factores.push({
        id: 'P-07',
        descripcion: coincide.codigo
          ? `El síntoma coincide con el código de ${nombre}`
          : `El síntoma coincide con la falla de ${nombre}`,
        puntos: PUNTOS.coincidencia,
        sistema: coincide.sistema,
      });
    }
  }

  const historial = (unidad.codigos ?? []).find((uc) => {
    if (uc.activo || !uc.fecha_detectado) return false;
    const c = buscarCodigo(uc.codigo, catalogos);
    const dias = (hoy - new Date(uc.fecha_detectado)) / DIA_MS;
    return c && sistemasInvolucrados.includes(c.sistema) && dias >= 0 && dias <= HISTORIAL_DIAS;
  });
  if (historial) {
    const sistema = buscarCodigo(historial.codigo, catalogos).sistema;
    factores.push({
      id: 'P-08',
      descripcion: `Tuvo una falla de ${NOMBRE_SISTEMA[sistema]} en los últimos ${HISTORIAL_DIAS} días`,
      puntos: PUNTOS.historial,
      sistema,
    });
  }

  if (
    typeof unidad.eventos_bruscos_100km === 'number' &&
    unidad.eventos_bruscos_100km > EVENTOS_BRUSCOS_LIMITE
  ) {
    factores.push({
      id: 'P-09',
      descripcion: `Conducción brusca: ${unidad.eventos_bruscos_100km} eventos cada 100 km`,
      puntos: PUNTOS.conduccion,
    });
  }

  if (
    typeof unidad.anio === 'number' &&
    hoy.getFullYear() - unidad.anio > ANTIGUEDAD_LIMITE_ANIOS
  ) {
    factores.push({
      id: 'P-10',
      descripcion: `Unidad con ${hoy.getFullYear() - unidad.anio} años de antigüedad`,
      puntos: PUNTOS.antiguedad,
    });
  }

  return { factores, K };
}

const nivelPorPuntaje = (p) =>
  p >= UMBRALES.rojo ? 'rojo' : p >= UMBRALES.amarillo ? 'amarillo' : 'verde';

// Reglas 10: en empate gana códigos, luego síntoma, luego kilometraje, luego el resto.
const DESEMPATE = ['P-04', 'P-06', 'P-03', 'P-02'];
const rangoDesempate = (id) => (DESEMPATE.includes(id) ? DESEMPATE.indexOf(id) : DESEMPATE.length);

function factorPrincipal(factores) {
  if (!factores.length) return null;
  return [...factores].sort(
    (a, b) => b.puntos - a.puntos || rangoDesempate(a.id) - rangoDesempate(b.id),
  )[0];
}

export function evaluarUnidad(unidad, reporte = null, catalogos = {}, hoy = new Date()) {
  validarUnidad(unidad);
  validarReporte(reporte, catalogos);

  const supuestos = [];
  const codigos = resolverCodigos(unidad, reporte, catalogos, supuestos);
  const sintoma = reporte?.sintoma
    ? { sistema: reporte.sistema ?? null, texto: reporte.sintoma }
    : null;
  const sistemasInvolucrados = [
    ...new Set([...codigos.map((c) => c.sistema), sintoma?.sistema].filter(Boolean)),
  ];

  // 1. Seguridad
  const seguridad = reglaDeSeguridad({ codigos, sintoma, reporte, sistemasInvolucrados });

  // 2. Faltantes y confianza (antes de las reglas de piso, F-02 depende de ella)
  const { faltantes, faltaMinimo } = calcularFaltantes({
    unidad,
    reporte,
    codigos,
    sistemasInvolucrados,
  });
  const confianza = calcularConfianza({ faltantes, faltaMinimo });
  if (!unidad.fecha_lectura_codigos)
    supuestos.push('Sin lectura de códigos, no se sabe si tiene fallas');

  // 3. Puntaje base y multiplicador
  const { factores, K } = puntajeBase({
    unidad,
    codigos,
    sintoma,
    sistemasInvolucrados,
    catalogos,
    hoy,
    supuestos,
  });
  const puntaje_base = factores.reduce((s, f) => s + f.puntos, 0);
  const condicion = unidad.ruta?.condicion ?? null;
  const multiplicador = condicion ? MULTIPLICADORES[condicion] : MULTIPLICADOR_DESCONOCIDO;
  if (!condicion)
    supuestos.push(`Ruta desconocida, se usó el multiplicador ×${MULTIPLICADOR_DESCONOCIDO}`);
  const puntaje = Math.min(100, Math.round(Math.round(puntaje_base * multiplicador * 100) / 100));

  // 4. Clasificación y reglas de piso
  const nivel_por_puntaje = nivelPorPuntaje(puntaje);
  const pisos = [
    { id: 'F-01', cumple: K !== null && K >= KILOMETRAJE.vencido, minimo: 'amarillo' },
    { id: 'F-02', cumple: confianza === 'baja', minimo: 'amarillo' },
    { id: 'F-03', cumple: Boolean(seguridad), minimo: 'rojo' },
  ];
  const reglas_piso_aplicadas = pisos
    .filter((p) => p.cumple && ORDEN_NIVEL[p.minimo] > ORDEN_NIVEL[nivel_por_puntaje])
    .map((p) => p.id);
  const nivel = pisos
    .filter((p) => p.cumple)
    .reduce((n, p) => (ORDEN_NIVEL[p.minimo] > ORDEN_NIVEL[n] ? p.minimo : n), nivel_por_puntaje);
  const urgencia_nivel = seguridad ? 'inmediata' : URGENCIA_POR_NIVEL[nivel];

  // 5. Factor principal
  const principal = factorPrincipal(factores);
  const factor_principal = seguridad?.id ?? principal?.id ?? null;
  const sistema_principal = seguridad ? seguridad.sistema : (principal?.sistema ?? null);

  return {
    version_reglas: VERSION_REGLAS,
    unidad_id: unidad.id,
    puntaje_base,
    multiplicador,
    puntaje,
    nivel_por_puntaje,
    nivel,
    accion: ACCION[nivel],
    urgencia: URGENCIA[urgencia_nivel],
    urgencia_nivel,
    regla_seguridad: seguridad?.id ?? null,
    reglas_piso_aplicadas,
    factores: [...factores]
      .sort((a, b) => b.puntos - a.puntos || rangoDesempate(a.id) - rangoDesempate(b.id))
      .map(({ id, descripcion, puntos }) => ({ id, descripcion, puntos })),
    factor_principal,
    sistema_principal,
    faltantes,
    confianza,
    supuestos,
  };
}

// Un reporte guardado tiene el texto aparte; el motor lo recibe junto con los datos extraídos.
export const reporteGuardado = (r) =>
  r ? { texto_original: r.texto_original ?? null, ...(r.datos_extraidos ?? {}) } : null;

// Un reporte sigue pendiente si es posterior al último servicio (reglas 13.3): al liberar la unidad,
// lo que reportó el operador antes de la reparación ya no pesa. Del más nuevo al más viejo.
export function reportesPendientes(unidad) {
  const todos = unidad.reportes ?? (unidad.ultimo_reporte ? [unidad.ultimo_reporte] : []);
  return todos.filter(
    (r) =>
      !unidad.fecha_ultimo_servicio || hoyFlota(new Date(r.fecha)) > unidad.fecha_ultimo_servicio,
  );
}

// El reporte pendiente más reciente, en la forma que recibe el motor.
export function reporteVigente(unidad) {
  return reporteGuardado(reportesPendientes(unidad)[0] ?? null);
}

// Con varios reportes pendientes se evalúa cada uno y manda el más grave (reglas 10.1), sin sumar
// puntajes: una falla nueva no tapa una anterior y tres avisos del mismo síntoma no cuentan triple.
export function evaluarConReportes(unidad, catalogos, hoy = new Date()) {
  const pendientes = reportesPendientes(unidad);
  if (!pendientes.length) return evaluarUnidad(unidad, null, catalogos, hoy);
  return pendientes
    .map((r) => evaluarUnidad(unidad, reporteGuardado(r), catalogos, hoy))
    .sort(compararPrioridad)[0];
}

// Reglas 10.1: seguridad primero, luego nivel, puntaje y confianza baja antes que alta.
const ORDEN_CONFIANZA = { baja: 0, media: 1, alta: 2 };
export function compararPrioridad(a, b) {
  return (
    Number(Boolean(b.regla_seguridad)) - Number(Boolean(a.regla_seguridad)) ||
    ORDEN_NIVEL[b.nivel] - ORDEN_NIVEL[a.nivel] ||
    b.puntaje - a.puntaje ||
    ORDEN_CONFIANZA[a.confianza] - ORDEN_CONFIANZA[b.confianza]
  );
}
