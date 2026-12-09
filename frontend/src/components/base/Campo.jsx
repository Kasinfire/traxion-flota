import { useId } from 'react';

// Etiqueta + input (o select si pasas `opciones`) + ayuda o error. Vacío es sin dato, nunca 0.
export default function Campo({ etiqueta, ayuda, error, opciones, ...props }) {
  const id = useId();
  return (
    <label className="campo" htmlFor={id}>
      {etiqueta}
      {opciones ? (
        <select id={id} {...props}>
          {opciones.map((o) => (
            <option key={o.valor} value={o.valor}>
              {o.texto}
            </option>
          ))}
        </select>
      ) : (
        <input id={id} {...props} />
      )}
      {error ? <span className="campo-error">{error}</span> : ayuda && <span className="campo-ayuda">{ayuda}</span>}
    </label>
  );
}
