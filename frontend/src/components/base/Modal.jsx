import { useEffect, useRef } from 'react';
import '../../styles/modales.css';

// Ventana sobre la pantalla con <dialog>: atrapa el foco, Esc la cierra y regresa el foco al botón
// que la abrió. `pie` va abajo, separado (acciones y lo que pasará al confirmar).
export default function Modal({ titulo, subtitulo, onCerrar, pie, ancho = 560, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialogo = ref.current;
    const antes = document.activeElement;
    dialogo.showModal();
    return () => {
      dialogo.close();
      antes?.focus?.();
    };
  }, []);

  return (
    <dialog
      ref={ref}
      className="modal"
      style={{ maxWidth: ancho }}
      aria-labelledby="modal-titulo"
      onCancel={(e) => {
        e.preventDefault();
        onCerrar();
      }}
      onClick={(e) => e.target === ref.current && onCerrar()}
    >
      <div className="modal-cuerpo">
        <header className="modal-encabezado">
          <div>
            <h2 id="modal-titulo" className="modal-titulo">
              {titulo}
            </h2>
            {subtitulo && <p className="texto-suave modal-subtitulo">{subtitulo}</p>}
          </div>
          <button type="button" className="boton-icono" aria-label="Cerrar" onClick={onCerrar}>
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </header>
        {children}
      </div>
      {pie && <footer className="modal-pie">{pie}</footer>}
    </dialog>
  );
}
