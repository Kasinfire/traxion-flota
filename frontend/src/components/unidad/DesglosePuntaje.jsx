import { Tarjeta } from '../base';
import { NIVELES, NIVEL_NOMBRE } from '../../lib/niveles.js';
import { REGLA } from '../../lib/textos.js';

// Resultado completo del motor para coordinación (RF-16): puntaje, factores, reglas y supuestos.
export default function DesglosePuntaje({ evaluacion: e }) {
  const maximo = Math.max(...e.factores.map((f) => f.puntos), 1);
  const sinTope = Math.round(e.puntaje_base * e.multiplicador);
  const accion = NIVELES[e.nivel].accion.toLowerCase();

  return (
    <Tarjeta
      titulo={`Por qué ${accion}`}
      extra={e.regla_seguridad ? `Regla de seguridad ${e.regla_seguridad}` : null}
    >
      <div className="desglose">
        <div className="desglose-puntaje">
          <span className="numero-grande">{e.puntaje}</span>
          <span className="texto-suave">de 100</span>
        </div>
        <ul className="factores">
          {e.factores.length === 0 && <li className="texto-suave">Ninguna señal suma puntos.</li>}
          {e.factores.map((f) => (
            <li key={f.id + f.descripcion}>
              <div className="factor-linea">
                <span>{f.descripcion}</span>
                <b>+{f.puntos}</b>
              </div>
              <div className="barra">
                <span style={{ width: `${(f.puntos / maximo) * 100}%` }} />
              </div>
            </li>
          ))}
        </ul>
      </div>

      <div className="nota">
        {e.regla_seguridad && (
          <p>
            Decide la regla {e.regla_seguridad}: {REGLA[e.regla_seguridad]}. Da rojo directo, sin
            importar el puntaje.
          </p>
        )}
        {e.reglas_piso_aplicadas.length > 0 && (
          <p>
            <b>
              {NIVEL_NOMBRE[e.nivel_por_puntaje]} {e.puntaje} → {NIVELES[e.nivel].accion} por{' '}
              {e.reglas_piso_aplicadas.join(' y ')}
            </b>
            : {e.reglas_piso_aplicadas.map((r) => REGLA[r]).join('; ')}.
          </p>
        )}
        <p>
          Puntaje {e.puntaje_base} × {e.multiplicador} por la ruta
          {sinTope > 100 ? ` = ${sinTope}, tope de 100.` : ` = ${e.puntaje}.`}
        </p>
        {e.supuestos.length > 0 && <p>Supuestos: {e.supuestos.join('. ')}.</p>}
      </div>
    </Tarjeta>
  );
}
