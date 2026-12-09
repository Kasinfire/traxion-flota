import { useEffect, useRef } from 'react';

// Aviso abajo de la pantalla después de una acción. Con `deshacer`, deja revertirla 8 segundos.
export default function Aviso({ texto, deshacer, onCerrar }) {
  const cerrar = useRef(onCerrar);
  useEffect(() => {
    cerrar.current = onCerrar;
  });
  useEffect(() => {
    const t = setTimeout(() => cerrar.current(), deshacer ? 8000 : 5000);
    return () => clearTimeout(t);
  }, [texto, deshacer]);

  return (
    <div className="aviso-flotante" role="status">
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M5 12.5l4.5 4.5L19 7.5" />
      </svg>
      <span>{texto}</span>
      {deshacer && (
        <button
          type="button"
          onClick={async () => {
            onCerrar();
            await deshacer();
          }}
        >
          Deshacer
        </button>
      )}
    </div>
  );
}
