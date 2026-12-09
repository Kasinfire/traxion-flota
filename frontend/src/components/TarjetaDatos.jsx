import { useState } from 'react';
import { Boton, Campo, Tarjeta } from './base';
import { nombreRuta } from '../lib/textos.js';

const CAMPOS = [
  ['km_desde_servicio', 'Km desde el servicio'],
  ['intervalo_servicio_km', 'Intervalo de servicio (km)'],
  ['eventos_bruscos_100km', 'Eventos bruscos / 100 km'],
  ['anio', 'Año'],
];

const inicial = (u) => ({
  ...Object.fromEntries(CAMPOS.map(([c]) => [c, u[c] ?? ''])),
  ruta_id: u.ruta_id ?? '',
  fecha_lectura_codigos: u.fecha_lectura_codigos ?? '',
});

// Datos de la unidad editables (RF-28). Vacío se manda como null, nunca 0.
// `onGuardar(cambios)` debe regresar una promesa; si falla, el mensaje se muestra aquí.
export default function TarjetaDatos({ unidad, onGuardar }) {
  const [valores, setValores] = useState(() => inicial(unidad));
  const [estado, setEstado] = useState({ guardando: false, error: null, listo: false });
  const cambiar = (campo) => (ev) => setValores({ ...valores, [campo]: ev.target.value });

  const rutas = [
    { valor: '', texto: 'Sin asignar' },
    ...unidad.catalogos.rutas.map((r) => ({ valor: r.id, texto: nombreRuta(r) })),
  ];

  async function guardar(ev) {
    ev.preventDefault();
    setEstado({ guardando: true, error: null, listo: false });
    try {
      await onGuardar(valores);
      setEstado({ guardando: false, error: null, listo: true });
    } catch (err) {
      setEstado({ guardando: false, error: err.message, listo: false });
    }
  }

  return (
    <Tarjeta titulo="Datos de la unidad" extra="Corrige un dato mal capturado">
      <form onSubmit={guardar}>
        <div className="tres-columnas">
          {CAMPOS.map(([campo, etiqueta]) => (
            <Campo
              key={campo}
              etiqueta={etiqueta}
              inputMode="decimal"
              placeholder="Sin dato"
              value={valores[campo]}
              onChange={cambiar(campo)}
            />
          ))}
          <Campo
            etiqueta="Ruta asignada"
            opciones={rutas}
            value={valores.ruta_id}
            onChange={cambiar('ruta_id')}
          />
          <Campo
            etiqueta="Última lectura de códigos"
            type="date"
            value={valores.fecha_lectura_codigos}
            onChange={cambiar('fecha_lectura_codigos')}
          />
        </div>
        <div className="fila-acciones">
          <span className={estado.error ? 'campo-error' : 'texto-suave'} role="status">
            {estado.error ??
              (estado.listo ? 'Guardado y reevaluado.' : 'Vacío es sin dato, nunca 0.')}
          </span>
          <Boton type="submit" variante="oscuro" disabled={estado.guardando}>
            {estado.guardando ? 'Guardando…' : 'Guardar y reevaluar'}
          </Boton>
        </div>
      </form>
    </Tarjeta>
  );
}
