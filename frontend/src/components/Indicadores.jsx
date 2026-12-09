import { Link } from 'react-router-dom';
import { NIVELES } from '../lib/niveles.js';
import { Flecha } from './flota/PanelUnidad.jsx';

// Semáforo de la flota (RF-29): cuántas unidades hay por acción y cuántas con confianza baja.
export default function Indicadores({ flota }) {
  const cuenta = (nivel) => flota.filter((u) => u.evaluacion.nivel === nivel).length;
  const confianzaBaja = flota.filter((u) => u.evaluacion.confianza === 'baja').length;

  return (
    <section className="tarjeta bento-estado" aria-labelledby="titulo-estado">
      <header className="tarjeta-encabezado">
        <h2 id="titulo-estado" className="tarjeta-titulo">
          Estado de la flota
        </h2>
        <span className="texto-suave">{flota.length} unidades</span>
      </header>
      <dl className="niveles">
        {['rojo', 'amarillo', 'verde'].map((n) => (
          <div key={n}>
            <dt>{NIVELES[n].accion}</dt>
            <dd>
              <span className="nivel-cifra">{cuenta(n)}</span>
              <span className="nivel-barra" aria-hidden="true">
                <span
                  style={{
                    width: `${(cuenta(n) / Math.max(flota.length, 1)) * 100}%`,
                    background: NIVELES[n].color,
                  }}
                />
              </span>
            </dd>
          </div>
        ))}
      </dl>
      {confianzaBaja > 0 && (
        <p className="nota confianza-baja">
          {confianzaBaja} con confianza baja por datos faltantes
        </p>
      )}
    </section>
  );
}

// Lo que costaría de más dejar que las unidades fallen en ruta (cifras de demostración, RF-28).
export function CostoFlota({ flota }) {
  const costo = flota.reduce((suma, u) => suma + (u.costo_de_esperar ?? 0), 0);
  const unidades = flota.filter((u) => (u.costo_de_esperar ?? 0) > 0).length;
  return (
    <section className="tarjeta bento-costo" aria-labelledby="titulo-costo">
      <header className="tarjeta-encabezado">
        <h2 id="titulo-costo" className="tarjeta-titulo">
          Costo de esperar
        </h2>
        <span className="pastilla-demo">Cifras de demostración</span>
      </header>
      <p className="costo-cifra">
        ${costo >= 1000 ? Math.round(costo / 1000).toLocaleString('es-MX') : costo}
        {costo >= 1000 && <small> mil</small>}
      </p>
      <p className="costo-texto">
        Lo que costaría de más si {unidades === 1 ? 'la unidad' : `las ${unidades} unidades`} con
        riesgo fallan en ruta, contra arreglarlas hoy.
      </p>
      <Link to="/reportes" className="boton boton-oscuro">
        Ver reportes
        <Flecha />
      </Link>
    </section>
  );
}
