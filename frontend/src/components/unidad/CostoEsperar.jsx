import { Tarjeta } from '../base';
import { pesos } from '../../lib/textos.js';

// Costo de esperar (RF-23, reglas 13.1). Cifras ficticias.
export default function CostoEsperar({ costo }) {
  if (!costo) {
    return (
      <Tarjeta titulo="Costo de esperar">
        <p className="nota">Unidad en verde: no se calcula costo de esperar.</p>
      </Tarjeta>
    );
  }
  return (
    <Tarjeta titulo="Costo de esperar">
      <div className="dos-columnas">
        <div>
          <div className="texto-suave">Arreglar hoy</div>
          <div className="numero-grande" style={{ color: 'var(--marca-oscura)' }}>
            {pesos(costo.preventivo)}
          </div>
        </div>
        <div>
          <div className="texto-suave">Si falla en ruta</div>
          <div className="numero-grande">{pesos(costo.costo_si_falla)}</div>
        </div>
      </div>
      <div className="barra-costo" aria-hidden="true">
        <span style={{ flex: costo.preventivo, background: 'var(--marca)' }} />
        <span style={{ flex: costo.costo_de_esperar, background: 'var(--borde)' }} />
      </div>
      <p className="nota">
        Esperar puede costar {pesos(costo.costo_de_esperar)} más. Incluye grúa y {costo.dias_fuera}{' '}
        días parada. Cifras de demostración.
      </p>
    </Tarjeta>
  );
}
