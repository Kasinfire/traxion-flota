// Primera pantalla de cada perfil después de iniciar sesión. La usan Inicio (al entrar) y el logo
// del encabezado (para regresar sin cerrar la sesión). Sin sesión, la pantalla es Inicio.
export const RUTA_INICIAL = {
  operador: '/mis-reportes',
  coordinacion: '/flota',
  taller: '/taller',
};

export const rutaInicial = (sesion) => RUTA_INICIAL[sesion?.perfil] ?? '/';
