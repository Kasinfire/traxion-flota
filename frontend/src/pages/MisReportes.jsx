import { useEffect, useState } from 'react';
import { Boton, Layout, Tarjeta } from '../components/base';
import MenuUsuario from '../components/MenuUsuario.jsx';
import useSesion from '../hooks/useSesion.js';
import { api } from '../services/api.js';
import '../styles/unidad.css';
import '../styles/misreportes.css';

// Historial del operador (wireframe 5). Es la pantalla a la que llega al entrar: desde aquí
// empieza un reporte nuevo. La página no sabe si api.misReportes es simulado o real.
const PASOS = ['Enviado', null, 'En taller', 'Atendido']; // null = "{coordinadora} lo vio"
const ESTADO = {
  enviado: 'Enviado',
  en_revision: 'En revisión',
  en_taller: 'En taller',
  atendido: 'Atendido',
  cerrado: 'Cerrado',
};

const diaCorto = (iso) =>
  new Date(iso).toLocaleDateString('es-MX', { day: 'numeric', month: 'short' }).replace('.', '');
const hora = (iso) =>
  new Date(iso).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit', hour12: false });
const esHoy = (iso) => new Date(iso).toDateString() === new Date().toDateString();

export default function MisReportes() {
  const { sesion, salir } = useSesion();
  const unidadId = sesion?.unidad;
  const [historial, setHistorial] = useState(null);
  const [ruta, setRuta] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!unidadId) return;
    setError(null);
    api.misReportes({ unidad_id: unidadId }).then(setHistorial).catch(setError);
    // La ruta solo adorna el subtítulo: si no llega, la pantalla funciona igual.
    api
      .unidad(unidadId)
      .then((u) => setRuta(u.ruta))
      .catch(() => setRuta(null));
  }, [unidadId]);

  const encabezado = (
    <header className="mis-encabezado">
      <div>
        <h1 className="mis-titulo">Mis reportes</h1>
        {unidadId && (
          <div className="texto-suave">
            Hoy manejas la {unidadId}
            {ruta ? `, ${ruta.nombre}` : ''}
          </div>
        )}
      </div>
      {unidadId && (
        <Boton a={`/reportar/${unidadId}`} className="boton-nuevo">
          + Nuevo reporte
        </Boton>
      )}
    </header>
  );

  let contenido;
  if (!unidadId) {
    contenido = (
      <Tarjeta titulo="No sabemos qué unidad manejas">
        <p>Entra de nuevo y elige tu unidad.</p>
        <Boton onClick={salir}>Ir a Inicio</Boton>
      </Tarjeta>
    );
  } else if (error) {
    contenido = (
      <Tarjeta titulo="No se pudieron cargar tus reportes">
        <p>{error.message}</p>
      </Tarjeta>
    );
  } else if (!historial) {
    contenido = <Tarjeta>Cargando tus reportes…</Tarjeta>;
  } else {
    contenido = (
      <div className="mis-columnas">
        <div className="mis-columna">
          <ReporteActual
            actual={historial.actual}
            coordinadora={historial.coordinadora}
            unidadId={unidadId}
          />
          <Anteriores lista={historial.anteriores} />
        </div>
        {historial.actual && (
          <Tarjeta titulo={`Para que ${unidadId} vuelva a ruta`}>
            <ul className="pendientes">
              {historial.actual.pendientes.map((p) => (
                <li key={p.texto}>
                  <span className={`pendiente-marca ${p.hecho ? 'hecho' : ''}`.trim()} aria-hidden="true" />
                  <span className="solo-lector">{p.hecho ? 'Listo: ' : 'Pendiente: '}</span>
                  <span className="pendiente-texto">{p.texto}</span>
                  <span className="texto-suave">{p.responsable}</span>
                </li>
              ))}
            </ul>
            <p className="nota">
              Mientras tanto, {historial.coordinadora} te dirá qué unidad usar. Te avisamos aquí.
            </p>
            <button type="button" className="enlace-discreto" onClick={salir}>
              Cambiar de unidad
            </button>
          </Tarjeta>
        )}
      </div>
    );
  }

  return (
    <Layout usuario={<MenuUsuario />}>
      {encabezado}
      {contenido}
    </Layout>
  );
}

function ReporteActual({ actual, coordinadora, unidadId }) {
  if (!actual) {
    return (
      <Tarjeta titulo="Reporte de hoy">
        <p className="nota">Todavía no has reportado nada con la {unidadId}.</p>
      </Tarjeta>
    );
  }
  const pasos = PASOS.map((p) => p ?? `${coordinadora} lo vio`);
  return (
    <Tarjeta>
      <div className="actual-cabecera">
        <span className="texto-suave">
          {esHoy(actual.fecha) ? 'Hoy' : diaCorto(actual.fecha)}, {hora(actual.fecha)}, {unidadId}
        </span>
        <span className="chip-estado">{ESTADO[actual.estado]}</span>
      </div>
      <p className="actual-texto">“{actual.texto}”</p>
      <p className="actual-mensaje">{actual.mensaje}</p>
      <ol className="progreso" aria-label="Avance de tu reporte">
        {pasos.map((nombre, i) => (
          <li
            key={nombre}
            className={i <= actual.paso ? 'hecho' : ''}
            aria-current={i === actual.paso ? 'step' : undefined}
          >
            {nombre}
          </li>
        ))}
      </ol>
    </Tarjeta>
  );
}

function Anteriores({ lista }) {
  return (
    <Tarjeta titulo="Reportes anteriores">
      {lista.length === 0 ? (
        <p className="nota">Todavía no tienes reportes anteriores.</p>
      ) : (
        <ul className="anteriores">
          {lista.map((r) => (
            <li key={r.fecha}>
              <span className="texto-suave">{diaCorto(r.fecha)}</span>
              <span>“{r.texto}”</span>
              <span className="texto-suave">{r.sistema}</span>
              <span className="texto-suave anterior-estado">
                {ESTADO[r.estado]} {diaCorto(r.fecha_estado)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Tarjeta>
  );
}
