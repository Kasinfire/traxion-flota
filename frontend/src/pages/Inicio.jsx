import '../styles/inicio.css';
import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Layout, Tarjeta, Campo, Boton } from '../components/base';
import { api } from '../services/api';

function Autobus() {
  return (
    <svg
      className="inicio-autobus"
      viewBox="0 0 330 125"
      role="img"
      aria-label="Autobús con logotipo de MILLA"
    >
      {/* Sombra */}
      <ellipse cx="152" cy="115" rx="144" ry="5" fill="var(--tinta)" opacity=".09" />

      {/* Carrocería */}
      <path
        d="M8 95V27Q8 10 25 10H272Q290 10 295 28L307 84V95Q307 103 299 103H16Q8 103 8 95Z"
        fill="var(--superficie)"
        stroke="var(--borde)"
      />

      {/* Ventanas */}
      <path d="M17 19H273Q283 19 287 31L295 59H17Z" fill="var(--tinta-media)" />

      {/* Línea decorativa */}
      <path d="M17 65H299" stroke="var(--marca)" strokeWidth="2" />

      {/* Logotipo MILLA */}
      <g transform="translate(116,73)">
        <path d="M0 19L7 1H12L5 19Z" fill="var(--marca)" />
        <path d="M9 19L16 1H21L14 19Z" fill="var(--marca)" opacity=".6" />
        <path d="M18 19L25 1H29L23 19Z" fill="var(--marca)" opacity=".3" />

        <text x="37" y="16" fontSize="19" fontWeight="600" fill="var(--tinta)">
          MILLA
        </text>
      </g>

      {/* Ruedas */}
      {[64, 240].map((x) => (
        <g key={x} className="inicio-rueda">
          <circle cx={x} cy="103" r="15" fill="var(--tinta)" />
          <circle cx={x} cy="103" r="7" fill="var(--sin-dato)" />
          <path d={`M${x} 98V108 M${x - 5} 103H${x + 5}`} stroke="var(--tinta)" strokeWidth="1.5" />
        </g>
      ))}
    </svg>
  );
}

const REPO = 'https://github.com/Kasinfire/traxion-flota';
const DOCS = `${REPO}/blob/main`;

// Números de prueba de la demo (RNF-13): solo con VITE_DEMO=true. Llenan el campo, no entran solos.
const DEMO = import.meta.env.VITE_DEMO === 'true';

const ACCESOS_DEMO = [
  { numero: '40218', texto: 'Operador', clase: 'operador' },
  { numero: '10032', texto: 'Coordinación', clase: 'coordinacion' },
  { numero: '20511', texto: 'Taller', clase: 'taller' },
];

const UNIDADES_DEMO = ['U-07', 'U-03', 'U-11'];

const CONTRASENA_DEMO = 'demo1234';

function PieInicio() {
  const pieRef = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const elemento = pieRef.current;

    if (!elemento) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      {
        threshold: 0.1,
      },
    );

    observer.observe(elemento);

    return () => observer.disconnect();
  }, []);

  return (
    <footer ref={pieRef} className={`inicio-pie ${visible ? 'inicio-visible' : ''}`}>
      <div className="inicio-pie-columnas">
        <section>
          <strong>/// MILLA</strong>
          <p>
            Mantenimiento de flota basado en riesgo.
            <br />
            Hecho para el Bécalos Traxión Tech Challenge 2026, Eje 3.
          </p>
        </section>

        <section>
          <strong>Cómo funciona</strong>
          <a
            href={`${DOCS}/docs/reglas_de_riesgo.md#2-orden-de-evaluación`}
            target="_blank"
            rel="noreferrer"
          >
            Cómo decide MILLA
          </a>
          <a href={`${DOCS}/docs/reglas_de_riesgo.md`} target="_blank" rel="noreferrer">
            Reglas de riesgo v2.0
          </a>
        </section>

        <section>
          <strong>Proyecto</strong>
          <a href={REPO} target="_blank" rel="noreferrer">
            Repositorio en GitHub
          </a>
          <a href={`${DOCS}/README.md#documentos`} target="_blank" rel="noreferrer">
            Documentación
          </a>
        </section>

        <section>
          <strong>Ayuda</strong>
          <a href={`${DOCS}/README.md#cómo-probar-la-demo`} target="_blank" rel="noreferrer">
            Cómo probar en 1 minuto
          </a>
        </section>
      </div>

      <div className="inicio-copyright">© 2026 MILLA</div>
    </footer>
  );
}

export default function Inicio() {
  const navigate = useNavigate();
  const [numero, setNumero] = useState('');
  const [empleado, setEmpleado] = useState(null);
  const [dato, setDato] = useState('');
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);
  const operador = empleado?.perfil === 'operador';

  async function continuar(event) {
    event.preventDefault();
    setError('');
    setCargando(true);
    try {
      if (!empleado) {
        setEmpleado(await api.identificar(numero.trim()));
        setDato('');
        return;
      }
      const sesion = await api.iniciarSesion(
        operador
          ? { numero: numero.trim(), unidad: dato.trim().toUpperCase() }
          : { numero: numero.trim(), contrasena: dato },
      );
      if (sesion.perfil === 'operador') navigate(`/reportar/${sesion.unidad}`, { replace: true });
      else if (sesion.perfil === 'coordinacion') navigate('/flota', { replace: true });
      else if (sesion.perfil === 'taller') navigate('/taller', { replace: true });
      else setError('Perfil no reconocido.');
    } catch (err) {
      setError(err.message);
    } finally {
      setCargando(false);
    }
  }

  function reiniciar() {
    setNumero('');
    setEmpleado(null);
    setDato('');
    setError('');
  }

  return (
    <Layout pantallaCompleta pie={<PieInicio />}>
      <div className="inicio-grid">
        <section className="inicio-presentacion">
          <h1>Qué unidad mandar al taller primero, y por qué.</h1>
          <p>
            El operador cuenta lo que siente en el camión. MILLA lo cruza con la telemetría y el
            historial, calcula el riesgo con reglas fijas y coordinación decide si la unidad sale o
            entra a revisión.
          </p>
          <Autobus />
        </section>
        <Tarjeta className="inicio-login">
          <div className="inicio-etapa" key={empleado ? 'credenciales' : 'identificacion'}>
            <h2>{empleado ? `Hola, ${empleado.nombre}` : 'Entrar a MILLA'}</h2>
            {empleado && (
              <p className="inicio-subtitulo">
                {operador ? '¿Qué unidad manejas hoy?' : 'Escribe tu contraseña para continuar.'}
              </p>
            )}
            <form className="inicio-form" onSubmit={continuar}>
              {!empleado ? (
                <Campo
                  key="numero"
                  etiqueta="Número de empleado"
                  placeholder="Ej. 40218"
                  inputMode="numeric"
                  autoComplete="username"
                  value={numero}
                  disabled={cargando}
                  onChange={(e) => {
                    setNumero(e.target.value);
                    setError('');
                  }}
                  required
                />
              ) : (
                <Campo
                  key="dato"
                  etiqueta={operador ? 'Número de unidad' : 'Contraseña'}
                  type={operador ? 'text' : 'password'}
                  placeholder={operador ? 'U-07' : 'Tu contraseña'}
                  autoComplete={operador ? 'off' : 'current-password'}
                  value={dato}
                  disabled={cargando}
                  onChange={(e) => {
                    setDato(e.target.value);
                    setError('');
                  }}
                  required
                />
              )}
              {error && (
                <p className="inicio-error" role="alert">
                  {error}
                </p>
              )}
              <Boton
                type="submit"
                disabled={cargando || !(empleado ? (operador ? dato.trim() : dato) : numero.trim())}
              >
                {cargando ? 'Procesando...' : empleado ? 'Entrar' : 'Continuar'}
              </Boton>
              {empleado && (
                <Boton variante="secundario" onClick={reiniciar} disabled={cargando}>
                  No soy yo
                </Boton>
              )}
            </form>
          </div>
          
          {DEMO && (
            <div className="inicio-demo" key={empleado ? 'datos-demo' : 'accesos-demo'}>

              {!empleado ? (
                <>
                  <p>Números de prueba</p>

                  <div className="inicio-accesos">
                    {ACCESOS_DEMO.map((a) => (
                      <Boton
                        key={a.numero}
                        variante="secundario"
                        className={`inicio-acceso ${a.clase}`}
                        disabled={cargando}
                        onClick={() => {
                          setNumero(a.numero);
                          setError('');
                        }}
                      >
                        {a.numero} {a.texto}
                      </Boton>
                    ))}
                  </div>
                </>
              ) : operador ? (
                <>
                  <p>Unidades de prueba</p>

                  <div className="inicio-accesos">
                    {UNIDADES_DEMO.map((unidad) => (
                      <Boton
                        key={unidad}
                        variante="secundario"
                        className="inicio-acceso operador"
                        disabled={cargando}
                        onClick={() => {
                          setDato(unidad);
                          setError('');
                        }}
                      >
                        {unidad}
                      </Boton>
                    ))}
                  </div>
                </>
              ) : (
                <>
                  <p>Contraseña de prueba</p>

                  <div className="inicio-accesos">
                    <Boton
                      variante="secundario"
                      className={`inicio-acceso ${empleado.perfil}`}
                      disabled={cargando}
                      onClick={() => {
                        setDato(CONTRASENA_DEMO);
                        setError('');
                      }}
                    >
                      {CONTRASENA_DEMO}
                    </Boton>
                  </div>
                </>
              )}

            </div>
          )}

        </Tarjeta>
      </div>
    </Layout>
  );
}
