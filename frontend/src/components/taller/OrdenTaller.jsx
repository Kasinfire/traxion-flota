import { useEffect, useState } from 'react';
import { Boton, Campo, Tarjeta } from '../base';
import {
  ALERTA_CORRECTA,
  NOMBRE_DATO,
  NOMBRE_SISTEMA,
  TIPO_UNIDAD,
  pesos,
} from '../../lib/textos.js';
import { api } from '../../services/api.js';

// Una orden de taller: qué revisar, lo que encontró el técnico y los costos (RF-36).
// Al enviarla ya no se edita; coordinación revisa el resultado y libera la unidad.
export default function OrdenTaller({ id, siguiente, abrir, alCambiar }) {
  const [unidad, setUnidad] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    api.unidad(id).then(setUnidad).catch(setError);
  }, [id]);

  if (error)
    return (
      <Tarjeta titulo={`No se pudo abrir ${id}`}>
        <p>{error.message}</p>
      </Tarjeta>
    );
  if (!unidad) return <Tarjeta>Abriendo {id}…</Tarjeta>;

  const actualizar = (nueva) => {
    setUnidad(nueva);
    alCambiar();
  };

  return (
    <section className="orden-panel" aria-label={`Orden ${unidad.id}`}>
      {unidad.devolucion && !unidad.servicio_actual && (
        <p className="aviso-nota">
          Coordinación regresó tu resultado: “{unidad.devolucion.comentario}”. Revisa y envía uno
          nuevo.
        </p>
      )}
      {unidad.cita?.indicaciones && (
        <p className="aviso-nota">
          Bahía {unidad.cita.bahia}, {unidad.cita.hora_inicio}. Coordinación pide:{' '}
          {unidad.cita.indicaciones}
        </p>
      )}
      <QueRevisar
        unidad={unidad}
        onEmpezar={async () => actualizar(await api.cambiarEstado(id, 'en_taller'))}
      />
      {unidad.servicio_actual ? (
        <Enviada
          servicio={unidad.servicio_actual}
          costo={unidad.costo}
          siguiente={siguiente}
          abrir={abrir}
        />
      ) : (
        <Formulario unidad={unidad} onEnviado={actualizar} />
      )}
    </section>
  );
}

function QueRevisar({ unidad: u, onEmpezar }) {
  const e = u.evaluacion;
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState(null);
  const sistema = NOMBRE_SISTEMA[e.sistema_principal];
  const codigos = u.codigos.filter((c) => c.activo).map((c) => c.codigo);
  const confirmar = e.faltantes.map((f) => NOMBRE_DATO[f] ?? f);
  const enCurso = u.estado_mantenimiento === 'en_taller';

  return (
    <div className="orden-cabeza">
      <div>
        <div className="orden-titulo">
          <span className="titulo-unidad">{u.id}</span>
          <span className="etiqueta orden-estado">
            {u.servicio_actual ? 'Enviada' : enCurso ? 'En curso' : 'En espera'}
          </span>
        </div>
        <div className="texto-suave">
          {TIPO_UNIDAD[u.tipo_unidad]} {u.marca} {u.modelo}
        </div>
      </div>
      <div className="orden-revisar">
        <div className="texto-suave">Qué revisar</div>
        <p className="orden-revisar-texto">
          {sistema ? `${sistema}.` : 'Revisión general.'}{' '}
          {e.factores
            .slice(0, 2)
            .map((f) => f.descripcion)
            .join('. ')}
          {codigos.length > 0 && `. Códigos activos: ${codigos.join(', ')}`}
        </p>
        {u.ultimo_reporte?.texto_original && (
          <p className="texto-suave orden-cita">Operador: “{u.ultimo_reporte.texto_original}”</p>
        )}
        {confirmar.length > 0 && (
          <p className="orden-pide">
            Coordinación pide confirmar: {confirmar.join(', ').toLowerCase()}.
          </p>
        )}
      </div>
      {!enCurso && !u.servicio_actual && (
        <Boton
          variante="oscuro"
          disabled={ocupado}
          onClick={async () => {
            setOcupado(true);
            setError(null);
            await onEmpezar().catch((err) => setError(err.message));
            setOcupado(false);
          }}
        >
          Empezar revisión
        </Boton>
      )}
      {error && (
        <p className="campo-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

const GASTO_VACIO = { concepto: '', monto: '' };

function Formulario({ unidad: u, onEnviado }) {
  const [codigo, setCodigo] = useState('');
  const [alerta, setAlerta] = useState(null);
  const [hallazgos, setHallazgos] = useState('');
  const [gastos, setGastos] = useState([{ ...GASTO_VACIO }]);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState(null);

  const catalogo = u.catalogos.codigos_falla.filter(
    (c) => !u.evaluacion.sistema_principal || c.sistema === u.evaluacion.sistema_principal,
  );
  const llenos = gastos.filter((g) => g.concepto.trim() || g.monto !== '');
  const total = llenos.reduce((t, g) => t + (Number(g.monto) || 0), 0);
  const cambiarGasto = (i, campo, valor) =>
    setGastos((gs) => gs.map((g, j) => (j === i ? { ...g, [campo]: valor } : g)));

  const enviar = async (ev) => {
    ev.preventDefault();
    if (!alerta) return setError('Indica si la alerta de MILLA era correcta.');
    setEnviando(true);
    setError(null);
    try {
      onEnviado(
        await api.registrarServicio(u.id, {
          codigo_confirmado: codigo,
          alerta_correcta: alerta,
          hallazgos,
          costos: llenos,
        }),
      );
    } catch (err) {
      setError(err.message);
      setEnviando(false);
    }
  };

  return (
    <form className="orden-cuerpo" onSubmit={enviar}>
      <div className="orden-dos">
        <div className="orden-col">
          <h2 className="tarjeta-titulo">Lo que encontraste</h2>
          <Campo
            etiqueta="Código exacto"
            ayuda="Déjalo vacío si no hay código"
            list="codigos-taller"
            value={codigo}
            onChange={(e) => setCodigo(e.target.value)}
            placeholder="Ej. C1201"
            autoComplete="off"
          />
          <datalist id="codigos-taller">
            {catalogo.map((c) => (
              <option key={c.codigo} value={c.codigo}>
                {c.descripcion}
              </option>
            ))}
          </datalist>
          <fieldset className="opciones">
            <legend>¿La alerta de MILLA era correcta?</legend>
            <div className="opciones-fila">
              {Object.entries(ALERTA_CORRECTA).map(([valor, texto]) => (
                <label key={valor} className={`opcion ${alerta === valor ? 'opcion-activa' : ''}`}>
                  <input
                    type="radio"
                    name="alerta"
                    value={valor}
                    checked={alerta === valor}
                    onChange={() => setAlerta(valor)}
                  />
                  {texto}
                </label>
              ))}
            </div>
          </fieldset>
          <label className="campo campo-crece">
            Encontré algo más
            <textarea
              rows={3}
              value={hallazgos}
              onChange={(e) => setHallazgos(e.target.value)}
              placeholder="Fallas que nadie reportó, piezas que cambiaste…"
            />
          </label>
        </div>

        <div className="orden-col">
          <h2 className="tarjeta-titulo">Costos de la reparación</h2>
          {gastos.map((g, i) => (
            <div key={i} className="gasto">
              <Campo
                etiqueta={i === 0 ? 'Concepto' : undefined}
                aria-label={i === 0 ? undefined : `Concepto ${i + 1}`}
                value={g.concepto}
                onChange={(e) => cambiarGasto(i, 'concepto', e.target.value)}
                placeholder="Ej. Juego de balatas"
              />
              <Campo
                etiqueta={i === 0 ? 'Monto (MXN)' : undefined}
                aria-label={i === 0 ? undefined : `Monto ${i + 1}`}
                type="number"
                min="0"
                step="any"
                inputMode="decimal"
                value={g.monto}
                onChange={(e) => cambiarGasto(i, 'monto', e.target.value)}
              />
              <button
                type="button"
                className="boton-redondo gasto-quitar"
                aria-label={`Quitar gasto ${i + 1}`}
                disabled={gastos.length === 1}
                onClick={() => setGastos((gs) => gs.filter((_, j) => j !== i))}
              >
                ×
              </button>
            </div>
          ))}
          <div>
            <Boton
              variante="secundario"
              className="boton-chico"
              onClick={() => setGastos((gs) => [...gs, { ...GASTO_VACIO }])}
            >
              + Agregar gasto
            </Boton>
          </div>
          <Total total={llenos.length ? total : null} costo={u.costo} />
        </div>
      </div>

      <footer className="orden-pie">
        <span className="texto-suave" style={{ flex: 1 }}>
          {error ? (
            <span className="campo-error" role="alert">
              {error}
            </span>
          ) : (
            'Al enviar, coordinación recibe lo que encontraste y libera la unidad. Ya no se puede editar.'
          )}
        </span>
        <Boton type="submit" disabled={enviando}>
          {enviando ? 'Enviando…' : 'Enviar a coordinación'}
        </Boton>
      </footer>
    </form>
  );
}

// Total contra lo que estimó MILLA (preventivo de 13.1, tabla costos_sistema).
function Total({ total, costo }) {
  const estimado = costo?.preventivo ?? null;
  const diferencia = total !== null && estimado !== null ? total - estimado : null;
  return (
    <div className="orden-total">
      <div className="factor-linea">
        <strong>Total</strong>
        <span className="numero-grande">{total === null ? '—' : pesos(total)}</span>
      </div>
      {estimado !== null && (
        <p className="nota">
          MILLA estimó {pesos(estimado)} de preventivo
          {diferencia !== null &&
            diferencia !== 0 &&
            ` · real ${diferencia > 0 ? '+' : '−'}${pesos(Math.abs(diferencia))}`}
        </p>
      )}
    </div>
  );
}

function Enviada({ servicio: s, costo, siguiente, abrir }) {
  const hora = new Date(s.fecha).toLocaleTimeString('es-MX', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  return (
    <div className="orden-cuerpo">
      <div className="orden-dos">
        <div className="orden-col">
          <h2 className="tarjeta-titulo">Lo que encontraste</h2>
          <ul className="lista-filas">
            <li>
              <span>Código exacto</span>
              <span>{s.codigo_confirmado ?? 'Sin código'}</span>
            </li>
            <li>
              <span>¿La alerta era correcta?</span>
              <span>{ALERTA_CORRECTA[s.alerta_correcta]}</span>
            </li>
          </ul>
          {s.hallazgos && <p className="orden-hallazgos">{s.hallazgos}</p>}
        </div>
        <div className="orden-col">
          <h2 className="tarjeta-titulo">Costos de la reparación</h2>
          {s.costos.length === 0 ? (
            <p className="nota">Sin gastos registrados.</p>
          ) : (
            <ul className="lista-filas">
              {s.costos.map((c, i) => (
                <li key={i}>
                  <span>{c.concepto}</span>
                  <span>{pesos(c.monto)}</span>
                </li>
              ))}
            </ul>
          )}
          <Total total={s.costo_real} costo={costo} />
        </div>
      </div>
      <footer className="orden-pie orden-pie-ok">
        <span style={{ flex: 1 }}>
          Enviada a coordinación a las {hora}. Ya no puedes editarla; si te faltó algo, avísale.
        </span>
        {siguiente && <Boton onClick={() => abrir(siguiente)}>Abrir siguiente: {siguiente}</Boton>}
      </footer>
    </div>
  );
}
