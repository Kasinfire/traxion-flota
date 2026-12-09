// Contenedor blanco con título opcional. `extra` aparece a la derecha del título.
export default function Tarjeta({ titulo, extra, children, className = '', ...props }) {
  return (
    <section className={`tarjeta ${className}`.trim()} {...props}>
      {(titulo || extra) && (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
          {titulo && <h2 className="tarjeta-titulo">{titulo}</h2>}
          {extra && <span className="tarjeta-titulo">{extra}</span>}
        </div>
      )}
      {children}
    </section>
  );
}
