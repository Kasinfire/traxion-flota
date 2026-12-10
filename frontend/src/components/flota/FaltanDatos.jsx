
import { useState } from 'react';
import { Info } from '../base';
import { listaFaltantes } from '../../lib/flota.js';

const UNIDADES_POR_PAGINA = 3;

export default function FaltanDatos({
  flota,
  onCapturar,
  soloLectura,
}) {
  const [pagina, setPagina] = useState(0);

  const conFaltantes = flota.filter(
    (u) => u.evaluacion.faltantes.length > 0
  );

  // Paginación
  const totalPaginas = Math.max(
    1,
    Math.ceil(conFaltantes.length / UNIDADES_POR_PAGINA)
  );

  const paginaActual = Math.min(pagina, totalPaginas - 1);
  const inicio = paginaActual * UNIDADES_POR_PAGINA;

  const fin = Math.min(
    inicio + UNIDADES_POR_PAGINA,
    conFaltantes.length
  );

  const unidadesVisibles = conFaltantes.slice(inicio, fin);

  return (
    <section
      className="tarjeta bento-faltan"
      aria-labelledby="titulo-faltan"
    >
      <header className="tarjeta-encabezado">
        <h2 id="titulo-faltan" className="tarjeta-titulo">
          Faltan datos

          <Info
            etiqueta="Por qué importan los datos faltantes"
            alinear="inicio"
          >
            Sin estos datos MILLA asume el peor caso y la evaluación
            queda con confianza baja. Captúralos con + para que el
            riesgo sea más preciso.
          </Info>
        </h2>

        <span className="texto-suave">
          {conFaltantes.length}{' '}
          {conFaltantes.length === 1 ? 'unidad' : 'unidades'}
        </span>
      </header>

      {conFaltantes.length === 0 && (
        <p className="nota">
          Todas las unidades tienen sus datos.
        </p>
      )}

      <ul className="lista-faltan">
        {unidadesVisibles.map((u) => (
          <li key={u.id}>
            <span>
              <span className="faltan-id">{u.id}</span>

              <span className="texto-suave">
                {listaFaltantes(u.evaluacion.faltantes)}
              </span>
            </span>

            <button
              type="button"
              className="boton-icono"
              disabled={soloLectura}
              onClick={() => onCapturar(u.id)}
              aria-label={`Capturar datos de ${u.id}`}
              title="Capturar"
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <path d="M12 5v14M5 12h14" />
              </svg>
            </button>
          </li>
        ))}
      </ul>

      {totalPaginas > 1 && (
        <footer className="tarjeta-paginacion">
          <div className="atender-paginacion">
            <span className="paginacion-info" aria-live="polite">
              {inicio + 1}–{fin} de {conFaltantes.length} unidades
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
