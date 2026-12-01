import { Select } from './Campo';

const nombreVisible = (u) => u?.ruta_nombre || u?.ruta || u?.codigo || '';

/**
 * Selector de ubicación reutilizable.
<<<<<<< HEAD
 * Muestra la ruta legible completa y, opcionalmente, el stock.
=======
<<<<<<< HEAD
 * Muestra la ruta legible completa y, opcionalmente, el stock.
=======
 * Muestra la ruta legible con indentación por nivel y, opcionalmente, el stock.
>>>>>>> dbdc817ab224e91aa2e751d3ea147cea95030883
>>>>>>> 3d6692d0aba4fe922151610bb9ae8cb4c6176f14
 */
const SelectorUbicacion = ({
  ubicaciones = [],
  value = '',
  onChange,
  vacio = 'Selecciona una ubicación...',
  mostrarStock = false,
  disabled = false,
  required = false,
  className = '',
  name,
}) => {
  const lista = [...ubicaciones].sort((a, b) => String(a.ruta || '').localeCompare(String(b.ruta || '')));

  return (
    <Select
      name={name}
      value={value}
      onChange={onChange}
      disabled={disabled}
      required={required}
      className={className}
    >
      <option value="">{vacio}</option>
      {lista.map((u) => {
<<<<<<< HEAD
=======
<<<<<<< HEAD
=======
        const nivel = Math.max(0, Number(u.profundidad) || 0);
        const sangria = nivel > 0 ? `${'— '.repeat(nivel)}` : '';
>>>>>>> dbdc817ab224e91aa2e751d3ea147cea95030883
>>>>>>> 3d6692d0aba4fe922151610bb9ae8cb4c6176f14
        const stock = mostrarStock && u.unidades !== undefined
          ? ` · ${Number(u.unidades || 0).toLocaleString('es-VE')} und.`
          : '';
        return (
          <option key={u.id} value={u.id}>
<<<<<<< HEAD
            {nombreVisible(u)}{stock}
=======
<<<<<<< HEAD
            {nombreVisible(u)}{stock}
=======
            {sangria}{nombreVisible(u)}{stock}
>>>>>>> dbdc817ab224e91aa2e751d3ea147cea95030883
>>>>>>> 3d6692d0aba4fe922151610bb9ae8cb4c6176f14
          </option>
        );
      })}
    </Select>
  );
};

export default SelectorUbicacion;
