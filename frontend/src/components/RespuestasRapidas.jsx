import { Boton } from './base';

// Botones de respuesta del agente (UX-05, UX-13). Cada uno manda su texto como si el operador lo
// hubiera escrito. Mínimo 44 px de alto: lo da la clase .boton con var(--toque).
export default function RespuestasRapidas({ opciones, onElegir, deshabilitado = false }) {
  if (!opciones?.length) return null;
  return (
    <div className="respuestas-rapidas" role="group" aria-label="Respuestas rápidas">
      {opciones.map((opcion) => (
        <Boton
          key={opcion}
          variante="secundario"
          className="respuesta-rapida"
          disabled={deshabilitado}
          onClick={() => onElegir(opcion)}
        >
          {opcion}
        </Boton>
      ))}
    </div>
  );
}
