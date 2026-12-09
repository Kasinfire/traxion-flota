import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Boton } from '../components/base';
import LayoutCoordinacion from '../components/LayoutCoordinacion.jsx';
import useSesion from '../hooks/useSesion.js';
import useUnidades from '../hooks/useUnidades.js';
import { horaFin } from '../lib/flota.js';
import { api } from '../services/api.js';
import '../styles/flota.css';

const PERFIL = {
  coordinacion: 'Coordinación de mantenimiento',
  taller: 'Taller',
  operador: 'Operador',
};

// Mi perfil: quién entró y lo que tiene en sus manos hoy. Las cuentas son de demostración: el perfil
// lo asigna sistemas y la contraseña es la de la demo.
export default function Perfil() {
  const { sesion, salir } = useSesion();
  const { flota } = useUnidades();
  const [agenda, setAgenda] = useState(null);
  useEffect(() => {
    api
      .agenda()
      .then(setAgenda)
      .catch(() => setAgenda(null));
  }, []);

  const mias = agenda?.citas.filter((c) => c.programado_por === sesion?.numero) ?? [];
  const enTaller = flota?.filter((u) => u.estado_mantenimiento === 'en_taller') ?? [];
  const porLiberar = enTaller.filter((u) => u.servicio_actual);
  const liberadas = flota?.filter((u) => u.estado_mantenimiento === 'liberada') ?? [];

  return (
    <LayoutCoordinacion>
      <header className="pagina-encabezado">
        <Link to="/flota" className="boton-redondo" aria-label="Volver a la flota">
          ←
        </Link>
        <div>
          <h1 className="titulo-unidad">Mi perfil</h1>
          <p className="texto-suave">Tus datos y lo que tienes en tus manos hoy</p>
        </div>
      </header>

      <div className="perfil-columnas">
        <section className="tarjeta" aria-label="Tus datos">
          <div className="perfil-quien">
            <span className={`avatar avatar-grande avatar-${sesion?.perfil}`} aria-hidden="true">
              {sesion?.nombre
                ?.split(' ')
                .slice(0, 2)
                .map((p) => p[0])
                .join('')}
            </span>
            <div>
              <div className="perfil-nombre">{sesion?.nombre}</div>
              <div className="texto-suave">{PERFIL[sesion?.perfil]}</div>
            </div>
          </div>
          <dl className="lista-pares">
            <div>
              <dt>Número de empleado</dt>
              <dd>{sesion?.numero}</dd>
            </div>
            <div>
              <dt>Perfil</dt>
              <dd>{PERFIL[sesion?.perfil]}</dd>
            </div>
            <div>
              <dt>Sesión</dt>
              <dd>Se cierra al cerrar el navegador</dd>
            </div>
          </dl>
          <p className="nota">
            El perfil lo asigna sistemas. En la demostración la contraseña es compartida y no se
            cambia desde aquí.
          </p>
          <div className="fila-acciones">
            <Boton variante="secundario" onClick={salir}>
              Cerrar sesión
            </Boton>
          </div>
        </section>

        <section className="tarjeta" aria-labelledby="titulo-hoy">
          <header className="tarjeta-encabezado">
            <h2 id="titulo-hoy" className="tarjeta-titulo">
              Lo que programaste para hoy
            </h2>
            <span className="texto-suave">{mias.length}</span>
          </header>
          {agenda && mias.length === 0 && (
            <p className="nota">No has programado unidades para hoy.</p>
          )}
          <ul className="actividad">
            {mias.map((c) => (
              <li key={c.id}>
                <span className="texto-suave">{c.hora_inicio}</span>
                <span>
                  <Link to={`/unidades/${c.unidad_id}`}>
                    {c.unidad_id} en Bahía {c.bahia}
                  </Link>
                  <span className="texto-suave">
                    {c.hora_inicio} a {horaFin(c.hora_inicio, c.duracion_horas)}
                    {c.estado !== 'programada' ? `, ${c.estado}` : ''}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section className="tarjeta" aria-labelledby="titulo-pendiente">
          <header className="tarjeta-encabezado">
            <h2 id="titulo-pendiente" className="tarjeta-titulo">
              Te toca revisar
            </h2>
          </header>
          <ul className="actividad">
            {porLiberar.map((u) => (
              <li key={u.id}>
                <span
                  className="semaforo-punto"
                  style={{ background: 'var(--marca)' }}
                  aria-hidden="true"
                />
                <span>
                  <Link to={`/unidades/${u.id}`}>Liberar {u.id}</Link>
                  <span className="texto-suave">El taller ya envió su resultado</span>
                </span>
              </li>
            ))}
            {enTaller
              .filter((u) => !u.servicio_actual)
              .map((u) => (
                <li key={u.id}>
                  <span
                    className="semaforo-punto"
                    style={{ background: 'var(--amarillo)' }}
                    aria-hidden="true"
                  />
                  <span>
                    <Link to={`/unidades/${u.id}`}>{u.id} en taller</Link>
                    <span className="texto-suave">Esperando el resultado del técnico</span>
                  </span>
                </li>
              ))}
            {liberadas.map((u) => (
              <li key={u.id}>
                <span
                  className="semaforo-punto"
                  style={{ background: 'var(--sin-dato)' }}
                  aria-hidden="true"
                />
                <span>
                  <Link to={`/unidades/${u.id}`}>{u.id} liberada</Link>
                  <span className="texto-suave">Volvió a operación después del taller</span>
                </span>
              </li>
            ))}
          </ul>
          {flota && enTaller.length + liberadas.length === 0 && (
            <p className="nota">Nada pendiente del taller.</p>
          )}
          <p className="nota">
            <Link to="/reportes">Ver todos los reportes</Link>
          </p>
        </section>
      </div>
    </LayoutCoordinacion>
  );
}
