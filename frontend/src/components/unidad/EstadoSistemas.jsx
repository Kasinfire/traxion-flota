import { Tarjeta } from '../base';
import Autobus from '../flota/Autobus.jsx';
import { NIVELES } from '../../lib/niveles.js';
import { NOMBRE_SISTEMA, SISTEMAS } from '../../lib/textos.js';

// Qué sistemas tienen códigos o reporte. Solo muestra datos: el riesgo lo decide el motor.
export default function EstadoSistemas({ unidad }) {
  const activos = unidad.codigos.filter((c) => c.activo);
  const catalogo = unidad.catalogos.codigos_falla;
  const reporte = unidad.ultimo_reporte?.datos_extraidos ?? {};
  const sinLectura = !unidad.fecha_lectura_codigos;
  const ev = unidad.evaluacion;
  const nivel = NIVELES[ev.nivel];
  const marcado = ev.nivel === 'verde' ? null : ev.sistema_principal;

  const estado = (sistema) => {
    const codigos = activos.filter(
      (c) => catalogo.find((x) => x.codigo === c.codigo)?.sistema === sistema,
    );
    const reportado = reporte.sistema === sistema;
    if (codigos.length)
      return { alerta: true, titulo: 'Falla', detalle: codigos.map((c) => c.codigo).join(', ') };
    if (reportado && reporte.falla_en_tablero)
      return { alerta: true, titulo: 'Falla', detalle: 'Reporte, sin código' };
    if (reportado)
      return { alerta: true, titulo: 'Síntoma', detalle: reporte.sintoma ?? 'Reportado' };
    if (sinLectura)
      return {
        alerta: false,
        sinDato: true,
        titulo: 'Sin dato',
        detalle: 'Sin lectura de códigos',
      };
    return { alerta: false, titulo: 'Sin alertas', detalle: 'Sin códigos' };
  };

  return (
    <Tarjeta
      titulo="Estado por sistema"
      extra={
        sinLectura ? 'Sin lectura de códigos' : `Lectura de códigos ${unidad.fecha_lectura_codigos}`
      }
    >
      <div className="sistemas-con-autobus">
        <Autobus
          className="autobus-iso"
          sistema={marcado}
          color={nivel.color}
          van={unidad.tipo_unidad === 'van'}
        />
        <div className="sistemas">
          {SISTEMAS.map((s) => {
            const e = estado(s);
            const color = e.alerta
              ? 'var(--texto-invertido)'
              : e.sinDato
                ? 'var(--sin-dato)'
                : 'var(--verde)';
            return (
              <div
                key={s}
                className={`sistema ${e.alerta ? 'sistema-alerta' : ''}`}
                style={
                  e.alerta
                    ? { background: ev.nivel === 'verde' ? 'var(--amarillo-texto)' : nivel.texto }
                    : undefined
                }
              >
                <div className="sistema-nombre">
                  <span
                    className="semaforo-punto"
                    style={{ background: color }}
                    aria-hidden="true"
                  />
                  {NOMBRE_SISTEMA[s]}
                </div>
                <div className="sistema-estado">{e.titulo}</div>
                <div className="texto-suave">{e.detalle}</div>
              </div>
            );
          })}
        </div>
      </div>
      <p className="nota">
        Sin alertas no significa revisado. Solo que no hay códigos ni reportes.
      </p>
    </Tarjeta>
  );
}
