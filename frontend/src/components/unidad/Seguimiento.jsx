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
  if (!paso) return null;

  const pasos = [
    {
      titulo: c ? `Programada, Bahía ${c.bahia}` : 'Programada',
      detalle: cuando ?? 'Sin hora en la agenda',
    },
    {
      titulo: 'En taller',
      detalle:
        paso > 2
          ? 'Revisión terminada'
          : paso === 2
            ? 'El técnico la está revisando'
            : 'Cuando entre a la bahía',
    },
    {
      titulo: 'Resultado del taller',
      detalle: s
        ? `Lo envió ${tecnico}`
        : unidad.devolucion
          ? 'Regresada, espera el nuevo resultado'
          : 'Llega cuando el técnico lo envíe',
    },
    {
      titulo: 'Liberar unidad',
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
            className={`paso paso-${clase}`}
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
              <span className="paso-titulo">{p.titulo}</span>
              <span className="texto-suave">{p.detalle}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
