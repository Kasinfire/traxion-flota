import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Boton, Tarjeta } from '../components/base';
import TarjetaAccion from '../components/TarjetaAccion.jsx';
import TarjetaDatos from '../components/TarjetaDatos.jsx';
import CostoEsperar from '../components/unidad/CostoEsperar.jsx';
import DesglosePuntaje from '../components/unidad/DesglosePuntaje.jsx';
import EstadoSistemas from '../components/unidad/EstadoSistemas.jsx';
import FaltaConfirmar from '../components/unidad/FaltaConfirmar.jsx';
import HistorialReportes from '../components/unidad/HistorialReportes.jsx';
import RiesgoGlobal from '../components/unidad/RiesgoGlobal.jsx';
import TarjetaOrden from '../components/unidad/TarjetaOrden.jsx';
import Seguimiento from '../components/unidad/Seguimiento.jsx';
import Aviso from '../components/Aviso.jsx';
import LayoutCoordinacion from '../components/LayoutCoordinacion.jsx';
import Liberar from '../components/modales/Liberar.jsx';
import ProgramarTaller from '../components/modales/ProgramarTaller.jsx';
import { NIVELES } from '../lib/niveles.js';
import { TIPO_UNIDAD, nombreRuta } from '../lib/textos.js';
import { api } from '../services/api.js';
import '../styles/flota.css';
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
  const puedeProgramar =
    ['sin_accion', 'pendiente', 'liberada'].includes(estado) && e.nivel !== 'verde';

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
          <div className="unidad-titulo-fila">
            <h1 className="titulo-unidad">{unidad.id}</h1>
            <span
              className="pastilla-nivel"
              style={{ background: NIVELES[e.nivel].fondo, color: NIVELES[e.nivel].texto }}
            >
              <span
                className="semaforo-punto"
                style={{ background: NIVELES[e.nivel].color }}
                aria-hidden="true"
              />
              {NIVELES[e.nivel].accion}
            </span>
          </div>
          <div className="texto-suave">
            {TIPO_UNIDAD[unidad.tipo_unidad]} {unidad.marca} {unidad.modelo} ·{' '}
            {nombreRuta(unidad.ruta)}
          </div>
        </div>
        <div className="encabezado-acciones">
          {estado === 'en_taller' && unidad.servicio_actual && (
            <Boton onClick={() => setModal('liberar')}>Revisar y liberar</Boton>
          )}
          {puedeProgramar && (
            <Boton
              onClick={() =>
                setModal({
                  tipo: 'programar',
                  sistemas: (unidad.sistemas_evaluados ?? []).map((s) => s.sistema),
                })
              }
            >
              Programar taller
            </Boton>
          )}
          <Boton variante="secundario" a={`/reportes?unidad=${unidad.id}`}>
            Reporte
          </Boton>
        </div>
      </header>
      <Seguimiento unidad={unidad} />

      {/* Siempre las mismas tres tarjetas y del mismo tamaño, en cualquier unidad. */}
      <div className="unidad-arriba">
        <RiesgoGlobal unidad={unidad} />
        <EstadoSistemas unidad={unidad} />
        <TarjetaOrden
          key={`orden-${unidad.id}-${estado}`}
          unidad={unidad}
          puedeProgramar={puedeProgramar}
          onProgramar={(sistemas) => setModal({ tipo: 'programar', sistemas })}
        />
      </div>

      {/* Acomodo fijo en filas emparejadas, igual en todas las unidades. Arriba, reportes junto a
          qué hacer, con tope de alto y scroll adentro; abajo, el porqué, lo que falta y el costo. */}
      <div
        className={
          (unidad.reportes ?? []).length > 2 ||
          (unidad.reasignacion?.aplica && unidad.reasignacion.candidatas.length > 3)
            ? 'unidad-abajo con-lista'
            : 'unidad-abajo'
        }
      >
        <HistorialReportes key={unidad.id} reportes={unidad.reportes} />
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
      </div>
      <div className="unidad-tres">
        <DesglosePuntaje evaluacion={e} sinPuntaje />
        <FaltaConfirmar evaluacion={e} reporte={unidad.ultimo_reporte} />
        <CostoEsperar costo={unidad.costo} />
      </div>
      <div className="unidad-datos">
        <TarjetaDatos
          key={`${unidad.id}-${e.puntaje}-${unidad.ruta_id}`}
          unidad={unidad}
          onGuardar={(cambios) => guardar(() => api.actualizarUnidad(unidad.id, cambios))}
        />
      </div>

      {(modal === 'programar' || modal?.tipo === 'programar') && (
        <ProgramarTaller
          unidad={unidad}
          sistemas={modal?.sistemas}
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
