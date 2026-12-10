import { useEffect, useMemo, useState } from 'react';
import { Boton, Modal } from '../base';
import { NOMBRE_SISTEMA } from '../../lib/textos.js';
import { URGENCIA_CORTA } from '../../lib/niveles.js';
import { horaFin } from '../../lib/flota.js';
import { api } from '../../services/api.js';

const hoy = () => new Date().toLocaleDateString('en-CA');
const minutos = (h) => {
  const [a, b] = h.split(':').map(Number);
  return a * 60 + b;
};
const hora = (m) =>
  `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

// Programar la unidad en el taller (RF-25, reglas 13.4): bahía, hora y duración sobre la agenda real
// del día. MILLA sugiere la bahía del especialista y el primer hueco; coordinación decide.
export default function ProgramarTaller({ unidad, sistemas, onCerrar, onProgramado }) {
  const e = unidad.evaluacion;
  const sugerida = unidad.sugerencia_taller ?? {};
  const [fecha, setFecha] = useState(hoy());
  const [agenda, setAgenda] = useState(null);
  const [bahia, setBahia] = useState(sugerida.bahia ?? '1');
  const [inicio, setInicio] = useState(sugerida.hora_inicio ?? '08:00');
  const [duracion, setDuracion] = useState(sugerida.duracion_horas ?? 3);
  const [indicaciones, setIndicaciones] = useState(textoInicial(unidad, sistemas));
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    setAgenda(null);
    api
      .agenda(fecha)
      .then(setAgenda)
      .catch((err) => setError(err.message));
  }, [fecha]);

  const citas = useMemo(
    () => agenda?.citas.filter((c) => c.estado === 'programada') ?? [],
    [agenda],
  );
  const choque = citas.find(
    (c) =>
      c.bahia === bahia &&
      minutos(c.hora_inicio) < minutos(inicio) + duracion * 60 &&
      minutos(inicio) < minutos(c.hora_inicio) + c.duracion_horas * 60,
  );
  const fueraDeHorario =
    agenda &&
    (minutos(inicio) < agenda.horario.inicio * 60 ||
      minutos(inicio) + duracion * 60 > agenda.horario.fin * 60);
  const esSugerida = fecha === hoy() && bahia === sugerida.bahia && inicio === sugerida.hora_inicio;
  const nombreBahia = agenda?.bahias.find((b) => b.id === bahia)?.nombre ?? `Bahía ${bahia}`;
  const dia =
    fecha === hoy()
      ? 'Hoy'
      : new Date(`${fecha}T12:00`).toLocaleDateString('es-MX', {
          weekday: 'long',
          day: 'numeric',
          month: 'short',
        });

  async function programar() {
    setOcupado(true);
    setError(null);
    try {
      onProgramado(
        await api.programar(unidad.id, {
          fecha,
          bahia,
          hora_inicio: inicio,
          duracion_horas: duracion,
          indicaciones,
        }),
        { bahia: nombreBahia, inicio, dia },
      );
    } catch (err) {
      setError(err.message);
      setOcupado(false);
    }
  }

  return (
    <Modal
      titulo="Programar taller"
      subtitulo={`${unidad.id}, revisión de ${NOMBRE_SISTEMA[e.sistema_principal]?.toLowerCase() ?? 'la unidad'}, unas ${sugerida.duracion_horas ?? 3} horas, urgencia ${URGENCIA_CORTA[e.urgencia_nivel].toLowerCase()}`}
      onCerrar={onCerrar}
      ancho={860}
      pie={
        <>
          <div>
            <div className="texto-suave">Quedará programada</div>
            <div>
              {dia} {inicio}–{horaFin(inicio, duracion)}, {nombreBahia}
            </div>
          </div>
          <div className="modal-acciones">
            <Boton variante="secundario" onClick={onCerrar}>
              Cancelar
            </Boton>
            <Boton onClick={programar} disabled={ocupado || !agenda || !!choque || fueraDeHorario}>
              {ocupado ? 'Programando…' : 'Programar'}
            </Boton>
          </div>
        </>
      }
    >
      <div className="agenda-controles">
        <label className="campo">
          Día
          <input
            type="date"
            min={hoy()}
            value={fecha}
            onChange={(ev) => ev.target.value && setFecha(ev.target.value)}
          />
        </label>
        <label className="campo">
          Bahía
          <select value={bahia} onChange={(ev) => setBahia(ev.target.value)}>
            {(agenda?.bahias ?? [{ id: bahia, nombre: `Bahía ${bahia}` }]).map((b) => (
              <option key={b.id} value={b.id}>
                {b.nombre}
                {b.especialidad ? `, ${NOMBRE_SISTEMA[b.especialidad]?.toLowerCase()}` : ''}
              </option>
            ))}
          </select>
        </label>
        <label className="campo">
          Entrada
          <input
            type="time"
            step={1800}
            value={inicio}
            onChange={(ev) => ev.target.value && setInicio(ev.target.value)}
          />
        </label>
        <label className="campo">
          Duración
          <select value={duracion} onChange={(ev) => setDuracion(Number(ev.target.value))}>
            {[1, 2, 3, 4, 5, 6].map((h) => (
              <option key={h} value={h}>
                {h} {h === 1 ? 'hora' : 'horas'}
              </option>
            ))}
          </select>
        </label>
      </div>

      {agenda ? (
        <Agenda
          agenda={agenda}
          citas={citas}
          seleccion={{ bahia, inicio, duracion, unidad: unidad.id, choque: !!choque }}
          ahora={fecha === hoy()}
          onElegir={(b, m) => {
            setBahia(b);
            setInicio(hora(m));
          }}
        />
      ) : (
        <p className="nota">Cargando la agenda…</p>
      )}

      <p
        className={`aviso-agenda ${choque || fueraDeHorario ? 'aviso-agenda-error' : ''}`}
        role="status"
      >
        <span className="semaforo-punto" aria-hidden="true" />
        {choque
          ? `${nombreBahia} está ocupada por ${choque.unidad_id} de ${choque.hora_inicio} a ${horaFin(choque.hora_inicio, choque.duracion_horas)}. Elige otra hora o bahía.`
          : fueraDeHorario
            ? `El taller trabaja de ${agenda.horario.inicio}:00 a ${agenda.horario.fin}:00. Ajusta la hora o la duración.`
            : esSugerida
              ? `${nombreBahia} a las ${inicio} (recomendada). ${sugerida.especialista ? `Tiene especialista en ${NOMBRE_SISTEMA[e.sistema_principal]?.toLowerCase()} y` : 'Es'} el primer hueco de ${sugerida.duracion_horas} horas que queda hoy.`
              : `${nombreBahia} a las ${inicio}, libre.`}
      </p>

      <label className="campo campo-largo">
        Indicaciones para el técnico
        <textarea
          rows={3}
          value={indicaciones}
          onChange={(ev) => setIndicaciones(ev.target.value)}
          maxLength={500}
        />
      </label>
      {error && <p className="campo-error">{error}</p>}
    </Modal>
  );
}

// Lo que ya sabe MILLA, para que el técnico no empiece de cero.
// `sistemas`: los que coordinación dejó en la orden; sin lista, el sistema principal.
function textoInicial(unidad, sistemas) {
  const e = unidad.evaluacion;
  const nombres = (sistemas?.length ? sistemas : [e.sistema_principal])
    .map((s) => NOMBRE_SISTEMA[s]?.toLowerCase())
    .filter(Boolean);
  const lista =
    nombres.length > 1 ? `${nombres.slice(0, -1).join(', ')} y ${nombres.at(-1)}` : nombres[0];
  const partes = [lista ? `Revisar ${lista}.` : 'Revisión general.'];
  if (e.faltantes.includes('codigo_exacto')) partes.push('Confirmar código exacto.');
  if (e.faltantes.includes('fecha_cambio_balatas')) partes.push('Revisar estado de balatas.');
  const texto = unidad.ultimo_reporte?.texto_original;
  if (texto) partes.push(`El operador dijo: “${texto}”.`);
  return partes.join(' ');
}

// Línea de tiempo por bahía. Un clic en una zona libre elige esa bahía y hora (cada 30 min).
function Agenda({ agenda, citas, seleccion, ahora, onElegir }) {
  const { inicio, fin } = agenda.horario;
  const total = (fin - inicio) * 60;
  const pos = (m) => `${((m - inicio * 60) / total) * 100}%`;
  const ancho = (h) => `${((h * 60) / total) * 100}%`;
  const marcas = [];
  for (let h = inicio; h <= fin; h += 2) marcas.push(h);
  const ahoraMin = new Date().getHours() * 60 + new Date().getMinutes();

  return (
    <div className="agenda">
      <div className="agenda-fila agenda-horas" aria-hidden="true">
        <span />
        <div className="agenda-pista">
          {marcas.map((h) => (
            <span key={h} style={{ left: pos(h * 60) }}>
              {h}:00
            </span>
          ))}
        </div>
      </div>
      {agenda.bahias.map((b) => (
        <div key={b.id} className="agenda-fila">
          <div>
            <div>{b.nombre}</div>
            <div className="texto-suave">{NOMBRE_SISTEMA[b.especialidad] ?? 'General'}</div>
          </div>
          <div
            className="agenda-pista agenda-carril"
            onClick={(ev) => {
              if (ev.target !== ev.currentTarget) return;
              const r = ev.currentTarget.getBoundingClientRect();
              const m =
                inicio * 60 + Math.floor((((ev.clientX - r.left) / r.width) * total) / 30) * 30;
              onElegir(b.id, m);
            }}
          >
            {citas
              .filter((c) => c.bahia === b.id)
              .map((c) => (
                <span
                  key={c.id}
                  className="bloque bloque-ocupado"
                  style={{ left: pos(minutos(c.hora_inicio)), width: ancho(c.duracion_horas) }}
                >
                  <b>{c.unidad_id}</b>
                  <span>
                    {c.hora_inicio}–{horaFin(c.hora_inicio, c.duracion_horas)}
                  </span>
                </span>
              ))}
            {seleccion.bahia === b.id && (
              <span
                className={`bloque ${seleccion.choque ? 'bloque-choque' : 'bloque-elegido'}`}
                style={{ left: pos(minutos(seleccion.inicio)), width: ancho(seleccion.duracion) }}
              >
                <b>
                  {seleccion.unidad}, {seleccion.inicio}–
                  {horaFin(seleccion.inicio, seleccion.duracion)}
                </b>
              </span>
            )}
            {ahora && ahoraMin > inicio * 60 && ahoraMin < fin * 60 && (
              <span className="agenda-ahora" style={{ left: pos(ahoraMin) }} aria-hidden="true" />
            )}
          </div>
        </div>
      ))}
      <p className="nota">
        Toca un espacio libre para elegir bahía y hora, o usa los campos de arriba.
      </p>
    </div>
  );
}
