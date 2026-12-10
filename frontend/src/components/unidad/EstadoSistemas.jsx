import { Tarjeta } from '../base';
import Autobus from '../flota/Autobus.jsx';
import { NIVELES } from '../../lib/niveles.js';
import { etiquetaSistema, sinAlertas } from '../../lib/sistemas.js';
import { NOMBRE_SISTEMA } from '../../lib/textos.js';

// Solo los sistemas con problema, cada uno con el resultado de su reporte más grave
// (`sistemas_evaluados` del backend). Los demás van en una línea. El riesgo lo decide el motor.
export default function EstadoSistemas({ unidad, className = '' }) {
  const sistemas = unidad.sistemas_evaluados ?? [];
  const ev = unidad.evaluacion;
  const nivel = NIVELES[ev.nivel];
  const marcado = ev.nivel === 'verde' ? null : ev.sistema_principal;
  const resto = sinAlertas(sistemas.map((s) => s.sistema));
  const sinLectura = !unidad.fecha_lectura_codigos;

  return (
    <Tarjeta
      titulo="Sistemas con problema"
      extra={sinLectura ? 'Sin lectura de códigos' : `Códigos ${unidad.fecha_lectura_codigos}`}
      className={`tarjeta-sistemas ${className}`.trim()}
    >
      <div className="sistemas-con-autobus">
        <Autobus
          className="autobus-iso"
          sistema={marcado}
          color={nivel.color}
          van={unidad.tipo_unidad === 'van'}
        />
        <div className="sistemas-columna">
          {sistemas.length > 0 ? (
            <ul className="sistemas-mini" aria-label="Sistemas con problema">
              {sistemas.map((s, i) => {
                const n = NIVELES[s.nivel];
                const principal = i === 0 && s.nivel !== 'verde';
                return (
                  <li
                    key={s.sistema}
                    className={principal ? 'con-alerta' : undefined}
                    style={
                      principal ? { background: n.texto } : { background: n.fondo, color: n.texto }
                    }
                  >
                    <span>{NOMBRE_SISTEMA[s.sistema] ?? s.sistema}</span>
                    <span
                      className="sistema-mini-estado"
                      style={principal ? undefined : { color: n.texto, fontWeight: 600 }}
                    >
                      {etiquetaSistema(s)} · {s.puntaje}
                    </span>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="nota">Sin códigos ni reportes pendientes.</p>
          )}
          {resto.length > 0 && sistemas.length > 0 && (
            <p className="sistemas-sin-alerta">Sin alertas: {resto.join(', ')}</p>
          )}
        </div>
      </div>
    </Tarjeta>
  );
}
