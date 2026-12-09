import { useEffect, useRef, useState } from 'react';
import { Boton } from './base';
import RespuestasRapidas from './RespuestasRapidas.jsx';

// Conversación con el agente (RF-05 a RF-09). No sabe de dónde vienen las respuestas: solo pinta
// `mensajes` y avisa con onEnviar(texto) cuando el operador escribe o toca un botón.
// Cada mensaje: { rol: 'asistente' | 'usuario', texto, opciones? }.
export default function Chat({
  mensajes,
  cargando,
  error,
  terminado = false,
  onEnviar,
  onReiniciar,
}) {
  const [texto, setTexto] = useState('');
  const final = useRef(null);

  // Baja al último mensaje cada vez que llega algo nuevo.
  useEffect(() => {
    final.current?.scrollIntoView({ block: 'end' });
  }, [mensajes, cargando]);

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
      <div className="chat-mensajes" role="log" aria-live="polite" aria-label="Conversación">
        {mensajes.map((m, i) => (
          <p key={i} className={`burbuja burbuja-${m.rol}`}>
            {m.texto}
          </p>
        ))}
        {cargando && <p className="burbuja burbuja-asistente burbuja-espera">Analizando...</p>}
        <div ref={final} />
      </div>

      {error && (
        <p className="chat-error" role="alert">
          {error}
        </p>
      )}

      {terminado ? (
        <div className="chat-pie">
          <Boton variante="secundario" onClick={onReiniciar}>
            Hacer otro reporte
          </Boton>
        </div>
      ) : (
        <div className="chat-pie">
          {!cargando && <RespuestasRapidas opciones={opciones} onElegir={enviar} />}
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
              className="boton-enviar"
              aria-label="Enviar"
              disabled={cargando || !texto.trim()}
            >
              →
            </Boton>
          </form>
        </div>
      )}
    </div>
  );
}
