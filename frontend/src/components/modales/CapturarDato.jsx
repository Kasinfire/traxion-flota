import { useEffect, useState } from 'react';
import { Boton, Modal } from '../base';
import { NOMBRE_DATO, nombreRuta } from '../../lib/textos.js';
import { listaFaltantes } from '../../lib/flota.js';
import { api } from '../../services/api.js';

const hoy = () => new Date().toLocaleDateString('en-CA');

// Cómo se pide cada dato faltante (reglas 9). "No lo sé" no manda nada: sigue contando como faltante.
const OPCIONES = {
  nivel_aceite: ['normal', 'bajo'],
};
const FECHAS = ['fecha_cambio_balatas', 'fecha_alineacion'];
const UNIDAD = {
  temperatura_operacion: '°C',
  presion_llantas: 'psi',
  profundidad_dibujo: 'mm',
  antiguedad_bateria: 'años',
};
const EJEMPLO = {
  temperatura_operacion: '92',
  presion_llantas: '100',
  profundidad_dibujo: '6',
  antiguedad_bateria: '3',
};

// Capturar los datos faltantes de una unidad desde Flota (RF-28). Al guardar, el motor la reevalúa.
export default function CapturarDato({ unidadId, onCerrar, onGuardado }) {
  const [unidad, setUnidad] = useState(null);
  const [valores, setValores] = useState({});
  const [noSe, setNoSe] = useState({});
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    api
      .unidad(unidadId)
      .then(setUnidad)
      .catch((e) => setError(e.message));
  }, [unidadId]);

  const faltantes = unidad?.evaluacion.faltantes ?? [];
  const capturado = (f) => {
    const v = valores[f];
    if (noSe[f] || v === undefined || v === '' || v === false) return false;
    return f !== 'codigos_activos' || v === 'sin_codigos' || !!v.codigo?.trim();
  };
  const poner = (campo, valor) => setValores((v) => ({ ...v, [campo]: valor }));
  const alternar = (campo) => setNoSe((n) => ({ ...n, [campo]: !n[campo] }));

  // Arma el PATCH solo con lo que se capturó.
  function cambios() {
    const c = {};
    const extra = {};
    for (const f of faltantes) {
      const v = valores[f];
      if (!capturado(f)) continue;
      if (f === 'km_desde_servicio') c.km_desde_servicio = Number(v);
      else if (f === 'condicion_ruta') c.ruta_id = v;
      else if (f === 'codigos_activos') {
        c.fecha_lectura_codigos = hoy();
        if (v.codigo) c.codigo = v.codigo.trim();
      } else if (f === 'codigo_exacto') c.codigo = v;
      else extra[f] = UNIDAD[f] ? `${v} ${UNIDAD[f]}` : v;
    }
    if (Object.keys(extra).length) c.datos_extra = extra;
    return c;
  }
  const porGuardar = unidad ? cambios() : {};
  const nada = Object.keys(porGuardar).length === 0;

  async function guardar(ev) {
    ev.preventDefault();
    setOcupado(true);
    setError(null);
    try {
      onGuardado(await api.actualizarUnidad(unidadId, porGuardar));
    } catch (err) {
      setError(err.message);
      setOcupado(false);
    }
  }

  const capturados = faltantes.filter(capturado);

  return (
    <Modal
      titulo={`Capturar datos de ${unidadId}`}
      subtitulo={
        unidad &&
        `${nombreRuta(unidad.ruta)}. Hoy se evalúa con confianza ${unidad.evaluacion.confianza} por estos datos.`
      }
      onCerrar={onCerrar}
      pie={
        <>
          <div>
            <div className="texto-suave">Al guardar</div>
            <div>
              {nada
                ? 'Captura al menos un dato, o cierra si todavía no los tienes.'
                : `MILLA vuelve a evaluar ${unidadId} con ${listaFaltantes(capturados).toLowerCase()}.`}
            </div>
          </div>
          <div className="modal-acciones">
            <Boton variante="secundario" onClick={onCerrar}>
              Cancelar
            </Boton>
            <Boton type="submit" form="form-capturar" disabled={nada || ocupado}>
              {ocupado ? 'Guardando…' : 'Guardar y reevaluar'}
            </Boton>
          </div>
        </>
      }
    >
      {!unidad && !error && <p className="nota">Cargando {unidadId}…</p>}
      <form id="form-capturar" className="form-capturar" onSubmit={guardar}>
        {faltantes.map((f) => (
          <fieldset key={f} className="dato">
            <legend>{NOMBRE_DATO[f] ?? f}</legend>
            <Entrada
              campo={f}
              unidad={unidad}
              valor={valores[f] ?? ''}
              noSe={!!noSe[f]}
              onValor={(v) => poner(f, v)}
              onNoSe={() => alternar(f)}
            />
          </fieldset>
        ))}
      </form>
      {unidad && (
        <p className="aviso-nota">
          Si no lo sabes, no pasa nada: MILLA no lo toma como cero y el dato sigue pendiente.
        </p>
      )}
      {error && <p className="campo-error">{error}</p>}
    </Modal>
  );
}

function Entrada({ campo, unidad, valor, noSe, onValor, onNoSe }) {
  const casillaNoSe = (
    <label className={`eleccion ${noSe ? 'eleccion-activa' : ''}`}>
      <input type="checkbox" checked={noSe} onChange={onNoSe} />
      No lo sé todavía
    </label>
  );

  if (OPCIONES[campo]) {
    return (
      <div className="elecciones">
        {[...OPCIONES[campo], ''].map((o) => (
          <label
            key={o || 'no'}
            className={`eleccion ${(o === '' ? noSe : valor === o && !noSe) ? 'eleccion-activa' : ''}`}
          >
            <input
              type="radio"
              name={campo}
              checked={o === '' ? noSe : valor === o && !noSe}
              onChange={() => {
                if (o === '') return onNoSe();
                if (noSe) onNoSe();
                onValor(o);
              }}
            />
            {o === 'normal' ? 'Correcto' : o === 'bajo' ? 'Bajo' : 'No lo sé'}
          </label>
        ))}
      </div>
    );
  }
  if (campo === 'condicion_ruta') {
    return (
      <div className="elecciones elecciones-2">
        <select
          className="entrada"
          value={valor}
          disabled={noSe}
          onChange={(e) => onValor(e.target.value)}
          aria-label="Ruta asignada"
        >
          <option value="">Elige la ruta</option>
          {unidad?.catalogos.rutas.map((r) => (
            <option key={r.id} value={r.id}>
              {nombreRuta(r)}
            </option>
          ))}
        </select>
        {casillaNoSe}
      </div>
    );
  }
  // Lectura con escáner: si se conectó hoy y qué encontró. "Salió un código" pide cuál.
  if (campo === 'codigos_activos') {
    const modo = noSe ? 'no' : valor === 'sin_codigos' ? 'sin_codigos' : valor ? 'codigo' : '';
    const elegir = (m) => {
      if (m === 'no') return noSe || onNoSe();
      if (noSe) onNoSe();
      onValor(m === 'codigo' ? { codigo: valor?.codigo ?? '' } : m);
    };
    return (
      <>
        <p className="dato-pregunta">¿Conectaron hoy el escáner a la unidad?</p>
        <div className="elecciones">
          {[
            ['sin_codigos', 'Sí, sin códigos'],
            ['codigo', 'Sí, salió un código'],
            ['no', 'Todavía no'],
          ].map(([m, texto]) => (
            <label key={m} className={`eleccion ${modo === m ? 'eleccion-activa' : ''}`}>
              <input type="radio" name={campo} checked={modo === m} onChange={() => elegir(m)} />
              {texto}
            </label>
          ))}
        </div>
        {modo === 'codigo' && (
          <input
            className="entrada"
            placeholder="Código, ej. C1201"
            aria-label="Código que salió en el escáner"
            value={valor.codigo}
            onChange={(e) => onValor({ codigo: e.target.value.toUpperCase() })}
            autoFocus
          />
        )}
      </>
    );
  }
  const tipo = campo === 'km_desde_servicio' ? 'number' : FECHAS.includes(campo) ? 'date' : 'text';
  return (
    <div className="elecciones elecciones-2">
      <span className="entrada-con-unidad">
        <input
          className="entrada"
          type={tipo}
          inputMode={tipo === 'number' || UNIDAD[campo] ? 'decimal' : undefined}
          min={tipo === 'number' ? 0 : undefined}
          max={tipo === 'date' ? hoy() : undefined}
          placeholder={
            campo === 'codigo_exacto'
              ? 'Ej. C1201'
              : campo === 'km_desde_servicio'
                ? 'Ej. 45000'
                : EJEMPLO[campo]
                  ? `Ej. ${EJEMPLO[campo]}`
                  : undefined
          }
          value={valor}
          disabled={noSe}
          onChange={(e) => onValor(e.target.value)}
          aria-label={NOMBRE_DATO[campo]}
        />
        {UNIDAD[campo] && <span className="texto-suave">{UNIDAD[campo]}</span>}
      </span>
      {casillaNoSe}
    </div>
  );
}
