import { Boton } from './base';
import Semaforo from './Semaforo.jsx';
import { AVISO_OPERADOR, URGENCIA_CORTA, estiloNivel } from '../lib/niveles.js';

// Resultado del motor de reglas (UX-15, reglas 10.2). Con `simple` (operador) solo muestra el
// semáforo, la urgencia y el aviso: sin puntaje ni códigos de reglas. La explicación va debajo,
// con la etiqueta de quién la redactó. Ningún texto dice "puedes salir".
// Props: resultado (objeto del motor), explicacion (texto), origen ('ia' | 'plantilla'),
// reportado (sistema que dijo el operador, opcional) y coordinacion (a quién le llegó).
export default function Resultado({
  resultado,
  explicacion,
  origen,
  reportado,
  coordinacion = 'coordinación',
  simple = true,
}) {
  const estilo = estiloNivel(resultado.nivel);
  const dirigeUnidad = ['inmediata', 'alta'].includes(resultado.urgencia_nivel);
  const quien = coordinacion.charAt(0).toUpperCase() + coordinacion.slice(1);

  return (
    <section className="resultado" aria-label="Resultado de tu reporte">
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
        <h2 className="resultado-titulo">Reporte enviado a {coordinacion}</h2>
      </header>

      <div className="resultado-nivel">
        <Semaforo nivel={resultado.nivel} completo />
        <span className="texto-suave">{URGENCIA_CORTA[resultado.urgencia_nivel]}</span>
      </div>

      <p className="resultado-aviso" style={{ background: estilo.fondo, color: estilo.texto }}>
        {AVISO_OPERADOR[resultado.urgencia_nivel]}
        {reportado && ` Lo que reportaste es en ${reportado}.`}
      </p>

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
