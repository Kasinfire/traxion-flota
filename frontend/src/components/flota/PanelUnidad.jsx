import { Boton } from '../base';
import Autobus from './Autobus.jsx';
import { NIVELES } from '../../lib/niveles.js';
import {
  ESTADO_MANTENIMIENTO,
  NOMBRE_SISTEMA,
  SISTEMAS,
  TIPO_UNIDAD,
  nombreRuta,
} from '../../lib/textos.js';
import { listaFaltantes, origenAtencion, sistemasConProblema } from '../../lib/flota.js';

// La unidad señalada en "Atender primero": qué hacer, con qué urgencia y qué dato falta.
// qué hacer (mantener, revisar o intervenir), con qué urgencia y qué datos faltan para decidir.
export default function PanelUnidad({ unidad }) {
  if (!unidad) return <section className="tarjeta bento-unidad" aria-label="Unidad seleccionada" />;
  const e = unidad.evaluacion;
  const nivel = NIVELES[e.nivel];
  const sistema = e.nivel === 'verde' ? null : e.sistema_principal;
  const [plazo, detalle] = e.urgencia.split(' · ');
  const conProblema = sistemasConProblema(unidad);
  const sinAlertas = SISTEMAS.filter((s) => !conProblema.includes(s));

  return (
    <section className="tarjeta bento-unidad" aria-labelledby="unidad-titulo" aria-live="polite">
      <div className="bento-unidad-izq">
        <header>
          <h2 id="unidad-titulo" className="unidad-grande">
            {unidad.id}
          </h2>
          <span className="texto-suave">
            {TIPO_UNIDAD[unidad.tipo_unidad]}, {nombreRuta(unidad.ruta)}
          </span>
        </header>
        <div className="autobus-hueco">
          <Autobus
            className="autobus-iso"
            sistema={sistema}
            color={nivel.color}
            van={unidad.tipo_unidad === 'van'}
          />
        </div>
        <p className="unidad-urgencia">
          <strong style={{ color: nivel.texto }}>{plazo}</strong>
          {detalle && <span className="texto-suave">: {detalle}</span>}
        </p>
      </div>
      <div className="bento-unidad-der">
        <span className="pastilla-nivel" style={{ background: nivel.fondo, color: nivel.texto }}>
          <span className="semaforo-punto" style={{ background: nivel.color }} aria-hidden="true" />
          {nivel.accion}
        </span>
        <ul className="sistemas-mini" aria-label="Sistemas con problema">
          {conProblema.map((s) => {
            const principal = s === sistema;
            return (
              <li
                key={s}
                className={principal ? 'con-alerta' : 'con-reporte'}
                style={
                  principal
                    ? {
                        background: nivel.fondo,
                        color: nivel.texto,
                        boxShadow: `inset 0 0 0 1.5px ${nivel.color}`,
                      }
                    : undefined
                }
              >
                <span>{NOMBRE_SISTEMA[s]}</span>
                <span className="sistema-mini-estado">{principal ? 'Alerta' : 'Reportado'}</span>
              </li>
            );
          })}
        </ul>
        <p className="sistemas-sin-alerta">
          {conProblema.length
            ? `Sin alertas: ${sinAlertas.map((s) => NOMBRE_SISTEMA[s]).join(', ')}`
            : 'Sin alertas en ningún sistema'}
          {e.nivel !== 'verde' && ` · ${origenAtencion(unidad)}`}
        </p>
        <p className={e.faltantes.length ? 'unidad-falta' : 'unidad-falta sin-falta'}>
          {e.faltantes.length
            ? `Falta: ${listaFaltantes(e.faltantes).toLowerCase()}`
            : unidad.estado_mantenimiento !== 'sin_accion'
              ? ESTADO_MANTENIMIENTO[unidad.estado_mantenimiento]
              : 'Datos completos'}
        </p>
        <Boton a={`/unidades/${unidad.id}`}>
          Ver {unidad.id}
          <Flecha />
        </Boton>
      </div>
    </section>
  );
}

export function Flecha() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M7 17L17 7M9 7h8v8" />
    </svg>
  );
}
