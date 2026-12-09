import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Boton, Etiqueta, Layout, Tarjeta } from '../components/base';
import TarjetaAccion from '../components/TarjetaAccion.jsx';
import TarjetaDatos from '../components/TarjetaDatos.jsx';
import CostoEsperar from '../components/unidad/CostoEsperar.jsx';
import DesglosePuntaje from '../components/unidad/DesglosePuntaje.jsx';
import EstadoSistemas from '../components/unidad/EstadoSistemas.jsx';
import FaltaConfirmar from '../components/unidad/FaltaConfirmar.jsx';
import { CONFIANZA, NIVELES, NIVEL_NOMBRE, URGENCIA_CORTA } from '../lib/niveles.js';
import { TIPO_UNIDAD, nombreRuta } from '../lib/textos.js';
import { api } from '../services/api.js';
import '../styles/unidad.css';

// Detalle de unidad para coordinación (RF-16, RF-23, RF-24, RF-28, RF-30).
export default function Unidad() {
  const { id } = useParams();
  const [unidad, setUnidad] = useState(null);
  const [error, setError] = useState(null);

  const cargar = useCallback(() => {
    setError(null);
    api.unidad(id).then(setUnidad).catch(setError);
  }, [id]);
  useEffect(cargar, [cargar]);

  if (error)
    return (
      <Pantalla>
        <ErrorCarga error={error} reintentar={cargar} />
      </Pantalla>
    );
  if (!unidad)
    return (
      <Pantalla>
        <Tarjeta>Cargando {id}…</Tarjeta>
      </Pantalla>
    );

  const e = unidad.evaluacion;
  const guardar = async (accion) => setUnidad(await accion());

  return (
    <Pantalla>
      <header className="unidad-encabezado">
        <Link to="/flota" className="boton-redondo" aria-label="Volver a la flota">
          ←
        </Link>
        <div style={{ flex: 1 }}>
          <h1 className="titulo-unidad">{unidad.id}</h1>
          <div className="texto-suave">
            {TIPO_UNIDAD[unidad.tipo_unidad]} {unidad.marca} {unidad.modelo},{' '}
            {nombreRuta(unidad.ruta)}
          </div>
        </div>
        <Etiqueta nivel={e.nivel}>
          {NIVEL_NOMBRE[e.nivel]} · {NIVELES[e.nivel].accion} · {URGENCIA_CORTA[e.urgencia_nivel]}
        </Etiqueta>
        {e.confianza !== 'alta' && (
          <Etiqueta nivel="amarillo">Confianza {CONFIANZA[e.confianza].toLowerCase()}</Etiqueta>
        )}
      </header>
      <p className="urgencia-larga">{e.urgencia}</p>

      <div className="unidad-columnas">
        <div className="columna">
          <EstadoSistemas unidad={unidad} />
          <DesglosePuntaje evaluacion={e} />
          <FaltaConfirmar evaluacion={e} reporte={unidad.ultimo_reporte} />
        </div>
        <div className="columna">
          <TarjetaAccion
            key={unidad.id}
            unidad={unidad}
            onEstado={(estado) => guardar(() => api.cambiarEstado(unidad.id, estado))}
            onReasignar={async (candidata) => {
              const res = await api.reasignar(unidad.id, candidata);
              setUnidad(res.unidad);
              return res;
            }}
          />
          <CostoEsperar costo={unidad.costo} />
          <TarjetaDatos
            key={`${unidad.id}-${e.puntaje}-${unidad.ruta_id}`}
            unidad={unidad}
            onGuardar={(cambios) => guardar(() => api.actualizarUnidad(unidad.id, cambios))}
          />
          <UltimoReporte reporte={unidad.ultimo_reporte} />
        </div>
      </div>
    </Pantalla>
  );
}

const Pantalla = ({ children }) => <Layout>{children}</Layout>;

function UltimoReporte({ reporte }) {
  return (
    <Tarjeta titulo="Último reporte">
      {!reporte ? (
        <p className="nota">Sin reportes del operador.</p>
      ) : (
        <>
          <p style={{ margin: 0 }}>
            {reporte.texto_original ? `“${reporte.texto_original}”` : 'Captura con botones'}
          </p>
          <p className="nota">
            {new Date(reporte.fecha).toLocaleString('es-MX', {
              dateStyle: 'medium',
              timeStyle: 'short',
            })}{' '}
            · {reporte.canal === 'botones' ? 'Con botones' : 'Por chat'}
            {reporte.numero_empleado && ` · empleado ${reporte.numero_empleado}`}
          </p>
        </>
      )}
    </Tarjeta>
  );
}

function ErrorCarga({ error, reintentar }) {
  const sinSesion = error.status === 401 || error.status === 403;
  return (
    <Tarjeta
      titulo={sinSesion ? 'Necesitas entrar como coordinación' : 'No se pudo cargar la unidad'}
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
