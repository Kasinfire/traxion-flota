import { useState } from 'react';
import { Tarjeta } from '../base';
import { fechaCorta } from '../../lib/flota.js';
import { NOMBRE_DATO, NOMBRE_SISTEMA } from '../../lib/textos.js';

const PESTANAS = [
  { id: 'pendiente', nombre: 'Pendientes' },
  { id: 'resuelto', nombre: 'Resueltos' },
  { id: 'todos', nombre: 'Todos' },
];

const ESTADO = { pendiente: 'Pendiente', resuelto: 'Resuelto' };

// Lo que MILLA entendió del reporte, en pares "dato: valor". `null` en datos_extra es "No sabe".
function datosDe(d = {}) {
  const pares = [];
  // Si la categoría no es el nombre del sistema (p. ej. Enfriamiento → Motor), se dice a qué sistema cuenta.
  if (d.categoria && d.sistema && NOMBRE_SISTEMA[d.sistema] !== d.categoria) {
    pares.push(['Cuenta como', NOMBRE_SISTEMA[d.sistema]]);
  }
  if (d.sintoma) pares.push(['Síntoma', d.sintoma]);
  if (d.codigo) pares.push(['Código', d.codigo]);
  if (d.falla_en_tablero) pares.push(['Alerta en tablero', 'Sí']);
  if (d.senal_peligro) pares.push(['Señal de peligro', 'Sí']);
  for (const [campo, valor] of Object.entries(d.datos_extra ?? {})) {
    pares.push([NOMBRE_DATO[campo] ?? campo, valor ?? 'No sabe']);
  }
  // Con categoría (Carrocería, Otra falla) el "sistema: No sabe" no aporta nada.
  const noSabe = (d.no_sabe ?? []).filter((c) => !(c === 'sistema' && d.categoria));
  for (const campo of noSabe) pares.push([NOMBRE_DATO[campo] ?? campo, 'No sabe']);
  return pares;
}

// Historial de reportes del operador de una unidad. Los pendientes son los que aún pesan en el
// riesgo; los resueltos quedan para ver recurrencia y lo que se atendió.
export default function HistorialReportes({ reportes = [] }) {
  const pendientes = reportes.filter((r) => r.estado === 'pendiente');
  const [vista, setVista] = useState(pendientes.length ? 'pendiente' : 'todos');
  const [abierto, setAbierto] = useState(pendientes[0]?.id ?? null);

  const lista = vista === 'todos' ? reportes : reportes.filter((r) => r.estado === vista);
  const cuenta = (id) =>
    id === 'todos' ? reportes.length : reportes.filter((r) => r.estado === id).length;

  return (
    <Tarjeta aria-labelledby="titulo-reportes" className="tarjeta-historial">
      <header className="tarjeta-encabezado historial-encabezado">
        <h2 id="titulo-reportes" className="tarjeta-titulo">
          Reportes del operador
        </h2>
        {reportes.length > 0 && (
          <div className="pestanas" role="group" aria-label="Qué reportes ver">
            {PESTANAS.map((p) => (
              <button
                key={p.id}
                type="button"
                aria-pressed={vista === p.id}
                aria-selected={vista === p.id}
                onClick={() => setVista(p.id)}
              >
                {p.nombre} ({cuenta(p.id)})
              </button>
            ))}
          </div>
        )}
      </header>

      {lista.length === 0 ? (
        <p className="nota">
          {reportes.length === 0
            ? 'Ningún operador ha reportado esta unidad.'
            : vista === 'pendiente'
              ? 'No hay reportes pendientes.'
              : 'Aún no hay reportes resueltos.'}
        </p>
      ) : (
        <ol className="historial-reportes">
          {lista.map((r) => {
            const d = r.datos_extraidos ?? {};
            const estaAbierto = abierto === r.id;
            const datos = datosDe(d);
            return (
              <li key={r.id} className={estaAbierto ? 'reporte-abierto' : undefined}>
                <button
                  type="button"
                  className="reporte-fila"
                  aria-expanded={estaAbierto}
                  onClick={() => setAbierto(estaAbierto ? null : r.id)}
                >
                  <span className={`reporte-punto reporte-${r.estado}`} aria-hidden="true" />
                  <span className="reporte-principal">
                    <span className="reporte-sistema">
                      {d.categoria ?? NOMBRE_SISTEMA[d.sistema] ?? 'Sin sistema'}
                      <span className="texto-suave"> · R-{String(r.id).padStart(3, '0')}</span>
                    </span>
                    <span className="reporte-resumen">
                      {d.sintoma ?? (r.canal === 'botones' ? 'Captura con botones' : 'Reporte')}
                    </span>
                  </span>
                  <span className="reporte-cuando">
                    <span className={`reporte-estado reporte-estado-${r.estado}`}>
                      {ESTADO[r.estado]}
                    </span>
                    <span className="texto-suave">{fechaCorta(r.fecha)}</span>
                  </span>
                  <svg
                    className="reporte-chevron"
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    aria-hidden="true"
                  >
                    <path d={estaAbierto ? 'M6 15l6-6 6 6' : 'M6 9l6 6 6-6'} />
                  </svg>
                </button>
                {estaAbierto && (
                  <div className="reporte-detalle">
                    <p className="reporte-original">
                      {r.texto_original ? `“${r.texto_original}”` : 'Captura con botones'}
                    </p>
                    <p className="texto-suave">
                      {r.canal === 'botones' ? 'Con botones' : 'Por chat'}
                      {r.numero_empleado && ` · empleado ${r.numero_empleado}`}
                    </p>
                    {datos.length > 0 && (
                      <ul className="reporte-datos">
                        {datos.map(([k, v]) => (
                          <li key={k}>
                            <span className="texto-suave">{k}:</span> <strong>{v}</strong>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      )}
    </Tarjeta>
  );
}
