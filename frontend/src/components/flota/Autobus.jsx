import { NOMBRE_SISTEMA } from '../../lib/textos.js';

// Autobús (o van) en proyección isométrica. La zona del sistema con alerta se marca con `color`:
// ruedas para frenos y llantas, la delantera para dirección, atrás el motor, al frente lo eléctrico.
const C = Math.cos(Math.PI / 6);
const S = Math.sin(Math.PI / 6);

export default function Autobus({ sistema = null, color = 'var(--rojo)', van = false, className }) {
  const L = van ? 200 : 270;
  const W = van ? 60 : 66;
  const H = van ? 70 : 78;
  const ox = van ? 92 : 66;
  const oy = van ? 108 : 92;
  const p = (x, y, z) => [ox + (x - y) * C, oy + (x + y) * S - z];
  const pts = (lista) =>
    lista
      .map((q) => p(...q))
      .map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`)
      .join(' ');
  const circulo = (cx, cz, r, y) =>
    Array.from({ length: 28 }, (_, i) => {
      const t = (i / 28) * 2 * Math.PI;
      return [cx + r * Math.cos(t), y, cz + r * Math.sin(t)];
    });
  const cara = (lista, fill, conLinea = false) => (
    <polygon
      points={pts(lista)}
      style={conLinea ? { fill, stroke: 'var(--iso-linea)', strokeWidth: 1 } : { fill }}
    />
  );

  const fr = 12;
  const vz0 = H * 0.5;
  const vz1 = H * 0.86;
  const nv = van ? 3 : 6;
  const x0 = van ? 40 : 18;
  const x1 = L - (van ? 66 : 44);
  const paso = (x1 - x0) / nv;
  const ruedas = [van ? 44 : 56, L - (van ? 46 : 60)];
  const marcaRueda = (i) =>
    sistema === 'frenos' || sistema === 'llantas' || (sistema === 'direccion' && i === 1);

  return (
    <svg
      viewBox="0 0 320 270"
      className={className}
      role="img"
      aria-label={
        sistema
          ? `${van ? 'Van' : 'Autobús'} con alerta en ${NOMBRE_SISTEMA[sistema].toLowerCase()}`
          : `${van ? 'Van' : 'Autobús'} sin alertas`
      }
    >
      <polygon
        points={pts([
          [-14, -10, 0],
          [L + 22, -10, 0],
          [L + 22, W + 18, 0],
          [-14, W + 18, 0],
        ])}
        style={{ fill: 'var(--iso-sombra)' }}
      />
      {cara(
        [
          [0, W, fr],
          [L, W, fr],
          [L, W, H],
          [0, W, H],
        ],
        'var(--iso-lado)',
        true,
      )}
      {cara(
        [
          [L, 0, fr],
          [L, W, fr],
          [L, W, H],
          [L, 0, H],
        ],
        'var(--iso-frente)',
        true,
      )}
      {cara(
        [
          [0, 0, H],
          [L, 0, H],
          [L, W, H],
          [0, W, H],
        ],
        'var(--iso-techo)',
        true,
      )}
      {(van ? [L * 0.4] : [L * 0.28, L * 0.62]).map((x) => (
        <g key={x}>
          {cara(
            [
              [x, W * 0.3, H],
              [x + 30, W * 0.3, H],
              [x + 30, W * 0.7, H],
              [x, W * 0.7, H],
            ],
            'var(--iso-escotilla)',
          )}
        </g>
      ))}
      {Array.from({ length: nv }, (_, i) => {
        const a = x0 + i * paso + 3;
        const b = x0 + (i + 1) * paso - 3;
        return (
          <g key={i}>
            {cara(
              [
                [a, W, vz0],
                [b, W, vz0],
                [b, W, vz1],
                [a, W, vz1],
              ],
              'var(--tinta)',
            )}
          </g>
        );
      })}
      {cara(
        [
          [L - 38, W, fr + 2],
          [L - 14, W, fr + 2],
          [L - 14, W, vz1],
          [L - 38, W, vz1],
        ],
        'var(--tinta-media)',
      )}
      {cara(
        [
          [0, W, H * 0.36],
          [L - 40, W, H * 0.36],
          [L - 40, W, H * 0.42],
          [0, W, H * 0.42],
        ],
        'var(--marca)',
      )}
      {cara(
        [
          [L, 6, H * 0.46],
          [L, W - 6, H * 0.46],
          [L, W - 6, H * 0.9],
          [L, 6, H * 0.9],
        ],
        'var(--tinta)',
      )}
      {[8, W - 18].map((y) => (
        <g key={y}>
          {cara(
            [
              [L, y, fr + 8],
              [L, y + 10, fr + 8],
              [L, y + 10, fr + 15],
              [L, y, fr + 15],
            ],
            'var(--iso-techo)',
            true,
          )}
        </g>
      ))}
      {sistema === 'motor' && (
        <>
          {cara(
            [
              [4, W, fr + 4],
              [52, W, fr + 4],
              [52, W, H * 0.46],
              [4, W, H * 0.46],
            ],
            color,
          )}
          <polygon
            points={pts([
              [-2, W + 1, fr - 2],
              [58, W + 1, fr - 2],
              [58, W + 1, H * 0.52],
              [-2, W + 1, H * 0.52],
            ])}
            style={{ fill: 'none', stroke: color }}
            strokeWidth={3}
          />
        </>
      )}
      {sistema === 'electrico' && (
        <>
          {cara(
            [
              [L, 10, fr + 2],
              [L, W - 10, fr + 2],
              [L, W - 10, H * 0.42],
              [L, 10, H * 0.42],
            ],
            color,
          )}
          <polygon
            points={pts([
              [L + 1, 4, fr - 3],
              [L + 1, W - 4, fr - 3],
              [L + 1, W - 4, H * 0.48],
              [L + 1, 4, H * 0.48],
            ])}
            style={{ fill: 'none', stroke: color }}
            strokeWidth={3}
          />
        </>
      )}
      {ruedas.map((x, i) => (
        <g key={x}>
          {marcaRueda(i) && (
            <polygon
              points={pts(circulo(x, 15, 23, W + 1))}
              style={{ fill: 'none', stroke: color }}
              strokeWidth={3}
            />
          )}
          <polygon points={pts(circulo(x, 15, 16, W + 1))} style={{ fill: 'var(--tinta)' }} />
          <polygon points={pts(circulo(x, 15, 7, W + 1.5))} style={{ fill: 'var(--sin-dato)' }} />
        </g>
      ))}
    </svg>
  );
}
