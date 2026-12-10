import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Boton, Layout, Tarjeta } from '../components/base';
import Chat from '../components/Chat.jsx';
import MenuUsuario from '../components/MenuUsuario.jsx';
import Resultado from '../components/Resultado.jsx';
import useSesion from '../hooks/useSesion.js';
import { CONDICION_RUTA, NOMBRE_DATO, NOMBRE_SISTEMA, TIPO_UNIDAD } from '../lib/textos.js';
import { api } from '../services/api.js';
import '../styles/unidad.css';
import '../styles/reportar.css';

// Chat del operador (RF-05 a RF-09). Cada turno va a POST /api/agente.
// El backend no guarda nada entre turnos: se manda siempre el historial completo.
const AVISO = 'Haz el reporte con la unidad detenida en un lugar seguro o al terminar tu turno.';
// Siempre arranca preguntando si el operador está en ruta.
const SALUDO = {
  rol: 'asistente',
  texto: 'Hola. Para empezar, ¿estás en ruta en este momento?',
  opciones: ['Sí, estoy en ruta', 'No, estoy en patio o taller'],
};
const ETIQUETA_DATO = {
  ...NOMBRE_DATO,
  en_ruta: 'En ruta',
  categoria: 'Reporte sobre',
  senal_peligro: 'Señal de peligro',
  sintoma: 'Síntoma',
  falla_en_tablero: 'Falla en tablero',
  codigo: 'Código de falla',
  visibilidad_tapada: 'Te tapa la vista',
  fecha_cambio_balatas: 'Balatas',
};
// Filas del panel a partir de datos_extraidos del agente. `datos_extra` va anidado y se muestra
// campo por campo; `no_sabe` y `texto_original` no se muestran. `sistema` solo aparece si no
// hay `categoria` (coordinación ve el texto que eligió el operador).
const filasDelPanel = (datos) => {
  const { datos_extra: extra, no_sabe: _noSabe, texto_original: _texto, ...resto } = datos ?? {};
  if (resto.categoria) delete resto.sistema;
  return [...Object.entries(resto), ...Object.entries(extra ?? {})].filter(
    ([, v]) => v === null || ['string', 'number', 'boolean'].includes(typeof v),
  );
};

// null es "No sé" (nunca 0). Se muestra como "No sabe".
const valorDato = (clave, valor) => {
  if (valor === null) return 'No sabe';
  if (typeof valor === 'boolean') return valor ? 'Sí' : 'No';
  return clave === 'sistema' ? (NOMBRE_SISTEMA[valor] ?? valor) : String(valor);
};
const formatoFecha = (f) => f.toLocaleString('es-MX', { dateStyle: 'medium', timeStyle: 'short' });

export default function Reportar() {
  const { unidadId } = useParams();
  const { sesion } = useSesion();
  const [fecha, setFecha] = useState(() => new Date());
  const [unidad, setUnidad] = useState(null);
  const [mensajes, setMensajes] = useState([SALUDO]);
  const [datos, setDatos] = useState({});
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState(null);
  // Cuando el agente termina: { resultado, explicacion, origen }. Antes de eso es null.
  const [final, setFinal] = useState(null);

  // Los datos de la unidad solo adornan la pantalla: si no llegan, el chat funciona igual.
  useEffect(() => {
    api
      .unidad(unidadId)
      .then(setUnidad)
      .catch(() => setUnidad(null));
  }, [unidadId]);

  const enviar = async (texto) => {
    const nuevos = [...mensajes, { rol: 'usuario', texto }];
    // La fecha del reporte es la del momento en que el operador manda su primer mensaje.
    if (nuevos.filter((m) => m.rol === 'usuario').length === 1) setFecha(new Date());
    setMensajes(nuevos);
    setCargando(true);
    setError(null);
    try {
      const respuesta = await api.agente({
        unidad_id: unidadId,
        mensajes: nuevos.map(({ rol, texto: t }) => ({ rol, texto: t })),
        datos_extraidos: datos,
      });
      setDatos(respuesta.datos_extraidos ?? datos);
      if (respuesta.tipo === 'error') {
        // El asistente no pudo contestar: se quita el mensaje para que el operador lo reenvíe.
        setMensajes(mensajes);
        setError(respuesta.mensaje);
      } else if (respuesta.tipo === 'resultado') {
        // El resultado se muestra en su tarjeta, no como burbuja: la explicación va dentro de ella.
        setMensajes(nuevos);
        setFinal({
          resultado: respuesta.resultado,
          explicacion: respuesta.mensaje,
          origen: respuesta.origen_explicacion,
        });
      } else {
        setMensajes([
          ...nuevos,
          { rol: 'asistente', texto: respuesta.mensaje, opciones: respuesta.opciones ?? [] },
        ]);
      }
    } catch (err) {
      // Se quita el mensaje que no llegó para que el historial siga siendo el real.
      setMensajes(mensajes);
      setError(err.message);
    } finally {
      setCargando(false);
    }
  };

  const ruta = unidad?.ruta;
  const filas = filasDelPanel(datos);

  return (
    <Layout
      className="ancho-completo"
      usuario={
        sesion ? (
          <MenuUsuario />
        ) : (
          <Boton variante="secundario" a="/">
            Iniciar sesión
          </Boton>
        )
      }
    >
      <header>
        {sesion?.perfil === 'operador' && (
          <Link to="/mis-reportes" className="reportar-volver">
            ← Reportes de la unidad
          </Link>
        )}
        {/* Título solo para lectores de pantalla: la tarjeta de la unidad ya lo muestra. */}
        <h1 className="solo-lector">Reportar una falla de la {unidadId}</h1>
      </header>
      <div className="reportar-columnas">
        <Tarjeta className="reportar-lateral">
          <div className="unidad-resumen">
            <span className="unidad-resumen-id">{unidadId}</span>
            {unidad && <span className="texto-suave">{TIPO_UNIDAD[unidad.tipo_unidad]}</span>}
          </div>
          {ruta && (
            <p className="unidad-resumen-ruta">
              {ruta.nombre}, {CONDICION_RUTA[ruta.condicion] ?? ruta.condicion}
            </p>
          )}
          <p className="nota">Lo que escribas le llega a coordinación.</p>
          <h2 className="tarjeta-titulo reportar-pasos-titulo">Cómo funciona</h2>
          <ol className="reportar-pasos">
            <li>Contesta las preguntas o escribe con tus palabras qué notas.</li>
            <li>Revisa el resumen y confirma que esté bien.</li>
            <li>MILLA evalúa la unidad y coordinación decide qué sigue.</li>
          </ol>
          <div className="reportar-aviso">
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="9" />
              <path d="M12 11v5M12 8h.01" />
            </svg>
            <p>{AVISO}</p>
          </div>
        </Tarjeta>
        <Tarjeta className="chat-tarjeta" aria-label="Conversación con el asistente">
          <Chat
            mensajes={mensajes}
            cargando={cargando}
            error={error}
            terminado={Boolean(final)}
            onEnviar={enviar}
          >
            {final && (
              <Resultado
                resultado={final.resultado}
                explicacion={final.explicacion}
                origen={final.origen}
                unidad={unidadId}
                fecha={fecha}
                reportado={
                  [datos.categoria ?? NOMBRE_SISTEMA[datos.sistema], datos.sintoma]
                    .filter(Boolean)
                    .join(' · ') || undefined
                }
              />
            )}
          </Chat>
        </Tarjeta>
        <Tarjeta titulo="Lo que recibe coordinación" className="reportar-recibe">
          <dl className="lista-pares">
            <div>
              <dt>Operador</dt>
              <dd>{sesion?.nombre ?? 'Sin iniciar sesión'}</dd>
            </div>
            <div>
              <dt>Fecha y hora</dt>
              <dd>{formatoFecha(fecha)}</dd>
            </div>
            {filas.map(([clave, valor]) => (
              <div key={clave}>
                <dt>{ETIQUETA_DATO[clave] ?? clave}</dt>
                <dd>{valorDato(clave, valor)}</dd>
              </div>
            ))}
          </dl>
          <p className="nota reportar-al-final">
            Si algo no es correcto, dile al asistente y lo corrige.
          </p>
        </Tarjeta>
      </div>
    </Layout>
  );
}
