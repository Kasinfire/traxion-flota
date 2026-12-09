import { estiloNivel, NIVEL_NOMBRE } from '../lib/niveles.js';

// Punto de color + texto (UX-06: nunca solo color). `completo` muestra "Rojo · Intervenir".
export default function Semaforo({ nivel, completo = false }) {
  const e = estiloNivel(nivel);
  return (
    <span className="semaforo" style={{ color: e.texto }}>
      <span className="semaforo-punto" style={{ background: e.color }} aria-hidden="true" />
      {completo ? `${NIVEL_NOMBRE[nivel]} · ${e.accion}` : e.accion}
    </span>
  );
}
