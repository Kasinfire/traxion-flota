import { Tarjeta } from '../base';
import { NIVELES } from '../../lib/niveles.js';
import { CONDICION_RUTA, NOMBRE_SISTEMA } from '../../lib/textos.js';

// Riesgo de la unidad y de dónde sale: el reporte pendiente más grave, o las reglas de MILLA.
export default function RiesgoGlobal({ unidad, className = '' }) {
  const e = unidad.evaluacion;
  const n = NIVELES[e.nivel];
  const pendientes = (unidad.reportes ?? []).filter((r) => r.estado === 'pendiente').length;
  const sistema = NOMBRE_SISTEMA[e.sistema_principal]?.toLowerCase();
  const condicion = unidad.ruta ? CONDICION_RUTA[unidad.ruta.condicion] : 'ruta desconocida';

  const origen =
    pendientes > 1
      ? `Lo define el reporte de ${sistema}, el más grave de los ${pendientes} pendientes.`
      : pendientes === 1
        ? `Lo define el reporte de ${sistema ?? 'la unidad'}.`
        : 'Sin reportes del operador: lo marcaron las reglas de MILLA.';

  return (
    <Tarjeta
      titulo="Riesgo global"
      extra={
        pendientes > 0 && (
          <span className="pastilla-chica" style={{ background: n.fondo, color: n.texto }}>
            {pendientes} {pendientes === 1 ? 'reporte pendiente' : 'reportes pendientes'}
          </span>
        )
      }
      className={`tarjeta-riesgo ${className}`.trim()}
    >
      <div className="riesgo-numero" style={{ color: n.texto }}>
        {e.puntaje}
        <span>/100</span>
      </div>
      <p className="riesgo-urgencia" style={{ color: n.texto }}>
        {e.urgencia.replace(' · ', ': ')}
      </p>
      <p className="riesgo-origen">{origen}</p>
      <p className="riesgo-ruta">
        <span className="pastilla-oscura">
          {e.puntaje_base} × {e.multiplicador} por {condicion}
        </span>
      </p>
    </Tarjeta>
  );
}
