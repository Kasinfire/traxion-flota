import { Info } from '../base';
import { listaFaltantes } from '../../lib/flota.js';

// Unidades evaluadas con datos faltantes (reglas 9). "+" abre la captura en la misma pantalla.
export default function FaltanDatos({ flota, onCapturar, soloLectura }) {
  const conFaltantes = flota.filter((u) => u.evaluacion.faltantes.length > 0);
  return (
    <section className="tarjeta" aria-labelledby="titulo-faltan">
      <header className="tarjeta-encabezado">
        <h2 id="titulo-faltan" className="tarjeta-titulo">
          Faltan datos
          <Info etiqueta="Por qué importan los datos faltantes" alinear="inicio">
            Sin estos datos MILLA asume el peor caso y la evaluación queda con confianza baja.
            Captúralos con + para que el riesgo sea más preciso.
          </Info>
        </h2>
        <span className="texto-suave">
          {conFaltantes.length} {conFaltantes.length === 1 ? 'unidad' : 'unidades'}
        </span>
      </header>
      {conFaltantes.length === 0 && <p className="nota">Todas las unidades tienen sus datos.</p>}
      <ul className="lista-faltan">
        {conFaltantes.map((u) => (
          <li key={u.id}>
            <span>
              <span className="faltan-id">{u.id}</span>
              <span className="texto-suave">{listaFaltantes(u.evaluacion.faltantes)}</span>
            </span>
            <button
              type="button"
              className="boton-icono"
              disabled={soloLectura}
              onClick={() => onCapturar(u.id)}
              aria-label={`Capturar datos de ${u.id}`}
              title="Capturar"
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <path d="M12 5v14M5 12h14" />
              </svg>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
