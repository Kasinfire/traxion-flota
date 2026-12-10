import { useEffect, useRef, useState } from 'react';
import { Boton } from './base';
import RespuestasRapidas from './RespuestasRapidas.jsx';

// Conversación con el agente (RF-05 a RF-09). No sabe de dónde vienen las respuestas: solo pinta
// `mensajes` y avisa con onEnviar(texto) cuando el operador escribe o toca un botón.
// Cada mensaje: { rol: 'asistente' | 'usuario', texto, opciones? }.
// Al terminar (`terminado`), `children` (la tarjeta de resultado) se pinta al final de la
// conversación y desaparece el campo de texto.
export default function Chat({ mensajes, cargando, error, terminado = false, onEnviar, children }) {
  const [texto, setTexto] = useState('');
  const final = useRef(null);

  // Baja al último mensaje cada vez que llega algo nuevo.
  useEffect(() => {
    final.current?.scrollIntoView({ block: 'end' });
  }, [mensajes, cargando, terminado]);

  const ultimo = mensajes[mensajes.length - 1];
  const opciones = ultimo?.rol === 'asistente' ? ultimo.opciones : [];

  const enviar = (valor) => {
    const limpio = valor.trim();
    if (!limpio || cargando) return;
    setTexto('');
    onEnviar(limpio);
  };

  return (
    <div className="chat">
      <header className="chat-encabezado">
        <span className="chat-avatar" aria-hidden="true">
          M
        </span>
        <div>
          <p className="chat-nombre">Asistente MILLA</p>
          <p className="chat-estado">
            {cargando ? 'Escribiendo…' : 'Te ayuda a describir la falla'}
          </p>
        </div>
      </header>

      <div className="chat-mensajes" role="log" aria-live="polite" aria-label="Conversación">
        {mensajes.map((m, i) => {
          // El avatar solo va en el primer mensaje de cada racha del asistente.
          const conAvatar = m.rol === 'asistente' && mensajes[i - 1]?.rol !== 'asistente';
          return (
            <div key={i} className={`fila fila-${m.rol}`}>
              {m.rol === 'asistente' && (
                <span
                  className={`chat-avatar chico${conAvatar ? '' : ' oculto'}`}
                  aria-hidden="true"
                >
                  M
                </span>
              )}
              <p className={`burbuja burbuja-${m.rol}`}>{m.texto}</p>
            </div>
          );
        })}
        {cargando && (
          <div className="fila fila-asistente">
            <span className="chat-avatar chico" aria-hidden="true">
              M
            </span>
            <p className="burbuja burbuja-asistente burbuja-espera">
              <span className="solo-lector">Analizando</span>
              <span className="puntos" aria-hidden="true">
                <i />
                <i />
                <i />
              </span>
            </p>
          </div>
        )}
        {!cargando && !terminado && opciones?.length > 0 && (
          <div className="fila fila-opciones">
            <RespuestasRapidas opciones={opciones} onElegir={enviar} />
          </div>
        )}
        {children}
        <div ref={final} />
      </div>

      {error && (
        <p className="chat-error" role="alert">
          {error}
        </p>
      )}

      {!terminado && (
        <div className="chat-pie">
          <form
            className="chat-form"
            onSubmit={(e) => {
              e.preventDefault();
              enviar(texto);
            }}
          >
            <input
              className="entrada"
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              placeholder="Escribe aquí"
              aria-label="Tu mensaje"
              disabled={cargando}
            />
            <Boton
              type="submit"
              variante="primario"
              className="boton-enviar"
              aria-label="Enviar"
              disabled={cargando || !texto.trim()}
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </Boton>
          </form>
        </div>
      )}
    </div>
  );
}
