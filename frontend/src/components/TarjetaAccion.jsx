import { useState } from 'react';
import { Boton, Tarjeta } from './base';
import { CONDICION_RUTA, ESTADO_MANTENIMIENTO, nombreRuta } from '../lib/textos.js';

// Candidatas a la vista: las de menor riesgo proyectado primero; el resto a un clic.
const VISIBLES = 3;

// Reasignar ruta (RF-24, reglas 13.2) y estado de seguimiento (RF-30).
// Nada se aplica sin que coordinación confirme con un botón. Programar y liberar abren su ventana.
export default function TarjetaAccion({ unidad, onReasignar, onEstado, onLiberar }) {
  const r = unidad.reasignacion;
  const [elegida, setElegida] = useState(r.sugerida);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState(null);
  const [pendiente, setPendiente] = useState(null);
  const [todas, setTodas] = useState(false);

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
    <Tarjeta
      titulo="Qué hacer"
      extra={`Estado: ${ESTADO_MANTENIMIENTO[estado]}`}
      className="tarjeta-accion"
    >
      <div className="tarjeta-cuerpo">
        {/* Programar y "Revisar y liberar" van arriba, en el encabezado de la unidad. */}
        {estado === 'programada' && (
          <div className="fila-acciones">
            <span className="texto-suave">¿Ya entró a la bahía?</span>
            <span style={{ display: 'flex', gap: 'var(--espacio-2)', flexWrap: 'wrap' }}>
              <Boton
                variante="secundario"
                disabled={ocupado}
                onClick={() => ejecutar(() => onEstado('pendiente'))}
              >
                Quitar de la agenda
              </Boton>
              <Boton
                variante="oscuro"
                disabled={ocupado}
                onClick={() => ejecutar(() => onEstado('en_taller'))}
              >
                Marcar en taller
              </Boton>
            </span>
          </div>
        )}
        {estado === 'en_taller' && !unidad.servicio_actual && (
          <div className="fila-acciones">
            <span className="texto-suave">El taller todavía no envía su resultado.</span>
            <Boton variante="secundario" disabled={ocupado} onClick={onLiberar}>
              Liberar sin resultado
            </Boton>
          </div>
        )}
        {r.cubierta_por && (
          <p className="aviso-ok">
            {r.cubierta_por} cubre la {unidad.ruta?.nombre}. {unidad.id} queda fuera de operación
            hasta su inspección.
          </p>
        )}
        {pendiente && (
          <p className="aviso-ok">{nombreRuta(pendiente)} queda pendiente de cubrir.</p>
        )}

        {r.aplica && r.candidatas.length === 0 && (
          <p className="nota">
            No hay unidad verde del mismo tipo que pueda cubrir la {unidad.ruta?.nombre}. Suspende
            la ruta o pide una unidad de respaldo.
          </p>
        )}

        {r.aplica && r.candidatas.length > 0 && (
          <fieldset className="candidatas">
            <legend className="texto-suave">
              Reasignar {unidad.ruta?.nombre} ({condicion}): unidades que pueden cubrirla
            </legend>
            <div className="candidatas-lista">
              {(todas ? r.candidatas : r.candidatas.slice(0, VISIBLES)).map((c) => (
                <label
                  key={c.id}
                  className={`candidata ${c.id === elegida ? 'candidata-activa' : ''}`}
                >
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
              {r.candidatas.length > VISIBLES && (
                <button type="button" className="boton-texto" onClick={() => setTodas(!todas)}>
                  {todas ? 'Ver menos' : `Ver ${r.candidatas.length - VISIBLES} más`}
                </button>
              )}
            </div>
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

        {unidad.devolucion && (
          <p className="aviso-nota">
            Regresaste el resultado al taller: “{unidad.devolucion.comentario}”. Espera el nuevo
            resultado.
          </p>
        )}
        {estado === 'en_taller' && unidad.servicio_actual && (
          <p className="nota">
            El taller ya envió su resultado. Revísalo con «Revisar y liberar» arriba.
          </p>
        )}
        {['sin_accion', 'pendiente'].includes(estado) && !r.aplica && !r.cubierta_por && (
          <p className="nota">
            {unidad.evaluacion.nivel === 'verde'
              ? 'Nada que programar por ahora. Sigue en operación normal.'
              : 'Sin ruta que reasignar hoy. Usa «Programar taller» arriba para darle espacio en la agenda.'}
          </p>
        )}
        {estado === 'liberada' && (
          <p className="nota">
            Liberada después del taller. Si vuelve a fallar, MILLA la reevalúa.
          </p>
        )}
        {error && <p className="campo-error">{error}</p>}
      </div>
    </Tarjeta>
  );
}
