import { Link } from 'react-router-dom';

// variante: 'primario' | 'oscuro' | 'secundario'. Con `a` se vuelve un enlace con el mismo estilo.
export default function Boton({ variante = 'primario', a, className = '', ...props }) {
  const clase = `boton boton-${variante} ${className}`.trim();
  if (a) return <Link to={a} className={clase} {...props} />;
  return <button type="button" className={clase} {...props} />;
}
