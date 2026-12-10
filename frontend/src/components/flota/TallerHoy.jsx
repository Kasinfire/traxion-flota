
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { horaFin } from '../../lib/flota.js';

const CITAS_POR_PAGINA = 3;

const ETAPA = {
  programada: {
    texto: 'Programada',
    clase: 'cita-estado'
  },
  en_taller: {
    texto: 'En taller',
    clase: 'cita-estado cita-dentro-etiqueta'
  },
  respuesta: {
    texto: 'Respuesta recibida',
    clase: 'cita-estado cita-respuesta-etiqueta'
  },
};

export default function TallerHoy({ agenda, flota }) {
  const [pagina, setPagina] = useState(0);

  const citas =
    agenda?.citas.filter((c) => c.estado === 'programada') ?? [];

  const bahia = (id) =>
    agenda.bahias.find((b) => b.id === id);

  const etapa = (id) => {
    const u = flota.find((x) => x.id === id);

    if (u?.estado_mantenimiento !== 'en_taller')
      return ETAPA.programada;

    return u.servicio_actual
      ? ETAPA.respuesta
      : ETAPA.en_taller;
  };

  // Paginación
  const totalPaginas = Math.max(
    1,
    Math.ceil(citas.length / CITAS_POR_PAGINA)
  );

  const paginaActual = Math.min(pagina, totalPaginas - 1);
  const inicio = paginaActual * CITAS_POR_PAGINA;
  const fin = Math.min(inicio + CITAS_POR_PAGINA, citas.length);
  const citasVisibles = citas.slice(inicio, fin);

  return (
    <section
      className="tarjeta bento-taller"
      aria-labelledby="titulo-taller-hoy"
    >
      <header className="tarjeta-encabezado">
        <h2 id="titulo-taller-hoy" className="tarjeta-titulo">
          Taller de hoy
        </h2>

        <span className="texto-suave">
          {agenda ? `${agenda.bahias.length} bahías` : '…'}
        </span>
      </header>

      {agenda && citas.length === 0 && (
        <p className="nota">
          Sin unidades programadas hoy.
        </p>
      )}

      <ol className="citas">
        {citasVisibles.map((c) => {
          const e = etapa(c.unidad_id);

          return (
            <li key={c.id}>
              <Link
                to={`/unidades/${c.unidad_id}`}
                className="cita"
              >
                <span className="cita-arriba">
                  <span className="cita-hora">
                    {c.hora_inicio}
                  </span>

                  <span className={e.clase}>
                    {e.texto}
                  </span>
                </span>

                <span className="cita-detalle">
                  <strong>{c.unidad_id}</strong>,{' '}
                  {bahia(c.bahia)?.nombre}, hasta{' '}
                  {horaFin(c.hora_inicio, c.duracion_horas)}
                </span>
              </Link>
            </li>
          );
        })}
      </ol>

      {totalPaginas > 1 && (
        <footer className="tarjeta-paginacion">
          <div className="atender-paginacion">
            <span className="paginacion-info" aria-live="polite">
              {inicio + 1}–{fin} de {citas.length} citas
            </span>

            <div className="paginacion-controles">
              <button
                type="button"
                className="paginacion-flecha"
                aria-label="Página anterior"
                disabled={paginaActual === 0}
                onClick={() => setPagina(paginaActual - 1)}
              >
                ‹
              </button>

              <span className="paginacion-numero">
                {paginaActual + 1} / {totalPaginas}
              </span>

              <button
                type="button"
                className="paginacion-flecha"
                aria-label="Página siguiente"
                disabled={paginaActual >= totalPaginas - 1}
                onClick={() => setPagina(paginaActual + 1)}
              >
                ›
              </button>
            </div>
          </div>
        </footer>
      )}
    </section>
  );
}
