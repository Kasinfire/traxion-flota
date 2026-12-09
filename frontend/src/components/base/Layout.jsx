import { Link } from 'react-router-dom';

export default function Layout({
  usuario,
  children,
  pie,
  pantallaCompleta = false,
}) {
  const encabezado = (
    <nav className="layout-nav" aria-label="Principal">
      <Link to="/" className="layout-logo">
        <Logo />
        MILLA
      </Link>

      {pantallaCompleta && (
        <span className="inicio-eslogan">
          Anticipa. Opera. Avanza.
        </span>
      )}

      <span style={{ flex: 1 }} />
      {usuario}
    </nav>
  );

  const contenido = (
    <main className="layout-main">
      {children}
    </main>
  );

  const footer = pie ?? (
    <footer className="layout-pie">
      <span>© 2026 MILLA</span>
      <a href="#">Ayuda</a>
      <a href="#">Aviso de privacidad</a>
    </footer>
  );

  return (
    <div className="layout">
      {pantallaCompleta ? (
        <section className="inicio-hero">
          {encabezado}
          {contenido}
        </section>
      ) : (
        <>
          {encabezado}
          {contenido}
        </>
      )}

      {footer}
    </div>
  );
}

function Logo() {
  return (
    <svg
      width="30"
      height="20"
      viewBox="0 0 30 20"
      aria-hidden="true"
    >
      <path
        d="M2 18L8 2h5L7 18z"
        fill="var(--marca)"
      />
      <path
        d="M11 18L17 2h5l-6 16z"
        fill="var(--marca)"
        opacity="0.6"
      />
      <path
        d="M20 18L26 2h3l-6 16z"
        fill="var(--marca)"
        opacity="0.3"
      />
    </svg>
  );
}
