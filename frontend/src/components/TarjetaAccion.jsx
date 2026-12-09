import { useState } from 'react';
import { Boton, Tarjeta } from './base';
import { CONDICION_RUTA, ESTADO_MANTENIMIENTO, nombreRuta } from '../lib/textos.js';

// Reasignar ruta (RF-24, reglas 13.2) y estado de seguimiento (RF-30).
// Nada se aplica sin que coordinación confirme con un botón.
export default function TarjetaAccion({ unidad, onReasignar, onEstado }) {
  const r = unidad.reasignacion;
  const [elegida, setElegida] = useState(r.sugerida);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState(null);
  const [pendiente, setPendiente] = useState(null);

  async function ejecutar(accion) {
    setOcupado(true);
    setError(null);
    try {
      await accion();
    } catch (err) {
      setError(err.message);
    } finally {
      setOcupado(false);
    }
  }

  const condicion = CONDICION_RUTA[unidad.ruta?.condicion];
  const candidata = r.candidatas.find((c) => c.id === elegida);
  const estado = unidad.estado_mantenimiento;

  return (
    <Tarjeta titulo="Qué hacer" extra={`Estado: ${ESTADO_MANTENIMIENTO[estado]}`}>
      {r.cubierta_por && (
        <p className="aviso-ok">
          {r.cubierta_por} cubre la {unidad.ruta?.nombre}. {unidad.id} queda fuera de operación
          hasta su inspección.
        </p>
      )}
      {pendiente && <p className="aviso-ok">{nombreRuta(pendiente)} queda pendiente de cubrir.</p>}

      {r.aplica && r.candidatas.length === 0 && (
        <p className="nota">
          No hay unidad verde del mismo tipo que pueda cubrir la {unidad.ruta?.nombre}. Suspende la
          ruta o pide una unidad de respaldo.
        </p>
      )}

      {r.aplica && r.candidatas.length > 0 && (
        <fieldset className="candidatas">
          <legend className="texto-suave">
            Reasignar {unidad.ruta?.nombre} ({condicion}): unidades que pueden cubrirla
          </legend>
          {r.candidatas.map((c) => (
            <label key={c.id} className={`candidata ${c.id === elegida ? 'candidata-activa' : ''}`}>
              <input
                type="radio"
                name="candidata"
                checked={c.id === elegida}
                onChange={() => setElegida(c.id)}
              />
              <span style={{ flex: 1 }}>
                <b>{c.id}</b>
                <span className="texto-suave"> · hoy en {nombreRuta(c.ruta_actual)}</span>
              </span>
              <span className="texto-suave">
                Riesgo en {condicion}: {c.puntaje_proyectado} de 100
              </span>
            </label>
          ))}
          <div className="fila-acciones">
            <span className="texto-suave">
              {candidata &&
                `${candidata.id} cubre la ${unidad.ruta?.nombre}. ${candidata.ruta_actual.nombre} queda pendiente.`}
            </span>
            <Boton
              disabled={ocupado || !candidata}
              onClick={() =>
                ejecutar(async () => {
                  const res = await onReasignar(elegida);
                  setPendiente(res.ruta_pendiente);
                })
              }
            >
              Confirmar cambio
            </Boton>
          </div>
        </fieldset>
      )}

      <div className="fila-acciones">
        <span className="texto-suave">Cambiar el estado no borra la alerta.</span>
        <span style={{ display: 'flex', gap: 'var(--espacio-2)' }}>
          {['sin_accion', 'pendiente'].includes(estado) && unidad.evaluacion.nivel !== 'verde' && (
            <Boton disabled={ocupado} onClick={() => ejecutar(() => onEstado('programada'))}>
              Programar taller
            </Boton>
          )}
          {estado === 'programada' && (
            <Boton
              variante="oscuro"
              disabled={ocupado}
              onClick={() => ejecutar(() => onEstado('en_taller'))}
            >
              Marcar en taller
            </Boton>
          )}
        </span>
      </div>
      {error && <p className="campo-error">{error}</p>}
    </Tarjeta>
  );
}
