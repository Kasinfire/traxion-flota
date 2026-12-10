import { useState } from 'react';
import { Boton, Tarjeta } from '../base';
import { NOMBRE_SISTEMA } from '../../lib/textos.js';

// Qué entra a la orden de taller: los sistemas con problema. Lo que coordinación quite sigue
// pendiente. Con la unidad ya en agenda o en taller solo muestra lo que se pidió revisar.
export default function TarjetaOrden({ unidad, puedeProgramar, onProgramar }) {
  const sistemas = (unidad.sistemas_evaluados ?? []).map((s) => s.sistema);
  const [fuera, setFuera] = useState([]);
  const incluidos = sistemas.filter((s) => !fuera.includes(s));
  const alternar = (s) => setFuera((f) => (f.includes(s) ? f.filter((x) => x !== s) : [...f, s]));

  return (
    <Tarjeta
      titulo="Orden de taller"
      extra={
        puedeProgramar
          ? sistemas.length > 0 && `${incluidos.length} de ${sistemas.length}`
          : sistemas.length > 0 && 'Enviada'
      }
      className="tarjeta-orden"
    >
      {sistemas.length === 0 ? (
        <div className="orden-vacia">
          <strong>
            {puedeProgramar ? 'Sin sistema en específico' : 'Nada que mandar al taller'}
          </strong>
          {puedeProgramar && <span className="texto-suave">Va como revisión general.</span>}
        </div>
      ) : (
        <ul className="orden-lista">
          {sistemas.map((s) =>
            puedeProgramar ? (
              <li key={s}>
                <label>
                  <input
                    type="checkbox"
                    checked={incluidos.includes(s)}
                    onChange={() => alternar(s)}
                  />
                  <span>{NOMBRE_SISTEMA[s] ?? s}</span>
                </label>
              </li>
            ) : (
              <li key={s} className="orden-enviada">
                <span aria-hidden="true">✓</span>
                {NOMBRE_SISTEMA[s] ?? s}
              </li>
            ),
          )}
        </ul>
      )}
      <div className="orden-acciones">
        {puedeProgramar ? (
          <>
            <Boton
              disabled={sistemas.length > 0 && incluidos.length === 0}
              onClick={() => onProgramar(incluidos)}
            >
              Programar taller
            </Boton>
            {sistemas.length > 0 && <p className="nota">Lo que quites sigue pendiente.</p>}
          </>
        ) : null}
      </div>
    </Tarjeta>
  );
}
