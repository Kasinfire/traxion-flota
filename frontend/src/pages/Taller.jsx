import MenuUsuario from '../components/MenuUsuario.jsx';
import { useCallback, useEffect, useState } from 'react';
import { Boton, Layout, Tarjeta } from '../components/base';
import OrdenTaller from '../components/taller/OrdenTaller.jsx';
import { NOMBRE_SISTEMA, pesos } from '../lib/textos.js';
import { horaFin } from '../lib/flota.js';
import { api } from '../services/api.js';
import '../styles/unidad.css';
import '../styles/taller.css';

// Órdenes de hoy del técnico (RF-36, wireframes 9 y 10). Las órdenes son las unidades que
// coordinación programó o metió a taller. Terminada = ya tiene resultado enviado.
const ESTADOS_ORDEN = 'programada,en_taller';

const etapa = (u) =>
  u.servicio_actual
    ? 'terminada'
    : u.estado_mantenimiento === 'en_taller'
      ? 'en_curso'
      : 'en_espera';
const ETAPA = { en_curso: 'En curso', en_espera: 'En espera', terminada: 'Enviada ✓' };

// Cada minuto la pantalla vuelve a pedir las órdenes y revisa la hora de cada cita.
const CADA_MINUTO = 60 * 1000;
const minutos = (h) => {
  const [a, b] = h.split(':').map(Number);
  return a * 60 + b;
};
const minutoActual = (fecha) => fecha.getHours() * 60 + fecha.getMinutes();

// Aviso de la hora para una orden en espera. No cambia el estado: el técnico decide cuándo empieza.
// a_tiempo: todavía no es la hora. ahora: ya es la hora. atrasada: ya pasó la hora de salida.
function aviso(cita, ahora) {
  if (!cita) return null;
  const m = minutoActual(ahora);
  if (m < minutos(cita.hora_inicio)) return 'a_tiempo';
  if (m < minutos(horaFin(cita.hora_inicio, cita.duracion_horas))) return 'ahora';
  return 'atrasada';
}
const PRIORIDAD = { atrasada: 0, ahora: 1, en_curso: 2, a_tiempo: 3, sin_cita: 4 };
const prioridad = (u, a) =>
  etapa(u) === 'en_curso' ? PRIORIDAD.en_curso : PRIORIDAD[a ?? 'sin_cita'];

export default function Taller() {
  const [ordenes, setOrdenes] = useState(null);
  const [error, setError] = useState(null);
  const [elegida, setElegida] = useState(null);
  const [citas, setCitas] = useState({});
  const [ahora, setAhora] = useState(() => new Date());

  const cargar = useCallback(() => {
    setError(null);
    setAhora(new Date());
    // La agenda de hoy da la hora de cada orden. Si falla, la lista sigue sin avisos de hora.
    api
      .agenda()
      .then((agenda) =>
        setCitas(
          Object.fromEntries(
            agenda.citas.filter((c) => c.estado === 'programada').map((c) => [c.unidad_id, c]),
          ),
        ),
      )
      .catch(() => setCitas({}));
    api
      .unidades(ESTADOS_ORDEN)
      .then((lista) => {
        setOrdenes(lista);
        // Se queda en la que estaba; si no, abre la primera sin terminar.
        setElegida(
          (actual) =>
            lista.find((u) => u.id === actual)?.id ??
            (lista.find((u) => !u.servicio_actual) ?? lista[0])?.id ??
            null,
        );
      })
      .catch(setError);
  }, []);
  useEffect(cargar, [cargar]);

  // Se actualiza sola: nuevas órdenes de coordinación y el aviso cuando llega la hora de una cita.
  useEffect(() => {
    const reloj = setInterval(cargar, CADA_MINUTO);
    return () => clearInterval(reloj);
  }, [cargar]);

  if (error)
    return (
      <Layout className="taller" usuario={<MenuUsuario />}>
        <ErrorCarga error={error} reintentar={cargar} />
      </Layout>
    );
  if (!ordenes)
    return (
      <Layout className="taller" usuario={<MenuUsuario />}>
        <Tarjeta>Cargando órdenes…</Tarjeta>
      </Layout>
    );

  // Lo que ya es hora (o se pasó) va arriba; luego lo que está en curso; luego por hora de entrada.
  const avisoDe = (u) => (etapa(u) === 'en_espera' ? aviso(citas[u.id], ahora) : null);
  const abiertas = ordenes
    .filter((u) => !u.servicio_actual)
    .sort(
      (a, b) =>
        prioridad(a, avisoDe(a)) - prioridad(b, avisoDe(b)) ||
        (citas[a.id]?.hora_inicio ?? '99').localeCompare(citas[b.id]?.hora_inicio ?? '99'),
    );
  const terminadas = ordenes.filter((u) => u.servicio_actual);
  const cuenta = (e) => ordenes.filter((u) => etapa(u) === e).length;
  const siguiente = abiertas.find((u) => u.id !== elegida)?.id ?? null;

  return (
    <Layout className="taller" usuario={<MenuUsuario />}>
      <header className="taller-encabezado">
        <div style={{ flex: 1 }}>
          <h1 className="titulo-unidad">Órdenes de hoy</h1>
          <div className="texto-suave">
            {new Date().toLocaleDateString('es-MX', {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
            })}
          </div>
        </div>
        <div className="contadores">
          <Contador n={cuenta('terminada')} texto="terminada" plural="terminadas" />
          <Contador n={cuenta('en_curso')} texto="en curso" plural="en curso" />
          <Contador n={cuenta('en_espera')} texto="en espera" plural="en espera" />
        </div>
      </header>

      {ordenes.length === 0 ? (
        <Tarjeta titulo="Sin órdenes">
          <p className="nota">
            Coordinación todavía no programa unidades para hoy. Cuando lo haga, aparecen aquí.
          </p>
          <div className="fila-acciones">
            <Boton variante="secundario" onClick={cargar}>
              Actualizar
            </Boton>
          </div>
        </Tarjeta>
      ) : (
        <div className="taller-columnas">
          <nav className="ordenes" aria-labelledby="titulo-ordenes">
            <h2 id="titulo-ordenes" className="tarjeta-titulo">
              Órdenes del día
            </h2>
            {abiertas.length === 0 && <p className="nota">Terminaste todas las órdenes.</p>}
            {abiertas.map((u) => (
              <ItemOrden
                key={u.id}
                unidad={u}
                cita={citas[u.id]}
                aviso={avisoDe(u)}
                activa={u.id === elegida}
                elegir={setElegida}
              />
            ))}
            {terminadas.length > 0 && <h2 className="tarjeta-titulo ordenes-sub">Terminadas</h2>}
            {terminadas.map((u) => (
              <ItemOrden key={u.id} unidad={u} activa={u.id === elegida} elegir={setElegida} />
            ))}
          </nav>
          {elegida && (
            <OrdenTaller
              key={elegida}
              id={elegida}
              siguiente={siguiente}
              abrir={setElegida}
              alCambiar={cargar}
            />
          )}
        </div>
      )}
    </Layout>
  );
}

function Contador({ n, texto, plural }) {
  return (
    <div className="contador">
      <div className="contador-numero">{n}</div>
      <div className="texto-suave">{n === 1 ? texto : plural}</div>
    </div>
  );
}

const TEXTO_AVISO = { ahora: 'Le toca ahora', atrasada: 'Atrasada' };

function ItemOrden({ unidad: u, cita, aviso, activa, elegir }) {
  const e = etapa(u);
  const textoEtapa =
    TEXTO_AVISO[aviso] ?? (aviso === 'a_tiempo' ? `En espera, ${cita.hora_inicio}` : ETAPA[e]);
  const sistema = NOMBRE_SISTEMA[u.evaluacion.sistema_principal] ?? 'Revisión general';
  const detalle = u.servicio_actual
    ? `${sistema}, ${pesos(u.servicio_actual.costo_real)}`
    : `${sistema}${u.ruta ? `, ${u.ruta.nombre}` : ''}`;
  return (
    <button
      type="button"
      className={`orden orden-${e} ${aviso ? `orden-${aviso}` : ''} ${activa ? 'orden-activa' : ''}`
        .replace(/\s+/g, ' ')
        .trim()}
      aria-current={activa ? 'true' : undefined}
      onClick={() => elegir(u.id)}
    >
      <span className="orden-linea">
        <span className="orden-id">{u.id}</span>
        <span className="orden-etapa">{textoEtapa}</span>
      </span>
      <span className="orden-detalle">{detalle}</span>
    </button>
  );
}

function ErrorCarga({ error, reintentar }) {
  const sinSesion = error.status === 401 || error.status === 403;
  return (
    <Tarjeta
      titulo={sinSesion ? 'Necesitas entrar como taller' : 'No se pudieron cargar las órdenes'}
    >
      <p>{error.message}</p>
      <div className="fila-acciones">
        {sinSesion ? (
          <Boton a="/">Ir a Inicio</Boton>
        ) : (
          <Boton onClick={reintentar}>Intentar de nuevo</Boton>
        )}
      </div>
    </Tarjeta>
  );
}
