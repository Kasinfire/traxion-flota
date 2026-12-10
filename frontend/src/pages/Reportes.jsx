import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Boton, Tarjeta } from '../components/base';
import LayoutCoordinacion from '../components/LayoutCoordinacion.jsx';
import useUnidades from '../hooks/useUnidades.js';
import { CONFIANZA, NIVELES, URGENCIA_CORTA } from '../lib/niveles.js';
import { ALERTA_CORRECTA, ESTADO_MANTENIMIENTO, REGLA, nombreRuta, pesos } from '../lib/textos.js';
import { horaFin, listaFaltantes, requiereAtencion } from '../lib/flota.js';
import { leerSesion, api } from '../services/api.js';
import '../styles/flota.css';

// Reportes de evaluación (RF-31): cada decisión de MILLA con su justificación, lista para imprimir o
// guardar como PDF desde el navegador.
export default function Reportes() {
  const { flota, error } = useUnidades();
  const [params, setParams] = useSearchParams();
  const [vista, setVista] = useState('atencion');
  const [detalle, setDetalle] = useState(null);
  const elegida = params.get('unidad') ?? flota?.find(requiereAtencion)?.id ?? flota?.[0]?.id;

  useEffect(() => {
    if (!elegida) return;
    setDetalle(null);
    api
      .unidad(elegida)
      .then(setDetalle)
      .catch(() => setDetalle(false));
  }, [elegida]);

  const lista = (vista === 'atencion' ? flota?.filter(requiereAtencion) : flota) ?? [];

  return (
    <LayoutCoordinacion>
      <header className="pagina-encabezado no-imprimir">
        <Link to="/flota" className="boton-redondo" aria-label="Volver a la flota">
          ←
        </Link>
        <div style={{ flex: 1 }}>
          <h1 className="titulo-unidad">Reportes de evaluación</h1>
          <p className="texto-suave">
            Cada decisión de MILLA con su justificación, lista para el taller o para dirección
          </p>
        </div>
        <Boton onClick={() => window.print()} disabled={!detalle}>
          Imprimir o guardar PDF
        </Boton>
      </header>

      {error && <Tarjeta titulo="No se pudo cargar la flota">{error.message}</Tarjeta>}

      <div className="reportes-columnas">
        <section className="tarjeta no-imprimir" aria-labelledby="titulo-evaluaciones">
          <header className="tarjeta-encabezado">
            <h2 id="titulo-evaluaciones" className="tarjeta-titulo">
              Evaluaciones
            </h2>
            <div className="pestanas" role="tablist" aria-label="Qué evaluaciones ver">
              <button
                type="button"
                role="tab"
                aria-selected={vista === 'atencion'}
                onClick={() => setVista('atencion')}
              >
                Requieren atención
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={vista === 'todas'}
                onClick={() => setVista('todas')}
              >
                Todas
              </button>
            </div>
          </header>
          {!flota && !error && <p className="nota">Cargando…</p>}
          <ul className="lista-reportes">
            {lista.map((u) => (
              <li key={u.id}>
                <button
                  type="button"
                  className={u.id === elegida ? 'activo' : ''}
                  aria-current={u.id === elegida}
                  onClick={() => setParams({ unidad: u.id })}
                >
                  <span
                    className="semaforo-punto"
                    style={{ background: NIVELES[u.evaluacion.nivel].color }}
                    aria-hidden="true"
                  />
                  <span className="cita-unidad">{u.id}</span>
                  <span className="texto-suave">{URGENCIA_CORTA[u.evaluacion.urgencia_nivel]}</span>
                  <span
                    className="nivel-texto"
                    style={{ color: NIVELES[u.evaluacion.nivel].texto }}
                  >
                    {NIVELES[u.evaluacion.nivel].accion}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>

        <div className="reporte-fondo">
          {detalle === null && <p className="nota">Cargando el reporte…</p>}
          {detalle === false && <p className="nota">No se pudo cargar el reporte.</p>}
          {detalle && <Hoja unidad={detalle} />}
        </div>
      </div>
    </LayoutCoordinacion>
  );
}

function Hoja({ unidad }) {
  const e = unidad.evaluacion;
  const s = unidad.servicio_actual;
  const r = unidad.ultimo_reporte;
  const c = unidad.cita;
  const sesion = leerSesion();
  const ahora = new Date().toLocaleString('es-MX', { dateStyle: 'medium', timeStyle: 'short' });

  return (
    <article className="reporte-hoja" aria-label={`Reporte de ${unidad.id}`}>
      <header className="hoja-encabezado">
        <div>
          <div className="texto-suave">Reporte de evaluación de MILLA</div>
          <h2 className="hoja-titulo">
            {unidad.id}, {NIVELES[e.nivel].accion}
          </h2>
          <div className="texto-suave">
            {unidad.marca} {unidad.modelo} {unidad.anio}, {nombreRuta(unidad.ruta)}
          </div>
        </div>
        <div className="texto-suave hoja-fecha">
          {ahora}
          <br />
          Reglas v{e.version_reglas}
        </div>
      </header>

      <dl className="hoja-datos">
        <div>
          <dt>Urgencia</dt>
          <dd>{URGENCIA_CORTA[e.urgencia_nivel]}</dd>
        </div>
        <div>
          <dt>Puntaje</dt>
          <dd>{e.puntaje} de 100</dd>
        </div>
        <div>
          <dt>Confianza</dt>
          <dd>
            {CONFIANZA[e.confianza]}
            {e.faltantes.length
              ? ` (${e.faltantes.length} ${e.faltantes.length === 1 ? 'faltante' : 'faltantes'})`
              : ''}
          </dd>
        </div>
        <div>
          <dt>Estado</dt>
          <dd>{ESTADO_MANTENIMIENTO[unidad.estado_mantenimiento]}</dd>
        </div>
      </dl>

      <h3>Por qué</h3>
      <table className="hoja-tabla">
        <tbody>
          {e.regla_seguridad && (
            <tr>
              <td>
                {e.regla_seguridad}: {REGLA[e.regla_seguridad]}
              </td>
              <td>Rojo directo</td>
            </tr>
          )}
          {e.factores.map((f) => (
            <tr key={f.id + f.descripcion}>
              <td>
                {f.id}: {f.descripcion}
              </td>
              <td>+{f.puntos}</td>
            </tr>
          ))}
          {e.reglas_piso_aplicadas.map((p) => (
            <tr key={p}>
              <td>
                {p}: {REGLA[p]}
              </td>
              <td>Sube a Revisar</td>
            </tr>
          ))}
          <tr>
            <td>
              Base {e.puntaje_base} × {e.multiplicador} por ruta
            </td>
            <td>{e.puntaje}</td>
          </tr>
        </tbody>
      </table>

      {e.faltantes.length > 0 && (
        <>
          <h3>Falta confirmar</h3>
          <p>{listaFaltantes(e.faltantes)}</p>
        </>
      )}
      {e.supuestos.length > 0 && (
        <>
          <h3>Supuestos</h3>
          <p>{e.supuestos.join('. ')}.</p>
        </>
      )}
      {unidad.costo && (
        <>
          <h3>Costo de esperar</h3>
          <p>
            Preventivo {pesos(unidad.costo.preventivo)}, si falla{' '}
            {pesos(unidad.costo.costo_si_falla)}, diferencia {pesos(unidad.costo.costo_de_esperar)}{' '}
            (cifras de demostración)
          </p>
        </>
      )}
      {c && (
        <>
          <h3>Taller</h3>
          <p>
            Bahía {c.bahia}, {c.fecha_programada} de {c.hora_inicio} a{' '}
            {horaFin(c.hora_inicio, c.duracion_horas)}
            {c.indicaciones ? `. ${c.indicaciones}` : ''}
          </p>
        </>
      )}
      {s && (
        <>
          <h3>Resultado del taller</h3>
          <p>
            {s.codigo_confirmado ? `Código ${s.codigo_confirmado} confirmado. ` : ''}
            {s.hallazgos ? `${s.hallazgos} ` : ''}
            Alerta correcta: {ALERTA_CORRECTA[s.alerta_correcta].toLowerCase()}. Costo real{' '}
            {pesos(s.costo_real)}
            {s.tecnico ? `, ${s.tecnico}` : ''}.
          </p>
        </>
      )}
      {r && (
        <>
          <h3>Reporte del operador</h3>
          <p>
            {r.texto_original ? `“${r.texto_original}”` : 'Captura con botones'},{' '}
            {new Date(r.fecha).toLocaleString('es-MX', { dateStyle: 'medium', timeStyle: 'short' })}
          </p>
        </>
      )}
      <footer className="hoja-pie texto-suave">
        <span>{e.urgencia.replace(' · ', ': ')}</span>
        {sesion && <span>Revisó: {sesion.nombre}</span>}
      </footer>
    </article>
  );
}
