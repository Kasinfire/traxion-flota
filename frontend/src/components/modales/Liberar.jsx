import { useState } from 'react';
import { Boton, Modal } from '../base';
import { ALERTA_CORRECTA, pesos } from '../../lib/textos.js';
import { horaCorta } from '../../lib/flota.js';
import { api } from '../../services/api.js';

// Liberar la unidad (reglas 13.3): coordinación revisa lo que hizo el taller y confirma. Si algo no
// cuadra, la regresa al taller con un comentario que el técnico ve en sus órdenes.
export default function Liberar({ unidad, onCerrar, onListo }) {
  const s = unidad.servicio_actual;
  const [prueba, setPrueba] = useState(false);
  const [codigos, setCodigos] = useState(false);
  const [regresar, setRegresar] = useState(false);
  const [comentario, setComentario] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState(null);
  const tecnico = s?.tecnico ?? 'El técnico';
  const ruta = unidad.ruta?.nombre;

  async function hacer(accion, mensaje) {
    setOcupado(true);
    setError(null);
    try {
      onListo(await accion(), mensaje);
    } catch (err) {
      setError(err.message);
      setOcupado(false);
    }
  }

  const liberar = () =>
    hacer(
      () => api.liberar(unidad.id),
      `${unidad.id} liberada. Se reevaluó con el servicio de hoy.`,
    );
  const devolver = () =>
    hacer(
      () => api.regresarAlTaller(unidad.id, comentario),
      `${unidad.id} regresó al taller. ${tecnico} verá tu comentario.`,
    );

  return (
    <Modal
      titulo={`Liberar ${unidad.id}`}
      subtitulo={
        s
          ? `${tecnico} envió el resultado del taller ${new Date(s.fecha).toDateString() === new Date().toDateString() ? 'hoy' : 'el ' + new Date(s.fecha).toLocaleDateString('es-MX')} a las ${horaCorta(s.fecha)}`
          : 'El taller todavía no envía su resultado.'
      }
      onCerrar={onCerrar}
      ancho={760}
      pie={
        regresar ? (
          <>
            <div>
              <div className="texto-suave">Al regresarla</div>
              <div>
                {unidad.id} sigue en taller y {tecnico} ve tu comentario en sus órdenes
              </div>
            </div>
            <div className="modal-acciones">
              <Boton variante="secundario" onClick={() => setRegresar(false)}>
                Volver
              </Boton>
              <Boton variante="oscuro" onClick={devolver} disabled={ocupado || !comentario.trim()}>
                {ocupado ? 'Enviando…' : 'Regresar al taller'}
              </Boton>
            </div>
          </>
        ) : (
          <>
            <div>
              <div className="texto-suave">Al liberar</div>
              <div>
                {unidad.id} vuelve {ruta ? `a la ${ruta}` : 'a operación'} y se reevalúa con el
                servicio nuevo
              </div>
            </div>
            <div className="modal-acciones">
              <Boton variante="secundario" onClick={onCerrar}>
                Cancelar
              </Boton>
              <Boton onClick={liberar} disabled={ocupado || !prueba || !codigos}>
                {ocupado ? 'Liberando…' : 'Liberar unidad'}
              </Boton>
            </div>
          </>
        )
      }
    >
      <div className="liberar-columnas">
        <section>
          <h3 className="tarjeta-titulo">Lo que hizo el taller</h3>
          {s ? (
            <>
              <dl className="lista-pares">
                <div>
                  <dt>Código</dt>
                  <dd>
                    {s.codigo_confirmado ? `${s.codigo_confirmado} confirmado` : 'Sin código'}
                  </dd>
                </div>
                {s.hallazgos && (
                  <div>
                    <dt>Hallazgos</dt>
                    <dd>{s.hallazgos}</dd>
                  </div>
                )}
                {s.costos?.map((c) => (
                  <div key={c.concepto}>
                    <dt>{c.concepto}</dt>
                    <dd>{pesos(c.monto)}</dd>
                  </div>
                ))}
                <div>
                  <dt>Costo real</dt>
                  <dd>
                    <b>{pesos(s.costo_real)}</b>
                    {unidad.costo && (
                      <span className="texto-suave">
                        {' '}
                        (MILLA estimó {pesos(unidad.costo.preventivo)})
                      </span>
                    )}
                  </dd>
                </div>
              </dl>
              <p className={`aviso-alerta aviso-alerta-${s.alerta_correcta}`}>
                ¿La alerta era correcta? El taller dijo{' '}
                <b>{ALERTA_CORRECTA[s.alerta_correcta].toLowerCase()}</b>. Se guarda para calibrar
                las reglas.
              </p>
            </>
          ) : (
            <p className="nota">
              Sin resultado todavía. Puedes liberarla si ya confirmaste el servicio con el taller
              por otro medio.
            </p>
          )}
        </section>

        <section>
          <h3 className="tarjeta-titulo">Antes de liberar</h3>
          {regresar ? (
            <label className="campo campo-largo">
              Qué falta o qué no cuadra
              <textarea
                rows={5}
                autoFocus
                maxLength={500}
                value={comentario}
                onChange={(e) => setComentario(e.target.value)}
                placeholder="Ej. El costo no incluye la mano de obra. Confirma si se cambiaron las balatas traseras."
              />
            </label>
          ) : (
            <>
              <label className="verificacion">
                <input
                  type="checkbox"
                  checked={prueba}
                  onChange={(e) => setPrueba(e.target.checked)}
                />
                <span>
                  Prueba en patio
                  <span className="texto-suave">La hizo el taller, confírmalo con {tecnico}</span>
                </span>
              </label>
              <label className="verificacion">
                <input
                  type="checkbox"
                  checked={codigos}
                  onChange={(e) => setCodigos(e.target.checked)}
                />
                <span>
                  Ya no hay códigos activos
                  <span className="texto-suave">
                    Al liberar, los códigos de {unidad.id} quedan inactivos
                  </span>
                </span>
              </label>
              {s && (
                <>
                  <p className="nota">
                    Si algo no cuadra, regrésala al taller y escribe qué falta. {tecnico} la verá
                    otra vez en sus órdenes.
                  </p>
                  <button
                    type="button"
                    className="enlace-peligro"
                    onClick={() => setRegresar(true)}
                  >
                    Regresar al taller
                  </button>
                </>
              )}
            </>
          )}
        </section>
      </div>
      {error && <p className="campo-error">{error}</p>}
    </Modal>
  );
}
