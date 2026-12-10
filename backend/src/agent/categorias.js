// Menú "¿En qué sistema está la falla?" del chat del operador. La categoría es lo que eligió el
// operador; el sistema que llega al motor sale de esta tabla, no de Gemini, para que lo que ve
// coordinación siempre coincida con lo que eligió el operador.
// `pistas` son cosas que dicen los operadores: le enseñan a Gemini a traducir al menú.
export const CATEGORIAS = [
  {
    texto: 'Frenos',
    sistema: 'frenos',
    pistas:
      'no frena bien, rechina o truena al frenar, pedal duro o se va al fondo, se jala al frenar, huele a balata',
  },
  {
    texto: 'Dirección',
    sistema: 'direccion',
    pistas: 'volante duro, flojo o vibra, se va de lado al soltar el volante, ruido al dar vuelta',
  },
  {
    texto: 'Motor',
    sistema: 'motor',
    pistas:
      'no arranca, se apaga, jalonea, sin fuerza en subida, humo del escape, ruido o golpeteo del motor, tira aceite',
  },
  {
    texto: 'Llantas',
    sistema: 'llantas',
    pistas: 'llanta baja o ponchada, lisa, chipote, vibra a cierta velocidad, ruido en la rueda',
  },
  {
    texto: 'Eléctrico y luces',
    sistema: 'electrico',
    pistas: 'batería, no prenden luces o direccionales, tablero apagado, marcha débil, alternador',
  },
  {
    texto: 'Enfriamiento y anticongelante',
    sistema: 'motor',
    pistas:
      'se calienta, la aguja de temperatura sube, sale vapor, tira agua o anticongelante, radiador, ventilador',
  },
  {
    texto: 'Carrocería y vidrios',
    sistema: null,
    pistas: 'parabrisas estrellado, puertas, espejos, asientos, golpes, aire acondicionado',
  },
  { texto: 'Otra falla', sistema: null, pistas: 'algo que no entra en ninguna otra' },
  { texto: 'No sé', sistema: null, pistas: 'el operador no sabe de dónde viene' },
];

const normalizar = (t) =>
  String(t).split(/→|->/)[0].normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

export const buscarCategoria = (texto) =>
  typeof texto === 'string' && texto.trim()
    ? (CATEGORIAS.find((c) => normalizar(c.texto) === normalizar(texto)) ?? null)
    : null;

// Deja la categoría con el texto exacto del menú y el sistema que le toca. Si Gemini copió la
// flecha del prompt ("Frenos → frenos") o puso otro sistema, aquí se corrige. Una categoría que no
// es del menú (texto libre) se queda como está.
export function ajustarCategoria(datos = {}) {
  const c = buscarCategoria(datos.categoria);
  if (!c) return datos;
  const ajustados = { ...datos, categoria: c.texto, sistema: c.sistema };
  if (!c.sistema) {
    const noSabe = Array.isArray(datos.no_sabe) ? datos.no_sabe : [];
    ajustados.no_sabe = [...new Set([...noSabe, 'sistema'])];
  }
  return ajustados;
}
