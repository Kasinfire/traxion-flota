// Ícono (i) con una explicación que aparece al pasar el mouse o al enfocarlo con el teclado.
// Para textos de ayuda que no deben ocupar espacio en la pantalla. `alinear` = 'inicio' o 'fin'
// cuando el ícono queda cerca de un borde y el globo centrado se saldría de la pantalla.
// Para varios renglones usa <Info.Linea titulo="Inmediata">no vuelve a ruta…</Info.Linea>.
export default function Info({ children, etiqueta = 'Más información', alinear }) {
  return (
    <span className={alinear ? `info info-${alinear}` : 'info'} tabIndex={0} aria-label={etiqueta}>
      <span className="info-icono" aria-hidden="true">
        i
      </span>
      <span className="info-burbuja" role="tooltip">
        {children}
      </span>
    </span>
  );
}

Info.Linea = function Linea({ titulo, children }) {
  return (
    <span className="info-linea">
      {titulo && <b>{titulo}: </b>}
      {children}
    </span>
  );
};
