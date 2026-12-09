import { Boton } from './base';

// Sin conexión con el servidor (UX-11, RNF-10). Con respaldo, la flota se ve pero no se edita.
export default function AvisoServidor({ respaldo, onReintentar }) {
  return (
    <div className="aviso-servidor" role="status">
      <span>
        {respaldo
          ? 'Sin conexión con el servidor. Ves la última flota guardada y no puedes programar ni capturar hasta que vuelva.'
          : 'El servidor está despertando. Puede tardar hasta un minuto la primera vez.'}
      </span>
      <Boton variante="secundario" onClick={onReintentar}>
        Intentar de nuevo
      </Boton>
    </div>
  );
}
