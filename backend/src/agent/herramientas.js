// Lo que el agente hace con el sistema. Usa lo que ya existe: el motor de reglas decide y
// evaluaciones.service guarda el reporte y la evaluación en la base (reportes y evaluaciones).
import { datos } from '../data/index.js';
import { limpiarDatosExtraidos } from '../rules/validacion.js';
import { evaluarReporte } from '../services/evaluaciones.service.js';

const EXTRAS = [
  'fecha_cambio_balatas',
  'nivel_aceite',
  'temperatura_operacion',
  'fecha_alineacion',
  'presion_llantas',
  'profundidad_dibujo',
  'antiguedad_bateria',
];

// De lo que juntó la conversación a la forma de datos_reporte (reglas 5.5). "No sé" queda null.
export function armarReporte(est, sistema) {
  const datos_extra = Object.fromEntries(EXTRAS.filter((k) => k in est).map((k) => [k, est[k]]));
  return {
    texto_original: est.texto_libre?.length ? est.texto_libre.join('. ') : null,
    sistema: sistema ?? null,
    sintoma: est.sintoma ?? null,
    codigo: est.codigo ?? null,
    falla_en_tablero: est.falla_en_tablero === true,
    senal_peligro: est.senal_peligro === true,
    datos_extra,
    no_sabe: est.categoria === null ? ['sistema'] : [],
  };
}

// evaluar_unidad: limpia lo que esté fuera de catálogo, corre el motor y guarda. Regresa el
// resultado del motor y los campos descartados (por ejemplo, un código que no existe).
export async function evaluarUnidad({ unidad_id, reporte, mensajes, numero_empleado }) {
  const { datos: limpios, descartados } = limpiarDatosExtraidos(reporte, await datos.catalogos());
  const resultado = await evaluarReporte({
    unidad_id,
    reporte: limpios,
    canal: 'chat',
    conversacion: mensajes,
    numero_empleado,
  });
  return { resultado, descartados };
}
