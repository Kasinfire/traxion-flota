import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Boton, Etiqueta, Tarjeta } from '../components/base';
import TarjetaAccion from '../components/TarjetaAccion.jsx';
import TarjetaDatos from '../components/TarjetaDatos.jsx';
import CostoEsperar from '../components/unidad/CostoEsperar.jsx';
import DesglosePuntaje from '../components/unidad/DesglosePuntaje.jsx';
import EstadoSistemas from '../components/unidad/EstadoSistemas.jsx';
import FaltaConfirmar from '../components/unidad/FaltaConfirmar.jsx';
import Seguimiento from '../components/unidad/Seguimiento.jsx';
import Aviso from '../components/Aviso.jsx';
import LayoutCoordinacion from '../components/LayoutCoordinacion.jsx';
import Liberar from '../components/modales/Liberar.jsx';
import ProgramarTaller from '../components/modales/ProgramarTaller.jsx';
import { CONFIANZA, NIVELES, NIVEL_NOMBRE } from '../lib/niveles.js';
import { TIPO_UNIDAD, nombreRuta } from '../lib/textos.js';
import { api } from '../services/api.js';
import '../styles/unidad.css';

// Detalle de unidad para coordinación (RF-16, RF-23, RF-24, RF-28, RF-30).
export default function Unidad() {
  const { id } = useParams();
  const [unidad, setUnidad] = useState(null);
  const [error, setError] = useState(null);
  const [modal, setModal] = useState(null);
  const [aviso, setAviso] = useState(null);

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
  const estado = unidad.estado_mantenimiento;

  // Programar deja deshacer unos segundos: regresa la unidad al estado de antes y libera la bahía.
  const programada = (detalle, { bahia, inicio, dia }) => {
    const antes = estado === 'liberada' ? 'pendiente' : estado;
    setUnidad(detalle);
    setModal(null);
    setAviso({
      texto: `${unidad.id} programada ${dia.toLowerCase()} ${inicio} en ${bahia}. El taller ya la ve en sus órdenes.`,
      deshacer: async () => setUnidad(await api.cambiarEstado(unidad.id, antes)),
    });
  };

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
        <div className="encabezado-acciones">
          {estado === 'en_taller' && unidad.servicio_actual && (
            <Boton onClick={() => setModal('liberar')}>Revisar y liberar</Boton>
          )}
          {['sin_accion', 'pendiente', 'liberada'].includes(estado) && e.nivel !== 'verde' && (
            <Boton onClick={() => setModal('programar')}>Programar taller</Boton>
          )}
          <Boton variante="secundario" a={`/reportes?unidad=${unidad.id}`}>
            Reporte
          </Boton>
        </div>
      </header>
      <div className="unidad-etiquetas">
        <Etiqueta nivel={e.nivel}>
          {NIVEL_NOMBRE[e.nivel]}: {NIVELES[e.nivel].accion.toLowerCase()}
        </Etiqueta>
        {e.confianza !== 'alta' && (
          <Etiqueta nivel="amarillo">Confianza {CONFIANZA[e.confianza].toLowerCase()}</Etiqueta>
        )}
        <span className="urgencia-larga">{e.urgencia.replace(' · ', ': ')}</span>
      </div>
      <Seguimiento unidad={unidad} />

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
            onEstado={(nuevo) => guardar(() => api.cambiarEstado(unidad.id, nuevo))}
            onLiberar={() => setModal('liberar')}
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

      {modal === 'programar' && (
        <ProgramarTaller
          unidad={unidad}
          onCerrar={() => setModal(null)}
          onProgramado={programada}
        />
      )}
      {modal === 'liberar' && (
        <Liberar
          unidad={unidad}
          onCerrar={() => setModal(null)}
          onListo={(detalle, texto) => {
            setUnidad(detalle);
            setModal(null);
            setAviso({ texto });
          }}
        />
      )}
      {aviso && <Aviso {...aviso} onCerrar={() => setAviso(null)} />}
    </Pantalla>
  );
}

const Pantalla = ({ children }) => <LayoutCoordinacion>{children}</LayoutCoordinacion>;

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
