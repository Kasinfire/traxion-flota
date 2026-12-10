import { useEffect, useState } from 'react';
import { Boton, Layout, Tarjeta } from '../components/base';
import MenuUsuario from '../components/MenuUsuario.jsx';
import Semaforo from '../components/Semaforo.jsx';
import useSesion from '../hooks/useSesion.js';
import { estiloNivel } from '../lib/niveles.js';
import { ESTADO_MANTENIMIENTO, TIPO_UNIDAD, nombreRuta } from '../lib/textos.js';
import { api } from '../services/api.js';
import '../styles/unidad.css';
import '../styles/misreportes.css';

// Historial de la unidad del operador (wireframe 5). Es la pantalla a la que llega al entrar:
// desde aquí empieza un reporte nuevo. Solo muestra reportes de la unidad con la que entró.
// Cada reporte dice quién lo hizo, cuándo (fecha y hora) y su gravedad (semáforo y barra de color).
// Los datos salen de la base: GET /api/unidades/:id/reportes.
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
const cuando = (iso) => `${esHoy(iso) ? 'Hoy' : diaCorto(iso)}, ${hora(iso)}`;
// La barra de color de cada reporte usa el mismo color del semáforo (gravedad).
const barra = (nivel) => ({ '--barra': estiloNivel(nivel).color });
// Atendido o cerrado = ya no requiere nada. Todo lo demás sigue pendiente y se resalta.
const atendido = (reporte) => ['atendido', 'cerrado'].includes(reporte.estado);

export default function MisReportes() {
  const { sesion, salir } = useSesion();
  const unidadId = sesion?.unidad;
  const [historial, setHistorial] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!unidadId) return;
    setHistorial(null);
    setError(null);
    api
      .misReportes({ unidad_id: unidadId })
      .then((h) =>
        // Solo los reportes de esta unidad, aunque el servidor mande de más.
        setHistorial({
          ...h,
          actual: h.actual?.unidad_id === unidadId ? h.actual : null,
          anteriores: h.anteriores.filter((r) => r.unidad_id === unidadId),
        }),
      )
      .catch(setError);
  }, [unidadId]);

  const encabezado = (
    <header className="mis-encabezado">
      <div>
        <h1 className="mis-titulo">
          {unidadId ? `Reportes de la unidad ${unidadId}` : 'Mis reportes'}
        </h1>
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
    contenido = <Tarjeta>Cargando los reportes de la {unidadId}…</Tarjeta>;
  } else {
    const conPendientes = historial.actual?.pendientes.length > 0;
    contenido = (
      <div className="mis-columnas">
        <div className="mis-columna">
          <ReporteActual
            actual={historial.actual}
            coordinadora={historial.coordinadora}
            unidadId={unidadId}
            numero={sesion.numero}
          />
          <Anteriores lista={historial.anteriores} numero={sesion.numero} unidadId={unidadId} />
        </div>
        <div className="mis-columna">
          {historial.unidad && (
            <TuUnidad unidad={historial.unidad} crece={!conPendientes} onCambiar={salir} />
          )}
          {conPendientes && (
            <Tarjeta titulo={`Para que ${unidadId} vuelva a ruta`} className="mis-crece">
              <ul className="pendientes">
                {historial.actual.pendientes.map((p) => (
                  <li key={p.texto}>
                    <span
                      className={`pendiente-marca ${p.hecho ? 'hecho' : ''}`.trim()}
                      aria-hidden="true"
                    />
                    <span className="solo-lector">{p.hecho ? 'Listo: ' : 'Pendiente: '}</span>
                    <span className="pendiente-texto">{p.texto}</span>
                    <span className="texto-suave">{p.responsable}</span>
                  </li>
                ))}
              </ul>
              <p className="nota mis-al-final">
                Mientras tanto, {historial.coordinadora} te dirá qué unidad usar. Te avisamos aquí.
              </p>
            </Tarjeta>
          )}
        </div>
      </div>
    );
  }

  return (
    <Layout className="ancho-completo" usuario={<MenuUsuario />}>
      {encabezado}
      {contenido}
    </Layout>
  );
}

// "Reportó Rafael Gómez (tú)": nombre de quien hizo el reporte.
const quien = (operador, numero) =>
  `Reportó ${operador.nombre}${operador.numero === numero ? ' (tú)' : ''}`;

function ReporteActual({ actual, coordinadora, unidadId, numero }) {
  if (!actual) {
    return (
      <Tarjeta titulo="Reporte de hoy">
        <p className="nota">Todavía no hay reportes en curso de la {unidadId}.</p>
      </Tarjeta>
    );
  }
  const pasos = PASOS.map((p) => p ?? `${coordinadora} lo vio`);
  return (
    <Tarjeta className="reporte-con-barra" style={barra(actual.nivel)}>
      <div className="actual-cabecera">
        <span className="texto-suave">
          {cuando(actual.fecha)}, {actual.unidad_id}
        </span>
        <EstadoChip reporte={actual} />
      </div>
      <p className="actual-texto">“{actual.texto}”</p>
      <p className="actual-meta">
        <span className="texto-suave">{quien(actual.operador, numero)}</span>
        <Semaforo nivel={actual.nivel} completo />
      </p>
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

function Anteriores({ lista, numero, unidadId }) {
  const sinAtender = lista.filter((r) => !atendido(r)).length;
  return (
    <Tarjeta
      className="mis-crece"
      titulo="Reportes anteriores"
      extra={
        lista.length > 0 && `${sinAtender} sin atender · ${lista.length - sinAtender} atendidos`
      }
    >
      {lista.length === 0 ? (
        <p className="nota">Todavía no hay reportes anteriores de la {unidadId}.</p>
      ) : (
        <ul className="anteriores">
          {lista.map((r) => (
            <li
              key={r.id}
              className={`anterior ${atendido(r) ? '' : 'pendiente'}`.trim()}
              style={barra(r.nivel)}
            >
              <div className="anterior-linea">
                <span className="anterior-cuando texto-suave">{cuando(r.fecha)}</span>
                <span className="anterior-texto">“{r.texto}”</span>
                <Semaforo nivel={r.nivel} />
                <EstadoChip reporte={r} />
              </div>
              <div className="anterior-meta texto-suave">
                {quien(r.operador, numero)} · {r.sistema}
              </div>
            </li>
          ))}
        </ul>
      )}
    </Tarjeta>
  );
}

// Estado de atención bien visible: verde con palomita si ya se atendió, morado fuerte si sigue
// pendiente. Siempre lleva texto, nunca solo color.
function EstadoChip({ reporte }) {
  if (atendido(reporte)) {
    return (
      <span className="chip-estado chip-ok">
        <span aria-hidden="true">✓ </span>
        {ESTADO[reporte.estado]}
        {reporte.fecha_estado && ` ${diaCorto(reporte.fecha_estado)}`}
      </span>
    );
  }
  return <span className="chip-estado chip-pendiente">Sin atender · {ESTADO[reporte.estado]}</span>;
}
// Datos de la unidad que maneja hoy: todo sale de la base (GET /api/unidades/:id/reportes).
const fechaCita = (iso) => {
  const d = new Date(`${iso}T12:00:00`);
  return d.toDateString() === new Date().toDateString() ? 'Hoy' : diaCorto(d);
};

function TuUnidad({ unidad, crece, onCambiar }) {
  const { km_desde_servicio: km, intervalo_servicio_km: intervalo } = unidad;
  const avance = km != null && intervalo ? Math.min(km / intervalo, 1) : null;
  const vencido = km != null && intervalo && km > intervalo;
  return (
    <Tarjeta titulo="Tu unidad hoy" className={crece ? 'mis-crece' : ''}>
      <p className="tu-unidad-id">
        {unidad.id}
        <span className="texto-suave">
          {[TIPO_UNIDAD[unidad.tipo_unidad], unidad.marca, unidad.modelo].filter(Boolean).join(' ')}
        </span>
      </p>
      <dl className="lista-pares">
        <div>
          <dt>Ruta</dt>
          <dd>{nombreRuta(unidad.ruta)}</dd>
        </div>
        <div>
          <dt>Estado</dt>
          <dd>{ESTADO_MANTENIMIENTO[unidad.estado_mantenimiento] ?? 'Sin dato'}</dd>
        </div>
        <div>
          <dt>Cita en taller</dt>
          <dd>
            {unidad.cita
              ? `${fechaCita(unidad.cita.fecha)}, ${unidad.cita.hora} · Bahía ${unidad.cita.bahia}`
              : 'Sin cita'}
          </dd>
        </div>
        <div>
          <dt>Último servicio</dt>
          <dd>
            {unidad.fecha_ultimo_servicio
              ? diaCorto(`${unidad.fecha_ultimo_servicio}T12:00:00`)
              : 'Sin dato'}
          </dd>
        </div>
      </dl>
      {avance !== null && (
        <div className="tu-unidad-servicio">
          <div className="tu-unidad-servicio-linea">
            <span className="texto-suave">Km desde el servicio</span>
            <span>
              {km.toLocaleString('es-MX')} de {intervalo.toLocaleString('es-MX')}
            </span>
          </div>
          <div className="barra-servicio" aria-hidden="true">
            <span style={{ width: `${avance * 100}%` }} className={vencido ? 'vencido' : ''} />
          </div>
          {vencido && <p className="nota">Ya le toca servicio.</p>}
        </div>
      )}
      <button type="button" className="enlace-discreto mis-al-final" onClick={onCambiar}>
        Cambiar de unidad
      </button>
    </Tarjeta>
  );
}
