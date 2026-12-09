
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CONFIANZA, NIVELES, URGENCIA_CORTA } from '../lib/niveles.js';
import { CONDICION_RUTA } from '../lib/textos.js';
import { motivo, requiereAtencion } from '../lib/flota.js';

// Estado de seguimiento de cada unidad.
const ESTADO_CORTO = {
  pendiente: 'Pendiente',
  programada: 'Programada',
  en_taller: 'En taller',
  liberada: 'Liberada',
};

// Cantidad máxima de unidades visibles por página.
const UNIDADES_POR_PAGINA = 8;

const mayuscula = (t) => t.charAt(0).toUpperCase() + t.slice(1);

// Normalizar texto para facilitar las búsquedas.
const normalizar = (texto) =>
  String(texto ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();

// Lista de prioridad (RF-19, RF-20).
// Conserva el orden establecido por el backend.
export default function TablaFlota({
  flota,
  seleccionada,
  onSeleccionar,
}) {
  const atencion = flota.filter(requiereAtencion);

  const [vista, setVista] = useState('atencion');
  const [pagina, setPagina] = useState(0);
  const [buscar, setBuscar] = useState('');

  // ==========================================
  // FILTROS Y BÚSQUEDA
  // ==========================================

  const consulta = normalizar(buscar);

  const base = vista === 'atencion' ? atencion : flota;

  const todas = base.filter((u) => {
    const texto = normalizar(
      [
        u.id,
        motivo(u.evaluacion),
        u.ruta?.nombre,
        u.ruta?.condicion,
        CONDICION_RUTA[u.ruta?.condicion],
        ESTADO_CORTO[u.estado_mantenimiento],
      ]
        .filter(Boolean)
        .join(' '),
    );

    const numero = consulta.replace(/^u-?/, '');

    const coincideNumero =
      /^\d+$/.test(numero) &&
      u.id === `U-${numero.padStart(2, '0')}`;

    return (
      !consulta ||
      texto.includes(consulta) ||
      coincideNumero
    );
  });

  // ==========================================
  // PAGINACIÓN
  // ==========================================

  const totalPaginas = Math.max(
    1,
    Math.ceil(todas.length / UNIDADES_POR_PAGINA),
  );

  const paginaActual = Math.min(
    pagina,
    totalPaginas - 1,
  );

  const inicio = paginaActual * UNIDADES_POR_PAGINA;

  const fin = Math.min(
    inicio + UNIDADES_POR_PAGINA,
    todas.length,
  );

  const filas = todas.slice(inicio, fin);

  // Cambiar filtro y regresar a la primera página.
  const cambiarVista = (nuevaVista) => {
    setVista(nuevaVista);
    setPagina(0);
  };

  // Actualizar búsqueda.
  const cambiarBusqueda = (valor) => {
    setBuscar(valor);
    setPagina(0);
  };

  return (
    <section
      className="tarjeta bento-atender"
      aria-labelledby="titulo-atender"
    >
      {/* ==========================================
          ENCABEZADO Y FILTROS
          ========================================== */}

      <header className="tarjeta-encabezado">
        <h2
          id="titulo-atender"
          className="tarjeta-titulo"
        >
          Atender primero
        </h2>

        <div
          className="pestanas"
          role="group"
          aria-label="Qué unidades ver"
        >
          <button
            type="button"
            aria-pressed={vista === 'atencion'}
            onClick={() => cambiarVista('atencion')}
            aria-selected={vista === 'atencion'}
          >
            Requieren atención ({atencion.length})
          </button>

          <button
            type="button"
            aria-pressed={vista === 'todas'}
            onClick={() => cambiarVista('todas')}
            aria-selected={vista === 'todas'}
          >
            Todas ({flota.length})
          </button>
        </div>
      </header>

      {/* ==========================================
          BUSCADOR
          ========================================== */}

      <div
        className="buscar buscar-atender"
        role="search"
      >
        <label
          htmlFor="buscar-unidad"
          className="solo-lector"
        >
          Buscar unidad
        </label>

        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <circle cx="11" cy="11" r="7" />
          <path d="M20 20l-3.5-3.5" />
        </svg>

        <input
          id="buscar-unidad"
          type="search"
          placeholder="Buscar unidad, falla o ruta..."
          value={buscar}
          onChange={(e) =>
            cambiarBusqueda(e.target.value)
          }
        />

        {buscar && (
          <button
            type="button"
            className="buscar-limpiar"
            aria-label="Limpiar búsqueda"
            onClick={() => cambiarBusqueda('')}
          >
            ×
          </button>
        )}
      </div>

      {consulta && (
        <p
          className="buscar-resultados"
          aria-live="polite"
        >
          {todas.length}{' '}
          {todas.length === 1
            ? 'unidad encontrada'
            : 'unidades encontradas'}
        </p>
      )}

      {/* ==========================================
          LISTA DE UNIDADES
          ========================================== */}

      <ol className="lista-atender">
        {filas.map((u) => {
          const e = u.evaluacion;
          const nivel = NIVELES[e.nivel];
          const condicion = u.ruta?.condicion;

          return (
            <li key={u.id}>
              <Link
                to={`/unidades/${u.id}`}
                className={`fila-unidad ${
                  u.id === seleccionada
                    ? 'fila-activa'
                    : ''
                }`}
                aria-current={
                  u.id === seleccionada
                    ? 'true'
                    : undefined
                }
                onMouseEnter={() =>
                  onSeleccionar(u.id)
                }
                onFocus={() =>
                  onSeleccionar(u.id)
                }
              >
                {/* Indicador de riesgo */}
                <span
                  className="fila-icono"
                  style={{
                    background: nivel.fondo,
                  }}
                  aria-hidden="true"
                >
                  <span
                    className="semaforo-punto"
                    style={{
                      background: nivel.color,
                    }}
                  />
                </span>

                {/* Identificador y motivo */}
                <span className="fila-principal">
                  <span className="fila-id">
                    {u.id}

                    <span className="solo-lector">
                      , {nivel.accion.toLowerCase()}
                    </span>

                    {u.estado_mantenimiento !==
                      'sin_accion' && (
                      <span className="estado-mini">
                        {
                          ESTADO_CORTO[
                            u.estado_mantenimiento
                          ]
                        }
                      </span>
                    )}
                  </span>

                  <span
                    className="fila-motivo"
                    title={motivo(e)}
                  >
                    {motivo(e)}
                  </span>
                </span>

                {/* Ruta y multiplicador */}
                <span className="fila-ruta">
                  {condicion
                    ? mayuscula(
                        CONDICION_RUTA[condicion],
                      )
                    : 'Sin ruta'}
                  , ×{e.multiplicador.toFixed(1)}
                </span>

                {/* Urgencia y confianza */}
                <span className="fila-urgencia">
                  <span
                    className={`urgencia-${e.urgencia_nivel}`}
                  >
                    {URGENCIA_CORTA[e.urgencia_nivel]}
                  </span>

                  <span
                    className={
                      e.confianza === 'baja'
                        ? 'confianza-baja'
                        : 'fila-confianza'
                    }
                  >
                    Confianza{' '}
                    {CONFIANZA[
                      e.confianza
                    ].toLowerCase()}
                  </span>
                </span>

                {/* Flecha de acceso al detalle */}
                <svg
                  className="fila-chevron"
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  aria-hidden="true"
                >
                  <path d="M9 6l6 6-6 6" />
                </svg>
              </Link>
            </li>
          );
        })}

        {/* Mensaje cuando no existen resultados */}
        {filas.length === 0 && (
          <li className="nota buscar-sin-resultados">
            {consulta
              ? 'No se encontraron unidades con esa búsqueda.'
              : vista === 'atencion'
                ? 'Ninguna unidad requiere atención hoy.'
                : 'No hay unidades registradas.'}
          </li>
        )}
      </ol>

      {/* ==========================================
          CONTROLES DE PAGINACIÓN
          ========================================== */}

      <footer className="atender-pie">
        <div className="atender-paginacion">
          <span
            className="paginacion-info"
            aria-live="polite"
          >
            {todas.length ? inicio + 1 : 0}–{fin} de{' '}
            {todas.length} unidades
          </span>

          <div className="paginacion-controles">
            {/* Página anterior */}
            <button
              type="button"
              className="paginacion-flecha"
              aria-label="Página anterior"
              disabled={paginaActual === 0}
              onClick={() =>
                setPagina(paginaActual - 1)
              }
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M15 6l-6 6 6 6" />
              </svg>
            </button>

            {/* Número de página */}
            <span className="paginacion-numero">
              {paginaActual + 1} / {totalPaginas}
            </span>

            {/* Página siguiente */}
            <button
              type="button"
              className="paginacion-flecha"
              aria-label="Página siguiente"
              disabled={
                paginaActual >= totalPaginas - 1
              }
              onClick={() =>
                setPagina(paginaActual + 1)
              }
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M9 6l6 6-6 6" />
              </svg>
            </button>
          </div>
        </div>

        <p className="nota leyenda">
          Inmediata: no vuelve a ruta hasta inspección.
          F-01 y F-02: subió a Revisar por servicio
          vencido o datos faltantes.
        </p>
      </footer>
    </section>
  );
}
