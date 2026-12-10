import { Boton } from './base';
import Semaforo from './Semaforo.jsx';
import {
  AVISO_OPERADOR,
  GRAVEDAD_OPERADOR,
  URGENCIA_CORTA,
  URGENCIA_POR_NIVEL,
  estiloNivel,
} from '../lib/niveles.js';

// Resultado del motor de reglas para el operador (UX-15, reglas 10.2). Con `simple` solo muestra
// la gravedad, el semáforo, la urgencia y el aviso: sin puntaje ni códigos de reglas. La
// explicación va debajo, con la etiqueta de quién la redactó. Ningún texto dice "puedes salir".
// Props: resultado (objeto del motor), explicacion (texto), origen ('ia' | 'plantilla'),
// unidad y fecha (contexto del reporte), reportado (lo que dijo el operador, por ejemplo
// "Frenos · Vibración al frenar") y coordinacion (a quién le llegó).
export default function Resultado({
  resultado,
  explicacion,
  origen,
  unidad,
  fecha,
  reportado,
  coordinacion = 'coordinación',
  simple = true,
}) {
  const { nivel } = resultado;
  const estilo = estiloNivel(nivel);
  // Si el resultado no trae urgencia, se deduce: con regla de seguridad es inmediata.
  const urgencia =
    resultado.urgencia_nivel ??
    (resultado.regla_seguridad ? 'inmediata' : (URGENCIA_POR_NIVEL[nivel] ?? 'media'));
  const dirigeUnidad = ['inmediata', 'alta'].includes(urgencia);
  const quien = coordinacion.charAt(0).toUpperCase() + coordinacion.slice(1);
  const cuando = fecha?.toLocaleString('es-MX', { dateStyle: 'medium', timeStyle: 'short' });
  const contexto = [unidad, cuando].filter(Boolean).join(' · ');
  const urgente = nivel !== 'verde';

  return (
    <section
      className="resultado"
      aria-label="Resultado de tu reporte"
      style={{ '--nivel': estilo.color, '--nivel-fondo': estilo.fondo }}
    >
      <header className="resultado-encabezado">
        <span className="resultado-icono" aria-hidden="true">
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M5 12l5 5 9-10" />
          </svg>
        </span>
        <div>
          <h2 className="resultado-titulo">Reporte enviado a {coordinacion}</h2>
          {contexto && <p className="resultado-contexto">{contexto}</p>}
        </div>
      </header>

      <div className="resultado-gravedad">
        <p className="gravedad-titulo">{GRAVEDAD_OPERADOR[nivel] ?? GRAVEDAD_OPERADOR.amarillo}</p>
        <div className="gravedad-fila">
          <Semaforo nivel={nivel} completo />
          <span className="urgencia-pildora">Atención: {URGENCIA_CORTA[urgencia]}</span>
        </div>
      </div>

      <p className="resultado-aviso" role="note">
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          {urgente ? (
            <>
              <path d="M12 3l10 18H2L12 3z" />
              <path d="M12 10v5M12 18h.01" />
            </>
          ) : (
            <>
              <circle cx="12" cy="12" r="9" />
              <path d="M12 11v5M12 8h.01" />
            </>
          )}
        </svg>
        <span>{AVISO_OPERADOR[urgencia]}</span>
      </p>

      {reportado && (
        <p className="resultado-reportado">
          <span className="texto-suave">Lo que reportaste</span>
          <strong>{reportado}</strong>
        </p>
      )}

      {!simple && (
        <p className="nota">
          Puntaje {resultado.puntaje ?? 'sin dato'}
          {resultado.regla_seguridad && ` · Regla ${resultado.regla_seguridad}`}
        </p>
      )}

      {explicacion && (
        <div className="resultado-explicacion">
          <span className="resultado-etiqueta">
            {origen === 'ia' ? 'Explicación generada por IA' : 'Explicación automática'}
          </span>
          <p>{explicacion}</p>
        </div>
      )}

      <footer className="resultado-pie">
        <span className="texto-suave">
          {dirigeUnidad && `${quien} te dirá qué unidad usar. Te avisaremos aquí.`}
        </span>
        <Boton a="/mis-reportes">Ver en mis reportes</Boton>
      </footer>
    </section>
  );
}
