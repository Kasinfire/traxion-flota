import { Tarjeta } from '../base';
import { CONFIANZA } from '../../lib/niveles.js';
import { NOMBRE_DATO } from '../../lib/textos.js';

// Datos faltantes y qué significan para la acción (reglas 10).
export default function FaltaConfirmar({ evaluacion: e, reporte }) {
  const noSabe = reporte?.datos_extraidos?.datos_extra ?? {};
  const pisoPorDatos =
    e.reglas_piso_aplicadas.includes('F-02') || (e.confianza === 'baja' && e.nivel !== 'verde');

  return (
    <Tarjeta titulo="Falta confirmar" extra={`Confianza ${CONFIANZA[e.confianza].toLowerCase()}`}>
      {e.faltantes.length === 0 ? (
        <p className="nota">No falta ningún dato.</p>
      ) : (
        <ul className="lista-filas">
          {e.faltantes.map((f) => (
            <li key={f}>
              <span>{NOMBRE_DATO[f] ?? f}</span>
              <span className="texto-suave">
                {f in noSabe && noSabe[f] === null ? 'El operador no sabe' : 'Pendiente'}
              </span>
            </li>
          ))}
        </ul>
      )}
      {e.faltantes.length > 0 && (
        <p className="nota">
          {e.regla_seguridad
            ? `Con la regla ${e.regla_seguridad} activa, estos datos no cambian la acción; el taller los confirma.`
            : pisoPorDatos
              ? 'La unidad no baja de amarillo mientras falten estos datos.'
              : 'Conseguir estos datos sube la confianza del resultado.'}
        </p>
      )}
    </Tarjeta>
  );
}
