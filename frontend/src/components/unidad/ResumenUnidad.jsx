import { useState } from 'react';
import { Boton, Info } from '../base';
import Autobus from '../flota/Autobus.jsx';
import { NIVELES } from '../../lib/niveles.js';
import { etiquetaSistema, sinAlertas } from '../../lib/sistemas.js';
import { CONDICION_RUTA, NOMBRE_SISTEMA } from '../../lib/textos.js';

const fechaCorta = (iso) =>
  new Date(`${iso}T12:00`).toLocaleDateString('es-MX', { day: 'numeric', month: 'short' });

// Resumen de la unidad en una sola tarjeta: el riesgo y de dónde sale, el autobús con el sistema
// marcado y los sistemas con problema. Cada sistema es a la vez un renglón de la orden de taller:
// coordinación desmarca lo que no quiere mandar y programa. Lo que quite sigue pendiente.
export default function ResumenUnidad({ unidad, puedeProgramar, onProgramar }) {
  const e = unidad.evaluacion;
  const n = NIVELES[e.nivel];
  const sistemas = unidad.sistemas_evaluados ?? [];
  const [fuera, setFuera] = useState([]);
  const incluidos = sistemas.map((s) => s.sistema).filter((s) => !fuera.includes(s));
  const alternar = (s) => setFuera((f) => (f.includes(s) ? f.filter((x) => x !== s) : [...f, s]));

  const pendientes = (unidad.reportes ?? []).filter((r) => r.estado === 'pendiente').length;
  const sistema = NOMBRE_SISTEMA[e.sistema_principal]?.toLowerCase();
  const condicion = unidad.ruta ? CONDICION_RUTA[unidad.ruta.condicion] : 'ruta desconocida';
  const origen =
    pendientes > 1
      ? `Lo define el reporte de ${sistema}, el más grave de ${pendientes} pendientes.`
      : pendientes === 1
        ? `Lo define el reporte de ${sistema ?? 'la unidad'}.`
        : 'Sin reportes del operador: lo marcaron las reglas de MILLA.';
  const enviada = !puedeProgramar && sistemas.length > 0;
  const resto = sinAlertas(sistemas.map((s) => s.sistema));

  return (
    <section className="tarjeta resumen-unidad" aria-label={`Resumen de ${unidad.id}`}>
      <div className="resumen-riesgo">
        <h2 className="tarjeta-titulo">
          Riesgo global
          <Info etiqueta="Cómo se calcula el riesgo" alinear="inicio">
            <Info.Linea titulo="Puntaje">
              suma de kilometraje, códigos de falla y síntomas reportados, multiplicada por la ruta:
              ciudad ×1.0, carretera ×1.1, sierra o carga pesada ×1.3.
            </Info.Linea>
            <Info.Linea titulo="Niveles">
              0–39 mantener, 40–69 revisar, 70–100 intervenir.
            </Info.Linea>
            <Info.Linea titulo="Reglas de seguridad">
              una falla grave (por ejemplo, frenos) la manda a intervenir sin importar el puntaje.
            </Info.Linea>
          </Info>
        </h2>
        <div className="riesgo-numero" style={{ color: n.texto }}>
          {e.puntaje}
          <span>/100</span>
        </div>
        <p className="riesgo-urgencia" style={{ color: n.texto }}>
          {e.urgencia.replace(' · ', ': ')}
        </p>
        <p className="riesgo-origen">{origen}</p>
        <span className="pastilla-oscura riesgo-ruta">
          {e.puntaje_base} × {e.multiplicador} por {condicion}
        </span>
      </div>

      <Autobus
        className="resumen-autobus"
        sistema={e.nivel === 'verde' ? null : e.sistema_principal}
        color={n.color}
        van={unidad.tipo_unidad === 'van'}
      />

      <div className="resumen-sistemas">
        <div className="resumen-sistemas-encabezado">
          <h2 className="tarjeta-titulo">
            Sistemas con problema
            <Info etiqueta="Qué significa cada etiqueta">
              <Info.Linea titulo="Crítico">lo decidió una regla de seguridad.</Info.Linea>
              <Info.Linea titulo="Intervenir · Revisar · Mantener">
                el nivel de ese sistema por sí solo.
              </Info.Linea>
              <Info.Linea titulo="Casillas">
                desmarca lo que no quieras mandar al taller; sigue pendiente.
              </Info.Linea>
            </Info>
          </h2>
          <span className="texto-suave">
            {unidad.fecha_lectura_codigos
              ? `Códigos leídos ${fechaCorta(unidad.fecha_lectura_codigos)}`
              : 'Sin lectura de códigos'}
          </span>
        </div>

        {sistemas.length > 0 ? (
          <ul className="resumen-lista">
            {sistemas.map((s) => {
              const ns = NIVELES[s.nivel];
              const nombre = NOMBRE_SISTEMA[s.sistema] ?? s.sistema;
              const contenido = (
                <>
                  <span className="resumen-nombre">{nombre}</span>
                  <span
                    className="pastilla-chica"
                    style={{ background: ns.fondo, color: ns.texto }}
                  >
                    {etiquetaSistema(s)} · {s.puntaje}
                  </span>
                </>
              );
              return (
                <li key={s.sistema}>
                  {puedeProgramar ? (
                    <label className="resumen-fila">
                      <input
                        type="checkbox"
                        checked={incluidos.includes(s.sistema)}
                        onChange={() => alternar(s.sistema)}
                        aria-label={`Incluir ${nombre} en la orden de taller`}
                      />
                      {contenido}
                    </label>
                  ) : (
                    <div className="resumen-fila">
                      {enviada && (
                        <span className="resumen-enviado" aria-label="En la orden de taller">
                          ✓
                        </span>
                      )}
                      {contenido}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="resumen-vacio">
            {e.nivel === 'verde'
              ? 'Ningún sistema con alerta. Nada que mandar al taller.'
              : 'Ningún sistema en específico: si la mandas, va como revisión general.'}
          </p>
        )}
        {sistemas.length > 0 && resto.length > 0 && (
          <p className="sistemas-sin-alerta">Sin alertas: {resto.join(', ')}</p>
        )}

        <div className="resumen-acciones">
          {puedeProgramar ? (
            <>
              <Boton
                disabled={sistemas.length > 0 && incluidos.length === 0}
                onClick={() => onProgramar(incluidos)}
              >
                {sistemas.length > 1
                  ? `Programar taller (${incluidos.length} de ${sistemas.length})`
                  : 'Programar taller'}
              </Boton>
              {sistemas.length > 1 && (
                <span className="texto-suave">Lo que desmarques sigue pendiente.</span>
              )}
            </>
          ) : (
            enviada && <span className="texto-suave">Orden enviada al taller.</span>
          )}
        </div>
      </div>
    </section>
  );
}
