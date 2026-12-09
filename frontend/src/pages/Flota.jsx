import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Boton, Tarjeta } from '../components/base';
import Aviso from '../components/Aviso.jsx';
import AvisoServidor from '../components/AvisoServidor.jsx';
import Indicadores, { CostoFlota } from '../components/Indicadores.jsx';
import LayoutCoordinacion from '../components/LayoutCoordinacion.jsx';
import TablaFlota from '../components/TablaFlota.jsx';
import FaltanDatos from '../components/flota/FaltanDatos.jsx';
import PanelUnidad from '../components/flota/PanelUnidad.jsx';
import TallerHoy from '../components/flota/TallerHoy.jsx';
import CapturarDato from '../components/modales/CapturarDato.jsx';
import useSesion from '../hooks/useSesion.js';
import useUnidades from '../hooks/useUnidades.js';
import { requiereAtencion } from '../lib/flota.js';
import { NIVEL_NOMBRE } from '../lib/niveles.js';
import { api } from '../services/api.js';
import '../styles/flota.css';

const saludo = () => {
  const h = new Date().getHours();
  return h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches';
};
const hoy = () => {
  const t = new Date().toLocaleDateString('es-MX', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
  return t.charAt(0).toUpperCase() + t.slice(1);
};

// Centro de control de coordinación (RF-19 a RF-22, RF-28, RF-29): qué atender primero, por qué,
// el taller de hoy y los datos que faltan. El orden lo decide el backend.
export default function Flota() {
  const { flota, error, respaldo, recargar } = useUnidades();
  const { sesion } = useSesion();
  const [agenda, setAgenda] = useState(null);
  const [elegida, setElegida] = useState(null);
  const [capturar, setCapturar] = useState(null);
  const [aviso, setAviso] = useState(null);
  const [buscar, setBuscar] = useState('');
  const navigate = useNavigate();

  const cargarAgenda = useCallback(() => {
    api
      .agenda()
      .then(setAgenda)
      .catch(() => setAgenda(null));
  }, []);
  useEffect(cargarAgenda, [cargarAgenda]);

  const seleccionada = flota?.find((u) => u.id === elegida) ?? flota?.[0];
  const piden = flota?.filter((u) => u.evaluacion.nivel !== 'verde').length ?? 0;

  if (error) {
    const sinSesion = error.status === 401 || error.status === 403;
    return (
      <LayoutCoordinacion>
        <Tarjeta
          titulo={sinSesion ? 'Necesitas entrar como coordinación' : 'No se pudo cargar la flota'}
        >
          <p>{error.message}</p>
          <div className="fila-acciones">
            {sinSesion ? (
              <Boton a="/">Ir a Inicio</Boton>
            ) : (
              <Boton onClick={recargar}>Intentar de nuevo</Boton>
            )}
          </div>
        </Tarjeta>
      </LayoutCoordinacion>
    );
  }

  return (
    <LayoutCoordinacion>
      {respaldo && <AvisoServidor respaldo onReintentar={recargar} />}

      <header className="flota-saludo">
        <div>
          <h1 className="titulo-pagina">
            {saludo()}
            {sesion?.nombre ? `, ${sesion.nombre.split(' ')[0]}` : ''}
          </h1>
          <p className="texto-suave">
            {hoy()}.{' '}
            {flota
              ? piden
                ? `${piden} ${piden === 1 ? 'unidad pide' : 'unidades piden'} atención antes de salir.`
                : 'Ninguna unidad pide atención hoy.'
              : 'Cargando la flota…'}
          </p>
        </div>
        <form
          className="buscar"
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            // "7", "u7", "U-07": todas llevan a U-07.
            const numero = buscar.replace(/\D/g, '');
            const encontrada =
              numero && flota?.find((u) => u.id === `U-${numero.padStart(2, '0')}`);
            if (encontrada) navigate(`/unidades/${encontrada.id}`);
          }}
        >
          <label htmlFor="buscar-unidad" className="solo-lector">
            Ir a una unidad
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
            placeholder="Ir a unidad, ej. U-07"
            value={buscar}
            onChange={(e) => setBuscar(e.target.value)}
            list="lista-unidades"
          />
          <datalist id="lista-unidades">
            {flota?.map((u) => (
              <option key={u.id} value={u.id} />
            ))}
          </datalist>
        </form>
      </header>

      {flota && (
        <div className="bento">
          <CostoFlota flota={flota.filter(requiereAtencion)} />
          <Indicadores flota={flota} />
          <PanelUnidad unidad={seleccionada} />
          <TablaFlota flota={flota} seleccionada={seleccionada?.id} onSeleccionar={setElegida} />
          <TallerHoy agenda={agenda} flota={flota} />
          <FaltanDatos flota={flota} onCapturar={setCapturar} soloLectura={respaldo} />
        </div>
      )}

      {capturar && (
        <CapturarDato
          unidadId={capturar}
          onCerrar={() => setCapturar(null)}
          onGuardado={(detalle) => {
            setCapturar(null);
            setElegida(detalle.id);
            const e = detalle.evaluacion;
            setAviso({
              texto: `${detalle.id} reevaluada: ${NIVEL_NOMBRE[e.nivel].toLowerCase()}, confianza ${e.confianza}${e.faltantes.length ? `, faltan ${e.faltantes.length}` : ''}.`,
            });
            recargar();
          }}
        />
      )}
      {aviso && <Aviso {...aviso} onCerrar={() => setAviso(null)} />}
    </LayoutCoordinacion>
  );
}
