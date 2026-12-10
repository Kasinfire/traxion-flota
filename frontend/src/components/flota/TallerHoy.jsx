import { Link } from 'react-router-dom';
import { horaFin } from '../../lib/flota.js';

// Agenda del taller de hoy (reglas 13.4). Cada cita dice en qué va: programada, en taller o con
// la respuesta del taller ya recibida (le toca a coordinación validarla o regresarla).
const ETAPA = {
  programada: { texto: 'Programada', clase: 'cita-estado' },
  en_taller: { texto: 'En taller', clase: 'cita-estado cita-dentro-etiqueta' },
  respuesta: { texto: 'Respuesta recibida', clase: 'cita-estado cita-respuesta-etiqueta' },
};
export default function TallerHoy({ agenda, flota }) {
  const citas = agenda?.citas.filter((c) => c.estado === 'programada') ?? [];
  const bahia = (id) => agenda.bahias.find((b) => b.id === id);
  const etapa = (id) => {
    const u = flota.find((x) => x.id === id);
    if (u?.estado_mantenimiento !== 'en_taller') return ETAPA.programada;
    return u.servicio_actual ? ETAPA.respuesta : ETAPA.en_taller;
  };
  return (
    <section className="tarjeta" aria-labelledby="titulo-taller-hoy">
      <header className="tarjeta-encabezado">
        <h2 id="titulo-taller-hoy" className="tarjeta-titulo">
          Taller de hoy
        </h2>
        <span className="texto-suave">{agenda ? `${agenda.bahias.length} bahías` : '…'}</span>
      </header>
      {agenda && citas.length === 0 && <p className="nota">Sin unidades programadas hoy.</p>}
      <ol className="citas">
        {citas.map((c) => {
          const e = etapa(c.unidad_id);
          return (
            <li key={c.id}>
              <Link to={`/unidades/${c.unidad_id}`} className="cita">
                <span className="cita-arriba">
                  <span className="cita-hora">{c.hora_inicio}</span>
                  <span className={e.clase}>{e.texto}</span>
                </span>
                <span className="cita-detalle">
                  <strong>{c.unidad_id}</strong>, {bahia(c.bahia)?.nombre}, hasta{' '}
                  {horaFin(c.hora_inicio, c.duracion_horas)}
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
