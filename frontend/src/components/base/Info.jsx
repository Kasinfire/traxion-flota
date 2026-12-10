// Ícono (i) con una explicación que aparece al pasar el mouse o al enfocarlo con el teclado.
// Para textos de ayuda que no deben ocupar espacio en la pantalla.
export default function Info({ children, etiqueta = 'Más información' }) {
  return (
    <span className="info" tabIndex={0} aria-label={etiqueta}>
      <span className="info-icono" aria-hidden="true">
        i
      </span>
      <span className="info-burbuja" role="tooltip">
        {children}
      </span>
    </span>
  );
}
