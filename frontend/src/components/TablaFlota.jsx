import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CONFIANZA, NIVELES, URGENCIA_CORTA } from '../lib/niveles.js';
import { CONDICION_RUTA } from '../lib/textos.js';
import { motivo, requiereAtencion } from '../lib/flota.js';

// Estado de seguimiento corto, junto al número de unidad.
const ESTADO_CORTO = {
  pendiente: 'Pendiente',
  programada: 'Programada',
  en_taller: 'En taller',
  liberada: 'Liberada',
};
const MINIMO = 5; // filas visibles; el resto con "Ver más"
const mayuscula = (t) => t.charAt(0).toUpperCase() + t.slice(1);

// Lista de prioridad (RF-19, RF-20). No reordena: el backend ya manda el orden.
// Pasar el mouse (o el foco) muestra la unidad en la tarjeta de arriba; clic o Enter la abre.
export default function TablaFlota({ flota, seleccionada, onSeleccionar }) {
  const atencion = flota.filter(requiereAtencion);
  const [vista, setVista] = useState('atencion');
  const [completa, setCompleta] = useState(false);
  const [buscar, setBuscar] = useState('');

  const consulta = buscar.trim().toLowerCase();

  const base = vista === 'atencion' ? atencion : flota;

  const todas = base.filter((u) => {
    const texto = [
      u.id,
      motivo(u.evaluacion),
      u.ruta?.nombre,
      u.ruta?.condicion,
    ].filter(Boolean).join(' ').toLowerCase();

    const numero = consulta.replace(/^u-?/, '');

    const coincideNumero =
      /^\d+$/.test(numero) &&
      u.id === `U-${numero.padStart(2, '0')}`;

    return !consulta || texto.includes(consulta) || coincideNumero;
  });

  const filas = completa || consulta
    ? todas
    : todas.slice(0, MINIMO);

  const ocultas = todas.length - filas.length;

  return (
    <section className="tarjeta bento-atender" aria-labelledby="titulo-atender">
      <header className="tarjeta-encabezado">
        <h2 id="titulo-atender" className="tarjeta-titulo">
          Atender primero
        </h2>
        <div className="pestanas" role="tablist" aria-label="Qué unidades ver">
          <button
            type="button"
            role="tab"
            aria-selected={vista === 'atencion'}
            onClick={() => setVista('atencion')}
          >
            Requieren atención ({atencion.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={vista === 'todas'}
            onClick={() => setVista('todas')}
          >
            Todas ({flota.length})
          </button>
        </div>
      </header>

      <div className="buscar buscar-atender" role="search">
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
          onChange={(e) => {
            setBuscar(e.target.value);
            setCompleta(false);
          }}
        />

        {buscar && (
          <button
            type="button"
            className="buscar-limpiar"
            aria-label="Limpiar búsqueda"
            onClick={() => setBuscar('')}
          >
            ×
          </button>
        )}
      </div>

      {consulta && (
        <p className="buscar-resultados" aria-live="polite">
          {todas.length}{' '}
          {todas.length === 1
            ? 'unidad encontrada'
            : 'unidades encontradas'}
        </p>
      )}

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
                <span className="fila-icono" style={{ background: nivel.fondo }} aria-hidden="true">
                  <span className="semaforo-punto" style={{ background: nivel.color }} />
                </span>
                <span className="fila-principal">
                  <span className="fila-id">
                    {u.id}
                    <span className="solo-lector">, {nivel.accion.toLowerCase()}</span>
                    {u.estado_mantenimiento !== 'sin_accion' && (
                      <span className="estado-mini">{ESTADO_CORTO[u.estado_mantenimiento]}</span>
                    )}
                  </span>
                  <span className="fila-motivo" title={motivo(e)}>
                    {motivo(e)}
                  </span>
                </span>
                <span className="fila-ruta">
                  {condicion ? mayuscula(CONDICION_RUTA[condicion]) : 'Sin ruta'}, ×
                  {e.multiplicador.toFixed(1)}
                </span>
                <span className="fila-urgencia">
                  <span className={`urgencia-${e.urgencia_nivel}`}>
                    {URGENCIA_CORTA[e.urgencia_nivel]}
                  </span>
                  <span className={e.confianza === 'baja' ? 'confianza-baja' : 'fila-confianza'}>
                    Confianza {CONFIANZA[e.confianza].toLowerCase()}
                  </span>
                </span>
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
        {filas.length === 0 && (
          <li className="nota buscar-sin-resultados">
            {consulta
              ? 'No se encontraron unidades con esa búsqueda.'
              : 'Ninguna unidad requiere atención hoy.'}
          </li>
        )}
      </ol>
      <footer className="atender-pie">
        <p className="nota leyenda">
          Inmediata: no vuelve a ruta hasta inspección. F-01 y F-02: subió a Revisar por servicio
          vencido o datos faltantes.
        </p>
        {!consulta &&
        (ocultas > 0 || completa) &&
        todas.length > MINIMO && (
          <button
            type="button"
            className="boton boton-secundario boton-chico"
            onClick={() => setCompleta(!completa)}
          >
            {completa ? 'Ver menos' : `Ver ${ocultas} más`}
          </button>
        )}
      </footer>
    </section>
  );
}
