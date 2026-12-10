import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Info } from './base';
import { CONFIANZA, NIVELES, URGENCIA_CORTA } from '../lib/niveles.js';
import { CONDICION_RUTA } from '../lib/textos.js';
import { bandeja, motivo, origenAtencion } from '../lib/flota.js';

// Estado de seguimiento de cada unidad.
const ESTADO_CORTO = {
  pendiente: 'Pendiente',
  programada: 'Programada',
  en_taller: 'En taller',
  liberada: 'Liberada',
};

// Pestañas: solo lo activo. Lo resuelto se consulta en el historial de cada unidad.
const PESTANAS = [
  { id: 'pendiente', nombre: 'Pendientes', vacio: 'No hay pendientes sin programar.' },
  { id: 'taller', nombre: 'En taller', vacio: 'Ninguna unidad está en taller.' },
  { id: 'validar', nombre: 'Por validar', vacio: 'El taller no ha enviado resultados.' },
];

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
export default function TablaFlota({ flota, seleccionada, onSeleccionar }) {
  const cuenta = (id) => flota.filter((u) => bandeja(u) === id).length;

  const [vista, setVista] = useState('pendiente');
  const [pagina, setPagina] = useState(0);
  const [buscar, setBuscar] = useState('');

  // ==========================================
  // FILTROS Y BÚSQUEDA
  // ==========================================

  const consulta = normalizar(buscar);

  const base = flota.filter((u) => bandeja(u) === vista);

  const todas = base.filter((u) => {
    const texto = normalizar(
      [
        u.id,
        motivo(u.evaluacion),
        origenAtencion(u),
        u.ruta?.nombre,
        u.ruta?.condicion,
        CONDICION_RUTA[u.ruta?.condicion],
        ESTADO_CORTO[u.estado_mantenimiento],
      ]
        .filter(Boolean)
        .join(' '),
    );

    const numero = consulta.replace(/^u-?/, '');

    const coincideNumero = /^\d+$/.test(numero) && u.id === `U-${numero.padStart(2, '0')}`;

    return !consulta || texto.includes(consulta) || coincideNumero;
  });

  // ==========================================
  // PAGINACIÓN
  // ==========================================

  const totalPaginas = Math.max(1, Math.ceil(todas.length / UNIDADES_POR_PAGINA));

  const paginaActual = Math.min(pagina, totalPaginas - 1);

  const inicio = paginaActual * UNIDADES_POR_PAGINA;

  const fin = Math.min(inicio + UNIDADES_POR_PAGINA, todas.length);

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
    <section className="tarjeta bento-atender" aria-labelledby="titulo-atender">
      {/* ==========================================
          ENCABEZADO Y FILTROS
          ========================================== */}

      <header className="tarjeta-encabezado">
        <h2 id="titulo-atender" className="tarjeta-titulo">
          Atender primero
          <Info etiqueta="Qué significa esta lista" alinear="inicio">
            <Info.Linea titulo="Orden">la más urgente arriba.</Info.Linea>
            <Info.Linea titulo="Inmediata">
              no vuelve a ruta hasta que la revise el taller.
            </Info.Linea>
            <Info.Linea titulo="Alerta de MILLA">
              nadie la reportó; la marcaron las reglas por servicio vencido, datos faltantes o
              códigos de falla.
            </Info.Linea>
            <Info.Linea titulo="Resueltas">quedan en el historial de cada unidad.</Info.Linea>
          </Info>
        </h2>

        <div className="pestanas" role="group" aria-label="Estado de lo que pide atención">
          {PESTANAS.map((p) => (
            <button
              key={p.id}
              type="button"
              aria-pressed={vista === p.id}
              aria-selected={vista === p.id}
              onClick={() => cambiarVista(p.id)}
            >
              {p.nombre} ({cuenta(p.id)})
            </button>
          ))}
        </div>
      </header>

      {/* ==========================================
          BUSCADOR
          ========================================== */}

      <div className="buscar buscar-atender" role="search">
        <label htmlFor="buscar-unidad" className="solo-lector">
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
          onChange={(e) => cambiarBusqueda(e.target.value)}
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
        <p className="buscar-resultados" aria-live="polite">
          {todas.length} {todas.length === 1 ? 'unidad encontrada' : 'unidades encontradas'}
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
                className={`fila-unidad ${u.id === seleccionada ? 'fila-activa' : ''}`}
                aria-current={u.id === seleccionada ? 'true' : undefined}
                onMouseEnter={() => onSeleccionar(u.id)}
                onFocus={() => onSeleccionar(u.id)}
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

                    <span className="solo-lector">, {nivel.accion.toLowerCase()}</span>
                  </span>

                  <span className="fila-motivo" title={motivo(e)}>
                    {motivo(e)}
                  </span>
                </span>

                {/* Ruta y de dónde salió la atención */}
                <span className="fila-ruta">
                  <span>{condicion ? mayuscula(CONDICION_RUTA[condicion]) : 'Sin ruta'}</span>
                  <span
                    className={
                      u.reportes_pendientes ? 'fila-origen' : 'fila-origen fila-origen-milla'
                    }
                  >
                    {origenAtencion(u)}
                  </span>
                </span>

                {/* Urgencia, estado del taller o resultado por validar */}
                <span className="fila-urgencia">
                  {vista === 'pendiente' && (
                    <>
                      <span className={`urgencia-${e.urgencia_nivel}`}>
                        {URGENCIA_CORTA[e.urgencia_nivel]}
                      </span>
                      <span
                        className={e.confianza === 'baja' ? 'confianza-baja' : 'fila-confianza'}
                      >
                        Confianza {CONFIANZA[e.confianza].toLowerCase()}
                      </span>
                    </>
                  )}
                  {vista === 'taller' && (
                    <>
                      <span>{ESTADO_CORTO[u.estado_mantenimiento]}</span>
                      <span className="fila-confianza">
                        {u.estado_mantenimiento === 'en_taller' ? 'Sin resultado' : 'En agenda'}
                      </span>
                    </>
                  )}
                  {vista === 'validar' && (
                    <>
                      <span className="urgencia-validar">Validar</span>
                      <span className="fila-confianza">El taller terminó</span>
                    </>
                  )}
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
              : PESTANAS.find((p) => p.id === vista).vacio}
          </li>
        )}
      </ol>

      {/* ==========================================
          CONTROLES DE PAGINACIÓN
          ========================================== */}

      <footer className="atender-pie">
        <div className="atender-paginacion">
          <span className="paginacion-info" aria-live="polite">
            {todas.length ? inicio + 1 : 0}–{fin} de {todas.length} unidades
          </span>

          <div className="paginacion-controles">
            {/* Página anterior */}
            <button
              type="button"
              className="paginacion-flecha"
              aria-label="Página anterior"
              disabled={paginaActual === 0}
              onClick={() => setPagina(paginaActual - 1)}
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
              disabled={paginaActual >= totalPaginas - 1}
              onClick={() => setPagina(paginaActual + 1)}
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
      </footer>
    </section>
  );
}
