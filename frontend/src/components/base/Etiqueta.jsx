import { estiloNivel } from '../../lib/niveles.js';

// Etiqueta con los colores de un nivel ('rojo' | 'amarillo' | 'verde').
export default function Etiqueta({ nivel, children }) {
  const e = estiloNivel(nivel);
  return (
    <span className="etiqueta" style={{ background: e.fondo, color: e.texto }}>
      {children}
    </span>
  );
}
