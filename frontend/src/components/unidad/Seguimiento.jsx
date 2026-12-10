import { Info } from '../base';
import { horaFin } from '../../lib/flota.js';

// Pasos del seguimiento (RF-30, reglas 13.3): programada → en taller → resultado → liberada.
export default function Seguimiento({ unidad }) {
  const estado = unidad.estado_mantenimiento;
  const c = unidad.cita;
  const s = unidad.servicio_actual;
  const tecnico = s?.tecnico ?? 'el técnico';
  const cuando = c
    ? `${c.fecha_programada === new Date().toLocaleDateString('en-CA') ? 'hoy' : c.fecha_programada} ${c.hora_inicio} a ${horaFin(c.hora_inicio, c.duracion_horas)}`
    : null;

  const paso = { programada: 1, en_taller: s ? 3 : 2, liberada: 5 }[estado] ?? 0;
  // Una orden de un día que ya pasó se vuelve a programar: no se muestra como programada.
  if (!paso || unidad.orden_vencida) return null;

  const pasos = [
    {
      titulo: c ? `Programada, Bahía ${c.bahia}` : 'Programada',
      ayuda: 'Coordinación apartó una bahía y una hora en la agenda del taller.',
      detalle: cuando ?? 'Sin hora en la agenda',
    },
    {
      titulo: 'En taller',
      ayuda: 'El técnico está haciendo la inspección o la reparación.',
      detalle:
        paso > 2
          ? 'Revisión terminada'
          : paso === 2
            ? 'El técnico la está revisando'
            : 'Cuando entre a la bahía',
    },
    {
      titulo: 'Resultado del taller',
      ayuda:
        'El técnico terminó y mandó lo que encontró y lo que costó. Si no te convence, puedes regresarlo.',
      detalle: s
        ? `Lo envió ${tecnico}`
        : unidad.devolucion
          ? 'Regresada, espera el nuevo resultado'
          : 'Llega cuando el técnico lo envíe',
    },
    {
      titulo: 'Liberar unidad',
      ayuda:
        'Tú confirmas que la unidad vuelve a ruta. MILLA la evalúa de nuevo con lo que hizo el taller.',
      detalle: paso === 5 ? 'Liberada y reevaluada' : 'Tú confirmas que vuelve a ruta',
    },
  ];

  return (
    <ol className="seguimiento tarjeta" aria-label="Seguimiento del taller">
      {pasos.map((p, i) => {
        const n = i + 1;
        const clase = n < paso || paso === 5 ? 'hecho' : n === paso ? 'actual' : 'siguiente';
        return (
          <li
            key={p.titulo}
            className={`paso paso-${clase}${clase === 'actual' ? ` paso-actual-${n}` : ''}`}
            aria-current={clase === 'actual' ? 'step' : undefined}
          >
            <span className="paso-numero" aria-hidden="true">
              {clase === 'hecho' ? (
                <svg
                  width="12"
                  height="12"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M5 12.5l4.5 4.5L19 7.5" />
                </svg>
              ) : (
                n
              )}
            </span>
            <span>
              <span className="paso-titulo">
                {p.titulo}
                <Info
                  etiqueta={`Qué pasa en: ${p.titulo}`}
                  alinear={i === 0 ? 'inicio' : i === pasos.length - 1 ? 'fin' : undefined}
                >
                  {p.ayuda}
                </Info>
              </span>
              <span className="texto-suave">{p.detalle}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
